// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { agendasExternes, caves, evenementsExternes, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterFermeture, ajouterHoraires, changerModeDisponibilite, definirIncompatibles } from "./calendrier";
import { creerReservation, deplacerReservation, lireReservation, modifierReservation, SaisieReservationRefusee, type NouvelleReservation } from "./reservations";
import { changerHeureParVisiteur } from "./lien-personnel";
import { lireModule, reserverEnLigne } from "./en-ligne";
import { placesEntre } from "./demandes";
import { lireJournee } from "./jour";
import { fluxReservations, jetonFlux } from "./agendas";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { signerFormulaire } from "@/domaine/module/regles";
import { ajouterJours } from "@/domaine/calendrier/heure";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";

// Référence, E3 : la cave note une visite à une heure hors des horaires de l'offre. Le visiteur, jamais.
let b: Base;
let fermer: () => Promise<void>;
let cave: Cave;
let autreCave: Cave;
let offreId: string;
// Mardi 1er décembre 2026, 09:00 en Suisse. L'offre se réserve le mardi, à 10:00 et 15:00.
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
/** Un mardi différent par exemple : les places de l'un ne gênent pas l'autre. */
let semaine = 0;
const mardi = () => ajouterJours("2026-12-01", 7 * ++semaine);

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offre(c: Cave, titre: string) {
  const id = await creerOffre(
    c,
    schemaSaisieOffre.parse({
      type: "degustation", titre, description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0", duree: "60",
      personnesMin: "1", personnesMax: "12", languesParlees: ["fr"], confirmation: "immediate", delaiMinHeures: "24",
      annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [],
    }),
    b,
  );
  expect(await publierOffre(c, id, [], b)).toEqual({ ok: true });
  return id;
}

const saisie = (m: Partial<NouvelleReservation>): NouvelleReservation => ({
  offreId, date: "2026-12-08", heure: "14:30", heureLibre: true, adultes: 8, enfants: 0, nom: "Jean Rey",
  contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false, ...m,
});
const creer = (m: Partial<NouvelleReservation>, c = cave) => creerReservation(c, saisie(m), MAINTENANT, b);
const lire = async (id: string) => (await lireReservation(cave.id, id, b))!;
const modifs = { adultes: 8, enfants: 0, remarques: "", forcer: false };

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
  cave = await nouvelleCave("libre-a");
  autreCave = await nouvelleCave("libre-b");
  offreId = await offre(cave, "Dégustation");
  for (const heure of ["10:00", "15:00"]) await ajouterHoraires(cave.id, offreId, [2], heure, b);
});
afterAll(async () => fermer());

describe("saisir à une heure hors de la grille", () => {
  it("8 personnes à 14:30 : enregistrées à 14:30 avec le drapeau, refusées sans", async () => {
    const date = mardi();
    expect(await refus(creer({ date, heureLibre: undefined }))).toBe(MESSAGES_RESERVATION.heure);
    const { id } = await creer({ date });
    expect(await lire(id)).toMatchObject({ date, heure: "14:30", adultes: 8, statut: "confirmee", forcee: false });
  });
  it("dimanche à 15:00, jour sans créneau", async () => {
    const date = ajouterJours(mardi(), 5);
    expect(await lire((await creer({ date, heure: "15:00" })).id)).toMatchObject({ date, heure: "15:00" });
  });
  it("le délai minimum de l'offre (24 h) ne vaut pas pour la cave", async () => {
    await expect(creer({ date: "2026-12-01", heure: "14:30" })).resolves.toHaveProperty("id");
  });
  it("places dépassées à cette heure : refus, puis forcé", async () => {
    const date = mardi();
    await creer({ date });
    expect(await refus(creer({ date, adultes: 5 }))).toBe("Il reste 4 places sur ce créneau, pas 5.");
    expect(await lire((await creer({ date, adultes: 5, forcer: true })).id)).toMatchObject({ forcee: true });
  });
  it("jour fermé, offre incompatible, rendez-vous externe : refus, puis forcé", async () => {
    const [ferme, incompatible, externe] = [mardi(), mardi(), mardi()];
    await ajouterFermeture(cave.id, { du: ferme, au: ferme, motif: "Repos" }, b);
    const repas = await offre(cave, "Repas");
    await definirIncompatibles(cave.id, offreId, [repas], b);
    await creer({ offreId: repas, date: incompatible, heure: "14:00", adultes: 2 });
    await avecCave(cave.id, async (tx) => {
      const [ag] = await tx.insert(agendasExternes).values({ caveId: cave.id, nom: "Outlook", url: "https://example.com/a.ics" }).returning();
      await tx.insert(evenementsExternes).values({ caveId: cave.id, agendaId: ag.id, uid: "1", debut: new Date(`${externe}T13:00:00Z`), fin: new Date(`${externe}T14:00:00Z`) });
    }, b);
    for (const [date, message] of [[ferme, MESSAGES_RESERVATION.ferme], [incompatible, MESSAGES_RESERVATION.occupe], [externe, MESSAGES_RESERVATION.externe]]) {
      expect(await refus(creer({ date }))).toBe(message);
      expect(await lire((await creer({ date, forcer: true })).id)).toMatchObject({ heure: "14:30", forcee: true });
    }
  });
  it("heure mal formée ou inexistante : refusée, même forcée", async () => {
    const date = mardi();
    for (const heure of ["", "14h30", "24:00", "14:30:00"]) expect(await refus(creer({ date, heure, forcer: true }))).toBe(MESSAGES_RESERVATION.date);
    expect(await refus(creer({ date: "2027-03-28", heure: "02:30", forcer: true }))).toBe(MESSAGES_RESERVATION.date);
  });
  it("heure passée : refusée sans la case, acceptée avec", async () => {
    const passe = { date: "2026-11-29", heure: "14:30" };
    expect(await refus(creer({ ...passe, forcer: true }))).toBe(MESSAGES_RESERVATION.passe);
    await expect(creer({ ...passe, passeConfirme: true })).resolves.toHaveProperty("id");
  });
  it("300 jours : acceptés ; 730 aussi ; 731 refusés, même forcés", async () => {
    const dans = (n: number) => ajouterJours("2026-12-01", n);
    for (const n of [300, 730]) await expect(creer({ date: dans(n) })).resolves.toHaveProperty("id");
    expect(await refus(creer({ date: dans(731), forcer: true }))).toBe(MESSAGES_RESERVATION.tropLoin);
  });
  it("drapeau à 10:00 : compte dans la grille", async () => {
    const date = mardi();
    await creer({ date, heure: "10:00" });
    expect(await refus(creer({ date, heure: "10:00", heureLibre: undefined, adultes: 5 }))).toBe("Il reste 4 places sur ce créneau, pas 5.");
  });
  it("deux saisies simultanées de 8 : une seule passe", async () => {
    const date = mardi();
    const r = await Promise.allSettled([creer({ date }), creer({ date })]);
    expect(r.map((x) => x.status).sort()).toEqual(["fulfilled", "rejected"]);
  });
  it("le même formulaire envoyé deux fois : une seule réservation", async () => {
    const date = mardi();
    const cleSoumission = crypto.randomUUID();
    const [x, y] = await Promise.all([creer({ date, cleSoumission }), creer({ date, cleSoumission })]);
    expect(x.id).toBe(y.id);
    expect(await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.date, date)), b)).toHaveLength(1);
  });
  it("l'offre d'une autre cave est refusée", async () => {
    expect(await refus(creer({ date: mardi() }, autreCave))).toBe(MESSAGES_RESERVATION.offre);
  });
  it("offre sur demande : toute heure, sans drapeau, comme avant", async () => {
    const id = await offre(cave, "Sortie");
    await changerModeDisponibilite(cave.id, id, "sur_demande", b);
    await expect(creer({ offreId: id, date: mardi(), heure: "17:20", heureLibre: undefined })).resolves.toHaveProperty("id");
  });
});

describe("l'heure libre reste à la cave", () => {
  it("invisible sur la page du visiteur et pour l'assistant, refusée à la réservation en ligne", async () => {
    const date = mardi();
    await creer({ date });
    const m = await lireModule(cave, "fr", MAINTENANT, { offreId, mois: date.slice(0, 7) }, b);
    expect(m.jours.find((j) => j.date === date)!.creneaux.map((c) => c.heure)).toEqual(["10:00", "15:00"]);
    const { creneaux } = await placesEntre(cave, date, date, MAINTENANT, b);
    expect(creneaux.filter((p) => p.offreId === offreId).map((p) => p.heure)).toEqual(["10:00", "15:00"]);
    const cle = "cle-de-test";
    const enLigne = (heure: string) =>
      reserverEnLigne(cave, {
        offreId, date, heure, adultes: 2, enfants: 0, options: [], nom: "Anna", email: "anna@example.com", telephone: "", remarques: "", accord: false,
        cleSoumission: crypto.randomUUID(), langue: "fr", jetonFormulaire: signerFormulaire(new Date(MAINTENANT.getTime() - 10_000), cle), piege: "",
        // Un visiteur qui ajoute le drapeau à la main n'obtient rien de plus.
        ...{ heureLibre: true },
      }, { maintenant: MAINTENANT, adresseIp: "203.0.113.9", cle }, b);
    expect(await enLigne("14:30")).toEqual({ ok: false, refus: "indisponible" });
    expect(await enLigne("15:00")).toMatchObject({ ok: true });
  });
  it("le visiteur ne déplace pas sa visite vers une heure libre", async () => {
    const date = mardi();
    const { id } = await creer({ date, heure: "10:00", heureLibre: undefined });
    await expect(changerHeureParVisiteur(cave, (await lire(id)).jeton, "14:30", MAINTENANT, b)).rejects.toThrow(MESSAGES_RESERVATION.heure);
  });
  it("présente dans la journée de la cave et dans son flux d'agenda", async () => {
    const date = mardi();
    const { id, numero } = await creer({ date });
    expect((await lireJournee(cave.id, date, b)).invites.map((i) => [i.id, i.heure])).toEqual([[id, "14:30"]]);
    const ics = (await fluxReservations(cave.slug, await jetonFlux(cave.id, b), MAINTENANT, b))!.replace(/\r\n /g, "");
    const evenement = ics.split("BEGIN:VEVENT").find((e) => e.includes(`reservation-${numero}@encave`));
    expect(evenement).toContain(`DTSTART:${date.replaceAll("-", "")}T133000Z`);
  });
});

describe("modifier et déplacer", () => {
  it("de 8 à 10 sans changer l'heure : acceptée sans drapeau, l'heure reste 14:30", async () => {
    const date = mardi();
    const { id } = await creer({ date });
    await modifierReservation(cave, id, { ...modifs, date, heure: "14:30", adultes: 10 }, MAINTENANT, b);
    expect(await lire(id)).toMatchObject({ date, heure: "14:30", adultes: 10 });
  });
  it("vers une autre heure libre : le drapeau est exigé", async () => {
    const date = mardi();
    const { id } = await creer({ date });
    expect(await refus(modifierReservation(cave, id, { ...modifs, date, heure: "16:30" }, MAINTENANT, b))).toBe(MESSAGES_RESERVATION.heure);
    await modifierReservation(cave, id, { ...modifs, date, heure: "16:30", heureLibre: true }, MAINTENANT, b);
    expect(await lire(id)).toMatchObject({ heure: "16:30" });
  });
  it("glisser : vers la grille, puis vers un jour sans créneau", async () => {
    const date = mardi();
    const { id } = await creer({ date });
    await deplacerReservation(cave, id, date, "15:00", MAINTENANT, b);
    expect(await lire(id)).toMatchObject({ date, heure: "15:00" });
    await deplacerReservation(cave, id, ajouterJours(date, 1), "15:00", MAINTENANT, b);
    expect(await lire(id)).toMatchObject({ date: ajouterJours(date, 1), heure: "15:00", forcee: false });
  });
  it("glisser ne force jamais : jour fermé et places dépassées refusés, la visite ne bouge pas", async () => {
    const [date, ferme] = [mardi(), mardi()];
    await ajouterFermeture(cave.id, { du: ferme, au: ferme, motif: "Repos" }, b);
    await creer({ date });
    const { id } = await creer({ date, heure: "10:00" });
    expect(await refus(deplacerReservation(cave, id, ferme, "14:30", MAINTENANT, b))).toBe(MESSAGES_RESERVATION.ferme);
    expect(await refus(deplacerReservation(cave, id, date, "14:30", MAINTENANT, b))).toBe("Il reste 4 places sur ce créneau, pas 8.");
    expect(await lire(id)).toMatchObject({ date, heure: "10:00" });
  });
});
