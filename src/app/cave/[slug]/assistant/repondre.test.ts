import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Dialogueur } from "@/connecteurs/openrouter/assistant";

// La base et l'IA sont simulées : on teste ce qu'EnCave accepte ou refuse de l'IA.
const base = vi.hoisted(() => ({ placesEntre: vi.fn(), reservationsEntre: vi.fn(), listerVisiteurs: vi.fn(), lireReleve: vi.fn(), listerDemandes: vi.fn() }));
vi.mock("@/db/demandes", () => ({ placesEntre: base.placesEntre, listerDemandes: base.listerDemandes, offresPourAssistant: async () => [{ id: "o-deg", titre: "Dégustation" }] }));
vi.mock("@/db/reservations", () => ({ reservationsEntre: base.reservationsEntre, listerVisiteurs: base.listerVisiteurs }));
vi.mock("@/db/paiements", () => ({ lireReleve: base.lireReleve }));
vi.mock("@/db/offres", () => ({ listerOffres: vi.fn() }));

import { ErreurIA, type MessageConversation, type MessageRecu } from "@/connecteurs/openrouter/client";
import { repondre } from "./repondre";
import { enHistorique, remplacerFiches, type CarteInscrire, type Tour } from "./types";

// Samedi 5 décembre 2026, midi (heure suisse).
const maintenant = new Date("2026-12-05T11:00:00Z");
const cave = { id: "c1", slug: "trois-murets", nom: "Trois Murets", horizonJours: 180, assistantActif: true } as never;
const claire = { role: "proprietaire" as const, nom: "Claire Rey" };

const outil = (name: string, x: object): MessageRecu => ({ role: "assistant", content: null, tool_calls: [{ id: "t1", type: "function", function: { name, arguments: JSON.stringify(x) } }] });
const dit = (content: string): MessageRecu => ({ role: "assistant", content });

/** Une IA qui joue ces messages, et ce qu'elle a reçu de chaque outil. */
function ia(...suite: MessageRecu[]) {
  const recus: Record<string, unknown>[] = [];
  let vus: MessageConversation[] = [];
  const dialoguer = vi.fn<Dialogueur>(async ({ messages }) => {
    vus = [...messages];
    const dernier = messages.at(-1)!;
    if (dernier.role === "tool") recus.push(JSON.parse(dernier.content));
    return suite.shift() ?? dit("Voilà.");
  });
  return { dialoguer, recus, vus: () => vus };
}
const creneau = (m: object = {}) => ({ offreId: "o-deg", offre: "Dégustation", date: "2026-12-12", heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert", ...m });
const fiche = (m: object = {}) => outil("preparer_inscription", { offre_id: "o-deg", date: "2026-12-12", jour: "samedi", heure: "10:00", adultes: 6, enfants: 0, nom: "Groupe Bovier", contact: null, langue: null, remarques: null, corrige_fiche: null, ...m });
const poser = (dialoguer: Dialogueur, phrase = "6 personnes samedi 10h, groupe Bovier, 079 000 00 11", qui: { role: "proprietaire" | "accueil"; nom: string } = claire, historique: Parameters<typeof repondre>[2] = []) => repondre(cave, qui, historique, phrase, { maintenant, dialoguer });

beforeEach(() => {
  base.placesEntre.mockReset().mockResolvedValue({ fermes: [], creneaux: [creneau()] });
  base.reservationsEntre.mockReset().mockResolvedValue([]);
});

describe("chercher puis répondre", () => {
  it("« on a des réservations bientôt ? » : il cherche, élargit, et répond avec ce qu'il a lu", async () => {
    base.reservationsEntre.mockResolvedValueOnce([]).mockResolvedValueOnce([
      { id: "r1", numero: 1001, date: "2027-01-09", heure: "15:00", titreOffre: "Dégustation", nom: "Rey", adultes: 4, enfants: 1, statut: "confirmee", langue: "fr", canal: "site", remarques: "", montantCentimes: null, payeCentimes: 0 },
      { id: "r2", numero: 1002, date: "2027-01-09", heure: "15:00", titreOffre: "Dégustation", nom: "Meier", adultes: 9, enfants: 0, statut: "annulee_cave", langue: "de", canal: "site", remarques: "", montantCentimes: null, payeCentimes: 0 },
    ]);
    const i = ia(
      outil("chercher_reservations", { du: "2026-12-05", au: "2026-12-31", recherche: null, avec_annulees: false }),
      outil("chercher_reservations", { du: "2027-01-01", au: "2027-03-31", recherche: null, avec_annulees: true }),
      dit("Rien en décembre. La prochaine, c'est **Rey**, samedi 9 janvier."),
    );
    const r = await poser(i.dialoguer, "on a des résrevation bientot?");
    expect(r).toEqual({ texte: "Rien en décembre. La prochaine, c'est Rey, samedi 9 janvier.", cartes: [], liens: [] });
    expect(i.recus[0]).toMatchObject({ nombre: 0 });
    // Une annulée est listée, jamais comptée dans les personnes attendues.
    expect(i.recus[1]).toMatchObject({ nombre: 2, personnes_au_total: 5, reservations: [{ numero: 1001, jour: "samedi 2027-01-09" }, { statut: "Annulée par la cave" }] });
  });

  it("il se souvient : la conversation précédente part avec la question", async () => {
    const i = ia(dit("Dimanche, personne."));
    await poser(i.dialoguer, "et dimanche ?", claire, [{ de: "moi", texte: "Qui vient samedi ?" }, { de: "assistant", texte: "Rey, à 15 h." }]);
    expect(i.vus().slice(1)).toEqual([{ role: "user", content: "Qui vient samedi ?" }, { role: "assistant", content: "Rey, à 15 h." }, { role: "user", content: "et dimanche ?" }]);
  });

  it("un téléphone incomplet se redemande avant d'afficher la fiche", async () => {
    const i = ia(fiche({ contact: "079 123 45" }));
    expect(await poser(i.dialoguer, "Inscris le Groupe Bovier samedi 10 h, 6 personnes, 079 123 45")).toMatchObject({ cartes: [] });
    expect(i.recus[0]).toMatchObject({ erreur: expect.stringContaining("Le téléphone semble incomplet.") });
  });

  it("un créneau bloqué n'a aucune place libre, même vide", async () => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ etat: "bloque" })] });
    const i = ia(outil("chercher_places", { du: "2026-12-12", au: "2026-12-12", offre_id: null }));
    await poser(i.dialoguer);
    expect(i.recus[0]).toMatchObject({ creneaux: [{ places_libres: 0 }] });
  });

  it("une vieille demande qui attend la cave passe avant vingt demandes récentes déjà répondues", async () => {
    const d = (etat: string, expediteurNom: string) => ({ etat, expediteurNom, recueLe: maintenant, canal: "email", date: null, texte: "Bonjour" });
    base.listerDemandes.mockResolvedValue({ liste: [...Array.from({ length: 20 }, () => d("envoyee", "Récent")), d("a_la_main", "Ancien")], aTraiter: 1 });
    const i = ia(outil("lire_demandes", {}));
    await poser(i.dialoguer, "Qu'est-ce que je dois traiter ?");
    expect(i.recus[0]).toMatchObject({ attendent_la_cave: 1, demandes: [{ de: "Ancien" }, ...Array(19).fill({ de: "Récent" })] });
  });

  it("une période trop longue ou à l'envers revient à l'IA comme une erreur, sans lire la base", async () => {
    const i = ia(outil("chercher_places", { du: "2026-12-05", au: "2027-12-05", offre_id: null }), outil("chercher_places", { du: "2026-12-05", au: "2026-12-01", offre_id: null }));
    await poser(i.dialoguer);
    expect(i.recus).toEqual([{ erreur: expect.stringContaining("31 jours") }, { erreur: expect.stringContaining("avant") }]);
    expect(base.placesEntre).not.toHaveBeenCalled();
  });

  it("il s'arrête : le dernier appel se fait sans outil, et une IA qui tourne en rond donne une erreur claire", async () => {
    const boucle = vi.fn<Dialogueur>(async () => outil("chercher_places", { du: "2026-12-05", au: "2026-12-05", offre_id: null }));
    expect(await poser(boucle)).toMatchObject({ erreur: true });
    expect(boucle).toHaveBeenCalledTimes(6);
    expect(boucle.mock.calls.map(([d]) => d.sansOutil)).toEqual([false, false, false, false, false, true]);
  });

  it("l'IA en panne : une phrase claire, aucune fiche à moitié", async () => {
    const dialoguer = vi.fn<Dialogueur>().mockResolvedValueOnce(fiche()).mockRejectedValueOnce(new ErreurIA("503"));
    expect(await poser(dialoguer)).toMatchObject({ erreur: true, cartes: [], texte: expect.stringContaining("Réessaie") });
  });
});

describe("préparer une fiche", () => {
  it("tout est là : la fiche s'affiche, rien n'est écrit", async () => {
    const r = await poser(ia(fiche({ contact: "079 000 00 11", remarques: "allergie aux noix" })).dialoguer);
    expect(r.cartes).toEqual([expect.objectContaining({ type: "inscrire", offre: "Dégustation", jour: "Samedi 12 décembre", adultes: 6, nom: "Groupe Bovier", contact: "079 000 00 11", remarques: "allergie aux noix", peutForcer: false })]);
  });

  it("un nom que personne n'a dit est refusé, même répété ; l'IA se corrige", async () => {
    const i = ia(fiche({ nom: "Groupe Beauvilliers" }), fiche({ nom: "Groupe Beauvilliers" }), fiche());
    const r = await poser(i.dialoguer);
    expect(i.recus.slice(0, 2)).toEqual([{ erreur: expect.stringContaining("Beauvilliers") }, { erreur: expect.stringContaining("Beauvilliers") }]);
    expect(r.cartes.map((c) => c.type === "inscrire" && c.nom)).toEqual(["Groupe Bovier"]);
  });

  it("plus de monde que de places : la fiche permet de forcer, et l'IA le sait", async () => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ restantes: 4 })] });
    const i = ia(fiche());
    expect((await poser(i.dialoguer)).cartes).toEqual([expect.objectContaining({ peutForcer: true, restantes: 4 })]);
    expect(i.recus[0]).toMatchObject({ attention: expect.stringContaining("2 place") });
  });

  it.each(["ferme", "bloque", "externe", "occupe"])("créneau %s : pas de fiche", async (etat) => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ restantes: 0, etat })] });
    const i = ia(fiche());
    expect((await poser(i.dialoguer)).cartes).toEqual([]);
    expect(i.recus[0]).toHaveProperty("erreur");
  });

  it("jour fermé, ou heure sans créneau : l'IA reçoit la raison et ce qui existe", async () => {
    base.placesEntre.mockResolvedValueOnce({ fermes: [{ date: "2026-12-12", motif: "Vacances" }], creneaux: [] });
    const i = ia(fiche(), fiche({ heure: "11:00" }));
    expect((await poser(i.dialoguer)).cartes).toEqual([]);
    expect(i.recus[0]).toEqual({ erreur: expect.stringContaining("Vacances") });
    expect(i.recus[1]).toMatchObject({ creneaux_du_jour: [{ heure: "10:00", places_libres: 12 }] });
  });

  it("le même créneau préparé deux fois ne donne qu'une fiche de blocage", async () => {
    const b = outil("preparer_blocage", { offre_id: "o-deg", date: "2026-12-12", jour: "samedi", heure: "10:00" });
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ restantes: 9 })] });
    expect((await poser(ia(b, b).dialoguer, "bloque samedi 10h")).cartes).toEqual([expect.objectContaining({ type: "bloquer", inscrits: 3 })]);
  });
});

describe("les droits et les liens", () => {
  it("l'accueil ne prépare pas de fiche et ne lit pas l'argent, même si l'IA essaie", async () => {
    const i = ia(fiche(), outil("lire_encaissements", { mois: "2026-12" }), outil("montrer_lien", { reservation_numero: null, ecran: "paiements" }));
    const r = await poser(i.dialoguer, undefined, { role: "accueil", nom: "Léa" });
    expect(r).toMatchObject({ cartes: [], liens: [] });
    expect(i.recus).toEqual([{ erreur: expect.any(String) }, { erreur: expect.any(String) }, { erreur: expect.any(String) }]);
    expect(base.lireReleve).not.toHaveBeenCalled();
  });

  it("pas de lien vers les paiements pour une cave qui n'encaisse pas en ligne", async () => {
    const i = ia(outil("montrer_lien", { reservation_numero: null, ecran: "paiements" }));
    expect((await poser(i.dialoguer, "où sont mes paiements ?")).liens).toEqual([]);
    expect(i.recus[0]).toEqual({ erreur: expect.stringContaining("n'encaisse pas en ligne") });
  });

  it("le lien vers une réservation vient d'EnCave, jamais de l'IA", async () => {
    base.reservationsEntre.mockResolvedValueOnce([{ id: "r1", nom: "Müller" }]).mockResolvedValueOnce([]);
    const i = ia(outil("montrer_lien", { reservation_numero: 1003, ecran: null }), outil("montrer_lien", { reservation_numero: 9, ecran: null }));
    expect((await poser(i.dialoguer, "annule Müller")).liens).toEqual([{ href: "/cave/trois-murets/reservations/r1", libelle: "Ouvrir la réservation de Müller" }]);
    expect(i.recus[1]).toHaveProperty("erreur");
  });
});

describe("les fiches dans la conversation", () => {
  const carte: CarteInscrire = { type: "inscrire", offreId: "o", offre: "Dégustation", date: "2026-12-12", jour: "Samedi 12 décembre", heure: "10:00", adultes: 6, enfants: 0, nom: "Müller", contact: "", langue: "fr", restantes: 12, peutForcer: false, remarques: "", corrige: null };
  const tour: Tour = { de: "assistant", texte: "La fiche est prête.", cartes: [carte], liens: [], etats: {} };

  const etats = (ts: Tour[]) => ts.map((t) => t.de === "assistant" && t.etats);

  it("une correction remplace la fiche dont elle donne le numéro, et elle seule", () => {
    const rey: Tour = { ...tour, cartes: [{ ...carte, nom: "Rey" }] };
    const a15: Tour = { ...tour, cartes: [{ ...carte, heure: "15:00" }] };
    // « Celle de 10 h à 11 h », avec deux fiches Müller le même jour.
    expect(etats(remplacerFiches([tour, a15], [{ ...carte, heure: "11:00", corrige: 1 }]))).toEqual([{ 0: { etat: "remplacee" } }, {}]);
    // « Les deux à 16 h » : deux corrections dans une réponse.
    expect(etats(remplacerFiches([tour, rey], [{ ...carte, heure: "16:00", corrige: 1 }, { ...carte, nom: "Rey", heure: "16:00", corrige: 2 }]))).toEqual([{ 0: { etat: "remplacee" } }, { 0: { etat: "remplacee" } }]);
  });

  it("une deuxième réservation au même nom n'efface pas la première ; une fiche identique ne reste pas en double ; une fiche inscrite ne bouge pas", () => {
    expect(remplacerFiches([tour], [{ ...carte, date: "2026-12-13" }])).toEqual([tour]);
    expect(etats(remplacerFiches([tour], [carte]))).toEqual([{ 0: { etat: "remplacee" } }]);
    const faite: Tour = { ...tour, etats: { 0: { etat: "faite", texte: "Inscrite." } } };
    expect(remplacerFiches([faite], [{ ...carte, corrige: 1 }])).toEqual([faite]);
  });

  it("deux corrections dans une réponse donnent deux fiches, chacune avec son numéro", async () => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ heure: "15:00" })] });
    const historique = enHistorique([{ de: "moi", texte: "Bovier et Zufferey à 10 h" }, { ...tour, cartes: [{ ...carte, nom: "Bovier" }, { ...carte, nom: "Zufferey" }] }]);
    const r = await poser(ia(fiche({ nom: "Bovier", heure: "15:00", corrige_fiche: 1 }), fiche({ nom: "Zufferey", heure: "15:00", corrige_fiche: 2 })).dialoguer, "les deux à 15 h", claire, historique);
    expect(r.cartes).toEqual([expect.objectContaining({ nom: "Bovier", corrige: 1 }), expect.objectContaining({ nom: "Zufferey", corrige: 2 })]);
  });

  it("deux Müller vers la même heure restent deux ; une correction vers l'heure d'un homonyme ne touche que sa fiche", async () => {
    const a15: Tour = { ...tour, cartes: [{ ...carte, adultes: 4, heure: "15:00" }] };
    const historique = enHistorique([{ de: "moi", texte: "Müller à 10 h et Müller à 15 h" }, tour, a15]);
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ heure: "16:00" })] });
    const vers16 = (m: object) => fiche({ nom: "Müller", heure: "16:00", ...m });
    expect((await poser(ia(vers16({ adultes: 2, corrige_fiche: 1 }), vers16({ adultes: 4, corrige_fiche: 2 })).dialoguer, "les deux à 16 h", claire, historique)).cartes).toHaveLength(2);
    // L'IA se reprend sur la même fiche : une seule reste.
    expect((await poser(ia(vers16({ corrige_fiche: 1 }), vers16({ adultes: 3, corrige_fiche: 1 })).dialoguer, "à 16 h", claire, historique)).cartes).toEqual([expect.objectContaining({ adultes: 3 })]);
    expect(etats(remplacerFiches([tour, a15], [{ ...carte, heure: "15:00", corrige: 1 }]))).toEqual([{ 0: { etat: "remplacee" } }, {}]);
  });

  it("« bloque samedi 10 h », puis « non, à 11 h » : l'ancienne fiche de blocage perd son bouton", async () => {
    const blocage = { type: "bloquer" as const, offreId: "o-deg", offre: "Dégustation", date: "2026-12-12", jour: "Samedi 12 décembre", heure: "10:00", inscrits: 0, corrige: null };
    const avant: Tour = { ...tour, cartes: [blocage] };
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ heure: "11:00" })] });
    const r = await poser(ia(outil("preparer_blocage", { offre_id: "o-deg", date: "2026-12-12", jour: "samedi", heure: "11:00", corrige_fiche: 1 })).dialoguer, "non, à 11 h", claire, enHistorique([avant]));
    expect(r.cartes).toEqual([expect.objectContaining({ heure: "11:00", corrige: 1 })]);
    expect(etats(remplacerFiches([avant], r.cartes))).toEqual([{ 0: { etat: "remplacee" } }]);
  });

  it("un blocage ne remplace jamais une inscription, ni l'inverse", async () => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau()] });
    const historique = enHistorique([{ de: "moi", texte: "Müller à 10 h" }, tour]);
    const blocage = (corrige_fiche: number | null) => outil("preparer_blocage", { offre_id: "o-deg", date: "2026-12-12", jour: "samedi", heure: "10:00", corrige_fiche });
    const i = ia(fiche({ nom: "Müller", adultes: 8, corrige_fiche: 1 }), blocage(1), blocage(null));
    const r = await poser(i.dialoguer, "8 personnes, et bloque ce créneau", claire, historique);
    expect(i.recus[1]).toEqual({ erreur: expect.stringContaining("une inscription") });
    expect(r.cartes.map((c) => [c.type, c.corrige])).toEqual([["inscrire", 1], ["bloquer", null]]);
    expect(remplacerFiches([tour], [r.cartes[1]])).toEqual([tour]);
  });

  it("l'IA se reprend et donne le numéro après coup : une seule fiche, qui garde son numéro", async () => {
    base.placesEntre.mockResolvedValue({ fermes: [], creneaux: [creneau({ heure: "16:00" })] });
    const historique = enHistorique([{ de: "moi", texte: "Müller à 10 h" }, tour]);
    const vers16 = (corrige_fiche: number | null) => fiche({ nom: "Müller", heure: "16:00", corrige_fiche });
    for (const ordre of [[null, 1], [1, null], [1, null, 1]])
      expect((await poser(ia(...ordre.map(vers16)).dialoguer, "à 16 h", claire, historique)).cartes).toEqual([expect.objectContaining({ corrige: 1 })]);
  });

  it("un message vocal pas encore transcrit ne part pas à l'IA", () => {
    expect(enHistorique([{ de: "moi", texte: "Message vocal…", voix: true, provisoire: true }])).toEqual([]);
  });

  it("un numéro écrit à la suisse se cherche comme il est en base", async () => {
    base.listerVisiteurs.mockResolvedValue([]);
    await poser(ia(outil("chercher_visiteur", { recherche: "079 123 45 67" }), outil("chercher_visiteur", { recherche: "Rey" })).dialoguer);
    expect(base.listerVisiteurs.mock.calls.map((c) => c[1])).toEqual(["+41791234567", "Rey"]);
  });

  it("assistant coupé : les messages des visiteurs ne partent pas à l'IA", async () => {
    base.listerDemandes.mockClear();
    const i = ia(outil("lire_demandes", {}));
    await repondre({ ...(cave as object), assistantActif: false } as never, claire, [], "Qu'est-ce que je dois traiter ?", { maintenant, dialoguer: i.dialoguer });
    expect(i.recus[0]).toEqual({ erreur: expect.stringContaining("coupé") });
    expect(base.listerDemandes).not.toHaveBeenCalled();
  });

  it("après une coupure, l'IA sait qu'il faut vérifier avant de recommencer", () => {
    expect(enHistorique([{ ...tour, etats: { 0: { etat: "inconnue", texte: "La connexion a coupé." } } }])[1].texte).toContain("cherche la réservation");
    // Le contact reste connu quand la cave corrige la fiche.
    expect(enHistorique([{ ...tour, cartes: [{ ...carte, contact: "rey@example.com" }] }])[1].texte).toContain("rey@example.com");
  });

  it("un contact que personne n'a donné, ou une offre inconnue, revient à l'IA comme une erreur", async () => {
    const i = ia(fiche({ contact: "autre@example.com" }), outil("chercher_places", { du: "2026-12-12", au: "2026-12-12", offre_id: "Dégustation" }));
    expect((await poser(i.dialoguer)).cartes).toEqual([]);
    expect(i.recus).toEqual([{ erreur: expect.stringContaining("contact") }, { erreur: expect.stringContaining("identifiant"), offres: [{ id: "o-deg", titre: "Dégustation" }] }]);
  });

  it("une fiche déjà validée ne se corrige pas : l'IA est renvoyée vers la réservation", async () => {
    const historique = enHistorique([{ de: "moi", texte: "Müller à 10 h" }, { ...tour, etats: { 0: { etat: "faite", texte: "Inscrite." } } }]);
    const i = ia(fiche({ nom: "Müller", corrige_fiche: 1 }));
    expect((await poser(i.dialoguer, "en fait Müller, c'est à 16 h", claire, historique)).cartes).toEqual([]);
    expect(i.recus[0]).toEqual({ erreur: expect.stringContaining("cherche la réservation") });
  });

  it("l'IA sait ce qu'est devenue la fiche, et ne relit pas les pannes", () => {
    const h = enHistorique([{ de: "moi", texte: "a" }, { ...tour, etats: { 0: { etat: "faite", texte: "Inscrite." } } }, { de: "assistant", texte: "panne", cartes: [], liens: [], etats: {}, erreur: true }]);
    expect(h.map((x) => x.de)).toEqual(["moi", "assistant", "note"]);
    expect(h[2].texte).toMatch(/fiche n° 1.*Müller.*2026-12-12.*validée/);
  });
});
