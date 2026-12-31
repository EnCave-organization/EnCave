// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import { avecCave, definirAuteur, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { changerHeureParVisiteur } from "./lien-personnel";
import { caves, journal, messagesVisiteur, offreDates, offreOptions, offres, paiements, reservations } from "./schema";
import { creerOffre, lireOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterDateOffre, ajouterFermeture, ajouterHoraires, bloquerCreneau, chargerCalendrier, contexteDe, deplacerDateOffre, retirerDateOffre, SaisieCalendrierRefusee } from "./calendrier";
import {
  accepterDevis,
  annulerReservation,
  chargerListe,
  chiffrerDemande,
  confirmerDemande,
  creerReservation,
  deplacerReservation,
  doublonsPossibles,
  listerVisiteurs,
  lireReservation,
  lireVisiteur,
  marquerPresence,
  modifierReservation,
  modifierVisiteur,
  PremierEnvoiArrive,
  SaisieReservationRefusee,
  visiteurParContact,
  type NouvelleReservation,
} from "./reservations";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { creneauxDuJour } from "@/domaine/calendrier/regles";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
let degustation: string;
let devis: string;
let evenement: string;
let offreB: string;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const MARDI = "2026-12-08";

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offre(cave: Cave, m: Record<string, unknown> = {}) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "12", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "24", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "",
    options: [{ nom: "Planchette", prix: "18" }], ...m,
  });
  const id = await creerOffre(cave, s, b);
  expect(await publierOffre(cave, id, ["de"], b)).toEqual({ ok: true });
  return id;
}

const saisie = (m: Partial<NouvelleReservation> = {}): NouvelleReservation => ({
  offreId: degustation, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Anna Müller",
  contact: "", langue: "de", canal: "telephone", remarques: "", options: [], forcer: false, ...m,
});

async function refus(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof SaisieReservationRefusee || e instanceof SaisieCalendrierRefusee) return e.message;
    throw e;
  }
  throw new Error("accepté à tort");
}

async function creneau(cave: Cave, offreId: string, date: string, heure: string) {
  const { offres, dispo } = await chargerCalendrier(cave.id, b);
  const o = offres.find((x) => x.id === offreId)!;
  return creneauxDuJour(o, date, offres, dispo, contexteDe(cave, MAINTENANT)).find((c) => c.heure === heure)!;
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("res-a");
  caveB = await nouvelleCave("res-b");
  degustation = await offre(caveA);
  await ajouterHoraires(caveA.id, degustation, [2, 3, 4, 5, 6], "10:00", b);
  await ajouterHoraires(caveA.id, degustation, [2, 3, 4, 5, 6], "15:00", b);
  devis = await offre(caveA, { type: "groupe", titre: "Sortie d'entreprise", modePrix: "sur_devis", prix: "", prixEnfant: "", personnesMax: "40", duree: "" });
  evenement = await offre(caveA, { type: "evenement", titre: "Raclette", personnesMax: "40" });
  await ajouterDateOffre(caveA.id, evenement, "2026-12-18", "19:00", MAINTENANT, b);
  offreB = await offre(caveB);
  await ajouterHoraires(caveB.id, offreB, [2], "10:00", b);
});
afterAll(async () => fermer());

it.each(["agenda", "visiteur"])("un déplacement par %s garde le prix accepté malgré la hausse", async canal => {
  const cave = await nouvelleCave("prix-" + canal);
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  await ajouterHoraires(cave.id, offreId, [2], "15:00", b);
  const { id } = await creerReservation(cave, saisie({ offreId }), MAINTENANT, b);
  await avecCave(cave.id, tx => tx.update(offres).set({ prixCentimes: 4000 }).where(eq(offres.id, offreId)), b);
  if (canal === "agenda") await deplacerReservation(cave, id, MARDI, "15:00", MAINTENANT, b);
  else await changerHeureParVisiteur(cave, (await lireReservation(cave.id, id, b))!.jeton, "15:00", MAINTENANT, b);
  expect(await lireReservation(cave.id, id, b)).toMatchObject({ heure: "15:00", montantCentimes: 5000 });
});

it("une offre passée sur devis ne peut pas effacer un prix confirmé en modifiant le groupe", async () => {
  const cave = await nouvelleCave("prix-devis");
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const { id } = await creerReservation(cave, saisie({ offreId }), MAINTENANT, b);
  await avecCave(cave.id, async tx => {
    await tx.insert(paiements).values({ caveId: cave.id, reservationId: id, sens: "encaissement", etat: "reussi",
      montantCentimes: 5000, fournisseur: "simulation", regleLe: MAINTENANT });
    await tx.update(offres).set({ modePrix: "sur_devis", prixCentimes: null, prixEnfantCentimes: null }).where(eq(offres.id, offreId));
  }, b);
  const changement = { date: MARDI, heure: "10:00", adultes: 1, enfants: 0, remarques: "", forcer: false, montantAffiche: null };
  expect(await refus(modifierReservation(cave, id, changement, MAINTENANT, b))).toMatch(/sur devis/);
  expect(await lireReservation(cave.id, id, b)).toMatchObject({ adultes: 2, montantCentimes: 5000, paiements: [{ montantCentimes: 5000 }] });
});

describe("E3.1 et E3.2 — saisie et places", () => {
  it("une saisie confirmée prend ses places et prépare la confirmation", async () => {
    const { id, numero } = await creerReservation(caveA, saisie({ adultes: 2, enfants: 1, contact: "anna@exemple.ch", options: [{ optionId: (await lireOffre(caveA.id, degustation, b))!.options[0].id!, quantite: 1 }] }), MAINTENANT, b);
    expect(numero).toBeGreaterThanOrEqual(1001);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ statut: "confirmee", montantCentimes: 6800, forcee: false, langue: "de" });
    expect(r.visiteur).toMatchObject({ nom: "Anna Müller", email: "anna@exemple.ch" });
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation"]);
    expect(r.historique[0].libelle).toBe("Réservation créée");
    expect((await creneau(caveA, degustation, MARDI, "10:00")).prises).toBe(3);
  });

  it("refuse un dépassement, sauf forcé", async () => {
    // 3 déjà pris : il reste 9.
    expect(await refus(creerReservation(caveA, saisie({ adultes: 10 }), MAINTENANT, b))).toBe("Il reste 9 places à cette heure, pas 10.");
    const { id } = await creerReservation(caveA, saisie({ adultes: 10, forcer: true, nom: "Grand groupe" }), MAINTENANT, b);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r.forcee).toBe(true);
    expect(r.historique[0].libelle).toBe("Réservation créée (inscrite quand même)");
    expect((await creneau(caveA, degustation, MARDI, "10:00")).etat).toBe("complet");
  });

  it("deux saisies en même temps sur le dernier créneau : une seule passe", async () => {
    const date = "2026-12-09";
    const resultats = await Promise.allSettled([
      creerReservation(caveA, saisie({ date, adultes: 8, nom: "Un" }), MAINTENANT, b),
      creerReservation(caveA, saisie({ date, adultes: 8, nom: "Deux" }), MAINTENANT, b),
    ]);
    expect(resultats.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect((await creneau(caveA, degustation, date, "10:00")).prises).toBe(8);
  });

  it("bloqué : refus sauf forcer ; heure inexistante ou passé : toujours refusé", async () => {
    await bloquerCreneau(caveA.id, degustation, "2026-12-10", "10:00", "Livraison", MAINTENANT, b);
    expect(await refus(creerReservation(caveA, saisie({ date: "2026-12-10" }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.bloque);
    await creerReservation(caveA, saisie({ date: "2026-12-10", forcer: true }), MAINTENANT, b);
    expect(await refus(creerReservation(caveA, saisie({ heure: "11:00", forcer: true }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.heure);
    expect(await refus(creerReservation(caveA, saisie({ date: "2026-11-28", forcer: true }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.passe);
  });

  it("le délai minimum de l'offre ne vaut pas pour la cave", async () => {
    // Délai de 24 h ; le créneau est dans une heure.
    await creerReservation(caveA, saisie({ date: "2026-12-01", heure: "10:00", nom: "Au téléphone" }), MAINTENANT, b);
  });

  it("saisie incomplète refusée", async () => {
    expect(await refus(creerReservation(caveA, saisie({ nom: " " }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.nom);
    expect(await refus(creerReservation(caveA, saisie({ adultes: 0 }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.adultes);
  });

  it("visiteur retrouvé par son e-mail ou son téléphone, jamais par le nom seul", async () => {
    await creerReservation(caveA, saisie({ date: "2026-12-11", nom: "Anna M.", contact: "ANNA@exemple.ch" }), MAINTENANT, b);
    await creerReservation(caveA, saisie({ date: "2026-12-11", nom: "Peter Muster", contact: "079 111 22 33" }), MAINTENANT, b);
    await creerReservation(caveA, saisie({ date: "2026-12-11", nom: "Peter Muster", contact: "+41 79 111 22 33" }), MAINTENANT, b);
    await creerReservation(caveA, saisie({ date: "2026-12-11", nom: "Sans contact" }), MAINTENANT, b);
    await creerReservation(caveA, saisie({ date: "2026-12-11", nom: "Sans contact" }), MAINTENANT, b);
    const v = await listerVisiteurs(caveA.id, "", b);
    expect(v.filter((x) => x.email === "anna@exemple.ch")).toHaveLength(1);
    expect(v.filter((x) => x.telephone === "+41791112233")).toHaveLength(1);
    expect(v.filter((x) => x.nom === "Sans contact")).toHaveLength(2);
  });

  it("sans e-mail ni téléphone : aucun message préparé", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-12", nom: "De passage" }), MAINTENANT, b);
    expect((await lireReservation(caveA.id, id, b))!.messages).toEqual([]);
  });
});

it("D-152 — inscrite par l'assistant : noté à la création, sur devis aussi ; une saisie au bureau ne l'est pas", async () => {
  const marque = async (m: Partial<NouvelleReservation>) => {
    const { id } = await creerReservation(caveA, saisie({ date: "2027-01-20", adultes: 1, ...m }), MAINTENANT, b);
    const [l] = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b);
    return [l.action, (l.details as { marque?: string }).marque];
  };
  expect(await marque({ marque: "assistant" })).toEqual(["creee", "assistant"]);
  expect(await marque({ marque: "assistant", offreId: devis, adultes: 20 })).toEqual(["demande_creee", "assistant"]);
  expect(await marque({})).toEqual(["creee", undefined]);
});

describe("E3.8 — demande sur devis", () => {
  it("à chiffrer, puis prix envoyé, puis accepté", async () => {
    const { id } = await creerReservation(caveA, saisie({ offreId: devis, date: "2026-12-17", heure: "16:00", adultes: 14, nom: "Fiduciaire Morand", contact: "morand@exemple.ch", langue: "fr", canal: "email" }), MAINTENANT, b);
    let r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ statut: "demandee", devis: "a_chiffrer", montantCentimes: null });
    expect(r.tenueJusquAu?.toISOString()).toBe(new Date(MAINTENANT.getTime() + 48 * 3_600_000).toISOString());
    expect(r.messages).toEqual([]);
    // La demande apparaît dans l'agenda à son heure et tient ses places.
    expect((await creneau(caveA, devis, "2026-12-17", "16:00")).prises).toBe(14);
    expect(await refus(chiffrerDemande(caveA.id, id, 0, b))).toBe(MESSAGES_RESERVATION.prix);
    const { modifieeLe } = (await lireReservation(caveA.id, id, b))!;
    const version = modifieeLe.toISOString();
    await chiffrerDemande(caveA.id, id, 5800, b, version);
    // La réponse s'est perdue, la cave réessaie (D-198) : même prix, un seul message. Un autre prix est refusé.
    await chiffrerDemande(caveA.id, id, 5800, b, version);
    expect(await refus(chiffrerDemande(caveA.id, id, 6000, b, version))).toBe(MESSAGES_RESERVATION.perimee);
    r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ devis: "envoye", montantCentimes: 81200, prixDevisCentimes: 5800, statut: "demandee" });
    await accepterDevis(caveA.id, id, b);
    r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ statut: "confirmee", devis: "accepte" });
    expect(r.messages.map((m) => m.type)).toEqual(["devis", "confirmation"]);
    expect(r.historique.map((h) => h.libelle)).toEqual(["Demande reçue, à chiffrer", "Prix envoyé : 58 CHF par personne", "Prix accepté, réservation confirmée"]);
  });
});

describe("E3.3, E3.6, E3.7 — statuts, modifier, annuler", () => {
  it("annuler : motif obligatoire, places libérées, visiteur prévenu", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-15", heure: "15:00", adultes: 4, contact: "ann@exemple.ch" }), MAINTENANT, b);
    expect(await refus(annulerReservation(caveA.id, id, "", "", b, MAINTENANT))).toBe(MESSAGES_RESERVATION.motif);
    await annulerReservation(caveA.id, id, "Météo", "Désolés pour la grêle.", b, MAINTENANT);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ statut: "annulee_cave", motifAnnulation: "Météo" });
    expect(r.messages.map((m) => [m.type, m.details])).toContainEqual(["annulation", { mot: "Désolés pour la grêle.", motif: "Météo" }]);
    expect((await creneau(caveA, degustation, "2026-12-15", "15:00")).prises).toBe(0);
    expect(await refus(annulerReservation(caveA.id, id, "Météo", "", b, MAINTENANT))).toBe(MESSAGES_RESERVATION.action);
  });

  it("« Doublon ou erreur de saisie » : annulée, notée, et aucun message au visiteur (D-068)", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-15", contact: "doublon@exemple.ch" }), MAINTENANT, b);
    await annulerReservation(caveA.id, id, "Doublon ou erreur de saisie", "un mot ignoré", b, MAINTENANT);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ statut: "annulee_cave", motifAnnulation: "Doublon ou erreur de saisie" });
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation"]);
  });

  it("« À la demande du visiteur » : annulée par le visiteur", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-15" }), MAINTENANT, b);
    await annulerReservation(caveA.id, id, "À la demande du visiteur", "", b, MAINTENANT);
    expect((await lireReservation(caveA.id, id, b))!.statut).toBe("annulee_visiteur");
  });

  it("modifier dit s'il faut prévenir le visiteur : rien de changé, une remarque, une autre heure", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-16", adultes: 2, remarques: "", contact: "suite@exemple.ch" }), MAINTENANT, b);
    const pareil = { date: "2026-12-16", heure: "10:00", adultes: 2, enfants: 0, remarques: "", forcer: false, heureLibre: true };
    expect(await modifierReservation(caveA, id, pareil, MAINTENANT, b)).toBe("inchangee");
    expect(await modifierReservation(caveA, id, { ...pareil, remarques: "Terrasse" }, MAINTENANT, b)).toBe("modifiee");
    expect(await modifierReservation(caveA, id, { ...pareil, heure: "11:00" }, MAINTENANT, b)).toBe("a_prevenir");
    await annulerReservation(caveA.id, id, "autre", "", b, MAINTENANT);
  });

  it("modifier : contrôle des places sans compter la réservation elle-même", async () => {
    const autre = await creerReservation(caveA, saisie({ date: "2026-12-16", adultes: 6, nom: "Autre" }), MAINTENANT, b);
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-16", adultes: 4, contact: "mod@exemple.ch" }), MAINTENANT, b);
    // 10 prises sur 12 : passer de 4 à 6 = 12, possible ; à 7, non.
    expect(await modifierReservation(caveA, id, { date: "2026-12-16", heure: "10:00", adultes: 6, enfants: 0, remarques: "Anniversaire", forcer: false }, MAINTENANT, b)).toBe("a_prevenir");
    expect(await refus(modifierReservation(caveA, id, { date: "2026-12-16", heure: "10:00", adultes: 7, enfants: 0, remarques: "", forcer: false }, MAINTENANT, b))).toBe("Il reste 6 places à cette heure, pas 7.");
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r).toMatchObject({ adultes: 6, remarques: "Anniversaire", montantCentimes: 15000 });
    expect(r.historique.at(-1)!.libelle).toBe("Passée de 4 à 6 personnes, remarque modifiée");
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation", "modification"]);
    expect(autre.id).toBeTruthy();
  });

  it("déplacer (glisser dans l'agenda) : nouvelle heure, visiteur prévenu", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-17", heure: "10:00", contact: "dep@exemple.ch" }), MAINTENANT, b);
    await deplacerReservation(caveA, id, "2026-12-18", "15:00", MAINTENANT, b);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect([r.date, r.heure]).toEqual(["2026-12-18", "15:00"]);
    expect(r.historique.at(-1)!.libelle).toBe("Déplacée au vendredi 18 décembre, 15:00");
    expect(r.messages.at(-1)!.type).toBe("modification");
    // E3 — Glisser vers une heure hors de la grille est permis (heure libre).
    await deplacerReservation(caveA, id, "2026-12-18", "12:00", MAINTENANT, b);
    expect((await lireReservation(caveA.id, id, b))!.heure).toBe("12:00");
  });

  it("déplacer vers un autre jour une réservation d'un créneau presque plein : elle ne compte pas contre elle-même (retour 5.7)", async () => {
    // Samedi 9.1.2027, 15:00 : 11 places sur 12 prises, dont Hans (3). Il va au mercredi, où il y a toute la place.
    const samedi = "2027-01-09";
    const { id } = await creerReservation(caveA, saisie({ date: samedi, heure: "15:00", adultes: 3, nom: "Hans Zimmermann", contact: "hans57@exemple.ch" }), MAINTENANT, b);
    for (const [nom, n] of [["Lucie", 2], ["Camille", 2], ["Petra", 4]] as const) await creerReservation(caveA, saisie({ date: samedi, heure: "15:00", adultes: n, nom }), MAINTENANT, b);
    expect((await creneau(caveA, degustation, samedi, "15:00")).restantes).toBe(1);
    await deplacerReservation(caveA, id, "2027-01-06", "15:00", MAINTENANT, b);
    expect([(await lireReservation(caveA.id, id, b))!.date, (await creneau(caveA, degustation, samedi, "15:00")).prises]).toEqual(["2027-01-06", 8]);
    // Le même jour, une autre heure : la réservation ne compte pas non plus contre elle-même.
    await deplacerReservation(caveA, id, "2027-01-09", "10:00", MAINTENANT, b);
    expect((await creneau(caveA, degustation, samedi, "10:00")).prises).toBe(3);
    // Et le refus dit le vrai nombre de places quand il manque de la place.
    await creerReservation(caveA, saisie({ date: samedi, heure: "15:00", adultes: 3, nom: "Remplissage" }), MAINTENANT, b);
    expect(await refus(deplacerReservation(caveA, id, samedi, "15:00", MAINTENANT, b))).toBe("Il reste 1 place à cette heure, pas 3.");
  });

  it("venue le jour même ; pas avant", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-01", heure: "15:00" }), MAINTENANT, b);
    await marquerPresence(caveA.id, id, "venue", "2026-12-01", b);
    expect((await lireReservation(caveA.id, id, b))!.statut).toBe("venue");
    await marquerPresence(caveA.id, id, "absente", "2026-12-01", b);
    const futur = await creerReservation(caveA, saisie({ date: "2026-12-19" }), MAINTENANT, b);
    expect(await refus(marquerPresence(caveA.id, futur.id, "venue", "2026-12-01", b))).toBe(MESSAGES_RESERVATION.action);
  });

  it("confirmer une demande", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-19", heure: "15:00", contact: "dem@exemple.ch" }), MAINTENANT, b);
    await avecCave(caveA.id, (tx) => tx.update(reservations).set({ statut: "demandee" }).where(eq(reservations.id, id)), b);
    await confirmerDemande(caveA.id, id, b);
    const r = (await lireReservation(caveA.id, id, b))!;
    expect(r.statut).toBe("confirmee");
    expect(r.historique.at(-1)!.libelle).toBe("Demande validée");
  });
});

describe("E2 + E3 — une date d'événement réservée", () => {
  it("glisser la date emmène ses réservations et prévient les visiteurs ; la retirer est refusé", async () => {
    await creerReservation(caveA, saisie({ offreId: evenement, date: "2026-12-18", heure: "19:00", adultes: 4, contact: "r1@exemple.ch" }), MAINTENANT, b);
    await creerReservation(caveA, saisie({ offreId: evenement, date: "2026-12-18", heure: "19:00", adultes: 2, contact: "r2@exemple.ch" }), MAINTENANT, b);
    // Paiement en ligne abandonné : les deux suivent la date, mais seul celui dont la page de paiement est encore ouverte est prévenu.
    const aPayer = async (contact: string, minutes: number) => {
      const { id } = await creerReservation(caveA, saisie({ offreId: evenement, date: "2026-12-18", heure: "19:00", adultes: 1, contact }), MAINTENANT, b);
      await avecCave(caveA.id, (tx) => tx.update(reservations).set({ statut: "a_payer", tenueJusquAu: new Date(Date.now() - minutes * 60_000) }).where(eq(reservations.id, id)), b);
      return id;
    };
    const ouverte = await aPayer("r3@exemple.ch", 2);
    const fermee = await aPayer("r4@exemple.ch", 60);
    const [d] = await avecCave(caveA.id, (tx) => tx.select().from(offreDates).where(eq(offreDates.offreId, evenement)), b);
    expect(await refus(retirerDateOffre(caveA.id, evenement, d.id, b))).toMatch(/Des visiteurs ont réservé/);
    await deplacerDateOffre(caveA.id, evenement, d.id, "2026-12-19", MAINTENANT, b);
    expect((await creneau(caveA, evenement, "2026-12-19", "19:00")).prises).toBe(6);
    const messages = await avecCave(caveA.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.type, "modification")), b);
    const prevenus = messages.filter((m) => (m.details as { vers?: string }).vers === "2026-12-19").map((m) => m.reservationId);
    expect(prevenus).toHaveLength(3);
    expect(prevenus).toContain(ouverte);
    expect(prevenus).not.toContain(fermee);
    for (const id of [ouverte, fermee]) expect((await lireReservation(caveA.id, id, b))!.date).toBe("2026-12-19");
  });

  it("retirer une date : un paiement abandonné ne la retient plus une fois la page de paiement refermée", async () => {
    await ajouterDateOffre(caveA.id, evenement, "2026-12-20", "19:00", MAINTENANT, b);
    const [d] = await avecCave(caveA.id, (tx) => tx.select().from(offreDates).where(and(eq(offreDates.offreId, evenement), eq(offreDates.date, "2026-12-20"))), b);
    const { id } = await creerReservation(caveA, saisie({ offreId: evenement, date: "2026-12-20", heure: "19:00", adultes: 1, contact: "r5@exemple.ch" }), MAINTENANT, b);
    const tenue = (minutes: number) => avecCave(caveA.id, (tx) => tx.update(reservations).set({ statut: "a_payer", tenueJusquAu: new Date(Date.now() - minutes * 60_000) }).where(eq(reservations.id, id)), b);
    await tenue(2);
    expect(await refus(retirerDateOffre(caveA.id, evenement, d.id, b))).toMatch(/Des visiteurs ont réservé/);
    await tenue(60);
    await retirerDateOffre(caveA.id, evenement, d.id, b);
    expect(await avecCave(caveA.id, (tx) => tx.select().from(offreDates).where(eq(offreDates.id, d.id)), b)).toEqual([]);
  });
});

// La liste de l'écran « Réservations » : seules les lignes comptent ici.
const lister = async (caveId: string, f: Parameters<typeof chargerListe>[1], maintenant: Date, base: Base) =>
  (await chargerListe(caveId, f, maintenant, "2026-12-01", base)).lignes;

describe("E3.9 — liste et recherche", () => {
  it("par nom, e-mail, téléphone, numéro, remarque ; par offre et par date", async () => {
    const { numero } = await creerReservation(caveA, saisie({ date: "2026-12-22", nom: "Lukas Zürcher", contact: "lukas@exemple.ch", remarques: "Poussette" }), MAINTENANT, b);
    const q = (texte: string) => lister(caveA.id, { filtre: "toutes", q: texte }, MAINTENANT, b);
    for (const t of ["zürcher", "lukas@", "poussette", String(numero)]) expect((await q(t)).map((r) => r.numero)).toContain(numero);
    // Sans les accents, comme on tape au téléphone (campagne métier du 3.12.2026).
    for (const t of ["zurcher", "ZURCHER", "Zürcher"]) expect((await q(t)).map((r) => r.numero)).toContain(numero);
    expect((await listerVisiteurs(caveA.id, "zurcher", b)).map((v) => v.nom)).toContain("Lukas Zürcher");
    expect((await q("079 111 22 33")).length).toBeGreaterThan(0);
    expect((await lister(caveA.id, { filtre: "toutes", date: "2026-12-22" }, MAINTENANT, b)).every((r) => r.date === "2026-12-22")).toBe(true);
    expect((await lister(caveA.id, { filtre: "toutes", offreId: devis }, MAINTENANT, b)).every((r) => r.offreId === devis)).toBe(true);
    expect((await lister(caveA.id, { filtre: "annulees" }, MAINTENANT, b)).every((r) => r.statut.startsWith("annulee"))).toBe(true);
  });

  it("fiche visiteur : historique ; coordonnées modifiables", async () => {
    const [v] = await listerVisiteurs(caveA.id, "lukas", b);
    await modifierVisiteur(caveA.id, v.id, { nom: "Lukas Zürcher", email: "lukas@exemple.ch", telephone: "079 555 66 77", langue: "en" }, b);
    const fiche = (await lireVisiteur(caveA.id, v.id, b))!;
    expect(fiche).toMatchObject({ telephone: "+41795556677", langue: "en" });
    expect(fiche.reservations).toHaveLength(1);
  });
});

describe("E3.1 et E3.5 — e-mail contrôlé", () => {
  const JOUR = "2027-03-02";
  const reserver = (contact: string, m: Partial<NouvelleReservation> = {}) => creerReservation(caveA, saisie({ date: JOUR, adultes: 1, nom: "Luc Contrôle", contact, ...m }), MAINTENANT, b);
  const fiche = async (id: string) => (await lireReservation(caveA.id, id, b))!.visiteur;
  const visiteursDe = async (contact: string) => (await listerVisiteurs(caveA.id, contact, b)).length;

  it("une adresse incomplète est refusée, sans visiteur ni réservation créés", async () => {
    for (const [contact, message] of [["faux.controle@gmial", "emailIncomplet"], ["079 000", "telephoneIncomplet"], ["a@example.com b@example.com", "deuxEmails"]] as const) {
      expect(await refus(reserver(contact, { nom: "Refusé Contrôle" }))).toBe(MESSAGES_RESERVATION[message]);
    }
    expect(await visiteursDe("Refusé Contrôle")).toBe(0);
    expect(await lister(caveA.id, { filtre: "toutes", q: "Refusé Contrôle" }, MAINTENANT, b)).toEqual([]);
  });

  it("« 079 000 00 13 et luc@example.com » donne les deux, et chacun retrouve la même personne", async () => {
    const { id } = await reserver("079 000 00 13 et luc@example.com");
    const v = await fiche(id);
    expect(v).toMatchObject({ email: "luc@example.com", telephone: "+41790000013" });
    for (const contact of ["luc@example.com", "079 000 00 13", "autre.luc@example.com 079 000 00 13"]) expect((await visiteurParContact(caveA.id, contact, b))!.id).toBe(v.id);
    expect(await visiteurParContact(caveB.id, "079 000 00 13 et luc@example.com", b)).toBeNull();
  });

  it("visiteur connu : ce qui manque est complété et noté, jamais remplacé", async () => {
    const v = await fiche((await reserver("079 000 00 14")).id);
    expect(v.email).toBeNull();
    const seconde = await reserver("079 000 00 14 zoe@example.com", { heure: "15:00" });
    expect(await fiche(seconde.id)).toMatchObject({ id: v.id, email: "zoe@example.com", telephone: "+41790000014" });
    // La confirmation part à l'adresse qui vient d'être donnée.
    expect((await lireReservation(caveA.id, seconde.id, b))!.messages).toHaveLength(1);
    const notes = await avecCave(caveA.id, (tx) => tx.select({ action: journal.action }).from(journal).where(eq(journal.objetId, v.id)), b);
    expect(notes.map((n) => n.action)).toEqual(["cree", "modifie"]);
    expect(await fiche((await reserver("079 000 00 14 autre@example.com", { heure: "15:00" })).id)).toMatchObject({ id: v.id, email: "zoe@example.com" });
    expect(await fiche((await reserver("zoe@example.com 079 000 00 15", { heure: "15:00" })).id)).toMatchObject({ id: v.id, telephone: "+41790000014" });
  });

  it("contact connu sous un autre nom : la fiche garde le sien, et l'appelant l'apprend", async () => {
    const premiere = await creerReservation(caveA, saisie({ nom: "Jean Rey", contact: "079 000 00 88", heure: "15:00" }), MAINTENANT, b);
    expect(premiere.nomFiche).toBeUndefined();
    const autre = await creerReservation(caveA, saisie({ nom: "Marie Rey", contact: "079 000 00 88", heure: "15:00" }), MAINTENANT, b);
    expect(autre.nomFiche).toBe("Jean Rey");
    expect((await fiche(autre.id)).nom).toBe("Jean Rey");
    expect((await creerReservation(caveA, saisie({ nom: "Rey", contact: "079 000 00 88", heure: "15:00" }), MAINTENANT, b)).nomFiche).toBeUndefined();
  });

  it("deux fiches connues : l'e-mail l'emporte sur le téléphone", async () => {
    await reserver("079 000 00 16");
    const parEmail = await fiche((await reserver("mail.controle@example.com")).id);
    expect((await visiteurParContact(caveA.id, "079 000 00 16 mail.controle@example.com", b))!.id).toBe(parEmail.id);
  });

  it("corriger les coordonnées : même contrôle, vide accepté", async () => {
    const v = await fiche((await reserver("079 000 00 17")).id);
    const corriger = (email: string, telephone: string) => modifierVisiteur(caveA.id, v.id, { nom: "Luc", email, telephone, langue: "fr" }, b);
    for (const email of ["luc@gmial", "luc", "luc@example.com 079 000 00 17"]) expect(await refus(corriger(email, ""))).toBe(MESSAGES_RESERVATION.emailIncomplet);
    expect(await refus(corriger("a@example.com, b@example.com", ""))).toBe(MESSAGES_RESERVATION.deuxEmails);
    for (const telephone of ["079 00", "luc@example.com"]) expect(await refus(corriger("", telephone))).toBe(MESSAGES_RESERVATION.telephoneIncomplet);
    expect(await lireVisiteur(caveA.id, v.id, b)).toMatchObject({ nom: "Luc Contrôle", telephone: "+41790000017" });
    await corriger("", "");
    expect(await lireVisiteur(caveA.id, v.id, b)).toMatchObject({ email: null, telephone: null });
  });
});

describe("E3.1 — réseau coupé : le second envoi retrouve la première réservation", () => {
  it("même clé : une seule réservation, et la saisie sait qu'elle existait déjà", async () => {
    const s = saisie({ date: "2027-03-09", cleSoumission: crypto.randomUUID() });
    const premiere = await creerReservation(caveA, s, MAINTENANT, b);
    expect(premiere.deja).toBeUndefined();
    expect(await creerReservation(caveA, s, MAINTENANT, b)).toEqual({ ...premiere, deja: true });
    expect(await lister(caveA.id, { filtre: "toutes", date: "2027-03-09" }, MAINTENANT, b)).toHaveLength(1);
  });
});

describe("E3.1 — réseau coupé : la saisie a changé entre les deux envois", () => {
  const date = "2027-03-16";
  it("autre visiteur, jour, heure ou offre : refusé avec la première réservation, puis enregistré sous une clé neuve", async () => {
    const s = saisie({ date, nom: "Jean Rey", contact: "079 000 00 31", cleSoumission: crypto.randomUUID() });
    const premiere = await creerReservation(caveA, s, MAINTENANT, b);
    const autres = [{ nom: "Luc Favre", contact: "079 000 00 32" }, { contact: "079 000 00 34" }, { date: "2027-03-23" }, { heure: "15:00" }, { offreId: devis }];
    for (const autre of autres) {
      const e = await creerReservation(caveA, { ...s, ...autre }, MAINTENANT, b).catch((x: unknown) => x);
      expect(e).toBeInstanceOf(PremierEnvoiArrive);
      expect(e).toMatchObject({ reservationId: premiere.id, message: expect.stringContaining("Ton premier envoi était arrivé : Jean Rey, ") });
    }
    expect(await lister(caveA.id, { filtre: "toutes", date }, MAINTENANT, b)).toHaveLength(1);
    const seconde = await creerReservation(caveA, { ...s, ...autres[0], cleSoumission: crypto.randomUUID() }, MAINTENANT, b);
    expect(seconde.deja).toBeUndefined();
    expect(await lister(caveA.id, { filtre: "toutes", date }, MAINTENANT, b)).toHaveLength(2);
  });

  it("un collègue a déplacé la visite entre les deux envois : c'est toujours la première", async () => {
    const s = saisie({ date: "2027-04-06", heure: "10:00", nom: "Paul Moret", contact: "079 000 00 35", cleSoumission: crypto.randomUUID() });
    const { id } = await creerReservation(caveA, s, MAINTENANT, b);
    await deplacerReservation(caveA, id, "2027-04-06", "15:00", MAINTENANT, b);
    expect(await creerReservation(caveA, s, MAINTENANT, b)).toMatchObject({ id, deja: true });
  });

  it("même visite, nom retouché ou téléphone ajouté : c'est la première réservation", async () => {
    const s = saisie({ date: "2027-03-30", nom: "Anne Bender", contact: "079 000 00 33", cleSoumission: crypto.randomUUID() });
    const { id } = await creerReservation(caveA, s, MAINTENANT, b);
    for (const m of [{ nom: "Anne Bender-Roh" }, { contact: "" }, { adultes: 5 }]) expect(await creerReservation(caveA, { ...s, ...m }, MAINTENANT, b)).toMatchObject({ id, deja: true });
  });
});

describe("5.9 — prévenir d'un doublon avant de créer la réservation", () => {
  it("rend les réservations que ce visiteur a déjà ce jour-là (même contact), sauf les annulées", async () => {
    const jour = "2027-02-10";
    const { id: premiere } = await creerReservation(caveA, saisie({ date: jour, heure: "15:00", adultes: 2, nom: "Lucie Martin", contact: "lucie.doublon@exemple.ch" }), MAINTENANT, b);
    const autre = await creerReservation(caveA, saisie({ date: jour, heure: "10:00", adultes: 3, nom: "Lucie Martin", contact: "lucie.doublon@exemple.ch" }), MAINTENANT, b);
    await annulerReservation(caveA.id, autre.id, "Météo", "", b, MAINTENANT);
    const d = (await doublonsPossibles(caveA.id, " Lucie.Doublon@exemple.ch ", jour, b))!;
    expect(d.nom).toBe("Lucie Martin");
    expect(d.reservations).toEqual([expect.objectContaining({ id: premiere, heure: "15:00", personnes: 2, offreId: degustation, titreOffre: "Dégustation" })]);
    // Un autre jour, ou un contact inconnu : rien à signaler.
    expect((await doublonsPossibles(caveA.id, "lucie.doublon@exemple.ch", "2027-02-11", b))!.reservations).toEqual([]);
    expect(await doublonsPossibles(caveA.id, "personne@exemple.ch", jour, b)).toBeNull();
    // Jamais par le nom seul.
    expect(await doublonsPossibles(caveA.id, "Lucie Martin", jour, b)).toBeNull();
    // Une autre cave ne voit rien.
    expect(await doublonsPossibles(caveB.id, "lucie.doublon@exemple.ch", jour, b)).toBeNull();
  });
});

describe("E2.4 + E3 — fermer un jour qui a des réservations", () => {
  it("la fermeture est ajoutée, les réservations restent et leur nombre est rendu", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-29", nom: "Fermeture test" }), MAINTENANT, b);
    const f = await ajouterFermeture(caveA.id, { du: "2026-12-28", au: "2026-12-30", motif: "Vendanges tardives" }, b, MAINTENANT);
    expect(f.reservations).toBe(1);
    expect((await lireReservation(caveA.id, id, b))!.statut).toBe("confirmee");
    expect((await ajouterFermeture(caveA.id, { du: "2027-05-03", au: "2027-05-03", motif: "Vide" }, b)).reservations).toBe(0);
    // La cave voit qui prévenir : seulement les visites encore attendues, à venir, et les siennes.
    const fermees = async (c: Cave, des = MAINTENANT) => (await chargerCalendrier(c.id, b, { fermeesDes: des })).fermees.map((r) => [r.nom, r.date, r.heure, r.personnes]);
    expect(await fermees(caveA)).toEqual([["Fermeture test", "2026-12-29", "10:00", 2]]);
    expect(await fermees(caveA, new Date("2026-12-29T09:30:00Z"))).toEqual([]);
    expect(await fermees(caveB)).toEqual([]);
    await annulerReservation(caveA.id, id, "Météo", "", b, MAINTENANT);
    expect(await fermees(caveA)).toEqual([]);
  });
});

describe("E3.1 — visiteur connu à la saisie", () => {
  it("retrouvé par son e-mail ou son téléphone, avec sa langue ; jamais par le nom", async () => {
    await creerReservation(caveA, saisie({ date: "2026-12-22", nom: "Hans Weber", contact: "hans.weber@exemple.ch", langue: "de" }), MAINTENANT, b);
    expect(await visiteurParContact(caveA.id, " Hans.Weber@exemple.ch ", b)).toMatchObject({ nom: "Hans Weber", langue: "de" });
    expect(await visiteurParContact(caveA.id, "Hans Weber", b)).toBeNull();
    expect(await visiteurParContact(caveA.id, "", b)).toBeNull();
    expect(await visiteurParContact(caveB.id, "hans.weber@exemple.ch", b)).toBeNull();
  });
});

describe("Cloisonnement entre caves", () => {
  it("B ne voit ni ne touche les réservations de A", async () => {
    const { id } = await creerReservation(caveA, saisie({ date: "2026-12-23", nom: "Secret" }), MAINTENANT, b);
    expect(await lireReservation(caveB.id, id, b)).toBeNull();
    expect(await lister(caveB.id, { filtre: "toutes", q: "Secret" }, MAINTENANT, b)).toEqual([]);
    expect(await listerVisiteurs(caveB.id, "", b)).toEqual([]);
    expect(await refus(annulerReservation(caveB.id, id, "Météo", "", b, MAINTENANT))).toBe(MESSAGES_RESERVATION.introuvable);
    expect(await refus(creerReservation(caveB, saisie({ offreId: degustation }), MAINTENANT, b))).toBe(MESSAGES_RESERVATION.offre);
    expect((await lireReservation(caveA.id, id, b))!.statut).toBe("confirmee");
    expect(offreB).toBeTruthy();
  });
});

describe("traçabilité (D-075, section 9)", () => {
  it("l'historique nomme la personne connectée qui a agi, sans son adresse", async () => {
    definirAuteur(async () => "Pierre Rausis <pierre@trois-murets.example>");
    try {
      const { id } = await creerReservation(caveA, saisie({ nom: "Trace", forcer: true }), MAINTENANT, b);
      const r = (await lireReservation(caveA.id, id, b))!;
      expect(r.historique[0].qui).toBe("Pierre Rausis");
    } finally {
      definirAuteur(async () => null);
    }
  });
});

it("deux saisies du même formulaire créent une seule réservation et figent le délai", async () => {
  const cave = await nouvelleCave("double-saisie");
  const offreId = await offre(cave);
  await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
  const s = saisie({ offreId, cleSoumission: crypto.randomUUID() });
  const [a, z] = await Promise.all([creerReservation(cave, s, MAINTENANT, b), creerReservation(cave, s, MAINTENANT, b)]);
  expect({ id: z.id, numero: z.numero }).toEqual({ id: a.id, numero: a.numero });
  expect(await avecCave(cave.id, (tx) => tx.select().from(reservations), b)).toMatchObject([{ annulationGratuiteHeures: 24 }]);
  // Minuit le 9 décembre à Zurich, encore le 8 en UTC.
  expect(await refus(annulerReservation(cave.id, a.id, "Météo", "", b, new Date("2026-12-08T23:00:00Z")))).toBe(MESSAGES_RESERVATION.action);
});

it("0023 laisse l’ancienne version insérer sans délai et isole les clés par cave", async () => {
  const cleSoumission = crypto.randomUUID();
  const ids = [];
  for (const heures of [24, 48]) {
    const cave = await nouvelleCave("ancienne-" + heures);
    const offreId = await offre(cave, { annulationGratuiteHeures: String(heures) });
    await ajouterHoraires(cave.id, offreId, [2], "10:00", b);
    const { id } = await creerReservation(cave, saisie({ offreId, cleSoumission }), MAINTENANT, b);
    ids.push(id);
    const anciennes = await avecCave(cave.id, (tx) => tx.execute(sql`
      insert into reservations (cave_id, offre_id, visiteur_id, date, heure, adultes, langue, canal, statut)
      select cave_id, offre_id, visiteur_id, date, heure, adultes, langue, canal, statut
      from reservations where id = ${id}
      returning annulation_gratuite_heures, cle_soumission, issue_soumission
    `), b);
    expect(anciennes.rows).toEqual([{ annulation_gratuite_heures: heures, cle_soumission: null, issue_soumission: null }]);
  }
  expect(ids[0]).not.toBe(ids[1]);
});

it("refuse les anciens formulaires sous verrou et borne les options", async () => {
  const date = "2027-01-12";
  const { id } = await creerReservation(caveA, saisie({ date }), MAINTENANT, b);
  const lire = async () => (await lireReservation(caveA.id, id, b))!;
  const version = (await lire()).modifieeLe.toISOString();
  const optionId = (await lireOffre(caveA.id, degustation, b))!.options[0].id!;
  const changement = { date, heure:"10:00", adultes:5, enfants:0, remarques:"", forcer:false, version, options:[{optionId,quantite:9}] };
  await modifierReservation(caveA, id, changement, MAINTENANT, b);
  expect(await refus(modifierReservation(caveA, id, {...changement,adultes:4}, MAINTENANT, b))).toMatch(/entre-temps/);
  expect(await refus(annulerReservation(caveA.id,id,"Météo","",b,MAINTENANT,version))).toMatch(/entre-temps/);
  expect(await refus(confirmerDemande(caveA.id, id, b, version))).toMatch(/entre-temps/);
  expect(await refus(deplacerReservation(caveA, id, date, "15:00", MAINTENANT, b, version))).toMatch(/entre-temps/);
  expect(await refus(chiffrerDemande(caveA.id, id, 4000, b, version))).toMatch(/entre-temps/);
  expect(await refus(marquerPresence(caveA.id,id,"venue",date,b,version))).toMatch(/entre-temps/);
  expect(await lire()).toMatchObject({adultes:5,montantCentimes:21500,options:[{quantite:5}]});
  await marquerPresence(caveA.id,id,"venue",date,b);
  expect(await refus(marquerPresence(caveA.id, id, "confirmee", "2027-01-13", b))).toBe(MESSAGES_RESERVATION.action);
  await marquerPresence(caveA.id, id, "confirmee", date, b);
  const r = await lire();
  expect(r.statut).toBe("confirmee");
  expect(r.historique.map(h=>h.libelle)).toContain("Pointage annulé");
  expect(r.messages).toHaveLength(0);
});

it("saisie passée confirmée sans envoi et recherche par fragment de téléphone", async () => {
  const s = saisie({date:"2026-11-24",contact:"079 000 00 02"});
  expect(await refus(creerReservation(caveA,s,MAINTENANT,b))).toBe(MESSAGES_RESERVATION.passe);
  const {id} = await creerReservation(caveA,{...s,passeConfirme:true},MAINTENANT,b);
  expect((await lireReservation(caveA.id,id,b))!.messages).toHaveLength(0);
  const liste = await chargerListe(caveA.id,{filtre:"toutes",q:"000 00 02"},MAINTENANT,"2026-12-01",b);
  expect(liste.lignes.map(r=>r.id)).toContain(id);
});

it("refuse une ancienne option et ne revalorise pas les remarques au tarif du jour", async () => {
  const date = "2027-01-19";
  const optionId = (await lireOffre(caveA.id, degustation, b))!.options[0].id!;
  const options = [{ optionId, quantite: 2 }];
  const { id } = await creerReservation(caveA, saisie({ date, options }), MAINTENANT, b);
  const lire = async () => (await lireReservation(caveA.id, id, b))!;
  const version = (await lire()).modifieeLe.toISOString();
  const changement = { date, heure: "10:00", adultes: 2, enfants: 0, remarques: "Terrasse", forcer: false };
  await avecCave(caveA.id, async tx => {
    await tx.update(offres).set({ prixCentimes: 4000 }).where(eq(offres.id, degustation));
    await tx.update(offreOptions).set({ id: crypto.randomUUID() }).where(eq(offreOptions.id, optionId));
  }, b);
  expect(await refus(modifierReservation(caveA, id, { ...changement, version, options }, MAINTENANT, b))).toMatch(/entre-temps/);
  expect((await lire()).modifieeLe.toISOString()).toBe(version);
  await modifierReservation(caveA, id, changement, MAINTENANT, b);
  const nouveau = (await lireOffre(caveA.id, degustation, b))!.options[0].id!;
  await modifierReservation(caveA, id, { ...changement, remarques: "Vue", options: [{ optionId: nouveau, quantite: 2 }] }, MAINTENANT, b);
  expect(await lire()).toMatchObject({ montantCentimes: 8600, options: [{ nom:"Planchette", quantite:2, prixCentimes:1800 }] });
});

it("un prix changé pendant l'appel : refus clair, puis la saisie passe avec le total du jour", async () => {
  const date = "2027-01-21";
  const [avant] = await avecCave(caveA.id, (tx) => tx.select({ prix: offres.prixCentimes }).from(offres).where(eq(offres.id, degustation)), b);
  const s = saisie({ date, nom: "Prix changé", options: [] });
  const total = (prix: number) => prix * s.adultes;
  expect(s.enfants).toBe(0);
  const fixer = (prixCentimes: number) => avecCave(caveA.id, (tx) => tx.update(offres).set({ prixCentimes }).where(eq(offres.id, degustation)), b);
  const nouveau = avant.prix! + 1500;
  try {
    await fixer(nouveau);
    expect(await refus(creerReservation(caveA, { ...s, montantAffiche: total(avant.prix!) }, MAINTENANT, b))).toBe(MESSAGES_RESERVATION.prixChange);
    // Affichée « sur devis », devenue payante : même refus.
    expect(await refus(creerReservation(caveA, { ...s, montantAffiche: null }, MAINTENANT, b))).toBe(MESSAGES_RESERVATION.prixChange);
    const lire = async () => (await chargerListe(caveA.id, { filtre: "toutes", q: "Prix changé" }, MAINTENANT, "2026-12-01", b)).lignes;
    expect(await lire()).toEqual([]);
    const { id } = await creerReservation(caveA, { ...s, montantAffiche: total(nouveau) }, MAINTENANT, b);
    expect((await lireReservation(caveA.id, id, b))!.montantCentimes).toBe(total(nouveau));
  } finally {
    await fixer(avant.prix!);
  }
});

it("une option changée pendant l'appel : refus clair, jamais une réservation sans l'option demandée", async () => {
  const date = "2027-01-20";
  const [option] = (await lireOffre(caveA.id, degustation, b))!.options;
  const s = saisie({ date, nom: "Options changées", options: [{ optionId: option.id!, quantite: 2 }] });
  await avecCave(caveA.id, (tx) => tx.update(offreOptions).set({ id: crypto.randomUUID() }).where(eq(offreOptions.id, option.id!)), b);
  expect(await refus(creerReservation(caveA, s, MAINTENANT, b))).toBe(MESSAGES_RESERVATION.options);
  const liste = await chargerListe(caveA.id, { filtre: "toutes", q: "Options changées" }, MAINTENANT, "2026-12-01", b);
  expect(liste.lignes).toEqual([]);
  // Une option laissée à zéro ne gêne personne.
  await creerReservation(caveA, { ...s, options: [{ optionId: option.id!, quantite: 0 }] }, MAINTENANT, b);
  await avecCave(caveA.id, (tx) => tx.update(offreOptions).set({ id: option.id! }).where(eq(offreOptions.offreId, degustation)), b);
});

it("note les deux motifs d’une saisie forcée dans la fiche", async () => {
  const date = "2027-01-26";
  await ajouterFermeture(caveA.id, { du: date, au: date, motif: "Repos" }, b);
  const { id } = await creerReservation(caveA, saisie({ date, adultes: 30, forcer: true }), MAINTENANT, b);
  const r = (await lireReservation(caveA.id, id, b))!;
  expect(r.forcee).toBe(true);
  expect(r.historique[0].libelle).toContain("jour fermé et capacité dépassée");
});
