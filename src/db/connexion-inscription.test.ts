// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, codesConnexion, limitesAcces, membres, sessions } from "./schema";
import { confirmerEnvoiCode, identiteDeSession, demanderCode, sessionDuJeton, verifierCode } from "./connexion";
import { CODE_ESSAIS_MAX, CODES_PAR_DOMAINE_HEURE_MAX, VERIFICATIONS_PAR_DOMAINE_HEURE_MAX, CODES_PAR_HEURE_MAX, CODES_PAR_IP_HEURE_MAX } from "@/domaine/connexion/regles";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";

let b: Base;
let fermer: () => Promise<void>;
const T0 = new Date("2026-12-05T08:00:00Z");
const plus = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  const id = crypto.randomUUID();
  await avecCave(
    id,
    async (tx) => {
      await tx.insert(caves).values({ id, slug: "vraie", nom: "Vraie", adresse: "x", ...REGLAGES_DEPART_CAVE });
      await tx.insert(membres).values({ caveId: id, email: "marie@vraie.ch", nom: "Marie", role: "proprietaire" });
    },
    b,
  );
});
afterAll(() => fermer());

describe("D-099 : le code part pour toute adresse", () => {
  it("une adresse sans accès reçoit un code, et une ligne l'atteste", async () => {
    const r = await demanderCode("nouveau@exemple.ch", { maintenant: T0, b, env: {} });
    expect(r).toMatchObject({ etat: "envoye", acces: [] });
    expect(await b.select().from(codesConnexion).where(eq(codesConnexion.email, "nouveau@exemple.ch"))).toHaveLength(1);
  });

  it("la 6e demande de la même adresse en une heure est refusée", async () => {
    for (let i = 0; i < CODES_PAR_HEURE_MAX; i++) {
      expect((await demanderCode("insistant@exemple.ch", { maintenant: plus(i), b, env: {} })).etat).toBe("envoye");
    }
    expect(await demanderCode("insistant@exemple.ch", { maintenant: plus(10), b, env: {} })).toEqual({ etat: "trop_de_codes" });
    // Une heure plus tard, la fenêtre est passée.
    expect((await demanderCode("insistant@exemple.ch", { maintenant: plus(75), b, env: {} })).etat).toBe("envoye");
  });

  it("la 21e demande depuis la même adresse IP en une heure est refusée, une autre IP passe", async () => {
    for (let i = 0; i < CODES_PAR_IP_HEURE_MAX; i++) {
      const r = await demanderCode(`ip${i}@gmail.com`, { maintenant: plus(i % 30), b, env: {}, ip: "203.0.113.7" });
      expect(r.etat).toBe("envoye");
    }
    expect(await demanderCode("ip-de-trop@gmail.com", { maintenant: plus(31), b, env: {}, ip: "203.0.113.7" })).toEqual({ etat: "trop_de_codes" });
    expect((await demanderCode("ip-autre@gmail.com", { maintenant: plus(31), b, env: {}, ip: "203.0.113.8" })).etat).toBe("envoye");
    // Refusé : aucun code n'a été écrit pour cette demande.
    expect(await b.select().from(codesConnexion).where(eq(codesConnexion.email, "ip-de-trop@gmail.com"))).toHaveLength(0);
  });

  it("l'adresse IP n'est jamais gardée en clair", async () => {
    const lignes = await b.select().from(limitesAcces);
    expect(lignes.length).toBeGreaterThan(0);
    for (const l of lignes) expect(l.empreinte).not.toContain("203.0.113");
  });

  it("une adresse d'essai en mode essai n'use ni la limite par adresse ni celle par IP (aucun e-mail ne part)", async () => {
    for (let i = 0; i < CODES_PAR_HEURE_MAX + 2; i++) {
      const r = await demanderCode("claire@demo.example", { maintenant: plus(i), b, env: { ENCAVE_DEMO: "oui" }, ip: "203.0.113.99" });
      expect(r.etat).toBe("envoye");
    }
  });

  it("un code juste pour une adresse sans accès ouvre une session sans cave", async () => {
    const d = await demanderCode("sans-cave@exemple.ch", { maintenant: T0, b, env: {} });
    if (d.etat !== "envoye") throw new Error(d.etat);
    const v = await verifierCode("sans-cave@exemple.ch", d.code, { maintenant: plus(1), b });
    expect(v.etat).toBe("ok");
    if (v.etat !== "ok") return;
    expect(v.session).toEqual({ email: "sans-cave@exemple.ch", acces: [] });
    expect(await b.select().from(sessions).where(eq(sessions.email, "sans-cave@exemple.ch"))).toHaveLength(1);
    // Sans cave, la session ne donne accès à aucune cave.
    expect(await sessionDuJeton(v.jeton, { maintenant: plus(2), b })).toBeNull();
    // Mais elle dit à qui elle est, pour « Ouvrir ma cave ».
    expect((await identiteDeSession(v.jeton, { maintenant: plus(2), b }))?.email).toBe("sans-cave@exemple.ch");
  });

  it("identiteDeSession : jeton inconnu, vide ou session expirée rendent rien", async () => {
    const d = await demanderCode("expire@exemple.ch", { maintenant: T0, b, env: {} });
    if (d.etat !== "envoye") throw new Error(d.etat);
    const v = await verifierCode("expire@exemple.ch", d.code, { maintenant: plus(1), b });
    if (v.etat !== "ok") throw new Error(v.etat);
    expect(await identiteDeSession(v.jeton, { maintenant: plus(60 * 24 * 61), b })).toBeNull();
    expect(await identiteDeSession("jeton-inconnu", { maintenant: plus(2), b })).toBeNull();
    expect(await identiteDeSession("", { maintenant: plus(2), b })).toBeNull();
  });

  it("identiteDeSession d'un propriétaire déjà inscrit rend aussi son adresse", async () => {
    const d = await demanderCode("marie@vraie.ch", { maintenant: T0, b, env: {} });
    if (d.etat !== "envoye") throw new Error(d.etat);
    expect(d.acces).toHaveLength(1);
    const v = await verifierCode("marie@vraie.ch", d.code, { maintenant: plus(1), b });
    if (v.etat !== "ok") throw new Error(v.etat);
    expect((await identiteDeSession(v.jeton, { maintenant: plus(2), b }))?.email).toBe("marie@vraie.ch");
    expect((await sessionDuJeton(v.jeton, { maintenant: plus(2), b }))?.acces).toHaveLength(1);
  });
});

async function sessionReelle(email: string, maintenant: Date) {
  const d = await demanderCode(email, { maintenant, b, ip: "192.0.2.99" });
  if (d.etat !== "envoye") throw new Error(d.etat);
  await confirmerEnvoiCode(d.id, b);
  const v = await verifierCode(email, d.code, { maintenant, b });
  if (v.etat !== "ok") throw new Error(v.etat);
  return identiteDeSession(v.jeton, { maintenant, b });
}

it("une IP ne bloque pas la connexion des autres boîtes du domaine", async () => {
  const demandes = await Promise.all(Array.from({ length: CODES_PAR_DOMAINE_HEURE_MAX }, (_, i) =>
    demanderCode("a" + i + "@test.mont.ch", { maintenant: T0, b, ip: "192.0.2.1" })));
  expect(demandes.every(d => d.etat === "envoye")).toBe(true);
  expect(await sessionReelle("autre@mont.ch", T0)).toMatchObject({ codeParEmail: false });
  expect(await sessionReelle("autre@mont.ch", plus(61))).toMatchObject({ codeParEmail: true });
});

it("les vérifications se cumulent sans empêcher la connexion au-delà du quota", async () => {
  for (let i = 0; i < VERIFICATIONS_PAR_DOMAINE_HEURE_MAX - 1; i++) {
    const email = "a" + Math.floor(i / CODE_ESSAIS_MAX) + "@test.vignes.ch";
    const essai = i % CODE_ESSAIS_MAX;
    if (!essai) await demanderCode(email, { maintenant: T0, b });
    const restants = CODE_ESSAIS_MAX - essai - 1;
    expect(await verifierCode(email, "faux", { maintenant: T0, b })).toEqual(
      restants ? { etat: "faux", essaisRestants: restants } : { etat: "expire" });
  }
  expect(await sessionReelle("seuil@vignes.ch", T0)).toMatchObject({ codeParEmail: true });
  expect(await sessionReelle("autre@vignes.ch", T0)).toMatchObject({ codeParEmail: false });
  expect(await sessionReelle("autre@vignes.ch", plus(61))).toMatchObject({ codeParEmail: true });
});
