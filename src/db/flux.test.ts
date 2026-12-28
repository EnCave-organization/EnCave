// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, utiliserBase, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires } from "./calendrier";
import { annulerReservation, creerReservation, type NouvelleReservation } from "./reservations";
import { fluxReservations, jetonFlux, regenererJetonFlux } from "./agendas";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { GET } from "@/app/flux/[slug]/[jeton]/reservations.ics/route";

let b: Base;
let fermer: () => Promise<void>;
let cave: Cave;
let autre: Cave;
let offre: string;
let jeton: string;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINT = new Date("2026-12-01T08:00:00Z");

async function nouvelleCave(slug: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug === "flux-a" ? "Cave des Trois Murets" : slug, adresse: "Chemin des Murets 3, 1926 Fully", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function creerOffreEn(c: Cave, m: Record<string, unknown> = {}) {
  const id = await creerOffre(
    c,
    schemaSaisieOffre.parse({
      type: "degustation", titre: "Dégustation", description: "", modePrix: "par_personne", prix: "25", prixEnfant: "0", duree: "60",
      personnesMin: "1", personnesMax: "12", languesParlees: ["fr"], confirmation: "immediate", delaiMinHeures: "0",
      annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [], ...m,
    }),
    b,
  );
  expect(await publierOffre(c, id, [], b)).toEqual({ ok: true });
  return id;
}

const saisie = (m: Partial<NouvelleReservation> = {}): NouvelleReservation => ({
  offreId: offre, date: "2026-12-08", heure: "10:00", adultes: 4, enfants: 0, nom: "Famille Dupont",
  contact: "dupont@example.com", langue: "fr", canal: "telephone", remarques: "Allergie aux noix, très privé", options: [], forcer: false, ...m,
});

/** Les lignes d'un fichier, repli défait. */
const lignes = (ics: string) => ics.replace(/\r\n /g, "").split("\r\n");

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  utiliserBase(b);
  cave = await nouvelleCave("flux-a");
  autre = await nouvelleCave("flux-b");
  offre = await creerOffreEn(cave);
  await ajouterHoraires(cave.id, offre, [2, 3], "10:00", b);
  await ajouterHoraires(cave.id, offre, [2, 3], "15:00", b);
  jeton = await jetonFlux(cave.id, b);
});
afterAll(async () => {
  await fermer();
});

describe("E2.6 — le flux des réservations", () => {
  it("contient les réservations à venir de la cave : titre, heure en UTC, lieu, numéro", async () => {
    const { id, numero } = await creerReservation(cave, saisie(), MAINT, b);
    const ics = (await fluxReservations("flux-a", jeton, MAINT, b))!;
    const l = lignes(ics);
    expect(l).toContain("X-WR-CALNAME:Réservations · Cave des Trois Murets");
    expect(l).toContain(`UID:reservation-${id}@encave`);
    expect(l).toContain("DTSTART:20261208T090000Z");
    expect(l).toContain("DTEND:20261208T100000Z");
    expect(l).toContain("SUMMARY:Dégustation · Famille Dupont · 4 pers.");
    expect(l).toContain(`DESCRIPTION:N° ${numero}`);
    expect(l.find((x) => x.startsWith("LOCATION:"))).toContain("Au caveau");
  });
  it("ne contient rien de personnel : ni e-mail, ni téléphone, ni remarques, ni lien du visiteur", async () => {
    await creerReservation(cave, saisie({ nom: "Anna Müller", contact: "079 123 45 67", remarques: "Sa mère est malade", heure: "15:00" }), MAINT, b);
    const ics = (await fluxReservations("flux-a", jeton, MAINT, b))!;
    // Le numéro entier, pas « 079 » seul : un identifiant tiré au hasard peut le contenir.
    for (const secret of ["dupont@example.com", "79 123", "791234567", "123 45 67", "malade", "Allergie", "/v/", "http"]) expect(ics).not.toContain(secret);
    expect(ics).toContain("Anna Müller");
  });
  it("une demande à confirmer commence par « À confirmer · »", async () => {
    const o = await creerOffreEn(cave, { titre: "Visite", confirmation: "par_la_cave" });
    await ajouterHoraires(cave.id, o, [3], "14:00", b);
    const { id } = await creerReservation(cave, saisie({ offreId: o, date: "2026-12-09", heure: "14:00", nom: "Les Roux", contact: "", adultes: 2 }), MAINT, b);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "demandee" }).where(eq(reservations.id, id)), b);
    const l = lignes((await fluxReservations("flux-a", jeton, MAINT, b))!);
    expect(l).toContain("SUMMARY:À confirmer · Visite · Les Roux · 2 pers.");
  });
  it("une réservation annulée disparaît du flux", async () => {
    const { id } = await creerReservation(cave, saisie({ date: "2026-12-09", heure: "15:00", nom: "Annulés" }), MAINT, b);
    expect(await fluxReservations("flux-a", jeton, MAINT, b)).toContain(`reservation-${id}@encave`);
    await annulerReservation(cave.id, id, "Météo", "", b, MAINT);
    expect(await fluxReservations("flux-a", jeton, MAINT, b)).not.toContain(`reservation-${id}@encave`);
  });
  it("une réservation « à payer » dont le délai est passé n'y est plus", async () => {
    const { id } = await creerReservation(cave, saisie({ date: "2026-12-09", heure: "10:00", nom: "Impayés" }), MAINT, b);
    await avecCave(cave.id, (tx) => tx.update(reservations).set({ statut: "a_payer", tenueJusquAu: new Date("2026-12-01T08:15:00Z") }).where(eq(reservations.id, id)), b);
    expect(await fluxReservations("flux-a", jeton, new Date("2026-12-01T08:10:00Z"), b)).toContain(`reservation-${id}@encave`);
    expect(await fluxReservations("flux-a", jeton, new Date("2026-12-01T08:20:00Z"), b)).not.toContain(`reservation-${id}@encave`);
  });
  it("remonte 30 jours en arrière, pas plus", async () => {
    // Le 8.12 est à 7 jours de MAINT : on regarde le flux depuis le 15.1.2027 (38 jours après) et depuis le 5.1.2027 (28 jours après).
    const { id } = await creerReservation(cave, saisie({ date: "2026-12-08", heure: "15:00", nom: "Ancien" }), MAINT, b);
    expect(await fluxReservations("flux-a", jeton, new Date("2027-01-05T08:00:00Z"), b)).toContain(`reservation-${id}@encave`);
    expect(await fluxReservations("flux-a", jeton, new Date("2027-01-15T08:00:00Z"), b)).not.toContain(`reservation-${id}@encave`);
  });
  it("ne contient jamais les rendez-vous des agendas reliés", async () => {
    const ics = (await fluxReservations("flux-a", jeton, MAINT, b))!;
    expect(ics).not.toContain("evenements_externes");
    for (const l of lignes(ics).filter((x) => x.startsWith("UID:"))) expect(l).toMatch(/^UID:reservation-[0-9a-f-]{36}@encave$/);
  });
  it("ne montre jamais les réservations d'une autre cave", async () => {
    const o2 = await creerOffreEn(autre);
    await ajouterHoraires(autre.id, o2, [2], "10:00", b);
    const { id } = await creerReservation(autre, saisie({ offreId: o2, nom: "Chez l'autre" }), MAINT, b);
    const ics = (await fluxReservations("flux-a", jeton, MAINT, b))!;
    expect(ics).not.toContain(`reservation-${id}@encave`);
    expect(ics).not.toContain("Chez l'autre");
  });
  it("un mauvais jeton, un slug inconnu, le jeton d'une autre cave : rien", async () => {
    expect(await fluxReservations("flux-a", "0".repeat(64), MAINT, b)).toBeNull();
    expect(await fluxReservations("flux-a", "", MAINT, b)).toBeNull();
    expect(await fluxReservations("flux-a", jeton.slice(0, 63), MAINT, b)).toBeNull();
    expect(await fluxReservations("inconnue", jeton, MAINT, b)).toBeNull();
    expect(await fluxReservations("flux-a", await jetonFlux(autre.id, b), MAINT, b)).toBeNull();
  });
  it("l'ancien jeton ne marche plus après la régénération", async () => {
    const c = await nouvelleCave("flux-regen");
    const ancien = await jetonFlux(c.id, b);
    expect(await fluxReservations("flux-regen", ancien, MAINT, b)).not.toBeNull();
    const nouveau = await regenererJetonFlux(c.id, b);
    expect(await fluxReservations("flux-regen", ancien, MAINT, b)).toBeNull();
    expect(await fluxReservations("flux-regen", nouveau, MAINT, b)).not.toBeNull();
  });
  it("une transaction, trois requêtes : la cave, son jeton, ses réservations", async () => {
    const textes: string[] = [];
    const connecter = b.$client.connect.bind(b.$client) as unknown as () => Promise<{ query: (...a: unknown[]) => unknown }>;
    const pool = b.$client as unknown as { connect: typeof connecter };
    const original = pool.connect;
    pool.connect = (async () => {
      const c = await connecter();
      const q = c.query.bind(c);
      c.query = (...a: unknown[]) => (textes.push(String((a[0] as { text?: string })?.text ?? a[0])), q(...a));
      return c;
    }) as never;
    try {
      expect(await fluxReservations("flux-a", jeton, MAINT, b)).not.toBeNull();
    } finally {
      pool.connect = original;
    }
    expect(textes.filter((t) => /^begin/i.test(t))).toHaveLength(1);
    expect(textes.filter((t) => /^select .* from "/i.test(t))).toHaveLength(3);
  });
});

describe("E2.6 — la route /flux/<slug>/<jeton>/reservations.ics", () => {
  const appeler = (slug: string, j: string) => GET(new Request(`https://encave.test/flux/${slug}/${j}/reservations.ics`), { params: Promise.resolve({ slug, jeton: j }) } as never);

  it("rend le calendrier avec les en-têtes de confidentialité", async () => {
    const r = await appeler("flux-a", jeton);
    expect(r.status).toBe(200);
    expect(r.headers.get("Content-Type")).toBe("text/calendar; charset=utf-8");
    expect(r.headers.get("Cache-Control")).toBe("private, no-store");
    expect(r.headers.get("X-Robots-Tag")).toBe("noindex, nofollow");
    expect(r.headers.get("Referrer-Policy")).toBe("no-referrer");
    expect(r.headers.get("Set-Cookie")).toBeNull();
    expect(await r.text()).toContain("BEGIN:VCALENDAR");
  });
  it("slug inconnu et mauvais jeton : exactement la même réponse vide, sans cookie", async () => {
    const inconnu = await appeler("inconnue", jeton);
    const mauvais = await appeler("flux-a", "f".repeat(64));
    for (const r of [inconnu, mauvais]) {
      expect(r.status).toBe(404);
      expect(await r.clone().text()).toBe("");
      expect(r.headers.get("Set-Cookie")).toBeNull();
      expect(r.headers.get("Cache-Control")).toBe("private, no-store");
    }
    expect([...inconnu.headers.entries()].sort()).toEqual([...mauvais.headers.entries()].sort());
  });
});
