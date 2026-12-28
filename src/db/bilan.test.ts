// @vitest-environment node
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import type { Analyse } from "@/domaine/demandes/analyse";
import { configEnvoi } from "@/domaine/notifications/regles";
import { configWhatsApp } from "@/domaine/whatsapp/regles";
import { creerBaseDeTest } from "./base-de-test";
import { bilanDuMois } from "./bilan";
import { ajouterHoraires } from "./calendrier";
import { avecCave, type Base } from "./client";
import { classerDemande, expedierReponses, lireDemande, preparerReponse, recevoirDemande, rouvrirDemande, validerReponse } from "./demandes";
import { effacerVisiteur } from "./donnees-cave";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { creerReservation, type NouvelleReservation } from "./reservations";
import { caves, demandes, journal, reservations } from "./schema";
import { noterReponseDuTelephone } from "./whatsapp";

let b: Base;
let url: string;
let fermer: () => Promise<void>;
let cave: Cave;
let autre: Cave;
let offre: string;
/** Mardi 12 janvier 2027, 10 h en Suisse. */
const RECU = new Date("2027-01-12T09:00:00Z");
const REPONDU = new Date("2027-01-12T11:10:00Z");
const SAMEDI = "2027-01-16";
const FIN = new Date("2027-01-31T20:00:00Z");

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: `Cave ${slug}`, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48, creeeLe: new Date("2027-01-04T09:00:00Z"),
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offreDe(c: Cave): Promise<string> {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "Cinq vins", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "40", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [],
  });
  const id = await creerOffre(c, s, b);
  await publierOffre(c, id, ["de"], b);
  await ajouterHoraires(c.id, id, [6], "15:00", b);
  return id;
}

/** Une réservation saisie par la cave, datée du 12 janvier. */
async function reserver(c: Cave, offreId: string, m: Partial<NouvelleReservation> = {}): Promise<string> {
  const { id } = await creerReservation(c, { offreId, date: SAMEDI, heure: "15:00", adultes: 2, enfants: 0, nom: "Jean Rey", contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false, ...m }, RECU, b);
  await avecCave(c.id, (tx) => tx.update(reservations).set({ creeeLe: RECU }).where(eq(reservations.id, id)), b);
  return id;
}

let n = 0;
async function recevoir(source: "collee" | "recue" = "recue", a: Partial<Analyse> = {}, canal: "email" | "whatsapp" = "email", c: Cave = cave): Promise<{ id: string; contact: string; texte: string }> {
  const contact = canal === "email" ? `visiteur${++n}@example.com` : `+4179000000${++n}`;
  const analyse: Analyse = { categorie: "reservation", langue: "fr", nom: "Anna Müller", offreId: offre, date: SAMEDI, heure: "15:00", adultes: 2, enfants: 0, remarques: "", enFrancais: "", doutes: [], ...a };
  const r = await recevoirDemande(c, { canal, expediteurNom: "Anna Müller", expediteurContact: contact, sujet: "Samedi", texte: "Bonjour, samedi à deux ?" }, { analyseur: async () => analyse, source, maintenant: RECU, b });
  const id = (r as { id: string }).id;
  return { id, contact, texte: (await lireDemande(cave.id, id, b))!.reponse ?? "" };
}
/** Valider puis expédier, comme l'écran : en mode essai, l'envoi est simulé. */
const valider = async (id: string, texte: string) => {
  await validerReponse(cave, id, texte, "Claire", { maintenant: REPONDU, b });
  await expedier();
};
const expedier = () => expedierReponses(cave.id, { config: configEnvoi({}), configWa: configWhatsApp({}), maintenant: REPONDU, b });
const lire = async (c = cave, mois = "2027-01") => (await bilanDuMois(c.slug, mois, { b, maintenant: FIN })).bilan;

beforeAll(async () => {
  ({ b, url, fermer } = await creerBaseDeTest());
  cave = await nouvelleCave("bilan-a");
  autre = await nouvelleCave("bilan-b");
  offre = await offreDe(cave);
});
afterAll(() => fermer());

describe("cave:bilan, lu dans la base", () => {
  it("les marques du journal : carnet à part, assistant compté", async () => {
    await reserver(cave, offre);
    await reserver(cave, offre, { marque: "assistant", nom: "Paul" });
    await reserver(cave, offre, { marque: "reprise", nom: "Luc" });
    const x = await lire();
    expect(x.prises.total).toBe(2);
    expect(x.visites).toEqual({ visites: 3, personnes: 6, absences: 0 });
    expect(x.assistant.reservations).toBe(1);
    expect(x.pilote).toMatchObject({ reservations: 2, recopiees: 1 });
  });

  it("les réponses : telle quelle, corrigée, à la main ; ni les échecs ni les retraits", async () => {
    const telle = await recevoir();
    await valider(telle.id, telle.texte);
    const corrigee = await recevoir();
    await valider(corrigee.id, `${corrigee.texte} À samedi.`);
    const main = await recevoir();
    await preparerReponse(cave.id, main.id, "Oui, venez.", async (t) => t, b);
    await valider(main.id, "Oui, venez.");
    const collee = await recevoir("collee");
    await valider(collee.id, collee.texte);
    await recevoir("collee"); // sans réponse
    // Les retraits et les échecs ne sont pas des réponses parties.
    const echec = await recevoir();
    await valider(echec.id, echec.texte);
    await avecCave(cave.id, (tx) => tx.update(demandes).set({ envoi: "echec" }).where(eq(demandes.id, echec.id)), b);
    const retiree = await recevoir();
    await valider(retiree.id, retiree.texte);
    await avecCave(cave.id, (tx) => tx.update(demandes).set({ envoi: null }).where(eq(demandes.id, retiree.id)), b);

    const x = await lire();
    expect(x.demandes).toEqual({ total: 7, collees: 2, recues: 5 });
    expect(x.reponses).toEqual({ tellesQuelles: 2, corrigees: 1, remplacees: 1, automatiques: 0, nonClassees: 0 });
    expect(x.delai).toEqual({ medianMinutes: 130, mesurees: 3 });
  });

  it("un brouillon de l'assistant corrigé en français compte comme corrigé, pas à la main", async () => {
    const avant = await lire();
    const d = await recevoir();
    await preparerReponse(cave.id, d.id, "Oui, à 11 h.", async (t) => t, b, undefined, true);
    await valider(d.id, "Oui, à 11 h.");
    expect((await lire()).reponses).toEqual({ ...avant.reponses, corrigees: (avant.reponses as { corrigees: number }).corrigees + 1 });
  });

  it("une réponse partie en automatique, à part et comptée dans le délai", async () => {
    const avant = await lire();
    await recevoir("recue", {}, "email", { ...cave, assistantAutomatique: true });
    // Pas encore expédiée (cave en attente de validation, par exemple) : rien n'est parti.
    expect((await lire()).reponses).toEqual(avant.reponses);
    await expedier();
    const x = await lire();
    expect(x.reponses).toEqual({ ...avant.reponses, automatiques: 1 });
    expect(x.delai.mesurees).toBe((avant.delai.mesurees as number) + 1);
  });

  it("WhatsApp pas relié : la réponse automatique n'est pas partie, celle que la cave a validée se copie et compte", async () => {
    const avant = await lire();
    const auto = await recevoir("recue", {}, "whatsapp", { ...cave, assistantAutomatique: true });
    await expedier();
    expect(await lireDemande(cave.id, auto.id, b)).toMatchObject({ envoi: "bloque", valideePar: "automatique" });
    expect((await lire()).reponses).toEqual(avant.reponses);
    expect((await lire()).delai).toEqual(avant.delai);
    const main = await recevoir("collee", {}, "whatsapp");
    await valider(main.id, main.texte);
    expect(await lireDemande(cave.id, main.id, b)).toMatchObject({ envoi: "bloque" });
    expect((await lire()).reponses).toEqual({ ...avant.reponses, tellesQuelles: (avant.reponses.tellesQuelles as number) + 1 });
  });

  it("un e-mail bloqué, ou un envoi en cours, n'est pas une réponse partie", async () => {
    const avant = await lire();
    const d = await recevoir();
    await valider(d.id, d.texte);
    expect((await lire()).delai.mesurees).toBe((avant.delai.mesurees as number) + 1);
    for (const envoi of [{ envoi: "en_cours", erreurEnvoi: null }, { envoi: "bloque", erreurEnvoi: "Adresse hors de la liste" }] as const) {
      await avecCave(cave.id, (tx) => tx.update(demandes).set(envoi).where(eq(demandes.id, d.id)), b);
      const x = await lire();
      expect([x.reponses, x.delai]).toEqual([avant.reponses, avant.delai]);
    }
  });

  it("effacer un visiteur ne transforme pas un envoi échoué en réponse partie", async () => {
    for (const canal of ["email", "whatsapp"] as const) {
      const d = await recevoir("recue", {}, canal);
      await valider(d.id, d.texte);
      await avecCave(cave.id, (tx) => tx.update(demandes).set({ envoi: "echec", erreurEnvoi: "Refusé" }).where(eq(demandes.id, d.id)), b);
      const avant = await lire();
      await effacerVisiteur(cave.slug, d.contact, { confirmer: true, b });
      expect(await lireDemande(cave.id, d.id, b)).toMatchObject({ envoi: "bloque" });
      const apres = await lire();
      expect([apres.reponses, apres.delai]).toEqual([avant.reponses, avant.delai]);
    }
  });

  it("une demande validée deux fois compte une fois, avec la dernière réponse", async () => {
    const avant = (await lire()).reponses;
    const d = await recevoir("collee");
    await valider(d.id, d.texte);
    await classerDemande(cave.id, d.id, b);
    await rouvrirDemande(cave.id, d.id, b);
    await avecCave(cave.id, (tx) => tx.update(demandes).set({ etat: "brouillon" }).where(eq(demandes.id, d.id)), b);
    await valider(d.id, "Une autre réponse");
    expect((await lire()).reponses).toEqual({ ...avant, corrigees: (avant.corrigees as number) + 1 });
  });

  it("une réponse validée avant que le journal le note est mise à part", async () => {
    const avant = (await lire()).reponses;
    await avecCave(
      cave.id,
      async (tx) => {
        const [d] = await tx
          .insert(demandes)
          .values({ caveId: cave.id, canal: "email", expediteurContact: "ancien@example.com", texte: "Bonjour", recueLe: RECU, etat: "repondue", langue: "fr", reponse: "Oui", valideePar: "Claire", reponduLe: REPONDU, envoi: "envoye" })
          .returning({ id: demandes.id });
        await tx.insert(journal).values([
          { caveId: cave.id, objet: "demande", objetId: d.id, action: "recue", details: { canal: "email", etat: "brouillon", auto: false }, le: RECU },
          { caveId: cave.id, objet: "demande", objetId: d.id, action: "reponse_validee", details: { par: "Claire", creneauxRetires: 0 }, le: REPONDU },
        ]);
      },
      b,
    );
    expect((await lire()).reponses).toEqual({ ...avant, nonClassees: 1 });
  });

  it("une réponse donnée depuis le WhatsApp de la cave remplace le brouillon", async () => {
    const d = await recevoir("recue", {}, "whatsapp");
    const avant = (await lire()).reponses;
    expect(await noterReponseDuTelephone(cave.id, d.contact, b)).toBe(1);
    // Le journal est daté de maintenant : le compte de connexion le ramène au jour du scénario.
    await b.update(journal).set({ le: REPONDU }).where(eq(journal.action, "repondue_telephone"));
    expect((await lire()).reponses).toEqual({ ...avant, remplacees: (avant.remplacees as number) + 1 });
  });

  it("les gestes : une personne de l'équipe, jamais une tâche ni quelqu'un d'une autre cave", async () => {
    const ligne = (auteur: string | null, le: string) => ({ caveId: autre.id, objet: "offre", objetId: autre.id, action: "modifiee", auteur, le: new Date(le) });
    await avecCave(
      autre.id,
      (tx) =>
        tx.insert(journal).values([
          ligne("Claire <claire@example.com>", "2027-01-05T09:00:00Z"),
          ligne("Claire <claire@example.com>", "2027-01-06T09:00:00Z"),
          ligne("Claire <claire@example.com>", "2027-01-20T09:00:00Z"),
          ligne(null, "2027-01-12T09:00:00Z"),
          ligne("voisin@example.com", "2027-01-27T09:00:00Z"),
          { ...ligne(null, "2027-01-12T09:00:00Z"), objet: "cave", action: "assistant_question", details: { voix: false } },
        ]),
      b,
    );
    const x = await lire(autre);
    expect(x.pilote).toMatchObject({ semainesActives: 2, semaines: 4 });
    expect(x.assistant.questions).toBe(1);
  });

  it("une cave ne voit rien d'une autre, et le texte ne nomme aucun visiteur", async () => {
    const x = await lire(autre);
    expect([x.prises.total, x.visites.visites, x.demandes.total, x.pilote.reservations]).toEqual([0, 0, 0, 0]);
    expect((await lire()).assistant.questions).toBe(0);
    const { texte } = await bilanDuMois(cave.slug, "2027-01", { b, maintenant: FIN });
    expect(texte).toContain("Cave bilan-a, bilan : Janvier 2027");
    expect(texte).not.toMatch(/Rey|Paul|Luc|Müller|example\.com|\+41/);
  });
});

describe("la commande", () => {
  const lancer = (...args: string[]) =>
    promisify(execFile)("node_modules/.bin/tsx", ["src/db/bilan-cave.ts", ...args], { env: { ...process.env, DATABASE_URL: url, DATABASE_URL_UNPOOLED: url } }).then(
      (r) => ({ code: 0, sortie: r.stdout }),
      (e) => ({ code: e.code as number, sortie: e.stderr as string }),
    );

  it("mois mal formé, argument en trop ou manquant : l'usage, code 1", async () => {
    for (const args of [["bilan-a", "2027-13"], ["bilan-a"], ["bilan-a", "2027-01", "x"]]) expect(await lancer(...args)).toEqual({ code: 1, sortie: expect.stringContaining("Usage : pnpm cave:bilan") });
  }, 30_000);

  it("cave inconnue : le dit, code 1", async () => {
    expect(await lancer("nulle-part", "2027-01")).toEqual({ code: 1, sortie: expect.stringContaining("Cave inconnue : nulle-part") });
  }, 30_000);
});
