// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal, limitesAcces, membres } from "./schema";
import { ouvrirCave, type EntreeOuverture } from "./inscription";
import { ajouterMembre, retirerMembre, demanderCode, verifierCode, identiteDeSession, confirmerEnvoiCode } from "./connexion";
import { codeAffiche } from "@/domaine/connexion/regles";
import { cavesAValider, deciderInscription, inscriptionsEnAttente, inscritDe } from "./validation";
import { trouverCavePublique } from "./offres";
import { importerRegistre } from "./registre";
import { CAVES_PAR_ADRESSE_MAX, CAVES_PAR_IP_JOUR_MAX } from "@/domaine/inscription/regles";
import { CONDITIONS_VERSION } from "@/lib/conditions";

let b: Base;
let fermer: () => Promise<void>;
const T0 = new Date("2026-12-05T09:00:00Z");
let n = 0;

const saisie = (surcharge: Partial<EntreeOuverture["saisie"]> = {}) => ({
  nom: "Cave des Trois Murets",
  commune: "Fully",
  site: "",
  prenom: "Claire",
  nomFamille: "Dorsaz",
  ...surcharge,
});
/** Une entrée avec une adresse et une IP neuves, pour que les essais ne se gênent pas. */
function entree(surcharge: Partial<EntreeOuverture> = {}): EntreeOuverture {
  n++;
  return { email: `claire${n}@exemple.ch`, saisie: saisie(), registreSlug: null, ip: `198.51.100.${n}`, maintenant: T0, b, env: {}, ...surcharge };
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  await importerRegistre(
    "slug,nom,commune,site,langues\nfiche-de,Cave Allemande,Salquenen,https://www.allemande.ch,DE / EN / FR\nfiche-sans,Cave Sans Langue,Sion,,\nfiche-prise,Cave Prise,Sierre,,FR\n",
    b,
  );
});
afterAll(() => fermer());

async function lireCave(slug: string) {
  const [c] = await b.select().from(caves).where(eq(caves.slug, slug));
  return c;
}

describe("ouvrirCave (D-099)", () => {
  it("ouverture standard : la cave, son propriétaire avec les conditions, le journal", async () => {
    const e = entree({ email: "Claire@Trois-Murets.ch", saisie: saisie({ site: "www.trois-murets.ch" }) });
    const r = await ouvrirCave(e);
    expect(r).toMatchObject({ etat: "ouverte", slug: "trois-murets" });
    const c = await lireCave("trois-murets");
    expect(c).toMatchObject({
      nom: "Cave des Trois Murets",
      adresse: "Fully",
      email: "claire@trois-murets.ch",
      siteWeb: "https://www.trois-murets.ch",
      origine: "inscription",
      registreSlug: null,
      demonstration: false,
      langues: ["fr"],
      offrePersonnesMaxDefaut: 12,
    });
    expect(c.creeeLe).toEqual(T0);
    const [m] = await b.select().from(membres).where(eq(membres.caveId, c.id));
    expect(m).toMatchObject({ email: "claire@trois-murets.ch", nom: "Claire Dorsaz", role: "proprietaire", conditionsVersion: CONDITIONS_VERSION });
    expect(m.conditionsAccepteesLe).toEqual(T0);
    const [j] = await b.select().from(journal).where(and(eq(journal.caveId, c.id), eq(journal.action, "ouverte")));
    expect(j.objet).toBe("cave");
    expect(j.details).toMatchObject({ origine: "inscription", registre: null, domaineEmail: true });
  });

  it("slug pris : le nom et la commune", async () => {
    const r = await ouvrirCave(entree({ saisie: saisie({ commune: "Sion" }) }));
    expect(r).toMatchObject({ etat: "ouverte", slug: "trois-murets-sion" });
    const r2 = await ouvrirCave(entree({ saisie: saisie({ commune: "Sion" }) }));
    expect(r2).toMatchObject({ etat: "ouverte", slug: "trois-murets-sion-2" });
  });

  it("langues : celles de la fiche du registre, sinon français ; la fiche est liée à la cave", async () => {
    const a = await ouvrirCave(entree({ registreSlug: "fiche-de", saisie: saisie({ nom: "Cave Allemande", commune: "Salquenen", site: "https://www.allemande.ch" }) }));
    expect(a.etat).toBe("ouverte");
    const ca = await lireCave("allemande");
    expect([ca.langues, ca.registreSlug]).toEqual([["de", "en", "fr"], "fiche-de"]);
    const [j] = await b.select().from(journal).where(and(eq(journal.caveId, ca.id), eq(journal.action, "ouverte")));
    expect(j.details).toMatchObject({ registre: "fiche-de" });
    // Fiche sans langue : français ; saisie à la main : français.
    await ouvrirCave(entree({ registreSlug: "fiche-sans", saisie: saisie({ nom: "Cave Sans Langue", commune: "Sion" }) }));
    expect((await lireCave("sans-langue")).langues).toEqual(["fr"]);
    await ouvrirCave(entree({ saisie: saisie({ nom: "Cave À la main", commune: "Savièse" }) }));
    expect((await lireCave("a-la-main")).langues).toEqual(["fr"]);
  });

  it("une fiche du registre déjà prise est refusée, rien n'est écrit", async () => {
    expect((await ouvrirCave(entree({ registreSlug: "fiche-prise", saisie: saisie({ nom: "Cave Prise", commune: "Sierre" }) }))).etat).toBe("ouverte");
    const avant = (await b.select().from(caves)).length;
    const r = await ouvrirCave(entree({ registreSlug: "fiche-prise", saisie: saisie({ nom: "Cave Prise bis", commune: "Sierre" }) }));
    expect(r).toEqual({ etat: "refusee", raison: "fiche_prise" });
    expect((await b.select().from(caves)).length).toBe(avant);
  });

  it("une fiche inconnue est ignorée : la cave s'ouvre comme à la main", async () => {
    const r = await ouvrirCave(entree({ registreSlug: "n-existe-pas", saisie: saisie({ nom: "Cave Fantôme", commune: "Sion" }) }));
    expect(r.etat).toBe("ouverte");
    expect((await lireCave("fantome")).registreSlug).toBeNull();
  });

  it("un échec à l'insertion du membre n'écrit aucune cave : tout ou rien", async () => {
    const avant = (await b.select().from(caves)).length;
    await expect(
      ouvrirCave({
        ...entree({ saisie: saisie({ nom: "Cave Échec", commune: "Sion" }) }),
        apresCave: async () => {
          throw new Error("panne simulée");
        },
      }),
    ).rejects.toThrow("panne simulée");
    expect((await b.select().from(caves)).length).toBe(avant);
    expect(await b.select().from(caves).where(eq(caves.slug, "echec"))).toHaveLength(0);
  });

  it("deux ouvertures simultanées de la même adresse et du même nom : une seule cave", async () => {
    const e = entree({ saisie: saisie({ nom: "Cave Jumelle", commune: "Leytron" }) });
    const [x, y] = await Promise.all([ouvrirCave({ ...e, ip: "198.51.100.200" }), ouvrirCave({ ...e, ip: "198.51.100.201" })]);
    const etats = [x.etat, y.etat].sort();
    expect(etats).toEqual(["ouverte", "refusee"]);
    const refus = [x, y].find((r) => r.etat === "refusee")!;
    expect(refus).toMatchObject({ etat: "refusee", raison: "deja_ouverte", slug: "jumelle" });
    expect(await b.select().from(caves).where(eq(caves.nom, "Cave Jumelle"))).toHaveLength(1);
  });

  it("deux ouvertures simultanées de personnes différentes au même nom : deux caves, deux slugs", async () => {
    const [x, y] = await Promise.all([
      ouvrirCave(entree({ saisie: saisie({ nom: "Cave Double", commune: "Ardon" }) })),
      ouvrirCave(entree({ saisie: saisie({ nom: "Cave Double", commune: "Ardon" }) })),
    ]);
    expect(x.etat).toBe("ouverte");
    expect(y.etat).toBe("ouverte");
    const slugs = [x, y].map((r) => (r.etat === "ouverte" ? r.slug : "")).sort();
    expect(new Set(slugs).size).toBe(2);
  });

  it("la 4e cave de la même adresse est refusée", async () => {
    const email = "multi@exemple.ch";
    for (let i = 0; i < CAVES_PAR_ADRESSE_MAX; i++) {
      expect((await ouvrirCave(entree({ email, saisie: saisie({ nom: `Cave Multi ${i}`, commune: "Chamoson" }) }))).etat).toBe("ouverte");
    }
    const r = await ouvrirCave(entree({ email, saisie: saisie({ nom: "Cave Multi 4", commune: "Chamoson" }) }));
    expect(r).toEqual({ etat: "refusee", raison: "trop_de_caves_adresse" });
    expect(await b.select().from(caves).where(eq(caves.slug, "multi-4"))).toHaveLength(0);
  });

  it("la 11e cave depuis la même adresse IP dans la journée est refusée, un jour plus tard elle passe", async () => {
    const ip = "192.0.2.50";
    for (let i = 0; i < CAVES_PAR_IP_JOUR_MAX; i++) {
      expect((await ouvrirCave(entree({ ip, saisie: saisie({ nom: `Cave Ip ${i}`, commune: "Vétroz" }) }))).etat).toBe("ouverte");
    }
    const r = await ouvrirCave(entree({ ip, saisie: saisie({ nom: "Cave Ip 11", commune: "Vétroz" }) }));
    expect(r).toEqual({ etat: "refusee", raison: "trop_de_caves_ip" });
    const lendemain = new Date(T0.getTime() + 25 * 3_600_000);
    expect((await ouvrirCave(entree({ ip, maintenant: lendemain, saisie: saisie({ nom: "Cave Ip 12", commune: "Vétroz" }) }))).etat).toBe("ouverte");
    // L'adresse IP n'est jamais gardée en clair.
    for (const l of await b.select().from(limitesAcces)) expect(l.empreinte).not.toContain("192.0.2");
  });

  it("une adresse .example est une cave de démonstration seulement avec ENCAVE_DEMO=oui", async () => {
    await ouvrirCave(entree({ email: "a@essai.example", env: {}, saisie: saisie({ nom: "Cave Essai Un", commune: "Sion" }) }));
    await ouvrirCave(entree({ email: "b@essai.example", env: { ENCAVE_DEMO: "oui" }, saisie: saisie({ nom: "Cave Essai Deux", commune: "Sion" }) }));
    await ouvrirCave(entree({ email: "c@essai.ch", env: { ENCAVE_DEMO: "oui" }, saisie: saisie({ nom: "Cave Essai Trois", commune: "Sion" }) }));
    expect((await lireCave("essai-un")).demonstration).toBe(false);
    expect(await trouverCavePublique("essai-deux", b)).toMatchObject({ demonstration: true });
    expect((await lireCave("essai-trois")).demonstration).toBe(false);
  });

  it("cloisonnement : l'équipe et le journal d'une cave créée restent invisibles d'une autre cave", async () => {
    const a = await ouvrirCave(entree({ saisie: saisie({ nom: "Cave Voisine A", commune: "Sion" }) }));
    const c = await ouvrirCave(entree({ saisie: saisie({ nom: "Cave Voisine B", commune: "Sion" }) }));
    if (a.etat !== "ouverte" || c.etat !== "ouverte") throw new Error("ouverture");
    const vuDeB = await avecCave(c.caveId, async (tx) => ({
      membres: await tx.select().from(membres),
      journal: await tx.select().from(journal),
    }), b);
    expect(vuDeB.membres.every((m) => m.caveId === c.caveId)).toBe(true);
    expect(vuDeB.journal.every((l) => l.caveId === c.caveId)).toBe(true);
    expect(vuDeB.membres.length).toBeGreaterThan(0);
  });
});

it("la validation publie la cave une seule fois et le refus libère sa fiche", async () => {
  await importerRegistre("slug,nom,commune,site,langues\ncontrole,Cave Contrôle,Sion,https://controle.ch,FR\n", b);
  const demande = () => entree({ registreSlug: "controle", saisie: saisie({ nom: "Cave Contrôle", site: "https://exemple.ch" }) });
  const r = await ouvrirCave(demande());
  expect(r).toMatchObject({ etat: "ouverte", siteRegistre: "https://controle.ch" });
  if (r.etat !== "ouverte") throw new Error();
  expect(await trouverCavePublique(r.slug, b)).toBeNull();
  expect(await inscriptionsEnAttente(b)).toContainEqual(expect.objectContaining({ slug: r.slug }));
  expect(await deciderInscription(r.slug, "refusee", b)).toBe(true);
  expect(await deciderInscription(r.slug, "validee", b)).toBe(false);
  expect((await lireCave(r.slug)).registreSlug).toBeNull();
  const autre = await ouvrirCave(demande());
  if (autre.etat !== "ouverte") throw new Error();
  expect(await deciderInscription(autre.slug, "validee", b)).toBe(true);
  expect(await trouverCavePublique(autre.slug, b)).toMatchObject({ registreSlug: "controle" });
  expect(await deciderInscription(autre.slug, "refusee", b)).toBe(false);
  expect(await trouverCavePublique(r.slug, b)).toBeNull();
});

it("la réponse d'EnCave part à la personne qui a ouvert la cave, une fois la cave validée", async () => {
  const e = entree({ saisie: saisie({ nom: "Cave Qui Attend" }) });
  const r = await ouvrirCave(e);
  if (r.etat !== "ouverte") throw new Error();
  // Un collègue ajouté sans avoir accepté les conditions, plus ancien en base.
  await avecCave(r.caveId, (tx) => tx.insert(membres).values({ caveId: r.caveId, email: "collegue@exemple.ch", nom: "Pierre", role: "bureau", ajouteLe: new Date("2026-01-01") }), b);
  expect(await inscritDe(r.slug, b)).toBeNull();
  await deciderInscription(r.slug, "validee", b);
  expect(await inscritDe(r.slug, b)).toEqual({ caveId: r.caveId, nom: "Cave Qui Attend", email: e.email });
});

it("seul le site du registre peut déclencher la publication immédiate", async () => {
  await importerRegistre("slug,nom,commune,site,langues\nprive,Cave Privée,Sion,https://www.prive.ch,FR\n", b);
  const r = await ouvrirCave(entree({ email: "a@prive.ch", codeParEmail: true, registreSlug: "prive", saisie: saisie({ nom: "Cave Privée", site: "" }) }));
  if (r.etat !== "ouverte") throw new Error();
  expect(await trouverCavePublique(r.slug, b)).toMatchObject({ validation: "validee" });
  expect(await trouverCavePublique("trois-murets", b)).toBeNull();
  expect(await inscriptionsEnAttente(b)).not.toContainEqual(expect.objectContaining({ slug: r.slug }));
});

it("une démo ne permet pas de publier Provins sans avoir reçu le code", async () => {
  const env = { ENCAVE_DEMO: "oui" };
  const demo = await ouvrirCave(entree({ email: "claire@demo.example", env, saisie: saisie({ nom: "Cave Démo" }) }));
  if (demo.etat !== "ouverte") throw new Error();
  const email = "contact@provins.ch";
  const m = { email, nom: "Contact", role: "bureau" as const };
  await expect(ajouterMembre(demo.caveId, m, b)).rejects.toThrow(/example/);
  // Ancien membre, créé avant le correctif.
  await avecCave(demo.caveId, tx => tx.insert(membres).values({ ...m, caveId: demo.caveId }), b);
  const d = await demanderCode(email, { maintenant: T0, b, env });
  if (d.etat !== "envoye") throw new Error();
  expect(codeAffiche(d.acces, email, env)).toBe(false);
  const v = await verifierCode(email, d.code, { maintenant: T0, b });
  if (v.etat !== "ok") throw new Error();
  const session = await identiteDeSession(v.jeton, { maintenant: T0, b });
  expect(session?.codeParEmail).toBe(false);
  expect(await identiteDeSession("mail." + v.jeton, { maintenant: T0, b })).toBeNull();
  await importerRegistre("slug,nom,commune,site,langues\nprovins,Provins,Sion,https://provins.ch,FR\n", b);
  const r = await ouvrirCave(entree({ email, codeParEmail: session?.codeParEmail, registreSlug: "provins", saisie: saisie({ nom: "Provins" }) }));
  if (r.etat !== "ouverte") throw new Error();
  expect(await trouverCavePublique(r.slug, b)).toBeNull();
});

it("seul le code marqué après un envoi réel produit une session prouvée", async () => {
  const email = "a@domaine.ch";
  const d = await demanderCode(email, { maintenant: T0, b });
  if (d.etat !== "envoye") throw new Error();
  await confirmerEnvoiCode(d.id, b);
  const v = await verifierCode(email, d.code, { maintenant: T0, b });
  if (v.etat !== "ok") throw new Error();
  expect(await identiteDeSession(v.jeton, { maintenant: T0, b })).toEqual({ email, codeParEmail: true });
});

it("un autre nom laisse la cave privée malgré le domaine confirmé", async () => {
  await importerRegistre("slug,nom,commune,site,langues\nmont,Clos du Mont,Sion,https://mont.ch,FR\n", b);
  const r = await ouvrirCave(entree({ email: "a@mont.ch", codeParEmail: true, registreSlug: "mont", saisie: saisie({ nom: "Clos du Lac" }) }));
  expect(r).toMatchObject({ etat: "ouverte", automatique: false, nomRegistre: "Clos du Mont" });
});

it("suspend, republie puis refuse une cave publiée automatiquement sans perdre ses données", async () => {
  await importerRegistre("slug,nom,commune,site,langues\nsommet,Clos du Sommet,Sion,https://sommet.ch,FR\n", b);
  const r = await ouvrirCave(entree({ email: "a@sommet.ch", codeParEmail: true, registreSlug: "sommet", saisie: saisie({ nom: "Clos du Sommet" }) }));
  if (r.etat !== "ouverte") throw new Error();
  expect(r.automatique).toBe(true);
  expect(await deciderInscription(r.slug, "en_attente", b)).toBe(true);
  expect(await deciderInscription(r.slug, "en_attente", b)).toBe(false);
  expect(await trouverCavePublique(r.slug, b)).toBeNull();
  expect(await lireCave(r.slug)).toMatchObject({ id: r.caveId, validation: "en_attente", registreSlug: "sommet" });
  const traces = await avecCave(r.caveId, tx => tx.select().from(journal).where(eq(journal.action, "suspendue")), b);
  expect(traces).toHaveLength(1);
  expect(await deciderInscription(r.slug, "validee", b)).toBe(true);
  expect(await trouverCavePublique(r.slug, b)).toMatchObject({ id: r.caveId });
  expect(await deciderInscription(r.slug, "en_attente", b)).toBe(true);
  expect(await deciderInscription(r.slug, "refusee", b)).toBe(true);
  expect(await lireCave(r.slug)).toMatchObject({ id: r.caveId, validation: "refusee", registreSlug: null });
  expect(await deciderInscription(r.slug, "en_attente", b)).toBe(false);
});

it("refuse explicitement de suspendre la démo", async () => {
  const r = await ouvrirCave(entree({ email: "a@deux.example", env: { ENCAVE_DEMO: "oui" }, saisie: saisie({ nom: "Démo publique" }) }));
  if (r.etat !== "ouverte") throw new Error();
  await expect(deciderInscription(r.slug, "en_attente", b)).rejects.toThrow(/démonstration/);
  expect(await trouverCavePublique(r.slug, b)).toMatchObject({ demonstration: true });
});

it("après suspension et refus, la même boîte et une autre du domaine restent en attente", async () => {
  await importerRegistre("slug,nom,commune,site,langues\nrive,Clos Rive,Sion,https://rive.ch,FR\n", b);
  const ouvrir = (email: string) => ouvrirCave(entree({ email, codeParEmail: true, registreSlug: "rive", saisie: saisie({ nom: "Clos Rive" }) }));
  const r = await ouvrir("a@rive.ch");
  if (r.etat !== "ouverte") throw new Error();
  expect(r.automatique).toBe(true);
  expect(await deciderInscription(r.slug, "en_attente", b)).toBe(true);
  expect(await deciderInscription(r.slug, "refusee", b)).toBe(true);
  for (const email of ["a@rive.ch", "b@rive.ch"]) {
    const suite = await ouvrir(email);
    if (suite.etat !== "ouverte") throw new Error(suite.raison);
    expect(suite.automatique).toBe(false);
    expect(suite.antecedent).toMatch(/Fiche déjà refusée le/);
    expect(await trouverCavePublique(suite.slug, b)).toBeNull();
    expect(await deciderInscription(suite.slug, "refusee", b)).toBe(true);
  }
});

it("la liste à valider montre l'adresse confirmée à l'ouverture, le registre et les antécédents", async () => {
  await importerRegistre("slug,nom,commune,site,langues\nmazot,Cave du Mazot,Fully,https://mazot.ch,FR\n", b);
  const ouvrir = async (email: string, nomFamille = "Dorsaz") => {
    const r = await ouvrirCave(entree({ email, registreSlug: "mazot", saisie: saisie({ nom: "Cave du Mazot", nomFamille }) }));
    if (r.etat !== "ouverte") throw new Error(r.raison);
    return r;
  };
  const voir = async (slug: string) => (await cavesAValider(b)).filter((c) => c.slug === slug);
  const r = await ouvrir("inconnu@gmail.com");
  // Avant d'être vérifiée, la cave peut changer son adresse et ajouter un propriétaire : ça ne doit pas tromper EnCave.
  await avecCave(r.caveId, (tx) => tx.update(caves).set({ email: "contact@mazot.ch" }).where(eq(caves.id, r.caveId)), b);
  await ajouterMembre(r.caveId, { email: "contact@mazot.ch", nom: "Vrai Vigneron", role: "proprietaire" }, b);
  expect(await voir(r.slug)).toEqual([expect.objectContaining({
    nom: "Cave du Mazot", commune: "Fully", personne: "Claire Dorsaz", email: "inconnu@gmail.com",
    registreNom: "Cave du Mazot", registreSite: "https://mazot.ch", antecedent: null,
  })]);
  // Même si la personne qui a ouvert la cave quitte ensuite l'équipe.
  const [premier] = await b.select({ id: membres.id }).from(membres).where(and(eq(membres.caveId, r.caveId), eq(membres.email, "inconnu@gmail.com")));
  await retirerMembre(r.caveId, premier.id, b);
  expect(await voir(r.slug)).toEqual([expect.objectContaining({ personne: "Claire Dorsaz", email: "inconnu@gmail.com" })]);
  expect(await deciderInscription(r.slug, "refusee", b)).toBe(true);
  expect(await voir(r.slug)).toEqual([]);
  // Un nom bizarre (retour à la ligne, fausse adresse) ne cache ni ne remplace l'adresse confirmée.
  const suite = await ouvrir("autre@gmail.com", "Du\nMont <faux@mazot.ch>");
  expect((await voir(suite.slug))[0].email).toBe("autre@gmail.com");
  expect((await voir(suite.slug))[0].antecedent).toMatch(/Fiche déjà refusée le/);
  // Valider, puis annuler : la cave revient dans la liste, le journal dit qui l'a fait.
  expect(await deciderInscription(suite.slug, "validee", b, undefined, "sam@encave.ch")).toBe(true);
  expect(await voir(suite.slug)).toEqual([]);
  expect(await deciderInscription(suite.slug, "en_attente", b, undefined, "sam@encave.ch")).toBe(true);
  expect((await voir(suite.slug))[0].antecedent).toMatch(/^Validation retirée le .+\. Fiche déjà refusée le/);
  const [trace] = await avecCave(suite.caveId, (tx) => tx.select().from(journal).where(eq(journal.action, "validee")), b);
  expect(trace.details).toMatchObject({ par: "sam@encave.ch" });
});
