// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, fermetures, journal, offreHoraires } from "./schema";
import { archiverOffre, creerOffre, dupliquerOffre, lireOffre, publierOffre, trouverCave, type Cave } from "./offres";
import {
  ajouterDateOffre,
  ajouterFermeture,
  ajouterHoraires,
  deplacerDateOffre,
  basculerHoraire,
  bloquerCreneau,
  chargerCalendrier,
  changerModeDisponibilite,
  contexteDe,
  debloquerCreneau,
  definirIncompatibles,
  retirerDateOffre,
  retirerFermeture,
  SaisieCalendrierRefusee,
} from "./calendrier";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { creneauxAVenir, creneauxDuJour, etatOffreCalendrier } from "@/domaine/calendrier/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
const MAINTENANT = new Date("2026-12-01T08:00:00Z");

async function nouvelleCave(slug: string, horizonJours = 180): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

const saisie = (type = "degustation") =>
  schemaSaisieOffre.parse({
    type, titre: "Offre", description: "", modePrix: "gratuit", prix: "", prixEnfant: "", duree: "90",
    personnesMin: "1", personnesMax: "10", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [],
  });

async function offrePubliee(cave: Cave, type = "degustation") {
  const id = await creerOffre(cave, saisie(type), b);
  await publierOffre(cave, id, [], b);
  return id;
}

async function aVenir(cave: Cave, offreId: string) {
  const { offres, dispo } = await chargerCalendrier(cave.id, b);
  const o = offres.find((x) => x.id === offreId)!;
  return creneauxAVenir(o, offres, dispo, contexteDe(cave, MAINTENANT), "2026-12-01", cave.horizonJours);
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("cal-a");
  caveB = await nouvelleCave("cal-b");
}, 60_000);
afterAll(async () => fermer?.());

describe("Mode de disponibilité", () => {
  it("nouvelle offre : événement → dates, groupe → sur demande, dégustation → réguliers", async () => {
    const modes = [];
    for (const t of ["evenement", "groupe", "degustation"]) {
      modes.push((await lireOffre(caveA.id, await creerOffre(caveA, saisie(t), b), b))!.modeDisponibilite);
    }
    expect(modes).toEqual(["dates", "sur_demande", "reguliers"]);
  });
  it("E2.3 sur demande : publiée sans créneau, elle devient réservable", async () => {
    const id = await offrePubliee(caveA);
    await changerModeDisponibilite(caveA.id, id, "sur_demande", b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(etatOffreCalendrier(o, 0)).toBe("reservable");
  });
});

describe("E2.1 horaires réguliers", () => {
  it("cocher puis décocher ; une seule ligne même en double ; journal à chaque fois", async () => {
    const id = await offrePubliee(caveA);
    expect(await aVenir(caveA, id)).toHaveLength(0);
    expect(await basculerHoraire(caveA.id, id, 2, "10:00", b)).toBe(true);
    await ajouterHoraires(caveA.id, id, [2, 3], "10:00", b);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(offreHoraires).where(sql`offre_id = ${id}`), b);
    expect(lignes).toHaveLength(2);
    expect((await aVenir(caveA, id)).length).toBeGreaterThan(40);
    expect(await basculerHoraire(caveA.id, id, 2, "10:00", b)).toBe(false);
    const actions = await avecCave(caveA.id, (tx) => tx.select({ a: journal.action }).from(journal).where(sql`objet_id = ${id}`), b);
    expect(actions.map((x) => x.a)).toEqual(expect.arrayContaining(["horaire_ajoute", "horaires_ajoutes", "horaire_retire"]));
  });
  it("heure invalide refusée", async () => {
    const id = await offrePubliee(caveA);
    await expect(basculerHoraire(caveA.id, id, 2, "25:00", b)).rejects.toBeInstanceOf(SaisieCalendrierRefusee);
  });
  it("dupliquer garde les horaires", async () => {
    const id = await offrePubliee(caveA);
    await ajouterHoraires(caveA.id, id, [6], "11:00", b);
    const copie = await dupliquerOffre(caveA.id, id, b);
    const { dispo } = await chargerCalendrier(caveA.id, b);
    expect(dispo.horaires.filter((h) => h.offreId === copie)).toEqual([{ offreId: copie, jour: 6, heure: "11:00" }]);
  });
  it("l'horizon de la cave borne les créneaux à venir", async () => {
    const proche = await nouvelleCave("cal-horizon", 7);
    const id = await offrePubliee(proche);
    await ajouterHoraires(proche.id, id, [1, 2, 3, 4, 5, 6, 7], "10:00", b);
    expect(await aVenir(proche, id)).toHaveLength(8);
  });
});

describe("E2.2 dates précises", () => {
  it("ajouter, lire, retirer ; une date passée est refusée", async () => {
    const id = await offrePubliee(caveA, "evenement");
    await ajouterDateOffre(caveA.id, id, "2026-12-18", "19:00", MAINTENANT, b);
    await ajouterDateOffre(caveA.id, id, "2026-12-18", "19:00", MAINTENANT, b);
    let { dispo } = await chargerCalendrier(caveA.id, b);
    const dates = dispo.dates.filter((d) => d.offreId === id);
    expect(dates).toHaveLength(1);
    expect((await aVenir(caveA, id)).map((c) => c.date)).toEqual(["2026-12-18"]);
    await expect(ajouterDateOffre(caveA.id, id, "2026-11-30", "19:00", MAINTENANT, b)).rejects.toThrow(/passée/);
    await retirerDateOffre(caveA.id, id, dates[0].id, b);
    ({ dispo } = await chargerCalendrier(caveA.id, b));
    expect(dispo.dates.filter((d) => d.offreId === id)).toHaveLength(0);
  });
});

describe("Glisser une date vers un autre jour", () => {
  it("même heure, nouveau jour ; refusé si passé ou déjà pris ; journalisé", async () => {
    const id = await offrePubliee(caveA, "evenement");
    await ajouterDateOffre(caveA.id, id, "2026-12-18", "19:00", MAINTENANT, b);
    await ajouterDateOffre(caveA.id, id, "2026-12-20", "19:00", MAINTENANT, b);
    const lire = async () => (await chargerCalendrier(caveA.id, b)).dispo.dates.filter((d) => d.offreId === id);
    const [dix8] = await lire();
    await deplacerDateOffre(caveA.id, id, dix8.id, "2026-12-19", MAINTENANT, b);
    expect((await lire()).map((d) => `${d.date} ${d.heure}`)).toEqual(["2026-12-19 19:00", "2026-12-20 19:00"]);
    await expect(deplacerDateOffre(caveA.id, id, dix8.id, "2026-12-20", MAINTENANT, b)).rejects.toThrow(/déjà un créneau/);
    await expect(deplacerDateOffre(caveA.id, id, dix8.id, "2026-11-20", MAINTENANT, b)).rejects.toThrow(/passée/);
    await expect(deplacerDateOffre(caveB.id, id, dix8.id, "2026-12-21", MAINTENANT, b)).rejects.toThrow(/n'existe pas/);
    const actions = await avecCave(caveA.id, (tx) => tx.select({ a: journal.action }).from(journal).where(sql`objet_id = ${id}`), b);
    expect(actions.map((x) => x.a)).toContain("date_deplacee");
  });
});

describe("E2.4 fermetures", () => {
  it("s'appliquent à toutes les offres de la cave, puis se retirent", async () => {
    const x = await offrePubliee(caveA);
    const y = await offrePubliee(caveA);
    await ajouterHoraires(caveA.id, x, [2], "10:00", b);
    await ajouterHoraires(caveA.id, y, [2], "15:00", b);
    const { id: f, reservations } = await ajouterFermeture(caveA.id, { du: "2026-12-15", au: "2026-12-15", motif: " Mise en bouteille " }, b);
    expect(reservations).toBe(0);
    const { offres, dispo } = await chargerCalendrier(caveA.id, b);
    const ctx = contexteDe(caveA, MAINTENANT);
    const jour = [x, y].flatMap((id) => creneauxDuJour(offres.find((o) => o.id === id)!, "2026-12-15", offres, dispo, ctx));
    expect(jour.map((c) => [c.etat, c.motif])).toEqual([["ferme", "Mise en bouteille"], ["ferme", "Mise en bouteille"]]);
    await retirerFermeture(caveA.id, f, b);
    expect((await chargerCalendrier(caveA.id, b)).dispo.fermetures.find((z) => z.id === f)).toBeUndefined();
  });
  it("le même envoi reçu deux fois (réseau coupé) : une seule fermeture, un autre motif en est une autre", async () => {
    const vacances = { du: "2027-08-02", au: "2027-08-06", motif: "Vacances d'été" };
    const deux = await Promise.all([ajouterFermeture(caveA.id, vacances, b), ajouterFermeture(caveA.id, { ...vacances, motif: " Vacances d'été " }, b)]);
    expect(deux[1].id).toBe(deux[0].id);
    const autre = await ajouterFermeture(caveA.id, { ...vacances, motif: "Travaux" }, b);
    expect(autre.id).not.toBe(deux[0].id);
    await retirerFermeture(caveA.id, deux[0].id, b);
    await retirerFermeture(caveA.id, autre.id, b);
  });
  it("plage à l'envers ou sans motif : refusée, rien d'écrit", async () => {
    await expect(ajouterFermeture(caveA.id, { du: "2027-03-07", au: "2027-03-01", motif: "Vacances" }, b)).rejects.toThrow(/avant/);
    await expect(ajouterFermeture(caveA.id, { du: "2027-03-01", au: "2027-03-07", motif: "" }, b)).rejects.toThrow(/motif/);
  });
});

describe("E2.7 bloquer un créneau", () => {
  it("bloquer puis débloquer ; un créneau qui n'existe pas ou passé est refusé", async () => {
    const id = await offrePubliee(caveA);
    await ajouterHoraires(caveA.id, id, [2], "10:00", b);
    await bloquerCreneau(caveA.id, id, "2026-12-08", "10:00", "Livraison", MAINTENANT, b);
    let c = (await aVenir(caveA, id)).find((x) => x.date === "2026-12-08");
    expect(c).toBeUndefined();
    await expect(bloquerCreneau(caveA.id, id, "2026-12-08", "11:00", "x", MAINTENANT, b)).rejects.toThrow(/pas de créneau/);
    await expect(bloquerCreneau(caveA.id, id, "2026-11-24", "10:00", "x", MAINTENANT, b)).rejects.toThrow(/passé/);
    await debloquerCreneau(caveA.id, id, "2026-12-08", "10:00", b);
    c = (await aVenir(caveA, id)).find((x) => x.date === "2026-12-08");
    expect(c?.etat).toBe("ouvert");
  });
});

describe("Offres incompatibles", () => {
  it("enregistrées dans un seul ordre, remplacées, jamais avec soi-même", async () => {
    const [x, y, z] = [await offrePubliee(caveA), await offrePubliee(caveA), await offrePubliee(caveA)];
    await definirIncompatibles(caveA.id, y, [x, z], b);
    await definirIncompatibles(caveA.id, y, [z], b);
    const { dispo } = await chargerCalendrier(caveA.id, b);
    const deY = dispo.incompatibles.filter((p) => p.includes(y));
    expect(deY).toHaveLength(1);
    expect(deY[0]).toEqual([y, z].sort());
    await expect(definirIncompatibles(caveA.id, y, [y], b)).rejects.toThrow(/elle-même/);
  });
  it("deux onglets : chacun change ce qu'il a coché ou décoché, le choix de l'autre reste", async () => {
    const [x, u, v, w] = [await offrePubliee(caveA), await offrePubliee(caveA), await offrePubliee(caveA), await offrePubliee(caveA)];
    const avec = async () => (await chargerCalendrier(caveA.id, b)).dispo.incompatibles.filter((p) => p.includes(x)).map((p) => p.find((id) => id !== x)).sort();
    await definirIncompatibles(caveA.id, x, [u], b, []);
    // Les deux onglets montrent « u » coché. Le premier ajoute « v », le second, resté ouvert, ajoute « w ».
    await definirIncompatibles(caveA.id, x, [u, v], b, [u]);
    await definirIncompatibles(caveA.id, x, [u, w], b, [u]);
    expect(await avec()).toEqual([u, v, w].sort());
    // Les deux décochent « u » ; un troisième coche ce qui l'est déjà.
    await definirIncompatibles(caveA.id, x, [], b, [u]);
    await definirIncompatibles(caveA.id, x, [], b, [u]);
    await definirIncompatibles(caveA.id, x, [v], b, []);
    expect(await avec()).toEqual([v, w].sort());
    // Une offre archivée n'est pas à l'écran : sa paire reste quand on enregistre autre chose.
    await archiverOffre(caveA.id, w, b);
    await definirIncompatibles(caveA.id, x, [v, u], b, [v]);
    expect(await avec()).toEqual([u, v, w].sort());
    await definirIncompatibles(caveA.id, x, [v], b, [u, v]);
    // Tout décocher vide la liste ; la paire vaut dans les deux sens.
    await definirIncompatibles(caveA.id, v, [], b, [x]);
    expect(await avec()).toEqual([w]);
  });
});

describe("Archiver", () => {
  it("les horaires restent, l'offre n'est plus réservable", async () => {
    const id = await offrePubliee(caveA);
    await ajouterHoraires(caveA.id, id, [2], "10:00", b);
    await archiverOffre(caveA.id, id, b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect((await chargerCalendrier(caveA.id, b)).dispo.horaires.some((h) => h.offreId === id)).toBe(true);
    expect(etatOffreCalendrier(o, (await aVenir(caveA, id)).length)).toBe("archivee");
  });
});

describe("Cloisonnement entre caves", () => {
  it("A ne voit rien du calendrier de B, et ne peut rien y écrire", async () => {
    const deB = await offrePubliee(caveB);
    await ajouterHoraires(caveB.id, deB, [2], "10:00", b);
    await ajouterFermeture(caveB.id, { du: "2027-01-01", au: "2027-01-02", motif: "B" }, b);
    const { dispo } = await chargerCalendrier(caveA.id, b);
    expect(dispo.horaires.some((h) => h.offreId === deB)).toBe(false);
    expect(dispo.fermetures.some((f) => f.motif === "B")).toBe(false);
    await expect(basculerHoraire(caveA.id, deB, 3, "10:00", b)).rejects.toThrow(/n'existe pas/);
    await expect(bloquerCreneau(caveA.id, deB, "2026-12-08", "10:00", "x", MAINTENANT, b)).rejects.toThrow(/n'existe pas/);
    await expect(changerModeDisponibilite(caveA.id, deB, "dates", b)).rejects.toThrow(/n'existe pas/);
    const deA = await offrePubliee(caveA);
    await expect(definirIncompatibles(caveA.id, deA, [deB], b)).rejects.toThrow(/n'existe pas/);
  });
  it("insertion directe avec la cave de B : refusée ; sans cave : rien de visible", async () => {
    await expect(
      avecCave(caveA.id, (tx) => tx.insert(fermetures).values({ caveId: caveB.id, du: "2027-01-01", au: "2027-01-01", motif: "x" }), b),
    ).rejects.toThrow();
    const vues = await sansCave((tx) => tx.select().from(fermetures), b);
    expect(vues).toHaveLength(0);
  });
});
