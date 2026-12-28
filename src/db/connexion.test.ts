// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { avecCave, definirAuteur, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, codesConnexion, journal, membres, sessions } from "./schema";
import { ajouterMembre, changerRole, demanderCode, EquipeRefusee, fermerSession, listerMembres, retirerMembre, sessionDuJeton, verifierCode } from "./connexion";
import { CODE_ESSAIS_MAX, CODES_PAR_HEURE_MAX, CODES_PAR_IP_HEURE_MAX, empreinte } from "@/domaine/connexion/regles";

let b: Base;
let fermer: () => Promise<void>;
let caveA: string;
let caveB: string;
const T0 = new Date("2026-12-03T08:00:00Z");
const plus = (minutes: number) => new Date(T0.getTime() + minutes * 60_000);

async function nouvelleCave(slug: string): Promise<string> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 60, demandeDelaiHeures: 48,
      }),
    b,
  );
  return id;
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("cave-a");
  caveB = await nouvelleCave("cave-b");
  await ajouterMembre(caveA, { email: "Claire@Cave-A.ch", nom: "Claire", role: "proprietaire" }, b);
  await ajouterMembre(caveA, { email: "lea@cave-a.ch", nom: "Léa", role: "accueil" }, b);
  await ajouterMembre(caveB, { email: "claire@cave-a.ch", nom: "Claire", role: "bureau" }, b);
});
afterAll(() => fermer());

async function seConnecter(email: string, maintenant = T0) {
  const d = await demanderCode(email, { maintenant, b });
  if (d.etat !== "envoye") throw new Error(d.etat);
  const v = await verifierCode(email, d.code, { maintenant, b });
  if (v.etat !== "ok") throw new Error(v.etat);
  return v;
}

describe("connexion par code (D-075)", () => {
  it("une adresse inconnue reçoit un code comme les autres (D-099), sans que l'écran le dise", async () => {
    const r = await demanderCode("personne@ailleurs.ch", { maintenant: T0, b, env: {} });
    expect(r).toMatchObject({ etat: "envoye", acces: [] });
    expect(await b.select().from(codesConnexion).where(eq(codesConnexion.email, "personne@ailleurs.ch"))).toHaveLength(1);
  });

  it("le bon code ouvre une session sur toutes les caves de la personne ; le code n'est jamais gardé en clair", async () => {
    const d = await demanderCode(" CLAIRE@cave-a.ch", { maintenant: T0, b });
    expect(d.etat).toBe("envoye");
    if (d.etat !== "envoye") return;
    const [ligne] = await b.select().from(codesConnexion).where(eq(codesConnexion.email, "claire@cave-a.ch"));
    expect(ligne.empreinte).not.toContain(d.code);
    const v = await verifierCode("claire@cave-a.ch", d.code, { maintenant: plus(2), b });
    expect(v.etat).toBe("ok");
    if (v.etat !== "ok") return;
    expect(v.session.acces.map((a) => [a.slug, a.role])).toEqual([
      ["cave-a", "proprietaire"],
      ["cave-b", "bureau"],
    ]);
    const s = await sessionDuJeton(v.jeton, { maintenant: plus(3), b });
    expect(s?.acces).toHaveLength(2);
    // Le jeton n'est gardé que par son empreinte.
    const [ses] = await b.select().from(sessions).where(eq(sessions.empreinte, empreinte(v.jeton)));
    expect(ses.email).toBe("claire@cave-a.ch");
    // Un code ne sert qu'une fois.
    expect((await verifierCode("claire@cave-a.ch", d.code, { maintenant: plus(3), b })).etat).toBe("expire");
  });

  it("un code faux compte les essais, puis le code ne vaut plus rien", async () => {
    const d = await demanderCode("lea@cave-a.ch", { maintenant: T0, b });
    if (d.etat !== "envoye") throw new Error();
    const faux = d.code === "000000" ? "111111" : "000000";
    for (let i = 1; i < CODE_ESSAIS_MAX; i++) {
      expect(await verifierCode("lea@cave-a.ch", faux, { maintenant: plus(1), b })).toEqual({ etat: "faux", essaisRestants: CODE_ESSAIS_MAX - i });
    }
    expect((await verifierCode("lea@cave-a.ch", faux, { maintenant: plus(1), b })).etat).toBe("expire");
    expect((await verifierCode("lea@cave-a.ch", d.code, { maintenant: plus(1), b })).etat).toBe("expire");
  });

  it("un code passé dix minutes ne vaut plus", async () => {
    const d = await demanderCode("lea@cave-a.ch", { maintenant: plus(100), b });
    if (d.etat !== "envoye") throw new Error();
    expect((await verifierCode("lea@cave-a.ch", d.code, { maintenant: plus(111), b })).etat).toBe("expire");
  });

  it("pas plus de cinq codes par heure pour une adresse", async () => {
    await ajouterMembre(caveB, { email: "presse@cave-b.ch", nom: "P", role: "bureau" }, b);
    for (let i = 0; i < CODES_PAR_HEURE_MAX; i++) expect((await demanderCode("presse@cave-b.ch", { maintenant: plus(i), b })).etat).toBe("envoye");
    expect((await demanderCode("presse@cave-b.ch", { maintenant: plus(10), b })).etat).toBe("trop_de_codes");
    expect((await demanderCode("presse@cave-b.ch", { maintenant: plus(70), b })).etat).toBe("envoye");
  });

  it("une session expirée, fermée ou sans plus aucun accès ne donne plus rien", async () => {
    const v = await seConnecter("lea@cave-a.ch", plus(200));
    expect(await sessionDuJeton(v.jeton, { maintenant: plus(200 + 61 * 24 * 60), b })).toBeNull();
    const w = await seConnecter("lea@cave-a.ch", plus(300));
    await fermerSession(w.jeton, b);
    expect(await sessionDuJeton(w.jeton, { maintenant: plus(301), b })).toBeNull();
    expect(await sessionDuJeton("n-importe-quoi", { maintenant: plus(301), b })).toBeNull();
  });

  it("une session utilisée se prolonge, au plus une fois par jour", async () => {
    const v = await seConnecter("lea@cave-a.ch", plus(400));
    const lire = async () => (await b.select().from(sessions).where(eq(sessions.empreinte, empreinte(v.jeton))))[0];
    const avant = await lire();
    await sessionDuJeton(v.jeton, { maintenant: plus(400 + 60), b });
    expect((await lire()).expireLe).toEqual(avant.expireLe);
    await sessionDuJeton(v.jeton, { maintenant: plus(400 + 25 * 60), b });
    expect((await lire()).expireLe.getTime()).toBeGreaterThan(avant.expireLe.getTime());
  });
});

describe("équipe d'une cave", () => {
  it("chaque cave ne voit que son équipe", async () => {
    expect((await listerMembres(caveA, b)).map((m) => m.email).sort()).toEqual(["claire@cave-a.ch", "lea@cave-a.ch"]);
    // Sous la cave B, le rôle applicatif ne voit aucune ligne de A.
    const vus = await avecCave(caveB, (tx) => tx.select().from(membres).where(eq(membres.caveId, caveA)), b);
    expect(vus).toHaveLength(0);
  });

  it("refuse un doublon, garde un propriétaire, note chaque changement au journal", async () => {
    await expect(ajouterMembre(caveA, { email: "LEA@cave-a.ch", nom: "Léa", role: "bureau" }, b)).rejects.toThrow(EquipeRefusee);
    const liste = await listerMembres(caveA, b);
    const claire = liste.find((m) => m.email === "claire@cave-a.ch")!;
    const lea = liste.find((m) => m.email === "lea@cave-a.ch")!;
    await expect(changerRole(caveA, claire.id, "bureau", b)).rejects.toThrow("au moins un propriétaire");
    await expect(retirerMembre(caveA, claire.id, b)).rejects.toThrow("au moins un propriétaire");
    await changerRole(caveA, lea.id, "bureau", b);
    const v = await seConnecter("lea@cave-a.ch", plus(500));
    expect(v.session.acces[0].role).toBe("bureau");
    await retirerMembre(caveA, lea.id, b);
    // Retirée : sa session ne donne plus accès dès la page suivante.
    expect(await sessionDuJeton(v.jeton, { maintenant: plus(501), b })).toBeNull();
    const notes = await avecCave(caveA, (tx) => tx.select().from(journal).where(eq(journal.objet, "membre")), b);
    expect(notes.map((n) => n.action).sort()).toEqual(["ajoute", "ajoute", "retire", "role_change"]);
  });
});

describe("traçabilité (section 9)", () => {
  it("le journal note la personne connectée, déclarée à avecCave", async () => {
    definirAuteur(async () => "Claire <claire@cave-a.ch>");
    try {
      const id = await ajouterMembre(caveA, { email: "max@cave-a.ch", nom: "Max", role: "accueil" }, b);
      const [note] = await avecCave(caveA, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b);
      expect(note.auteur).toBe("Claire <claire@cave-a.ch>");
    } finally {
      definirAuteur(async () => null);
    }
    const id2 = await ajouterMembre(caveA, { email: "zoe@cave-a.ch", nom: "Zoé", role: "accueil" }, b);
    const [note2] = await avecCave(caveA, (tx) => tx.select().from(journal).where(eq(journal.objetId, id2)), b);
    expect(note2.auteur).toBeNull();
  });
});

describe("cave de démonstration", () => {
  it("n'a pas de limite de codes : rien ne part, le code s'affiche", async () => {
    const id = await nouvelleCave("demo");
    await b.update(caves).set({ demonstration: true }).where(eq(caves.id, id));
    await ajouterMembre(id, { email: "claire@demo.example", nom: "Claire", role: "proprietaire" }, b);
    for (let i = 0; i <= CODES_PAR_HEURE_MAX; i++) expect((await demanderCode("claire@demo.example", { maintenant: plus(i), b })).etat).toBe("envoye");
  });
});

describe("adresse d'essai en .example, qui n'a jamais de boîte", () => {
  const dev = { ENCAVE_ENV: "dev", ENCAVE_DEMO: "oui" };
  const production = { ENCAVE_ENV: "production" };
  const codes = (email: string) => b.select().from(codesConnexion).where(eq(codesConnexion.email, email));

  it("en production : ni code ni ligne en base, inconnue ou membre d'une cave", async () => {
    const id = await nouvelleCave("faute-de-frappe");
    const marc = { email: "membre@cave.example", nom: "Marc", role: "accueil" as const };
    await expect(ajouterMembre(id, marc, b)).rejects.toThrow(/n'aurait jamais son code/);
    // Ancien membre, ajouté avant ce refus.
    await avecCave(id, (tx) => tx.insert(membres).values({ ...marc, caveId: id }), b);
    for (const email of ["inconnue@cave.example", " Membre@Cave.EXAMPLE "]) {
      expect(await demanderCode(email, { maintenant: T0, b, env: production })).toEqual({ etat: "sans_boite" });
    }
    expect([...await codes("inconnue@cave.example"), ...await codes("membre@cave.example")]).toEqual([]);
  });

  it("sur le dev : une inconnue garde le chemin d'essai ; membre d'une vraie cave, son code ne part pas", async () => {
    expect((await demanderCode("inconnue@cave.example", { maintenant: T0, b, env: dev })).etat).toBe("envoye");
    expect(await demanderCode("membre@cave.example", { maintenant: T0, b, env: dev })).toEqual({ etat: "sans_boite" });
  });

  it("example.com et example.org ne sont pas concernés", async () => {
    expect((await demanderCode("visite@example.org", { maintenant: T0, b, env: production })).etat).toBe("envoye");
  });
});

it.each(["ip", "email"])("limite les codes simultanés par %s", async (par) => {
  const max = par === "ip" ? CODES_PAR_IP_HEURE_MAX : CODES_PAR_HEURE_MAX;
  const codes = await Promise.all(Array.from({ length: max + 3 }, (_, i) =>
    demanderCode(`limite-${par}-${par === "ip" ? i : 0}@example.com`, { maintenant: T0, b, ip: "192.0.2." + (par === "ip" ? 100 : i) })));
  expect(codes.filter((c) => c.etat === "envoye")).toHaveLength(max);
});
