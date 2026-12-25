// @vitest-environment node
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, demandes, whatsappJetons } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { expedierReponses, lireDemande, validerReponse } from "./demandes";
import { caveDuNumero, delierWhatsApp, lireJetonWhatsApp, NumeroDejaRelie, relierWhatsApp } from "./whatsapp";
import { traiterMessages, type Dependances } from "./whatsapp-entrant";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import type { Analyse, Analyseur } from "@/domaine/demandes/analyse";
import { configWhatsApp, type MessageEntrant } from "@/domaine/whatsapp/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
let degustation: string;
const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const SAMEDI = "2026-12-05";
const CLE = randomBytes(32);
const ENV = { WHATSAPP_APP_ID: "1", WHATSAPP_APP_SECRET: "s", WHATSAPP_CONFIG_ID: "c", WHATSAPP_CLE: CLE.toString("base64") };

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr", "de"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

const lecteur = (m: Partial<Analyse> = {}): Analyseur => async () => ({
  categorie: "reservation", langue: "de", nom: "Anna Müller", offreId: degustation, date: SAMEDI, heure: "15:00",
  adultes: 2, enfants: 0, remarques: "", enFrancais: "", doutes: [], ...m,
});
let n = 0;
const message = (m: Partial<MessageEntrant> = {}): MessageEntrant => ({
  numeroId: "PN-A", id: `wamid.${++n}`, de: `+4915100000${n}`, nom: "Anna", texte: "Hallo, Samstag 15 Uhr zu zweit?", audio: null, recuLe: MAINTENANT, ...m,
});
const deps = (m: Partial<Dependances> = {}): Dependances => ({
  config: configWhatsApp(ENV),
  analyseur: lecteur(),
  transcrire: async () => "Hallo, Samstag zu zweit",
  telecharger: async () => ({ audio: new Blob(["x"]), format: "ogg" }),
  b,
  ...m,
});
const demandesDe = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(demandes).where(eq(demandes.canal, "whatsapp")), b);

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("wa-a");
  caveB = await nouvelleCave("wa-b");
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "Cinq vins", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "6", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "4", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [],
  });
  degustation = await creerOffre(caveA, s, b);
  expect(await publierOffre(caveA, degustation, ["de"], b)).toEqual({ ok: true });
  await ajouterHoraires(caveA.id, degustation, [6], "15:00", b);
  await relierWhatsApp(caveA.id, { numeroId: "PN-A", numero: "+41 27 000 00 00", compte: "WABA-A", jeton: "EAAG-secret-a", cle: CLE }, b);
  caveA = (await trouverCave("wa-a", b))!;
});
afterAll(() => fermer());

describe("relier le WhatsApp de la cave (D-113)", () => {
  it("le numéro mène à sa cave ; le jeton est chiffré en base et ne se lit que par sa cave", async () => {
    expect((await caveDuNumero("PN-A", b))?.id).toBe(caveA.id);
    expect(await caveDuNumero("PN-inconnu", b)).toBeNull();
    const [brut] = await avecCave(caveA.id, (tx) => tx.select().from(whatsappJetons), b);
    expect(brut.jeton).not.toContain("EAAG");
    expect(await lireJetonWhatsApp(caveA.id, CLE, b)).toBe("EAAG-secret-a");
    expect(await lireJetonWhatsApp(caveA.id, randomBytes(32), b)).toBeNull();
    // Cloisonnement : sans cave, ou depuis une autre cave, aucun jeton.
    expect(await sansCave((tx) => tx.select().from(whatsappJetons), b)).toEqual([]);
    expect(await lireJetonWhatsApp(caveB.id, CLE, b)).toBeNull();
  });

  it("un numéro ne se relie qu'à une cave", async () => {
    await expect(relierWhatsApp(caveB.id, { numeroId: "PN-A", numero: "x", compte: "y", jeton: "z", cle: CLE }, b)).rejects.toBeInstanceOf(NumeroDejaRelie);
  });

  it("délier oublie le numéro et le jeton", async () => {
    await relierWhatsApp(caveB.id, { numeroId: "PN-B", numero: "+41 27 111 11 11", compte: "WABA-B", jeton: "EAAG-b", cle: CLE }, b);
    // Deux caves reliées : chacune ne lit que son propre jeton.
    expect(await lireJetonWhatsApp(caveB.id, CLE, b)).toBe("EAAG-b");
    expect(await lireJetonWhatsApp(caveA.id, CLE, b)).toBe("EAAG-secret-a");
    await delierWhatsApp(caveB.id, b);
    expect(await caveDuNumero("PN-B", b)).toBeNull();
    expect(await lireJetonWhatsApp(caveB.id, CLE, b)).toBeNull();
    expect((await trouverCave("wa-b", b))!.whatsappNumero).toBeNull();
  });
});

describe("E6.1 — les messages WhatsApp des visiteurs arrivent dans Demandes", () => {
  it("un message devient une demande avec sa réponse préparée ; renvoyé par Meta, il ne compte qu'une fois", async () => {
    let lectures = 0;
    const analyseur: Analyseur = async (...a) => (lectures++, lecteur()(...a));
    const m = message();
    expect(await traiterMessages([m], [], deps({ analyseur }))).toEqual({ recues: 1 });
    expect(await traiterMessages([m], [], deps({ analyseur }))).toEqual({ recues: 0 });
    expect(lectures).toBe(1);
    const d = (await demandesDe(caveA)).filter((x) => x.idExterne === m.id);
    expect(d).toHaveLength(1);
    expect(d[0]).toMatchObject({ expediteurContact: m.de, expediteurNom: "Anna", etat: "brouillon", langue: "de" });
  });

  it("un numéro inconnu d'EnCave est ignoré", async () => {
    expect(await traiterMessages([message({ numeroId: "PN-inconnu" })], [], deps())).toEqual({ recues: 0 });
  });

  it("un message vocal est transcrit ; sinon la cave sait qu'il faut l'écouter", async () => {
    const v = message({ texte: "", audio: "MEDIA" });
    await traiterMessages([v], [], deps());
    const w = message({ texte: "", audio: "MEDIA" });
    await traiterMessages([w], [], deps({ transcrire: async () => { throw new Error("panne"); } }));
    const toutes = await demandesDe(caveA);
    expect(toutes.find((x) => x.idExterne === v.id)?.texte).toBe("🎤 Hallo, Samstag zu zweit");
    expect(toutes.find((x) => x.idExterne === w.id)?.texte).toMatch(/écoute-le dans WhatsApp/);
  });

  it("la cave répond depuis son téléphone : la demande passe à « Répondu »", async () => {
    const m = message();
    await traiterMessages([m], [], deps());
    await traiterMessages([], [{ numeroId: "PN-A", a: m.de }], deps());
    const d = (await demandesDe(caveA)).find((x) => x.idExterne === m.id)!;
    expect(d).toMatchObject({ etat: "repondue", valideePar: "son téléphone" });
  });
});

describe("E6.5 — la réponse part du numéro de la cave, derrière le garde-fou", () => {
  async function valide(m: Partial<MessageEntrant> = {}) {
    const msg = message(m);
    await traiterMessages([msg], [], deps());
    const d = (await demandesDe(caveA)).find((x) => x.idExterne === msg.id)!;
    await validerReponse(caveA, d.id, d.reponse!, "Claire", { maintenant: MAINTENANT, b });
    return d.id;
  }
  type Envoi = { numeroId: string; jeton: string; a: string; texte: string };

  it("mode test : part vers un numéro de test, avec le jeton de la cave ; un autre numéro est retenu", async () => {
    const a = await valide({ de: "+41790000000" });
    const z = await valide({ de: "+41799999999" });
    const envois: Envoi[] = [];
    const partis = await expedierReponses(caveA.id, {
      configWa: configWhatsApp({ ...ENV, WHATSAPP_MODE: "test", WHATSAPP_NUMEROS_TEST: "+41790000000" }),
      envoyerWa: async (p) => (envois.push(p), { id: "wamid.out" }),
      maintenant: new Date(MAINTENANT.getTime() + 3_600_000),
      b,
    });
    expect(partis).toBe(1);
    expect(envois).toEqual([expect.objectContaining({ numeroId: "PN-A", jeton: "EAAG-secret-a", a: "+41790000000" })]);
    expect((await lireDemande(caveA.id, a, b))!.envoi).toBe("envoye");
    expect((await lireDemande(caveA.id, z, b))!).toMatchObject({ envoi: "bloque", erreurEnvoi: expect.stringMatching(/numéro de test/) });
  });

  it("mode essai : rien ne part ; après 24 heures, la réponse reste à copier", async () => {
    const e = await valide();
    await expedierReponses(caveA.id, { configWa: configWhatsApp(ENV), envoyerWa: async () => { throw new Error("ne doit pas partir"); }, maintenant: MAINTENANT, b });
    expect((await lireDemande(caveA.id, e, b))!.envoi).toBe("simule");
    const f = await valide();
    await expedierReponses(caveA.id, {
      configWa: configWhatsApp({ ...ENV, WHATSAPP_MODE: "reel" }),
      envoyerWa: async () => { throw new Error("ne doit pas partir"); },
      maintenant: new Date(MAINTENANT.getTime() + 25 * 3_600_000),
      b,
    });
    expect((await lireDemande(caveA.id, f, b))!).toMatchObject({ envoi: "bloque", erreurEnvoi: expect.stringMatching(/24 heures/) });
  });

  it("Meta refuse : l'échec est noté sur la demande", async () => {
    const e = await valide();
    await expedierReponses(caveA.id, {
      configWa: configWhatsApp({ ...ENV, WHATSAPP_MODE: "reel" }),
      envoyerWa: async () => { throw new Error("WhatsApp a refusé (400)."); },
      maintenant: MAINTENANT,
      b,
    });
    expect((await lireDemande(caveA.id, e, b))!).toMatchObject({ envoi: "echec", erreurEnvoi: "WhatsApp a refusé (400)." });
  });
});

it("WhatsApp ne reçoit aucune demande externe avant la validation", async () => {
  const cave = await nouvelleCave("wa-privee");
  await relierWhatsApp(cave.id, { numeroId: "PN-Prive", numero: "+41 27 111 11 12", compte: "WABA-C", jeton: "EAAG-c", cle: CLE }, b);
  await avecCave(cave.id, tx => tx.update(caves).set({ validation: "en_attente" }).where(eq(caves.id, cave.id)), b);
  expect(await traiterMessages([message({ numeroId: "PN-Prive" })], [], deps())).toEqual({ recues: 0 });
  expect(await demandesDe(cave)).toEqual([]);
});

it("une cave de démonstration n'écrit jamais à un vrai numéro, même en réel", async () => {
  const demo = async (demonstration: boolean) => avecCave(caveA.id, (tx) => tx.update(caves).set({ demonstration }).where(eq(caves.id, caveA.id)), b);
  const partir = async (de: string, env: Record<string, string>) => {
    const msg = message({ de });
    await traiterMessages([msg], [], deps());
    const d = (await demandesDe(caveA)).find((x) => x.idExterne === msg.id)!;
    await validerReponse(caveA, d.id, "Bonjour", "Claire", { maintenant: MAINTENANT, b });
    const envois: string[] = [];
    await expedierReponses(caveA.id, { configWa: configWhatsApp({ ...ENV, WHATSAPP_MODE: "reel", ...env }), envoyerWa: async (p) => (envois.push(p.a), { id: "x" }), maintenant: MAINTENANT, b });
    return { envois, envoi: (await lireDemande(caveA.id, d.id, b))!.envoi };
  };
  await demo(true);
  try {
    expect(await partir("+41791110001", {})).toEqual({ envois: [], envoi: "simule" });
    expect(await partir("+41791110002", { WHATSAPP_NUMEROS_TEST: "+41790000000" })).toEqual({ envois: [], envoi: "bloque" });
  } finally {
    await demo(false);
  }
  expect(await partir("+41791110003", {})).toEqual({ envois: ["+41791110003"], envoi: "envoye" });
});
