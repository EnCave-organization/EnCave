// @vitest-environment node
/** La démo privée de la production : la cave fictive à une adresse secrète, avec un seul membre. */
import { execFileSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { envoyerCode } from "@/app/connexion/envoi";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { codeAffiche } from "@/domaine/connexion/regles";
import { creerBaseDeTest } from "./base-de-test";
import { avecCave, type Base } from "./client";
import { ajouterMembre, demanderCode, listerMembres, verifierCode } from "./connexion";
import { envoyerPourCave } from "./notifications";
import { trouverCave } from "./offres";
import { caves, fermetures, membres, messagesVisiteur, offres, offreTextes, reservations, visiteurs } from "./schema";
import { demoReglee, remettreDemoAZero, RemiseRefusee, semer } from "./seed";

vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn(async () => ({ id: "1" })) }));

const SLUG = "essai-k7f2m9q4";
const EMAIL = "proprietaire@example.com";
let b: Base;
let url: string;
let fermer: () => Promise<void>;

beforeAll(async () => ({ b, url, fermer } = await creerBaseDeTest()));
afterAll(() => fermer());
beforeEach(() => {
  vi.stubEnv("ENCAVE_ENV", "production");
  vi.stubEnv("ENCAVE_DEMO_SLUG", SLUG);
  vi.stubEnv("ENCAVE_DEMO_EMAIL", ` ${EMAIL.toUpperCase()} `);
  vi.stubEnv("BREVO_API_KEY", "factice");
  vi.stubEnv("EMAILS_EXPEDITEUR", "envoi@example.com");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("les réglages de la démo privée", () => {
  it("les deux ensemble, ou aucune", () => {
    expect(demoReglee({ ENCAVE_DEMO_SLUG: SLUG, ENCAVE_DEMO_EMAIL: EMAIL })).toMatchObject({ slug: SLUG, equipe: [{ email: EMAIL, role: "proprietaire" }] });
    expect(demoReglee({}).slug).toBe("trois-murets");
    expect(demoReglee({}).equipe).toHaveLength(3);
    expect(() => demoReglee({ ENCAVE_DEMO_SLUG: SLUG })).toThrow("ENCAVE_DEMO_EMAIL");
    expect(() => demoReglee({ ENCAVE_DEMO_EMAIL: EMAIL })).toThrow("ENCAVE_DEMO_SLUG");
  });

  it.each(["trois-murets", "court-x7k2", "Avec-Majuscules-1", "avec espace 123", "-commence-mal-12", "a".repeat(80)])("adresse refusée sans être répétée : %s", (slug) => {
    let message = "";
    try { demoReglee({ ENCAVE_DEMO_SLUG: slug, ENCAVE_DEMO_EMAIL: EMAIL }); } catch (e) { message = (e as Error).message; }
    expect(message).toContain("ENCAVE_DEMO_SLUG");
    if (slug !== "trois-murets") expect(message).not.toContain(slug);
  });

  it("un e-mail mal écrit est refusé", () => {
    expect(() => demoReglee({ ENCAVE_DEMO_SLUG: SLUG, ENCAVE_DEMO_EMAIL: "pas-une-adresse" })).toThrow("ENCAVE_DEMO_EMAIL");
  });
});

it("la cave est créée à son adresse secrète, avec un seul membre, propriétaire ; rejouer ne double rien", async () => {
  const id = await semer(b);
  expect(await semer(b)).toBe(id);
  expect(await trouverCave("trois-murets", b)).toBeFalsy();
  expect(await trouverCave(SLUG, b)).toMatchObject({ id, demonstration: true, nom: "Cave des Trois Murets", email: "bonjour@trois-murets.example" });
  expect((await listerMembres(id, b)).map((m) => [m.email, m.role])).toEqual([[EMAIL, "proprietaire"]]);
});

it("remise à zéro : l'adresse secrète et le propriétaire restent, le reste part", async () => {
  const id = await semer(b);
  await ajouterMembre(id, { email: "lea@cave.example", nom: "Léa", role: "accueil" }, b);
  const numeros = async () => (await avecCave(id, (tx) => tx.select({ n: reservations.numero }).from(reservations).orderBy(reservations.numero), b)).map((r) => r.n);
  const avant = await numeros();
  await remettreDemoAZero(id, b);
  // Les réservations fictives reprennent à la N° 1001.
  expect(avant.length).toBeGreaterThan(1);
  expect(await numeros()).toEqual(avant.map((_, i) => 1001 + i));
  expect((await trouverCave(SLUG, b))?.id).toBe(id);
  expect((await listerMembres(id, b)).map((m) => [m.email, m.role])).toEqual([[EMAIL, "proprietaire"]]);
  // Sans les réglages, plus rien ne dit que cette cave est la démo.
  vi.stubEnv("ENCAVE_DEMO_SLUG", "");
  vi.stubEnv("ENCAVE_DEMO_EMAIL", "");
  await expect(remettreDemoAZero(id, b)).rejects.toBeInstanceOf(RemiseRefusee);
});

it("D-201 — une démo créée avec « caveau » dit « cave » ou « carnotzet » au semis suivant, sans toucher à un texte réécrit", async () => {
  const id = await semer(b);
  const lire = () =>
    avecCave(id, async (tx) => ({
      cave: await tx.select({ adresse: caves.adresse, histoire: caves.histoire }).from(caves).where(eq(caves.id, id)),
      offres: await tx.select({ id: offres.id, lieu: offres.lieu, infos: offres.infosPratiques }).from(offres).orderBy(offres.id),
      textes: await tx.select({ offreId: offreTextes.offreId, langue: offreTextes.langue, titre: offreTextes.titre, description: offreTextes.description, lieu: offreTextes.lieu }).from(offreTextes).orderBy(offreTextes.offreId, offreTextes.langue),
    }), b);
  const neuf = await lire();
  expect(JSON.stringify(neuf)).not.toMatch(/caveau/i);
  // L'état d'une démo d'avant : les mêmes textes, avec l'ancien mot.
  await avecCave(id, async (tx) => {
    await tx.update(caves).set({ adresse: "Au caveau, Chemin des Murets 3, 1926 Fully", histoire: { ...neuf.cave[0].histoire, fr: neuf.cave[0].histoire.fr!.replace("à la cave, au milieu", "au caveau, au milieu") } }).where(eq(caves.id, id));
    await tx.update(offres).set({ lieu: sql`replace(${offres.lieu}, 'À la cave', 'Au caveau')`, infosPratiques: "Parking gratuit devant le caveau (6 places). À 12 minutes à pied de la gare de Charrat-Fully. Le caveau est de plain-pied." });
    await tx.update(offreTextes).set({
      titre: sql`replace(${offreTextes.titre}, 'au carnotzet', 'au caveau')`,
      description: sql`replace(replace(${offreTextes.description}, 'au carnotzet', 'au caveau'), 'commentés à la cave', 'commentés au caveau')`,
    });
  }, b);
  expect(JSON.stringify(await lire()).match(/caveau/gi)!.length).toBeGreaterThan(10);
  await semer(b);
  expect(await lire()).toEqual(neuf);
  await avecCave(id, (tx) => tx.update(offres).set({ infosPratiques: "Notre caveau à nous." }), b);
  await semer(b);
  expect((await lire()).offres.every((o) => o.infos === "Notre caveau à nous.")).toBe(true);
});

it("changer l'e-mail réglé ferme l'accès de l'ancien propriétaire", async () => {
  const id = await semer(b);
  vi.stubEnv("ENCAVE_DEMO_EMAIL", "bonne@example.com");
  expect(await semer(b)).toBe(id);
  expect((await listerMembres(id, b)).map((m) => m.email)).toEqual(["bonne@example.com"]);
});

it("le propriétaire qui s'était mis à l'accueil redevient propriétaire au semis suivant", async () => {
  const id = await semer(b);
  const autre = await ajouterMembre(id, { email: "anna@cave.example", nom: "Anna", role: "proprietaire" }, b);
  expect(autre).toBeTruthy();
  await avecCave(id, (tx) => tx.update(membres).set({ role: "accueil" }).where(eq(membres.email, EMAIL)), b);
  await semer(b);
  expect((await listerMembres(id, b)).map((m) => [m.email, m.role])).toEqual([[EMAIL, "proprietaire"]]);
});

it("changer l'adresse secrète déplace la démo : l'ancienne ne répond plus, aucune copie", async () => {
  const id = await semer(b);
  vi.stubEnv("ENCAVE_DEMO_SLUG", "nouvelle-adresse-w5t9");
  expect(await semer(b)).toBe(id);
  expect(await trouverCave(SLUG, b)).toBeFalsy();
  expect(await trouverCave("nouvelle-adresse-w5t9", b)).toMatchObject({ id, demonstration: true });
});

it("hors production, une cave d'essai ne déménage pas : elle garde son adresse et son équipe", async () => {
  const dev = await creerBaseDeTest();
  try {
    vi.stubEnv("ENCAVE_ENV", "dev");
    const id = await semer(dev.b);
    vi.stubEnv("ENCAVE_DEMO_SLUG", "essai-du-dev-h3n8");
    vi.stubEnv("ENCAVE_DEMO_EMAIL", "autre@example.com");
    expect(await semer(dev.b)).not.toBe(id);
    expect((await trouverCave(SLUG, dev.b))?.id).toBe(id);
    expect((await listerMembres(id, dev.b)).map((m) => m.email)).toEqual([EMAIL]);
  } finally {
    await dev.fermer();
  }
});

it("l'adresse secrète d'une vraie cave : refus, elle ne devient pas une démo et personne n'y entre", async () => {
  const id = crypto.randomUUID();
  const slug = "vraie-cave-de-fully";
  await avecCave(id, (tx) => tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: "Vraie cave", adresse: "Fully" }), b);
  vi.stubEnv("ENCAVE_DEMO_SLUG", slug);
  await expect(semer(b)).rejects.toThrow("vraie cave");
  expect(await trouverCave(slug, b)).toMatchObject({ demonstration: false });
  expect(await listerMembres(id, b)).toEqual([]);
});

it.each([["test", "test"], ["reel", "envoye"]])("connexion, e-mails en mode %s : le code part à l'adresse du propriétaire et ouvre la démo", async (mode, etat) => {
  vi.stubEnv("EMAILS_MODE", mode);
  vi.stubEnv("EMAILS_ADRESSES_TEST", `autre@example.com,${EMAIL}`);
  await semer(b);
  const r = await demanderCode(EMAIL, { b });
  if (r.etat !== "envoye") throw new Error(r.etat);
  expect(codeAffiche(r.acces, EMAIL, process.env)).toBe(false);
  expect(await envoyerCode(EMAIL, r.code)).toBe(etat);
  expect(vi.mocked(envoyerEmail).mock.calls[0][0]).toMatchObject({ a: { email: EMAIL }, sujet: "Ton code de connexion EnCave" });
  const v = await verifierCode(EMAIL, r.code, { b });
  expect(v).toMatchObject({ etat: "ok", session: { acces: [{ slug: SLUG, role: "proprietaire" }] } });
});

it.each(["test", "reel"])("e-mails en mode %s : le propriétaire qui réserve dans sa démo reçoit sa confirmation, et tout ce qui part lui revient", async (mode) => {
  vi.stubEnv("EMAILS_MODE", mode);
  vi.stubEnv("EMAILS_ADRESSES_TEST", EMAIL);
  // Une démo fraîche : ses visiteurs fictifs ont des messages qui attendent.
  const id = await semer(b, { reset: true });
  await avecCave(id, async (tx) => {
    const [v] = await tx.insert(visiteurs).values({ caveId: id, nom: "Moi", email: EMAIL, langue: "fr" }).returning();
    const [r] = await tx.select().from(reservations).where(sql`${reservations.date} > current_date and ${reservations.statut} = 'confirmee'`).limit(1);
    // Pour cette réservation, seul le message du propriétaire attend ; les messages des visiteurs fictifs attendent aussi.
    await tx.update(messagesVisiteur).set({ etat: "simule" }).where(eq(messagesVisiteur.reservationId, r.id));
    await tx.update(reservations).set({ visiteurId: v.id }).where(eq(reservations.id, r.id));
    await tx.insert(messagesVisiteur).values({ caveId: id, reservationId: r.id, type: "confirmation", langue: "fr" });
  }, b);
  await envoyerPourCave((await trouverCave(SLUG, b))!, { maintenant: new Date() }, b);
  const visiteur = vi.mocked(envoyerEmail).mock.calls.map(([e]) => e).filter((e) => e.a.nom === "Moi");
  expect(visiteur).toHaveLength(1);
  expect(visiteur[0].a.email).toBe(EMAIL);
  expect(visiteur[0].sujet).not.toContain("[Test");
  // Tout ce qui part de la démo arrive chez le propriétaire.
  const autres = vi.mocked(envoyerEmail).mock.calls.map(([e]) => e).filter((e) => e !== visiteur[0]);
  expect(autres.length).toBeGreaterThan(0);
  for (const e of autres) expect(e.a.email).toBe(EMAIL);
});

describe("la commande du build", () => {
  const lancer = (env: Record<string, string>) => {
    try {
      return { code: 0, sortie: execFileSync("node_modules/.bin/tsx", ["src/db/seed.ts"], { env: { PATH: process.env.PATH!, NODE_ENV: "test", DATABASE_URL: url, ...env }, encoding: "utf8", stdio: "pipe" }) };
    } catch (e) {
      const x = e as { status: number; stdout: string; stderr: string };
      return { code: x.status, sortie: x.stdout + x.stderr };
    }
  };

  it("ni l'adresse secrète ni l'e-mail ne s'écrivent dans le journal, même en échec", async () => {
    const prive = { ENCAVE_DEMO_SLUG: "autre-essai-p3x8v1", ENCAVE_DEMO_EMAIL: "secret@example.com" };
    const secret = /autre-essai|secret@/;
    const r = lancer(prive);
    expect(r.code).toBe(0);
    expect(r.sortie).toContain("Seed :");
    expect(r.sortie).not.toMatch(secret);
    // La base refuse : l'erreur de Drizzle répète ses paramètres, pas le journal.
    await b.execute(sql`create function refuser() returns trigger language plpgsql as $$ begin raise exception 'refus voulu'; end $$`);
    await b.execute(sql`create trigger refuser before insert on membres for each row execute function refuser()`);
    try {
      const e = lancer({ ...prive, ENCAVE_DEMO_SLUG: "autre-essai-troisieme" });
      expect(e.code).toBe(1);
      expect(e.sortie).toContain("refus voulu");
      expect(e.sortie).not.toMatch(secret);
    } finally {
      await b.execute(sql`drop function refuser() cascade`);
    }
  });

  it("un seul des deux réglages : code 1 ; aucun, sans ENCAVE_DEMO : pas de démo", () => {
    expect(lancer({ ENCAVE_DEMO_SLUG: SLUG })).toMatchObject({ code: 1, sortie: expect.stringContaining("ENCAVE_DEMO_EMAIL") });
    expect(lancer({})).toMatchObject({ code: 0, sortie: expect.stringContaining("pas de cave de démonstration") });
  });
});

it("semée un 29 décembre, la démo ne pose que la fermeture à venir", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-29T09:00:00Z") });
  try {
    const id = await semer(b, { reset: true });
    const posees = await avecCave(id, (tx) => tx.select({ motif: fermetures.motif }).from(fermetures), b);
    expect(posees.map((f) => f.motif)).toEqual(["Vacances de carnaval"]);
  } finally {
    vi.useRealTimers();
  }
});
