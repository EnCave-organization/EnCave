// @vitest-environment node
import { empreinteMessages, empreinteModele, ReglagePerime } from "@/domaine/caves/empreinte";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { deciderInscription } from "./validation";
import { avecCave, type Base } from "./client";
import { expedierReponses } from "./demandes";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal, membres, messagesCave, messagesVisiteur, offreOptions, offres, offreTextes, reservations, visiteurs } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { annulerReservation, chiffrerDemande, creerReservation, deplacerReservation, lireReservation, marquerPresence, SaisieReservationRefusee, type NouvelleReservation } from "./reservations";
import {
  apercuMessage,
  compterEnvois,
  enregistrerModele,
  enregistrerReglagesMessages,
  envoyerPourCave,
  lireModeles,
  preparerSoir,
  retablirModele,
  soirPourToutes,
  type Envoyeur,
} from "./notifications";
import { lireJournee } from "./jour";
import { accepterPrixParVisiteur, annulerParVisiteur, changerHeureParVisiteur, lireParJeton } from "./lien-personnel";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { configEnvoi, TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { MOTIF_ERREUR, MOTIF_VISITEUR } from "@/domaine/reservations/choix";
import type { Email } from "@/connecteurs/brevo/client";

let b: Base;
let fermer: () => Promise<void>;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const MARDI = "2026-12-08";
const ADRESSE = "https://encave.test";
const ESSAI = configEnvoi({});
const TEST = configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.test", EMAILS_ADRESSES_TEST: "katrin@test.ch" });

async function nouvelleCave(slug: string, m: Partial<typeof caves.$inferInsert> = {}): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: `Cave ${slug}`, adresse: "Chemin des Murets 3, 1926 Fully", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
        email: `bonjour@${slug}.test`, telephone: "027 555 01 20", ...m,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

/** Une dégustation publiée, avec son titre allemand relu, à 10:00 et 15:00 du mardi au samedi. */
async function degustation(cave: Cave, m: Record<string, unknown> = {}, titreDe: string | null = "Degustation der einheimischen Rebsorten") {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation des cépages", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "12", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau, Chemin des Murets 3, 1926 Fully", infosPratiques: "", options: [], ...m,
  });
  const id = await creerOffre(cave, s, b);
  if (titreDe) await avecCave(cave.id, (tx) => tx.insert(offreTextes).values({ offreId: id, caveId: cave.id, langue: "de", titre: titreDe, description: "", etat: "relu" }), b);
  expect(await publierOffre(cave, id, titreDe ? [] : ["de"], b)).toEqual({ ok: true });
  await ajouterHoraires(cave.id, id, [2, 3, 4, 5, 6], "10:00", b);
  await ajouterHoraires(cave.id, id, [2, 3, 4, 5, 6], "15:00", b);
  return id;
}

const saisie = (offreId: string, m: Partial<NouvelleReservation> = {}): NouvelleReservation => ({
  offreId, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Katrin Weber",
  contact: "katrin@test.ch", langue: "de", canal: "telephone", remarques: "", options: [], forcer: false, ...m,
});

function boite() {
  const envoyes: Email[] = [];
  const envoyer: Envoyeur = vi.fn(async (e: Email) => {
    envoyes.push(e);
    return { id: `m-${envoyes.length}` };
  });
  return { envoyes, envoyer };
}

const messagesDe = (cave: Cave, reservationId: string) =>
  avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(eq(messagesVisiteur.reservationId, reservationId)), b);
const alertesDe = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(messagesCave), b);
const jetonDe = async (cave: Cave, id: string) => (await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, id)), b))[0].jeton;

async function refus(p: Promise<unknown>) {
  try {
    await p;
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) return e.message;
    throw e;
  }
  throw new Error("accepté à tort");
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});

afterAll(async () => {
  await fermer();
});

describe("E4.1 — confirmation et garde-fou des envois (D-064)", () => {
  it("mode essai : le message est rendu en allemand et gardé, rien ne part", async () => {
    const cave = await nouvelleCave("essai");
    const o = await degustation(cave);
    const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const { envoyes, envoyer } = boite();
    const compte = await envoyerPourCave(cave, { maintenant: MAINTENANT, config: ESSAI, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toHaveLength(0);
    expect(compte.simule).toBe(1);
    const [m] = await messagesDe(cave, id);
    expect(m.etat).toBe("simule");
    expect(m.sujet).toBe("Ihre Buchung ist bestätigt · Dienstag, 8. Dezember 2026, 10:00 Uhr");
    expect(m.destinataire).toBe("katrin@test.ch");
    const apercu = (await apercuMessage(cave, m.id, b))!;
    expect(apercu.texte).toContain("Degustation der einheimischen Rebsorten");
    expect(apercu.texte).toContain("Dienstag, 8. Dezember 2026, 10:00 Uhr");
    expect(apercu.texte).not.toContain("Dégustation");
  });

  it("mode test : l'adresse de test reçoit le message, au nom de la cave, avec le fichier d'agenda ; une autre adresse y est redirigée (D-082)", async () => {
    const cave = await nouvelleCave("test");
    const o = await degustation(cave);
    const a = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const z = await creerReservation(cave, saisie(o, { nom: "Hans Meier", contact: "hans@example.ch", heure: "15:00" }), MAINTENANT, b);
    const { envoyes, envoyer } = boite();
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toHaveLength(2);
    const e = envoyes.find((x) => !x.sujet.startsWith("[Test"))!;
    expect(e.a.email).toBe("katrin@test.ch");
    expect(e.de).toEqual({ nom: "Cave test", email: "reservations@encave.test" });
    expect(e.repondreA).toBeNull();
    expect(e.pieces?.[0].contenu).toContain("DTSTART:20261208T090000Z");
    expect(e.html).toContain(`${ADRESSE}/v/test/${await jetonDe(cave, a.id)}`);
    expect((await messagesDe(cave, a.id))[0].etat).toBe("envoye");
    const redirige = envoyes.find((x) => x.sujet.startsWith("[Test · pour hans@example.ch]"))!;
    expect(redirige.a.email).toBe("katrin@test.ch");
    expect(envoyes.some((x) => x.a.email === "hans@example.ch")).toBe(false);
    expect((await messagesDe(cave, z.id))[0].etat).toBe("envoye");
    // Rien n'est envoyé deux fois.
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toHaveLength(2);
  });

  it("sans titre allemand relu : le type de l'offre en allemand, jamais le titre français", async () => {
    const cave = await nouvelleCave("sans-de");
    const o = await degustation(cave, {}, null);
    const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: ESSAI, adresse: ADRESSE }, b);
    const apercu = (await apercuMessage(cave, (await messagesDe(cave, id))[0].id, b))!;
    expect(apercu.texte).toContain("Angebot: Degustation");
    expect(apercu.texte).not.toContain("cépages");
  });

  it("échec du service : « échec », repris ensuite, puis abandonné après les tentatives prévues", async () => {
    const cave = await nouvelleCave("echec");
    const o = await degustation(cave);
    const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const envoyer: Envoyeur = vi.fn(async () => {
      throw new Error("Le service d'e-mail a refusé l'envoi (500).");
    });
    for (let i = 0; i < TENTATIVES_MAX + 2; i++) await envoyerPourCave(cave, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyer).toHaveBeenCalledTimes(TENTATIVES_MAX);
    const [m] = await messagesDe(cave, id);
    expect(m.etat).toBe("echec");
    expect(m.erreur).toContain("500");
    const bilan = { fait: 0, echec: 0, alertes: [] as string[] };
    await expedierReponses(cave.id, { config: ESSAI, b, bilan, maintenant: MAINTENANT });
    expect(bilan.alertes).toEqual(["Cave echec — envois en échec définitif depuis deux jours : 1"]);
    // Un vieil échec ne revient pas chaque soir.
    const apres = async (heures: number) => {
      const plusTard = { fait: 0, echec: 0, alertes: [] as string[] };
      await expedierReponses(cave.id, { config: ESSAI, b, bilan: plusTard, maintenant: new Date(MAINTENANT.getTime() + heures * 3_600_000) });
      return plusTard.alertes;
    };
    // Un soir manqué (tâche ou e-mail d'alerte en panne) : le suivant le dit encore.
    expect(await apres(49)).toHaveLength(1);
    expect(await apres(72)).toEqual([]);
  });

  it("une cave n'envoie jamais les messages d'une autre", async () => {
    const a = await nouvelleCave("cloison-a");
    const z = await nouvelleCave("cloison-b");
    const o = await degustation(a);
    const { id } = await creerReservation(a, saisie(o), MAINTENANT, b);
    const { envoyes, envoyer } = boite();
    await envoyerPourCave(z, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toHaveLength(0);
    expect((await messagesDe(a, id))[0].etat).toBe("a_envoyer");
    expect(await apercuMessage(z, (await messagesDe(a, id))[0].id, b)).toBeNull();
  });
});

describe("E4.2, E4.5 et rappel des demandes — la tâche du soir", () => {
  // Lundi 7 décembre, 18:00 en Suisse : demain, c'est mardi 8.
  const SOIR = new Date("2026-12-07T17:00:00Z");

  it("rappel pour demain, sauf réservation prise moins de 24 heures avant ; résumé une fois ; jamais deux fois", async () => {
    const cave = await nouvelleCave("soir");
    const o = await degustation(cave);
    const tot = await creerReservation(cave, saisie(o), MAINTENANT, b);
    // creeeLe vient de l'horloge de la base : on la fige, sinon le test casse une fois la date passée.
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ creeeLe: MAINTENANT }).where(eq(reservations.id, tot.id)), b);
    const tard = await creerReservation(cave, saisie(o, { heure: "15:00", nom: "Lena Graf", contact: "lena@test.ch" }), new Date("2026-12-07T16:00:00Z"), b);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ creeeLe: new Date("2026-12-07T16:00:00Z") }).where(eq(reservations.id, tard.id)), b);
    expect(await preparerSoir(cave, SOIR, b)).toEqual({ rappels: 1, resume: true, demandes: 0, mercis: 0 });
    expect(await preparerSoir(cave, SOIR, b)).toEqual({ rappels: 0, resume: false, demandes: 0, mercis: 0 });
    expect((await messagesDe(cave, tot.id)).map((m) => m.type).sort()).toEqual(["confirmation", "rappel"]);
    expect((await messagesDe(cave, tard.id)).map((m) => m.type)).toEqual(["confirmation"]);

    const { envoyes, envoyer } = boite();
    const config = configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test", EMAILS_ADRESSES_TEST: "katrin@test.ch,bonjour@soir.test" });
    await envoyerPourCave(cave, { maintenant: SOIR, config, adresse: ADRESSE, envoyer }, b);
    const resume = envoyes.find((e) => e.a.email === "bonjour@soir.test")!;
    expect(resume.sujet).toBe("Demain, mardi 8 décembre : 4 personnes confirmées");
    expect(resume.texte).toContain("10:00 Dégustation des cépages : Katrin Weber, 2 pers., allemand");
    expect(envoyes.find((e) => e.sujet.startsWith("Ihr Besuch"))?.a.email).toBe("katrin@test.ch");
  });

  it("résumé coupé par la cave : rien ; demande restée sans réponse : la cave est relancée une fois", async () => {
    const cave = await nouvelleCave("relance", { alertes: ["demande"] });
    const devis = await degustation(cave, { type: "groupe", titre: "Sortie d'entreprise", modePrix: "sur_devis", prix: "", prixEnfant: "", duree: "" });
    await creerReservation(cave, saisie(devis), MAINTENANT, b);
    expect(await preparerSoir(cave, new Date("2026-12-02T08:00:00Z"), b)).toEqual({ rappels: 0, resume: false, demandes: 0, mercis: 0 });
    expect(await preparerSoir(cave, new Date("2026-12-03T09:00:00Z"), b)).toEqual({ rappels: 0, resume: false, demandes: 1, mercis: 0 });
    expect(await preparerSoir(cave, new Date("2026-12-04T09:00:00Z"), b)).toEqual({ rappels: 0, resume: false, demandes: 0, mercis: 0 });
    expect((await alertesDe(cave)).map((a) => a.type)).toEqual(["demande"]);
  });

  /** Une demande pour le mardi 8 décembre à 10:00, reçue le dimanche 6 à 20:00 : le délai de 48 heures finit après la visite. */
  const demandeTardive = async (slug: string, alertes: Cave["alertes"]) => {
    const cave = await nouvelleCave(slug, { alertes });
    const devis = await degustation(cave, { type: "groupe", titre: "Sortie d'entreprise", modePrix: "sur_devis", prix: "", prixEnfant: "", duree: "" });
    const { id } = await creerReservation(cave, saisie(devis), new Date("2026-12-06T19:00:00Z"), b);
    return { cave, id };
  };
  const APRES_LA_VISITE = new Date("2026-12-08T19:30:00Z");

  it("demande dont la visite est passée : la cave n'est pas relancée, le résumé de la veille l'avait dite", async () => {
    const { cave } = await demandeTardive("relance-passee", ["demande", "resume"]);
    expect(await preparerSoir(cave, SOIR, b)).toMatchObject({ resume: true, demandes: 0 });
    expect(await preparerSoir(cave, APRES_LA_VISITE, b)).toMatchObject({ demandes: 0 });
    expect((await alertesDe(cave)).map((a) => a.type)).toEqual(["resume"]);
  });

  it("résumé coupé, demande pour demain : relancée la veille, sans attendre les 48 heures, et une seule fois", async () => {
    const { cave } = await demandeTardive("relance-veille", ["demande"]);
    expect(await preparerSoir(cave, SOIR, b)).toMatchObject({ resume: false, demandes: 1 });
    expect(await preparerSoir(cave, SOIR, b)).toMatchObject({ demandes: 0 });
    expect(await preparerSoir(cave, APRES_LA_VISITE, b)).toMatchObject({ demandes: 0 });
    expect((await alertesDe(cave)).map((a) => a.type)).toEqual(["demande"]);
  });

  const changer = (cave: Cave, id: string, m: Partial<typeof reservations.$inferInsert>) =>
    avecCave(cave.id, (tx) => tx.update(reservations).set(m).where(eq(reservations.id, id)), b);

  it("prix déjà envoyé : c'est au visiteur de répondre, la cave n'est relancée ni la veille ni après 48 heures", async () => {
    const { cave, id } = await demandeTardive("relance-prix", ["demande"]);
    await changer(cave, id, { devis: "envoye" });
    expect(await preparerSoir(cave, SOIR, b)).toMatchObject({ demandes: 0 });
    await changer(cave, id, { date: "2026-12-18" });
    expect(await preparerSoir(cave, new Date("2026-12-09T17:00:00Z"), b)).toMatchObject({ demandes: 0 });
  });

  it("relance dont l'envoi a échoué : elle repart avant la visite, jamais après, ni une fois la demande confirmée", async () => {
    const config = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test" });
    const relancer = async (cave: Cave, maintenant: Date) => {
      const { envoyes, envoyer } = boite();
      await envoyerPourCave(cave, { maintenant, config, adresse: ADRESSE, envoyer }, b);
      return envoyes.filter((e) => e.sujet.startsWith("Demande en attente")).length;
    };
    const enPanne = async (slug: string) => {
      const d = await demandeTardive(slug, ["demande"]);
      await preparerSoir(d.cave, SOIR, b);
      await envoyerPourCave(d.cave, { maintenant: SOIR, config, adresse: ADRESSE, envoyer: async () => { throw new Error("panne"); } }, b);
      expect((await alertesDe(d.cave)).map((a) => a.etat)).toEqual(["echec"]);
      return d;
    };
    const DANS_LA_SOIREE = new Date("2026-12-07T19:00:00Z");
    expect(await relancer((await enPanne("panne-avant")).cave, DANS_LA_SOIREE)).toBe(1);
    expect(await relancer((await enPanne("panne-apres")).cave, APRES_LA_VISITE)).toBe(0);
    const { cave, id } = await enPanne("panne-confirmee");
    await changer(cave, id, { statut: "confirmee" });
    expect(await relancer(cave, DANS_LA_SOIREE)).toBe(0);
  });
});

describe("E7.4 et E7.5 — le merci du lendemain et l'invitation à laisser un avis", () => {
  // Mercredi 9 décembre, 18:00 : hier, c'était mardi 8.
  const MERCREDI_SOIR = new Date("2026-12-09T17:00:00Z");
  const AVIS = "https://g.page/r/trois-murets/review";

  it("merci aux venus seulement, dans leur langue ; avis une fois par an ; jamais deux fois", async () => {
    const cave = await nouvelleCave("merci", { lienAvisGoogle: AVIS });
    const o = await degustation(cave);
    const venue = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const absente = await creerReservation(cave, saisie(o, { heure: "15:00", nom: "Lena Graf", contact: "lena@test.ch" }), MAINTENANT, b);
    await marquerPresence(cave.id, venue.id, "venue", MARDI, b);
    await marquerPresence(cave.id, absente.id, "absente", MARDI, b);

    expect(await preparerSoir(cave, MERCREDI_SOIR, b)).toMatchObject({ mercis: 1 });
    expect(await preparerSoir(cave, MERCREDI_SOIR, b)).toMatchObject({ mercis: 0 });
    expect((await messagesDe(cave, absente.id)).map((m) => m.type)).toEqual(["confirmation"]);
    const merci = (await messagesDe(cave, venue.id)).find((m) => m.type === "remerciement")!;
    expect(merci.langue).toBe("de");
    expect(merci.details).toEqual({ avis: AVIS });

    const { envoyes, envoyer } = boite();
    await envoyerPourCave(cave, { maintenant: MERCREDI_SOIR, config: TEST, adresse: ADRESSE, envoyer }, b);
    const recu = envoyes.find((e) => e.texte.includes(AVIS))!;
    expect(recu.a.email).toBe("katrin@test.ch");
    expect(recu.texte).toContain("Bewertung auf Google schreiben");
    expect(recu.pieces).toEqual([]);

    // La semaine suivante, Katrin revient : merci, mais pas de nouvelle invitation la même année.
    const retour = await creerReservation(cave, saisie(o, { date: "2026-12-15" }), MAINTENANT, b);
    await marquerPresence(cave.id, retour.id, "venue", "2026-12-15", b);
    expect(await preparerSoir(cave, new Date("2026-12-16T17:00:00Z"), b)).toMatchObject({ mercis: 1 });
    expect((await messagesDe(cave, retour.id)).find((m) => m.type === "remerciement")!.details).toEqual({});
  });

  it.each(["essai", "echec"] as const)("une invitation en %s reste disponible à la visite suivante", async (cas) => {
    const cave = await nouvelleCave("avis-" + cas, { lienAvisGoogle: AVIS });
    const o = await degustation(cave);
    const venue = await creerReservation(cave, saisie(o), MAINTENANT, b);
    await marquerPresence(cave.id, venue.id, "venue", MARDI, b);
    await preparerSoir(cave, MERCREDI_SOIR, b);
    const envoyer = vi.fn().mockRejectedValue(new Error("refus"));
    for (let i = 0; i < TENTATIVES_MAX; i++) {
      await envoyerPourCave(cave, { maintenant: MERCREDI_SOIR, config: cas === "essai" ? ESSAI : TEST, envoyer }, b);
    }
    const retour = await creerReservation(cave, saisie(o, { date: "2026-12-15" }), MAINTENANT, b);
    await marquerPresence(cave.id, retour.id, "venue", "2026-12-15", b);
    await preparerSoir(cave, new Date("2026-12-16T17:00:00Z"), b);
    expect((await messagesDe(cave, retour.id)).find((m) => m.type === "remerciement")!.details).toEqual({ avis: AVIS });
  });

  it("le bilan du soir compte les refus de Brevo", async () => {
    const cave = await nouvelleCave("bilan");
    const o = await degustation(cave);
    await creerReservation(cave, saisie(o), MAINTENANT, b);
    const envoyer = vi.fn().mockRejectedValue(new Error("refus"));
    const bilan = await soirPourToutes({ maintenant: MERCREDI_SOIR, config: TEST, envoyer }, b);
    expect(bilan.echec).toBeGreaterThan(0);
    expect(bilan.echec).toBe(envoyer.mock.calls.length);
  });

  it("deux visites le même jour : un seul merci", async () => {
    const cave = await nouvelleCave("merci-double");
    const o = await degustation(cave);
    const matin = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const apres = await creerReservation(cave, saisie(o, { heure: "15:00" }), MAINTENANT, b);
    await marquerPresence(cave.id, matin.id, "venue", MARDI, b);
    await marquerPresence(cave.id, apres.id, "venue", MARDI, b);
    expect(await preparerSoir(cave, MERCREDI_SOIR, b)).toMatchObject({ mercis: 1 });
    expect(await preparerSoir(cave, MERCREDI_SOIR, b)).toMatchObject({ mercis: 0 });
  });

  it("sans lien d'avis : le merci part seul", async () => {
    const cave = await nouvelleCave("merci-sans-avis");
    const o = await degustation(cave);
    const r = await creerReservation(cave, saisie(o), MAINTENANT, b);
    await marquerPresence(cave.id, r.id, "venue", MARDI, b);
    expect(await preparerSoir(cave, MERCREDI_SOIR, b)).toMatchObject({ mercis: 1 });
    expect((await messagesDe(cave, r.id)).find((m) => m.type === "remerciement")!.details).toEqual({});
  });
});

describe("E4.3 — lien personnel", () => {
  let cave: Cave;
  let o: string;
  beforeAll(async () => {
    cave = await nouvelleCave("lien");
    o = await degustation(cave);
  });

  it("le jeton ne vaut que dans sa cave ; un jeton faux ne trouve rien", async () => {
    const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
    const jeton = await jetonDe(cave, id);
    expect(jeton).toMatch(/^[0-9a-f]{64}$/);
    const autre = await nouvelleCave("lien-autre");
    expect(await lireParJeton(autre, jeton, MAINTENANT, b)).toBeNull();
    expect(await lireParJeton(cave, "x".repeat(64), MAINTENANT, b)).toBeNull();
    const r = (await lireParJeton(cave, jeton, MAINTENANT, b))!;
    expect(r.offreTitre).toBe("Degustation der einheimischen Rebsorten");
    expect(r.etat).toBe("modifiable");
    expect(r.autresHeures.map((h) => h.heure)).toEqual(["15:00"]);
  });

  it("S4 — les informations pratiques de l'offre arrivent sur le lien et dans la confirmation", async () => {
    const infosPratiques = "Parking derrière la cave.";
    await avecCave(cave.id, (tx) => tx.update(offres).set({ infosPratiques }).where(eq(offres.id, o)), b);
    const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-15" }), MAINTENANT, b);
    expect((await lireParJeton(cave, await jetonDe(cave, id), MAINTENANT, b))!.infosPratiques).toBe(infosPratiques);
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: ESSAI, adresse: ADRESSE }, b);
    expect((await apercuMessage(cave, (await messagesDe(cave, id))[0].id, b))!.texte).toContain(infosPratiques);
  });

  it("annuler dans le délai : annulée par le visiteur, message d'annulation, la cave est alertée", async () => {
    const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-09" }), MAINTENANT, b);
    await annulerParVisiteur(cave, await jetonDe(cave, id), MAINTENANT, b);
    const r = (await lireReservation(cave.id, id, b))!;
    expect(r.statut).toBe("annulee_visiteur");
    expect(r.historique.at(-1)?.par).toBe("visiteur");
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation", "annulation"]);
    expect((await alertesDe(cave)).some((a) => a.reservationId === id && a.type === "annulation")).toBe(true);
  });

  it("une demande refusée ou retirée n'est pas une réservation annulée", async () => {
    const lire = async (id: string) => (await lireParJeton(cave, await jetonDe(cave, id), MAINTENANT, b))!;
    const poser = async (statut: "demandee" | "confirmee") => {
      const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-16", adultes: 1 }), MAINTENANT, b);
      await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut }).where(eq(reservations.id, id)), b);
      return id;
    };
    const [refusee, retiree, annulee, doublon] = [await poser("demandee"), await poser("demandee"), await poser("confirmee"), await poser("demandee")];
    await annulerReservation(cave.id, refusee, "Météo", "", b, MAINTENANT);
    await annulerParVisiteur(cave, await jetonDe(cave, retiree), MAINTENANT, b);
    await annulerReservation(cave.id, annulee, "Météo", "", b, MAINTENANT);
    await annulerReservation(cave.id, doublon, MOTIF_ERREUR, "", b, MAINTENANT);
    expect(await lire(doublon)).toMatchObject({ jamaisConfirmee: true, ecarteeParErreur: true });
    expect(await lire(refusee)).toMatchObject({ statut: "annulee_cave", jamaisConfirmee: true, ecarteeParErreur: false });
    expect(await lire(retiree)).toMatchObject({ statut: "annulee_visiteur", jamaisConfirmee: true });
    expect(await lire(annulee)).toMatchObject({ statut: "annulee_cave", jamaisConfirmee: false });
    const message = async (id: string) => (await apercuMessage(cave, (await messagesDe(cave, id)).find((m) => m.type === "annulation")!.id, b))!.sujet;
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: ESSAI, adresse: ADRESSE }, b);
    expect(await message(refusee)).toContain("Ihre Anfrage konnte nicht angenommen werden");
    expect(await message(retiree)).toContain("Ihre Anfrage wurde zurückgezogen");
    expect(await message(annulee)).toContain("Ihre Buchung wurde storniert");
  });

  it("trop tard (moins de 24 heures avant) : refusé", async () => {
    const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-10" }), MAINTENANT, b);
    const veille = new Date("2026-12-09T12:00:00Z");
    expect((await lireParJeton(cave, await jetonDe(cave, id), veille, b))!.etat).toBe("trop_tard");
    await refus(annulerParVisiteur(cave, await jetonDe(cave, id), veille, b));
  });

  it("changer d'heure le même jour : déplacée, message de modification, la cave est alertée ; une heure prise est refusée", async () => {
    const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-11" }), MAINTENANT, b);
    const jeton = await jetonDe(cave, id);
    await refus(changerHeureParVisiteur(cave, jeton, "12:00", MAINTENANT, b));
    await changerHeureParVisiteur(cave, jeton, "15:00", MAINTENANT, b);
    const r = (await lireReservation(cave.id, id, b))!;
    expect(r.heure).toBe("15:00");
    expect(r.messages.map((m) => m.type)).toEqual(["confirmation", "modification"]);
    expect((await alertesDe(cave)).some((a) => a.reservationId === id && a.type === "modification")).toBe(true);
  });

  it("accepter le prix proposé : confirmée, la cave est alertée", async () => {
    const devis = await degustation(cave, { type: "groupe", titre: "Sortie", modePrix: "sur_devis", prix: "", prixEnfant: "", duree: "", personnesMax: "40" }, "Firmenausflug");
    const { id } = await creerReservation(cave, saisie(devis, { adultes: 14, date: "2026-12-12" }), MAINTENANT, b);
    const jeton = await jetonDe(cave, id);
    expect((await lireParJeton(cave, jeton, MAINTENANT, b))!.etat).toBe("attente");
    await refus(accepterPrixParVisiteur(cave, jeton, MAINTENANT, b));
    await chiffrerDemande(cave.id, id, 5800, b);
    await accepterPrixParVisiteur(cave, jeton, MAINTENANT, b);
    expect((await lireReservation(cave.id, id, b))!.statut).toBe("confirmee");
    expect((await alertesDe(cave)).some((a) => a.reservationId === id && a.type === "nouvelle")).toBe(true);
  });

  it("ce que la cave fait elle-même ne lui est pas signalé", async () => {
    const { id } = await creerReservation(cave, saisie(o, { date: "2026-12-12", heure: "15:00" }), MAINTENANT, b);
    await annulerReservation(cave.id, id, "Météo", "", b, MAINTENANT);
    expect((await alertesDe(cave)).some((a) => a.reservationId === id)).toBe(false);
  });
});

describe("E4.4 et E4.6 — réglages de la cave", () => {
  it("modèle réécrit par la cave : utilisé pour ses messages, puis rétabli", async () => {
    const cave = await nouvelleCave("modele");
    const o = await degustation(cave);
    await enregistrerModele(cave.id, "confirmation", "de", { sujet: "Bis bald: {offre}", texte: "Wir sehen uns am {date}." }, b);
    expect((await lireModeles(cave.id, b)).modeles.find((m) => m.type === "confirmation" && m.langue === "de")).toMatchObject({ perso: true, sujet: "Bis bald: {offre}" });
    const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: ESSAI, adresse: ADRESSE }, b);
    expect((await messagesDe(cave, id))[0].sujet).toBe("Bis bald: Degustation der einheimischen Rebsorten");
    await retablirModele(cave.id, "confirmation", "de", b);
    expect((await lireModeles(cave.id, b)).modeles.find((m) => m.type === "confirmation" && m.langue === "de")).toMatchObject({ perso: false, sujet: "Ihre Buchung ist bestätigt" });
    await expect(enregistrerModele(cave.id, "confirmation", "de", { sujet: " ", texte: "x" }, b)).rejects.toThrow("vides");
  });

  it("deux onglets sur les réglages : l'ancien n'écrase rien, le même onglet enregistre deux fois de suite", async () => {
    const cave = await nouvelleCave("reglages-onglets");
    const saisie = { email: "Cave@Exemple.ch", telephone: "027 000 00 00", signature: "Claire", alertes: ["resume" as const, "annulation" as const], bilanDuMois: true, lienAvisGoogle: "" };
    const affichee = empreinteMessages(cave);
    const apres = await enregistrerReglagesMessages(cave.id, saisie, b, affichee);
    expect(empreinteMessages((await trouverCave("reglages-onglets", b))!)).toBe(apres);
    await expect(enregistrerReglagesMessages(cave.id, { ...saisie, telephone: "", bilanDuMois: false }, b, affichee)).rejects.toThrow(ReglagePerime);
    expect(await trouverCave("reglages-onglets", b)).toMatchObject({ telephone: "027 000 00 00", bilanDuMois: true });
    await enregistrerReglagesMessages(cave.id, { ...saisie, signature: "Pierre" }, b, apres);
    expect((await trouverCave("reglages-onglets", b))!.signature).toBe("Pierre");
  });

  it("deux onglets sur un modèle : l'ancien n'écrase rien, même au tout premier enregistrement et au même instant", async () => {
    const cave = await nouvelleCave("modele-onglets");
    const lire = async () => (await lireModeles(cave.id, b)).modeles.find((m) => m.type === "confirmation" && m.langue === "de")!;
    const depart = empreinteModele(await lire());
    const essais = await Promise.allSettled(["Eins", "Zwei"].map((sujet) => enregistrerModele(cave.id, "confirmation", "de", { sujet, texte: "Text" }, b, depart)));
    const ecrit = essais.findIndex((e) => e.status === "fulfilled");
    expect(essais.map((e) => e.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((essais[1 - ecrit] as PromiseRejectedResult).reason).toBeInstanceOf(ReglagePerime);
    const apres = (essais[ecrit] as PromiseFulfilledResult<string>).value;
    expect(await lire()).toMatchObject({ sujet: ["Eins", "Zwei"][ecrit], perso: true });
    expect(empreinteModele(await lire())).toBe(apres);
    await enregistrerModele(cave.id, "confirmation", "de", { sujet: "Drei", texte: "Text" }, b, apres);
    expect((await lire()).sujet).toBe("Drei");
    await expect(retablirModele(cave.id, "confirmation", "de", b, apres)).rejects.toThrow(ReglagePerime);
    expect((await lire()).sujet).toBe("Drei");
    // Un double toucher : le second trouve le texte déjà rétabli, sans fausse alerte.
    const trois = empreinteModele(await lire());
    await Promise.all([1, 2].map(() => retablirModele(cave.id, "confirmation", "de", b, trois)));
    expect((await lire()).perso).toBe(false);
  });

  it("un téléphone de cave incomplet est refusé, comme au premier pas (V2)", async () => {
    const cave = await nouvelleCave("reglages-tel");
    await expect(enregistrerReglagesMessages(cave.id, { email: "", telephone: "027 55", signature: "", alertes: [] }, b)).rejects.toThrow("numéro");
  });

  it("alertes coupées : rien n'est préparé ; adresse invalide refusée ; un modèle d'une autre cave ne s'applique pas", async () => {
    const cave = await nouvelleCave("reglages");
    await expect(enregistrerReglagesMessages(cave.id, { email: "pas une adresse", telephone: "", signature: "", alertes: [] }, b)).rejects.toThrow("pas valable");
    await enregistrerReglagesMessages(cave.id, { email: "Cave@Exemple.ch", telephone: "027 000 00 00", signature: "Pierre et Claire", alertes: [] }, b);
    const relue = (await trouverCave("reglages", b))!;
    expect(relue).toMatchObject({ email: "cave@exemple.ch", signature: "Pierre et Claire", alertes: [] });
    const o = await degustation(relue);
    const { id } = await creerReservation(relue, saisie(o, { date: "2026-12-09" }), MAINTENANT, b);
    await annulerParVisiteur(relue, await jetonDe(relue, id), MAINTENANT, b);
    expect(await alertesDe(relue)).toHaveLength(0);
    const autre = await nouvelleCave("reglages-autre");
    expect((await lireModeles(autre.id, b)).modeles.every((m) => !m.perso)).toBe(true);
  });
});

describe("Audit du 5.12.2026 — n° 9", () => {
  it("la tâche du soir lancée deux fois au même instant : un seul rappel par visiteur", async () => {
    const SOIR = new Date("2026-12-07T17:00:00Z");
    const cave = await nouvelleCave("soir-double");
    const o = await degustation(cave);
    const r = await creerReservation(cave, saisie(o), MAINTENANT, b);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ creeeLe: MAINTENANT }).where(eq(reservations.id, r.id)), b);
    const faits = await Promise.all([1, 2, 3, 4].map(() => preparerSoir(cave, SOIR, b)));
    expect(faits.reduce((n, f) => n + f.rappels, 0)).toBe(1);
    expect((await messagesDe(cave, r.id)).filter((m) => m.type === "rappel")).toHaveLength(1);
  });
});

it("confirmation retenue sans tentative, puis envoyée après validation", async () => {
  const cave = await nouvelleCave("verification");
  const { id } = await creerReservation(cave, saisie(await degustation(cave)), MAINTENANT, b);
  const { envoyer, envoyes } = boite();
  const options = { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer };
  for (const validation of ["en_attente", "refusee"] as const) {
    await avecCave(cave.id, tx => tx.update(caves).set({ validation }).where(eq(caves.id, cave.id)), b);
    await envoyerPourCave(cave, options, b);
    expect((await messagesDe(cave, id))[0]).toMatchObject({ etat: "a_envoyer", tentatives: 0 });
    expect(envoyes).toHaveLength(0);
  }
  await avecCave(cave.id, tx => tx.update(caves).set({ validation: "validee" }).where(eq(caves.id, cave.id)), b);
  await envoyerPourCave(cave, options, b);
  expect(envoyes).toHaveLength(1);
});

it("avant validation les alertes restent à l'adresse confirmée, même si le contact public change", async () => {
  const cave = await nouvelleCave("alerte-privee", { validation: "en_attente", email: "tiers@example.org" });
  const { id } = await creerReservation(cave, saisie(await degustation(cave)), MAINTENANT, b);
  await avecCave(cave.id, async tx => {
    await tx.insert(membres).values({ caveId: cave.id, nom: "Claire", email: "claire@example.org", role: "proprietaire", conditionsAccepteesLe: MAINTENANT });
    await tx.insert(messagesCave).values({ caveId: cave.id, reservationId: id, type: "nouvelle", details: {} });
  }, b);
  const { envoyer, envoyes } = boite();
  await envoyerPourCave(cave, { maintenant: MAINTENANT, config: { ...TEST, mode: "reel" }, adresse: ADRESSE, envoyer }, b);
  expect(envoyes.map(m => m.a.email)).toEqual(["claire@example.org"]);
});

it("la validation clôt les confirmations, rappels et mercis dépassés sans envoi", async () => {
  const cave = await nouvelleCave("perimee", { validation: "en_attente", origine: "inscription" });
  const { id } = await creerReservation(cave, saisie(await degustation(cave)), MAINTENANT, b);
  await avecCave(cave.id, tx => tx.insert(messagesVisiteur).values((["rappel", "remerciement"] as const).map(type => ({
    caveId: cave.id, reservationId: id, type, langue: "fr" as const, details: {},
  }))), b);
  expect(await deciderInscription(cave.slug, "validee", b, new Date("2026-12-08T09:01:00Z"))).toBe(true);
  const lignes = await messagesDe(cave, id);
  expect(lignes).toHaveLength(3);
  const traces = await avecCave(cave.id, tx => tx.select().from(journal).where(eq(journal.action, "message_perime")), b);
  expect(traces.map(t => t.objetId)).toEqual([id, id, id]);
  for (const m of lignes) expect(m).toMatchObject({ etat: "bloque", erreur: expect.stringContaining("visite passée") });
});

it("la suspension d’une cave manuelle retient les messages même si son état a été lu avant", async () => {
  const cave = await nouvelleCave("suspendue");
  const { id } = await creerReservation(cave, saisie(await degustation(cave)), MAINTENANT, b);
  const { envoyer, envoyes } = boite();
  const options = { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer };
  expect(await deciderInscription(cave.slug, "en_attente", b)).toBe(true);
  await envoyerPourCave(cave, options, b);
  expect(envoyes).toHaveLength(0);
  expect((await messagesDe(cave, id))[0]).toMatchObject({ etat: "a_envoyer", tentatives: 0 });
  expect(await deciderInscription(cave.slug, "validee", b, MAINTENANT)).toBe(true);
  await envoyerPourCave(cave, options, b);
  expect(envoyes).toHaveLength(1);
});

it("une saisie de la cave garde son délai exact après modification de l’offre", async () => {
  const cave = await nouvelleCave("delai-fige");
  const o = await degustation(cave);
  const { id } = await creerReservation(cave, saisie(o), MAINTENANT, b);
  const jeton = await jetonDe(cave, id);
  await avecCave(cave.id, (tx) => tx.update(offres).set({ annulationGratuiteHeures: 48 }).where(eq(offres.id, o)), b);
  await avecCave(cave.id, (tx) => tx.update(reservations).set({ creeeLe: MAINTENANT }).where(eq(reservations.id, id)), b);
  const limite = new Date("2026-12-07T09:00:00Z");
  await preparerSoir(cave, limite, b);
  const { envoyer, envoyes } = boite();
  await envoyerPourCave(cave, { maintenant: limite, config: TEST, adresse: ADRESSE, envoyer }, b);
  expect(envoyes.find((e) => e.sujet.startsWith("Ihr Besuch"))?.texte).toContain("noch online stornieren");
  expect(await lireParJeton(cave, jeton, limite, b)).toMatchObject({ etat: "modifiable", annulationGratuiteHeures: 24 });
  expect((await lireParJeton(cave, jeton, new Date(+limite + 1), b))!.etat).toBe("trop_tard");
});

describe("D-152 — la cave recopie son carnet : aucune confirmation ne part", () => {
  const types = async (cave: Cave, id: string) => (await messagesDe(cave, id)).map((m) => m.type).sort();
  const creation = async (cave: Cave, id: string) => {
    const [l] = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b);
    return [l.action, (l.details as { marque?: string }).marque];
  };

  it("vingt lignes : aucun message, la marque au journal, et la fiche le dit", async () => {
    const cave = await nouvelleCave("carnet");
    const o = await degustation(cave);
    const ids: string[] = [];
    // Avec e-mail, téléphone seul, sans contact, et une cliente déjà connue par son e-mail.
    const contacts = ["katrin@test.ch", "079 111 22 33", "", "katrin@test.ch"];
    for (let i = 0; i < 20; i++) {
      const s = saisie(o, { marque: "reprise", adultes: 1, heure: i % 2 ? "10:00" : "15:00", nom: `Client ${i}`, contact: contacts[i % 4] });
      ids.push((await creerReservation(cave, s, MAINTENANT, b)).id);
    }
    for (const id of ids) {
      expect(await types(cave, id)).toEqual([]);
      expect(await creation(cave, id)).toEqual(["creee", "reprise"]);
    }
    expect((await lireReservation(cave.id, ids[0], b))!.historique[0].libelle).toBe("Réservation recopiée du carnet : confirmation non envoyée");
    const { envoyes, envoyer } = boite();
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toEqual([]);
    // Rien à signaler dans « À faire », et rien chez la voisine.
    expect((await lireJournee(cave.id, MARDI, b, MAINTENANT)).nonPartis).toEqual([]);
    expect(await lireReservation((await nouvelleCave("carnet-voisine")).id, ids[0], b)).toBeNull();
    // Case décochée : la confirmation est préparée comme avant.
    expect(await types(cave, (await creerReservation(cave, saisie(o, { date: "2026-12-09" }), MAINTENANT, b)).id)).toEqual(["confirmation"]);
  });

  it("ensuite tout reprend : rappel avec son lien, déplacement et annulation annoncés, sauf une erreur de saisie", async () => {
    const cave = await nouvelleCave("carnet-suite");
    const o = await degustation(cave);
    const recopier = async (m: Partial<NouvelleReservation> = {}) => (await creerReservation(cave, saisie(o, { marque: "reprise", ...m }), MAINTENANT, b)).id;
    const rappelee = await recopier();
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ creeeLe: MAINTENANT }).where(eq(reservations.id, rappelee)), b);
    const soir = new Date("2026-12-07T17:00:00Z");
    expect(await preparerSoir(cave, soir, b)).toMatchObject({ rappels: 1 });
    const { envoyes, envoyer } = boite();
    await envoyerPourCave(cave, { maintenant: soir, config: TEST, adresse: ADRESSE, envoyer }, b);
    const rappel = envoyes.find((e) => e.a.email === "katrin@test.ch")!;
    expect(rappel.texte).toContain((await lireReservation(cave.id, rappelee, b))!.jeton);

    const deplacee = await recopier({ date: "2026-12-10" });
    await deplacerReservation(cave, deplacee, "2026-12-11", "15:00", MAINTENANT, b);
    expect(await types(cave, deplacee)).toEqual(["modification"]);
    const annulee = await recopier({ date: "2026-12-10" });
    await annulerReservation(cave.id, annulee, MOTIF_VISITEUR, "", b, MAINTENANT);
    expect(await types(cave, annulee)).toEqual(["annulation"]);
    const doublon = await recopier({ date: "2026-12-10" });
    await annulerReservation(cave.id, doublon, MOTIF_ERREUR, "", b, MAINTENANT);
    expect(await types(cave, doublon)).toEqual([]);
  });

  it("offre sur devis : marquée aussi ; même saisie renvoyée décochée : une réservation, aucun message", async () => {
    const cave = await nouvelleCave("carnet-devis");
    const devis = await degustation(cave, { modePrix: "sur_devis", prix: "" });
    expect(await creation(cave, (await creerReservation(cave, saisie(devis, { marque: "reprise" }), MAINTENANT, b)).id)).toEqual(["demande_creee", "reprise"]);
    const o = await degustation(cave);
    const s = saisie(o, { cleSoumission: crypto.randomUUID() });
    const { id } = await creerReservation(cave, { ...s, marque: "reprise" }, MAINTENANT, b);
    expect(await creerReservation(cave, s, MAINTENANT, b)).toMatchObject({ id, deja: true });
    expect(await types(cave, id)).toEqual([]);
  });
});

describe("La semaine des testeurs (25.12.2026)", () => {
  /** Une dégustation avec une planchette traduite ; la réservation en prend deux. */
  async function avecPlanchette(slug: string) {
    const cave = await nouvelleCave(slug);
    const o = await degustation(cave, { options: [{ nom: "Planchette", prix: "18" }] });
    await avecCave(cave.id, (tx) => tx.update(offreTextes).set({ options: ["Walliser Platte"] }).where(eq(offreTextes.langue, "de")), b);
    const [option] = await avecCave(cave.id, (tx) => tx.select().from(offreOptions).where(eq(offreOptions.offreId, o)), b);
    const { id } = await creerReservation(cave, saisie(o, { options: [{ optionId: option.id, quantite: 2 }], remarques: "Chaise roulante" }), MAINTENANT, b);
    return { cave, o, id };
  }

  it("S5 — les options, dans la langue du visiteur, dans la confirmation et sur le lien personnel", async () => {
    const { cave, id } = await avecPlanchette("options");
    const [m] = await messagesDe(cave, id);
    expect((await apercuMessage(cave, m.id, b))!.texte).toContain("Zusatzangebote: 2\u00a0× Walliser Platte");
    const r = (await lireParJeton(cave, await jetonDe(cave, id), MAINTENANT, b))!;
    expect(r.options).toEqual([{ nom: "Walliser Platte", quantite: 2 }]);
  });

  it("l'aperçu du prix d'un groupe montre les options, comme le message envoyé", async () => {
    const cave = await nouvelleCave("devis-options");
    const o = await degustation(cave, { type: "groupe", titre: "Sortie", modePrix: "sur_devis", prix: "", prixEnfant: "", duree: "", options: [{ nom: "Planchette", prix: "18" }] }, "Ausflug");
    await avecCave(cave.id, (tx) => tx.update(offreTextes).set({ options: ["Walliser Platte"] }).where(eq(offreTextes.langue, "de")), b);
    const [option] = await avecCave(cave.id, (tx) => tx.select().from(offreOptions).where(eq(offreOptions.offreId, o)), b);
    const { id } = await creerReservation(cave, saisie(o, { options: [{ optionId: option.id, quantite: 2 }] }), MAINTENANT, b);
    expect((await lireReservation(cave.id, id, b, cave.adresse))!.devisVisiteur!.options).toEqual([{ nom: "Walliser Platte", quantite: 2 }]);
  });

  it("S14 et V6 — l'alerte et le résumé du soir donnent options et remarque ; l'alerte, le contact", async () => {
    const { cave, id } = await avecPlanchette("alerte-complete");
    const autre = await avecPlanchette("alerte-autre");
    await avecCave(cave.id, (tx) => tx.insert(messagesCave).values([
      { caveId: cave.id, reservationId: id, type: "nouvelle", details: {} }, { caveId: cave.id, jour: MARDI, type: "resume" },
    ]), b);
    const { envoyer, envoyes } = boite();
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: { ...TEST, mode: "reel" }, adresse: ADRESSE, envoyer }, b);
    const alerte = envoyes.find((e) => e.sujet.startsWith("Nouvelle réservation"))!;
    for (const mot of ["2\u00a0× Planchette", "« Chaise roulante »", "katrin@test.ch"]) expect(alerte.texte).toContain(mot);
    const resume = envoyes.find((e) => e.sujet.startsWith("Demain"))!;
    expect(resume.texte).toContain("allemand · 2\u00a0× Planchette · « Chaise roulante »");
    expect(resume.texte.match(/Katrin/g)).toHaveLength(1);
    expect((await messagesDe(autre.cave, autre.id))[0].etat).toBe("a_envoyer");
  });

  it("S12 — refuser une demande jamais confirmée : le message parle de la demande ; annuler une réservation, de la réservation", async () => {
    const cave = await nouvelleCave("refus");
    const devis = await degustation(cave, { type: "groupe", titre: "Sortie", modePrix: "sur_devis", prix: "", prixEnfant: "", duree: "" }, "Ausflug");
    const { id } = await creerReservation(cave, saisie(devis), MAINTENANT, b);
    await annulerReservation(cave.id, id, "Caveau fermé", "Venez plutôt à 16 heures", b, MAINTENANT);
    const refusee = (await messagesDe(cave, id)).find((m) => m.type === "annulation")!;
    const lu = (await apercuMessage(cave, refusee.id, b))!;
    expect(lu.sujet).toContain("Ihre Anfrage konnte nicht angenommen werden");
    expect(lu.texte).toContain("Venez plutôt à 16 heures");
    const ferme = await creerReservation(cave, saisie(await degustation(cave)), MAINTENANT, b);
    await annulerReservation(cave.id, ferme.id, "Météo", "", b, MAINTENANT);
    const annulee = (await messagesDe(cave, ferme.id)).find((m) => m.type === "annulation")!;
    expect((await apercuMessage(cave, annulee.id, b))!.sujet).toContain("Ihre Buchung wurde storniert");
  });

  it("V3 — les clients sans e-mail se comptent à part, une fois chacun ; une alerte sans adresse reste « non envoyée »", async () => {
    const cave = await nouvelleCave("sans-email", { email: null });
    const o = await degustation(cave);
    const { id } = await creerReservation(cave, saisie(o, { contact: "079 555 01 20" }), MAINTENANT, b);
    await creerReservation(cave, saisie(o, { heure: "15:00" }), MAINTENANT, b);
    await annulerReservation(cave.id, id, "Météo", "", b, MAINTENANT);
    await avecCave(cave.id, (tx) => tx.insert(messagesCave).values({ caveId: cave.id, jour: MARDI, type: "resume" }), b);
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: TEST, adresse: ADRESSE, envoyer: boite().envoyer }, b);
    expect(await compterEnvois(cave.id, b)).toMatchObject({ etats: { envoye: 1, bloque: 1 }, sansEmail: 1 });
    // L'adresse arrive après coup : le client a un e-mail, son message reste un envoi qui n'est pas parti.
    await avecCave(cave.id, (tx) => tx.update(visiteurs).set({ email: "apres@test.ch" }).where(eq(visiteurs.telephone, "+41795550120")), b);
    expect((await compterEnvois(cave.id, b)).sansEmail).toBe(0);
  });
});

describe("E4.5 — pas de résumé pour une journée vide", () => {
  const SOIR = new Date("2026-12-07T17:00:00Z");
  const poser = async (slug: string, statuts: (typeof reservations.$inferSelect)["statut"][], m: Partial<typeof caves.$inferInsert> = {}) => {
    const cave = await nouvelleCave(slug, m);
    const o = await degustation(cave);
    for (const statut of statuts) {
      const { id } = await creerReservation(cave, saisie(o, { contact: "" }), MAINTENANT, b);
      await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut }).where(eq(reservations.id, id)), b);
    }
    return { cave, o };
  };

  it("demain vide, ou seulement des annulées : rien ; une confirmée ou une demande : un résumé", async () => {
    expect((await preparerSoir((await poser("vide", [])).cave, SOIR, b)).resume).toBe(false);
    expect((await preparerSoir((await poser("annulees", ["annulee_cave", "annulee_visiteur"])).cave, SOIR, b)).resume).toBe(false);
    expect((await preparerSoir((await poser("une-confirmee", ["confirmee"])).cave, SOIR, b)).resume).toBe(true);
    // La demande seule : un résumé, mais aucun rappel au visiteur.
    expect(await preparerSoir((await poser("une-demande", ["demandee"])).cave, SOIR, b)).toMatchObject({ resume: true, rappels: 0 });
    expect((await preparerSoir((await poser("decochee", ["confirmee"], { alertes: [] })).cave, SOIR, b)).resume).toBe(false);
  });

  it("tâche relancée après une réservation tardive : un seul résumé", async () => {
    const { cave, o } = await poser("tardive", []);
    expect((await preparerSoir(cave, SOIR, b)).resume).toBe(false);
    await creerReservation(cave, saisie(o), SOIR, b);
    expect((await preparerSoir(cave, SOIR, b)).resume).toBe(true);
    expect((await preparerSoir(cave, SOIR, b)).resume).toBe(false);
    expect((await alertesDe(cave)).filter((a) => a.type === "resume")).toHaveLength(1);
  });
});

describe("Une cave de démonstration n'écrit à personne, même en réel", () => {
  const REEL = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test" });
  const REEL_ET_TEST = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.test", EMAILS_ADRESSES_TEST: "sam@test.ch" });

  it("confirmation, puis alerte vers une adresse changée : simulées ; avec une adresse de test, tout y va", async () => {
    const cave = await nouvelleCave("demo-reel", { demonstration: true });
    const o = await degustation(cave);
    const { id } = await creerReservation(cave, saisie(o, { contact: "tiers@exemple.ch" }), MAINTENANT, b);
    const { envoyes, envoyer } = boite();
    await envoyerPourCave(cave, { maintenant: MAINTENANT, config: REEL, adresse: ADRESSE, envoyer }, b);
    await enregistrerReglagesMessages(cave.id, { email: "autre-tiers@exemple.ch", telephone: "027 000 00 00", signature: "", alertes: ["annulation"] }, b);
    const changee = (await trouverCave("demo-reel", b))!;
    await annulerParVisiteur(changee, await jetonDe(cave, id), MAINTENANT, b);
    await envoyerPourCave(changee, { maintenant: MAINTENANT, config: REEL, adresse: ADRESSE, envoyer }, b);
    expect(envoyes).toEqual([]);
    expect((await messagesDe(cave, id)).map((m) => m.etat)).toEqual(["simule", "simule"]);
    expect((await alertesDe(cave)).map((m) => m.etat)).toEqual(["simule"]);

    await creerReservation(changee, saisie(o, { contact: "tiers@exemple.ch", heure: "15:00" }), MAINTENANT, b);
    await envoyerPourCave(changee, { maintenant: MAINTENANT, config: REEL_ET_TEST, adresse: ADRESSE, envoyer }, b);
    expect(envoyes.map((e) => e.a.email)).toEqual(["sam@test.ch"]);
    expect(envoyes[0].repondreA).toBeNull();
  });

  it("tâche du soir : rappel, merci et résumé d'une démo simulés, ceux d'une cave ordinaire envoyés", async () => {
    const SOIR = new Date("2026-12-08T17:00:00Z");
    for (const [slug, demonstration] of [["soir-demo", true], ["soir-vraie", false]] as const) {
      const cave = await nouvelleCave(slug, { demonstration });
      const o = await degustation(cave);
      const venue = await creerReservation(cave, saisie(o, { date: "2026-12-09", contact: `demain@${slug}.ch` }), MAINTENANT, b);
      const hier = await creerReservation(cave, saisie(o, { date: "2026-12-08", contact: `hier@${slug}.ch` }), MAINTENANT, b);
      await avecCave(cave.id, async (tx) => {
        await tx.update(reservations).set({ creeeLe: MAINTENANT }).where(eq(reservations.id, venue.id));
        await tx.update(reservations).set({ creeeLe: MAINTENANT, statut: "venue", date: "2026-12-07" }).where(eq(reservations.id, hier.id));
        await tx.delete(messagesVisiteur);
      }, b);
    }
    const { envoyes, envoyer } = boite();
    await soirPourToutes({ maintenant: SOIR, config: REEL, adresse: ADRESSE, envoyer }, b);
    expect(envoyes.map((e) => e.a.email).filter((a) => a.includes("soir-demo"))).toEqual([]);
    expect(envoyes.map((e) => e.a.email).filter((a) => a.includes("soir-vraie")).sort()).toEqual(["bonjour@soir-vraie.test", "demain@soir-vraie.ch", "hier@soir-vraie.ch"]);
  });
});
