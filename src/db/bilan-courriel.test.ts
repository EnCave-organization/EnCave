// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq, sql } from "drizzle-orm";
import type { Email } from "@/connecteurs/brevo/client";
import { configEnvoi, TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { creerBaseDeTest } from "./base-de-test";
import { bilanDuMois, preparerBilan } from "./bilan";
import { avecCave, type Base } from "./client";
import { enregistrerReglagesMessages, envoyerPourCave, soirPourToutes } from "./notifications";
import { creerOffre, trouverCave, type Cave } from "./offres";
import { caves, messagesCave, messagesVisiteur, reservations, visiteurs } from "./schema";
import { caveAvecBilan } from "./soir";

let b: Base;
let fermer: () => Promise<void>;
const ADRESSE = "https://encave.test";
const ENV = { BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.test" };
const REEL = configEnvoi({ ...ENV, EMAILS_MODE: "reel" });
/** Le 1er juillet 2027 à 19:00 en Suisse, l'heure de la tâche du soir. */
const PREMIER = new Date("2027-07-01T17:00:00Z");
const juillet = (jour: number) => new Date(`2027-07-0${jour}T17:00:00Z`);

let n = 0;
async function nouvelleCave(m: Partial<typeof caves.$inferInsert> = {}): Promise<Cave> {
  const id = crypto.randomUUID();
  const slug = `bilan-${++n}`;
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: `Cave ${slug}`, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48,
        creeeLe: new Date("2027-01-04T09:00:00Z"), email: `bonjour@${slug}.test`, ...m,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

/** Des réservations du site pour 2 personnes, prises le 15 juin à midi, pour le 20. */
async function reserver(cave: Cave, combien: number, m: Partial<typeof reservations.$inferInsert> = {}) {
  const offreId = await creerOffre(cave, schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0", duree: "60", personnesMin: "1", personnesMax: "12",
    languesParlees: ["fr"], confirmation: "immediate", delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [],
  }), b);
  await avecCave(cave.id, async (tx) => {
    const [v] = await tx.insert(visiteurs).values({ caveId: cave.id, nom: "Jean Rey", email: `jean${++n}@example.com`, langue: "fr" }).returning();
    for (let i = 0; i < combien; i++) {
      await tx.insert(reservations).values({
        caveId: cave.id, offreId, visiteurId: v.id, date: "2027-06-20", heure: "10:00", adultes: 2, enfants: 0, langue: "fr",
        canal: "site", statut: "confirmee", annulationGratuiteHeures: 24, creeeLe: new Date("2027-06-15T10:00:00Z"), ...m,
      });
    }
  }, b);
}

const bilansDe = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(messagesCave).where(eq(messagesCave.type, "bilan")), b);

/** La tâche du soir de toutes les caves ; on ne garde que ce qui part à la cave essayée. */
async function soir(cave: Cave, maintenant: Date, { config = REEL, refus = false } = {}) {
  const envoyes: Email[] = [];
  const bilan = await soirPourToutes({
    maintenant, config, adresse: ADRESSE,
    envoyer: async (e) => {
      if (e.a.nom === cave.nom) {
        envoyes.push(e);
        if (refus) throw new Error("refus");
      }
      return { id: null };
    },
  }, b);
  return { envoyes, bilan };
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(() => fermer());

describe("E4.8 — préparer et envoyer le bilan du mois", () => {
  it("le 1er juillet, 3 réservations du site en juin : un bilan de juin, avec les chiffres de la commande", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    const { envoyes } = await soir(cave, PREMIER);
    const lignes = await bilansDe(cave);
    expect(lignes).toMatchObject([{ jour: "2027-06-01", etat: "envoye", destinataire: cave.email }]);
    expect(JSON.stringify(lignes[0].details)).not.toMatch(/Rey|example/);
    expect(envoyes).toHaveLength(1);
    const { bilan } = await bilanDuMois(cave.slug, "2027-06", { b, maintenant: PREMIER });
    expect(envoyes[0].sujet).toBe(`Juin : ${bilan.prises.parCanal.site} réservations arrivées sans appel`);
    expect(envoyes[0].texte).toContain(`- ${bilan.visites.personnes} personnes attendues (${bilan.visites.visites} visites)`);
    for (const page of ["reservations", "reglages/messages"]) expect(envoyes[0].texte).toContain(`${ADRESSE}/cave/${cave.slug}/${page}`);
  });

  it("relancée le même soir, deux fois en même temps, puis le 2 : un seul envoi", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    const essais = [...(await Promise.all([soir(cave, PREMIER), soir(cave, PREMIER)])), await soir(cave, PREMIER), await soir(cave, juillet(2))];
    expect(essais.flatMap((x) => x.envoyes)).toHaveLength(1);
    expect(await bilansDe(cave)).toHaveLength(1);
  });

  it("absente le 1er : part le 2 ou le 3, plus le 4", async () => {
    for (const [jour, attendu] of [[2, 1], [3, 1], [4, 0]]) {
      const cave = await nouvelleCave();
      await reserver(cave, 3);
      expect((await soir(cave, juillet(jour))).envoyes).toHaveLength(attendu);
      expect(await bilansDe(cave)).toHaveLength(attendu);
    }
  });

  it("le 31 mars à 22:30 UTC, on est le 1er avril en Suisse : bilan de mars", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3, { creeeLe: new Date("2027-03-10T10:00:00Z") });
    expect(await preparerBilan(cave, new Date("2027-03-31T22:30:00Z"), b)).toBe(true);
    expect((await bilansDe(cave))[0].jour).toBe("2027-03-01");
  });

  it("en janvier : le bilan de décembre de l'année d'avant", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3, { creeeLe: new Date("2027-12-10T10:00:00Z") });
    expect(await preparerBilan(cave, new Date("2028-01-01T17:00:00Z"), b)).toBe(true);
    expect((await bilansDe(cave))[0].jour).toBe("2027-12-01");
  });

  it("aucun bilan : cave ouverte ce mois-ci, mois sous le seuil, case décochée, cave pas validée", async () => {
    const cas: [Partial<typeof caves.$inferInsert>, number][] = [[{ creeeLe: new Date("2027-07-01T08:00:00Z") }, 3], [{}, 2], [{ bilanDuMois: false }, 3], [{ validation: "en_attente" }, 3], [{ validation: "refusee" }, 3]];
    for (const [m, combien] of cas) {
      const cave = await nouvelleCave(m);
      await reserver(cave, combien);
      expect(await preparerBilan(cave, PREMIER, b)).toBe(false);
      const { envoyes, bilan } = await soir(cave, PREMIER);
      expect(envoyes).toHaveLength(0);
      expect(bilan.echec).toBe(0);
      expect(await bilansDe(cave)).toHaveLength(0);
    }
  });

  it("démonstration en réel : l'adresse de test, sinon simulé", async () => {
    const avec = await nouvelleCave({ demonstration: true });
    await reserver(avec, 3);
    const config = configEnvoi({ ...ENV, EMAILS_MODE: "reel", EMAILS_ADRESSES_TEST: "sam@test.ch" });
    const { envoyes } = await soir(avec, PREMIER, { config });
    expect(envoyes.map((e) => [e.a.email, e.sujet])).toEqual([["sam@test.ch", `[Test · pour ${avec.email}] Juin : 3 réservations arrivées sans appel`]]);
    const sans = await nouvelleCave({ demonstration: true });
    await reserver(sans, 3);
    expect((await soir(sans, PREMIER)).envoyes).toHaveLength(0);
    expect((await bilansDe(sans))[0].etat).toBe("simule");
  });

  it("l'expéditeur est EnCave, sans adresse de réponse ; une alerte du même lot garde le nom de la cave", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    await reserver(cave, 1, { date: "2027-07-02" });
    const { envoyes } = await soir(cave, PREMIER);
    const parSujet = (debut: string) => envoyes.find((e) => e.sujet.startsWith(debut))!;
    expect(parSujet("Juin").de).toEqual({ nom: "EnCave", email: "reservations@encave.test" });
    expect(parSujet("Juin").repondreA).toBeNull();
    expect(parSujet("Demain").de.nom).toBe(cave.nom);
  });

  it("Brevo refuse : repris le lendemain avec les mêmes chiffres, arrêté à 3 essais, compté dans l'alerte à Sam", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    const premier = await soir(cave, PREMIER, { refus: true });
    expect(premier.bilan.echec).toBe(1);
    await reserver(cave, 2);
    const sujets = premier.envoyes.map((e) => e.sujet);
    for (const jour of [2, 3, 4]) sujets.push(...(await soir(cave, juillet(jour), { refus: true })).envoyes.map((e) => e.sujet));
    expect(sujets).toEqual(Array(TENTATIVES_MAX).fill("Juin : 3 réservations arrivées sans appel"));
    const alerte = { fait: 0, echec: 0, alertes: [] };
    await avecCave(cave.id, (tx) => caveAvecBilan(tx, cave.id, alerte, juillet(3)), b);
    expect(alerte.alertes).toEqual([`${cave.nom} — envois en échec définitif depuis deux jours : 1`]);
  });

  it("le bilan ne se prépare pas : les rappels partent quand même, un échec est compté", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    await reserver(cave, 1, { date: "2027-07-02" });
    await b.execute(sql.raw(`create function refuser_bilan() returns trigger language plpgsql as $$ begin raise exception 'panne'; end $$;
      create trigger refuser_bilan before insert on messages_cave for each row when (new.type = 'bilan') execute function refuser_bilan()`));
    try {
      const { bilan, envoyes } = await soir(cave, PREMIER);
      expect(bilan.echec).toBe(1);
      expect(bilan.alertes).toEqual([`${cave.nom} — bilan du mois pas préparé`]);
      expect(envoyes.map((e) => e.sujet)).toEqual([expect.stringMatching(/^Demain/)]);
      expect(await avecCave(cave.id, (tx) => tx.select().from(messagesVisiteur).where(and(eq(messagesVisiteur.type, "rappel"), eq(messagesVisiteur.etat, "envoye"))), b)).toHaveLength(1);
    } finally {
      await b.execute(sql.raw("drop trigger refuser_bilan on messages_cave; drop function refuser_bilan()"));
    }
  });

  it("deux caves : chacune ne compte que ses réservations", async () => {
    const [x, y] = [await nouvelleCave(), await nouvelleCave()];
    await reserver(x, 3);
    await reserver(y, 5);
    for (const [cave, combien] of [[x, 3], [y, 5]] as const) {
      await preparerBilan(cave, PREMIER, b);
      const envoyes: Email[] = [];
      await envoyerPourCave(cave, { maintenant: PREMIER, config: REEL, adresse: ADRESSE, envoyer: async (e) => { envoyes.push(e); return { id: null }; } }, b);
      expect(envoyes.map((e) => e.sujet)).toEqual([`Juin : ${combien} réservations arrivées sans appel`]);
    }
  });

  it("arrêté après un envoi refusé : le nouvel essai ne part pas", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    await soir(cave, PREMIER, { refus: true });
    await enregistrerReglagesMessages(cave.id, { email: cave.email!, telephone: "", signature: "", alertes: [], bilanDuMois: false }, b);
    expect((await soir(cave, juillet(2))).envoyes).toEqual([]);
    expect(await bilansDe(cave)).toEqual([]);
  });

  it("resté en cours après une coupure, puis arrêté : ne part pas ; toujours actif : repart", async () => {
    for (const actif of [false, true]) {
      const cave = await nouvelleCave();
      await reserver(cave, 3);
      await preparerBilan(cave, PREMIER, b);
      await avecCave(cave.id, (tx) => tx.update(messagesCave).set({ etat: "en_cours", tenteLe: PREMIER, tentatives: 1 }), b);
      await enregistrerReglagesMessages(cave.id, { email: cave.email!, telephone: "", signature: "", alertes: [], bilanDuMois: actif }, b);
      expect((await soir(cave, juillet(2))).envoyes).toHaveLength(actif ? 1 : 0);
    }
  });

  it("cave suspendue après un envoi refusé : le nouvel essai ne part pas", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    await soir(cave, PREMIER, { refus: true });
    await b.execute(sql`update caves set validation = 'en_attente' where id = ${cave.id}`);
    expect((await soir(cave, juillet(2))).envoyes).toEqual([]);
    expect((await bilansDe(cave)).map((m) => m.tentatives)).toEqual([1]);
  });

  it("refusé le 3 : ne repart ni le 4, ni le mois suivant", async () => {
    const cave = await nouvelleCave();
    await reserver(cave, 3);
    expect((await soir(cave, juillet(3), { refus: true })).envoyes).toHaveLength(1);
    expect((await soir(cave, juillet(4))).envoyes).toEqual([]);
    expect((await soir(cave, new Date("2027-08-01T17:00:00Z"))).envoyes).toEqual([]);
  });

  it("le réglage : décoché, recoché, absent", async () => {
    const cave = await nouvelleCave();
    const regler = async (bilanDuMois?: boolean) => {
      await enregistrerReglagesMessages(cave.id, { email: "a@test.ch", telephone: "", signature: "", alertes: [], bilanDuMois }, b);
      return (await trouverCave(cave.slug, b))!.bilanDuMois;
    };
    expect([await regler(false), await regler(), await regler(true), await regler()]).toEqual([false, false, true, true]);
  });
});
