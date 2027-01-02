// @vitest-environment node
/** Fermer une cave (docs/produit/plans/fermeture-compte.md). Le numéro de chaque test est celui du plan. */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { and, eq, ne, sql } from "drizzle-orm";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { empreinte } from "@/domaine/connexion/regles";
import { TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { fluxReservations, jetonFlux } from "./agendas";
import { creerBaseDeTest, URL_TEST } from "./base-de-test";
import { avecCave, connecter, type Base } from "./client";
import { sessionDuJeton } from "./connexion";
import { TABLES_EXCLUES, TABLES_EXPORTEES } from "./donnees-cave";
import { fermerCave, TABLES_EFFACEES, texteFermeture } from "./fermeture";
import { ouvrirCave } from "./inscription";
import { trouverCave, trouverCavePublique, type Cave } from "./offres";
import { libererPourToutes } from "./paiements";
import { creerReservation } from "./reservations";
import * as s from "./schema";
import { pourChaqueCave } from "./soir";
import { cavesAValider, deciderInscription } from "./validation";
import { caveDuNumero } from "./whatsapp";

const MAINTENANT = new Date("2026-12-01T08:00:00Z");
const racine = mkdtempSync(join(tmpdir(), "encave-fermeture-"));
let n = 0;
const dossierNeuf = () => join(racine, `d${++n}`);
const fermetures: (() => Promise<void>)[] = [];
afterAll(async () => {
  for (const f of fermetures.reverse()) await f();
  rmSync(racine, { recursive: true, force: true });
});

async function nouvelleBase() {
  const t = await creerBaseDeTest();
  fermetures.push(t.fermer);
  return t;
}

const jetonSession = (qui: string) => `session-${qui}`;
const connecterPersonne = async (b: Base, email: string) => {
  const expireLe = new Date("2027-06-01T00:00:00Z");
  await b.insert(s.sessions).values({ email, empreinte: empreinte(jetonSession(email)), expireLe });
  await b.insert(s.codesConnexion).values({ email, empreinte: `code-${email}`, expireLe });
};

/** Une cave avec au moins une ligne dans chaque table. Tout ce qui la désigne contient `nom` : rien ne doit en rester. */
async function caveComplete(b: Base, nom: string, tel: string): Promise<Cave> {
  const id = crypto.randomUUID();
  const texte = (quoi: string) => `${quoi} ${nom}`;
  await b.insert(s.registreCaves).values({ slug: `fiche-${nom}`, nom: `Cave ${nom}`, commune: "Fully", recherche: `cave ${nom} fully` });
  await avecCave(id, async (tx) => {
    const c = { caveId: id };
    await tx.insert(s.caves).values({
      ...REGLAGES_DEPART_CAVE, id, slug: nom, nom: `Cave ${nom}`, adresse: texte("Rue"), email: `bureau@${nom}.example`, telephone: tel, signature: texte("Claire de"),
      logoUrl: `https://blob.example/caves/${id}/logo-${nom}.png`, photos: [`https://blob.example/caves/${id}/page/${nom}.jpg`], paiementCompte: `acct_${nom}`, paiementPret: true,
      whatsappNumeroId: `wa-${nom}`, whatsappNumero: tel, whatsappCompte: `waba-${nom}`, registreSlug: `fiche-${nom}`, raisonSociale: texte("Raison"), conditionsParticulieres: texte("Conditions"),
      siteWeb: `https://${nom}.example`, lienAvisGoogle: `https://avis.example/${nom}`, histoire: { fr: texte("Histoire") }, cepages: [texte("Cépage")], gare: texte("Gare"), liens: [`https://insta.example/${nom}`],
      pasOuverts: [nom], couleur: "#123456", origine: "inscription", creeeLe: new Date("2026-10-01T10:00:00Z"),
    });
    const offre = { ...c, type: "degustation" as const, statut: "publiee" as const, modePrix: "par_personne" as const, prixCentimes: 2500, personnesMin: 1, personnesMax: 12, dureeMinutes: 60, languesParlees: ["fr" as const], languesPubliees: ["fr" as const], confirmation: "immediate" as const, delaiMinHeures: 0, annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande" as const, lieu: texte("Lieu"), infosPratiques: texte("Infos"), dictee: texte("Dictée") };
    const offres = await tx.insert(s.offres).values([offre, offre]).returning({ id: s.offres.id });
    const [offreA, offreB] = offres.map((o) => o.id).sort();
    await tx.insert(s.offreTextes).values({ ...c, offreId: offreA, langue: "fr", titre: texte("Titre"), etat: "relu" });
    await tx.insert(s.offreOptions).values({ ...c, offreId: offreA, nom: texte("Option"), prixCentimes: 500, position: 0 });
    await tx.insert(s.offrePhotos).values({ ...c, offreId: offreA, url: `https://blob.example/caves/${id}/offres/${nom}.jpg`, position: 0 });
    await tx.insert(s.offreHoraires).values({ ...c, offreId: offreA, jour: 1, heure: "10:00" });
    await tx.insert(s.offreDates).values({ ...c, offreId: offreA, date: "2026-12-20", heure: "10:00" });
    const [f] = await tx.insert(s.fermetures).values({ ...c, du: "2027-01-10", au: "2027-01-12", motif: texte("Fermé") }).returning({ id: s.fermetures.id });
    await tx.insert(s.creneauxBloques).values({ ...c, offreId: offreA, date: "2026-12-21", heure: "10:00", motif: texte("Bloqué") });
    await tx.insert(s.offresIncompatibles).values({ ...c, offreA, offreB });
    const [v] = await tx.insert(s.visiteurs).values({ ...c, nom: texte("Anna"), email: `anna@${nom}.example`, telephone: tel, langue: "fr" }).returning({ id: s.visiteurs.id });
    const [r] = await tx.insert(s.reservations).values({
      ...c, offreId: offreA, visiteurId: v.id, date: "2026-12-08", heure: "10:00", adultes: 2, langue: "fr", canal: "site", statut: "confirmee", remarques: texte("Remarque"), noteApres: texte("Note"), montantCentimes: 5000, annulationGratuiteHeures: 24,
    }).returning({ id: s.reservations.id });
    await tx.insert(s.messagesVisiteur).values({ ...c, reservationId: r.id, type: "confirmation", langue: "fr", destinataire: `anna@${nom}.example`, details: { mot: texte("Mot") } });
    await tx.insert(s.fermeturesPrevenus).values({ ...c, fermetureId: f.id, reservationId: r.id, date: "2027-01-10", moyen: "telephone" });
    await tx.insert(s.messagesCave).values({ ...c, type: "nouvelle", reservationId: r.id, sujet: texte("Sujet"), etat: "envoye" });
    await tx.insert(s.modelesMessages).values({ ...c, type: "confirmation", langue: "fr", sujet: texte("Sujet"), texte: texte("Texte") });
    await tx.insert(s.paiements).values({ ...c, reservationId: r.id, sens: "encaissement", etat: "reussi", montantCentimes: 5000, fournisseur: "stripe", reference: `pi_${nom}`, creeLe: new Date("2026-11-20T10:00:00Z") });
    await tx.insert(s.accordsNouvelles).values({ ...c, visiteurId: v.id, reservationId: r.id, canal: "site", texte: texte("Oui"), langue: "fr" });
    await tx.insert(s.demandes).values({ ...c, canal: "whatsapp", expediteurNom: texte("Anna"), expediteurContact: tel, texte: texte("Bonjour"), etat: "brouillon", langue: "fr", visiteurId: v.id, reservationId: r.id, offreId: offreA });
    await tx.insert(s.demandesIgnorees).values({ ...c, semaine: "2026-11-30", nombre: 3 });
    await tx.insert(s.tentativesEnLigne).values({ ...c, cle: `cle-${nom}` });
    await tx.insert(s.membres).values([
      { ...c, email: `claire@${nom}.example`, nom: texte("Claire"), role: "proprietaire", conditionsAccepteesLe: new Date("2026-10-01T10:00:00Z"), conditionsVersion: "2026-09-01" },
      { ...c, email: "paul@deux-caves.example", nom: texte("Paul"), role: "bureau" },
    ]);
    await tx.insert(s.retraitsEquipe).values({ ...c, email: `ancien@${nom}.example` });
    await tx.insert(s.whatsappJetons).values({ ...c, jeton: `jeton-wa-${nom}` });
    await tx.insert(s.fluxJetons).values({ ...c, jeton: `jeton-flux-${nom}` }).onConflictDoNothing();
    const [a] = await tx.insert(s.agendasExternes).values({ ...c, nom: texte("Agenda"), url: `https://agenda.example/${nom}.ics` }).returning({ id: s.agendasExternes.id });
    await tx.insert(s.evenementsExternes).values({ ...c, agendaId: a.id, uid: nom, debut: MAINTENANT, fin: MAINTENANT, titre: texte("Dentiste") });
    await tx.insert(s.journal).values([
      { ...c, objet: "cave", objetId: id, action: "ouverte", auteur: `Claire ${nom} <claire@${nom}.example>`, details: { registre: `fiche-${nom}` } },
      { ...c, objet: "reservation", objetId: r.id, action: "creee", auteur: `Claire ${nom} <claire@${nom}.example>`, details: { mot: texte("Mot"), telephone: tel } },
    ]);
  }, b);
  await connecterPersonne(b, `claire@${nom}.example`);
  await connecterPersonne(b, `ancien@${nom}.example`);
  return (await trouverCave(nom, b))!;
}

const tables = async (b: Base, colonne?: string) =>
  (await b.execute(sql`select t.table_name as nom from information_schema.tables t where t.table_schema = 'public' and t.table_type = 'BASE TABLE'
    ${colonne ? sql`and exists (select from information_schema.columns c where c.table_schema = 'public' and c.table_name = t.table_name and c.column_name = ${colonne})` : sql``} order by 1`)).rows.map((r) => r.nom as string);

/** Tout ce que la base garde, en texte. `caveId` : une seule cave. */
async function toutLire(b: Base, caveId?: string) {
  const d: Record<string, string[]> = {};
  for (const t of await tables(b, caveId ? "cave_id" : undefined)) {
    if (t === "registre_caves") continue;
    const { rows } = await b.execute(sql`select x::text as l from ${sql.identifier(t)} x ${caveId ? sql`where cave_id = ${caveId}` : sql``} order by 1`);
    d[t] = rows.map((r) => r.l as string);
  }
  if (caveId) d.caves = (await b.execute(sql`select x::text as l from caves x where id = ${caveId}`)).rows.map((r) => r.l as string);
  return d;
}
const lignesDe = async (b: Base, caveId: string) => Object.fromEntries(Object.entries(await toutLire(b, caveId)).map(([t, l]) => [t, l.length]));
/** Ce qui reste d'une cave, hors sa ligne vidée et son journal. */
const restes = async (b: Base, caveId: string) => Object.entries(await lignesDe(b, caveId)).filter(([t, l]) => l && t !== "caves" && t !== "journal");

/** Attend qu'une transaction de cette base soit arrêtée par un verrou. */
const attendreBlocage = (b: Base, combien = 1) =>
  vi.waitFor(async () => {
    const { rows } = await b.execute(sql`select count(*)::int as n from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`);
    expect(rows[0].n).toBeGreaterThanOrEqual(combien);
  }, { timeout: 5000, interval: 20 });

/** Tient un verrou dans une autre transaction : `lacher` la valide. */
async function tenir(b: Base, requete: string, params: string[] = []) {
  const c = await b.$client.connect();
  await c.query("begin");
  await c.query(requete, params);
  return { lacher: async () => { await c.query("commit"); c.release(); } };
}

const reserver = async (b: Base, cave: Cave, quoi: Partial<typeof s.reservations.$inferInsert> = {}) =>
  avecCave(cave.id, async (tx) => {
    const [o] = await tx.select({ id: s.offres.id }).from(s.offres).limit(1);
    const [v] = await tx.select({ id: s.visiteurs.id }).from(s.visiteurs).limit(1);
    const [r] = await tx.insert(s.reservations).values({ caveId: cave.id, offreId: o.id, visiteurId: v.id, date: "2026-12-09", heure: "10:00", adultes: 2, langue: "fr", canal: "telephone", statut: "confirmee", annulationGratuiteHeures: 24, ...quoi }).returning();
    return r;
  }, b);

describe("la liste, sans confirmer", () => {
  let b: Base;
  beforeAll(async () => { ({ b } = await nouvelleBase()); });
  const rien = async () => undefined;

  it("1. compte les tables, les visites, l'équipe et le hors base ; n'écrit rien", async () => {
    const cave = await caveComplete(b, "liste", "+41791110001");
    const avant = await toutLire(b);
    const dossier = dossierNeuf();
    const f = await fermerCave("liste", dossier, { b, maintenant: MAINTENANT, supprimerDossier: rien });
    expect(f).toMatchObject({
      confirme: false, cave: { id: cave.id, nom: "Cave liste", slug: "liste" }, equipe: { total: 2, ailleurs: 0 }, visites: { aVenir: 1, payees: 1 }, messages: 1, blocages: [],
      horsBase: { stripe: "acct_liste", whatsapp: "+41791110001", agendas: 1, flux: true, photos: 3 },
    });
    expect(f.lignes).toMatchObject({ offres: 2, reservations: 1, visiteurs: 1, membres: 2, whatsapp_jetons: 1 });
    const texte = texteFermeture(f);
    expect(texte).toContain("Rien n'a été modifié");
    expect(texte).toContain("acct_liste");
    expect(texte).not.toContain("Anna");
    expect(await toutLire(b)).toEqual(avant);
    expect(existsSync(dossier)).toBe(false);
  });

  it("1 bis. un message en échec compte comme pas parti tant qu'il lui reste des essais", async () => {
    const cave = await caveComplete(b, "echecs", "+41791110101");
    const messages = async () => (await fermerCave("echecs", dossierNeuf(), { b, maintenant: MAINTENANT, supprimerDossier: rien })).messages;
    for (const [tentatives, attendu] of [[TENTATIVES_MAX - 1, 2], [TENTATIVES_MAX, 0]]) {
      for (const t of [s.messagesVisiteur, s.messagesCave]) await b.update(t).set({ etat: "echec", tentatives }).where(eq(t.caveId, cave.id));
      expect(await messages()).toBe(attendu);
    }
  });

  it("2. refuse une cave inconnue, un dossier dans un dépôt Git ou non vide", async () => {
    await expect(fermerCave("inconnue", dossierNeuf(), { b, supprimerDossier: rien })).rejects.toThrow(/Cave inconnue/);
    // La base n'est même pas ouverte : le dossier se contrôle avant.
    const fermee = {} as Base;
    await expect(fermerCave("liste", join(process.cwd(), "export"), { b: fermee, supprimerDossier: rien })).rejects.toThrow(/dépôt/);
    const plein = dossierNeuf();
    mkdirSync(plein);
    writeFileSync(join(plein, "a.txt"), "x");
    await expect(fermerCave("liste", plein, { b: fermee, supprimerDossier: rien })).rejects.toThrow(/vide/);
  });

  it("3. refuse la cave de démonstration, même avec confirmer", async () => {
    const cave = await caveComplete(b, "demo", "+41791110003");
    await b.update(s.caves).set({ demonstration: true }).where(eq(s.caves.id, cave.id));
    const avant = await toutLire(b, cave.id);
    for (const confirmer of [false, true]) await expect(fermerCave("demo", dossierNeuf(), { b, confirmer, supprimerDossier: rien })).rejects.toThrow(/démonstration/);
    expect(await toutLire(b, cave.id)).toEqual(avant);
  });

  it("4. un remboursement en attente ou une réservation à payer bloque ; expirée ou échoué, non", async () => {
    const cave = await caveComplete(b, "argent", "+41791110004");
    const [{ id: resa }] = await b.select().from(s.reservations).where(eq(s.reservations.caveId, cave.id));
    const [remb] = await b.insert(s.paiements).values({ caveId: cave.id, reservationId: resa, sens: "remboursement", etat: "en_attente", montantCentimes: 100, fournisseur: "stripe" }).returning();
    const refusee = async (motif: RegExp) => {
      const avant = await toutLire(b, cave.id);
      const dossier = dossierNeuf();
      expect((await fermerCave("argent", dossier, { b, maintenant: MAINTENANT, supprimerDossier: rien })).blocages.join()).toMatch(motif);
      await expect(fermerCave("argent", dossier, { b, maintenant: MAINTENANT, confirmer: true, supprimerDossier: rien })).rejects.toThrow(motif);
      expect(await toutLire(b, cave.id)).toEqual(avant);
      expect(existsSync(dossier)).toBe(false);
    };
    await refusee(/remboursement/i);
    await b.update(s.paiements).set({ etat: "echoue" }).where(eq(s.paiements.id, remb.id));

    const minutes = (m: number) => new Date(MAINTENANT.getTime() + m * 60_000);
    const aPayer = await reserver(b, cave, { statut: "a_payer", tenueJusquAu: minutes(10) });
    await refusee(/à payer/);
    // Les places sont rendues, mais la page de paiement de Stripe est encore ouverte : l'argent peut arriver.
    await b.update(s.reservations).set({ tenueJusquAu: minutes(-10) }).where(eq(s.reservations.id, aPayer.id));
    await refusee(/à payer/);
    await b.update(s.reservations).set({ tenueJusquAu: minutes(-60) }).where(eq(s.reservations.id, aPayer.id));
    const f = await fermerCave("argent", dossierNeuf(), { b, maintenant: MAINTENANT, supprimerDossier: rien });
    expect(f).toMatchObject({ blocages: [], remboursementsEchoues: 1 });
    expect((await fermerCave("argent", dossierNeuf(), { b, maintenant: MAINTENANT, confirmer: true, supprimerDossier: rien })).confirme).toBe(true);
  });

  it("4 bis. la réservation est annulée mais la page de Stripe est encore ouverte : bloque 46 minutes", async () => {
    const cave = await caveComplete(b, "annulee", "+41791110104");
    const r = await reserver(b, cave, { statut: "annulee_cave", canal: "site" });
    const ouverteIlYA = (m: number) => new Date(MAINTENANT.getTime() - m * 60_000);
    const [p] = await b.insert(s.paiements).values({ caveId: cave.id, reservationId: r.id, sens: "encaissement", etat: "annule", montantCentimes: 7000, fournisseur: "stripe", reference: "cs_ouverte", creeLe: ouverteIlYA(45) }).returning();
    const avant = await toutLire(b, cave.id);
    await expect(fermerCave("annulee", dossierNeuf(), { b, maintenant: MAINTENANT, confirmer: true, supprimerDossier: rien })).rejects.toThrow(/page de Stripe/);
    expect(await toutLire(b, cave.id)).toEqual(avant);
    // Payée dans un autre onglet : la première page peut encore encaisser.
    await b.update(s.paiements).set({ etat: "reussi" }).where(eq(s.paiements.id, p.id));
    expect((await fermerCave("annulee", dossierNeuf(), { b, maintenant: MAINTENANT, supprimerDossier: rien })).blocages.join()).toMatch(/page de Stripe/);
    await b.update(s.paiements).set({ creeLe: ouverteIlYA(47) }).where(eq(s.paiements.id, p.id));
    expect((await fermerCave("annulee", dossierNeuf(), { b, maintenant: MAINTENANT, supprimerDossier: rien })).blocages).toEqual([]);
  });

  it("5. « à venir » se juge à l'heure suisse", async () => {
    const cave = await caveComplete(b, "nouvelan", "+41791110005");
    await b.update(s.reservations).set({ date: "2026-12-31" }).where(eq(s.reservations.caveId, cave.id));
    const aVenir = async () => (await fermerCave("nouvelan", dossierNeuf(), { b, maintenant: new Date("2026-12-31T23:30:00Z"), supprimerDossier: rien })).visites.aVenir;
    expect(await aVenir()).toBe(0);
    await reserver(b, cave, { date: "2027-01-01" });
    expect(await aVenir()).toBe(1);
  });

  it("6. dit quand la cave a téléchargé ses fichiers, et combien de réservations ont changé depuis", async () => {
    const cave = await caveComplete(b, "telecharge", "+41791110006");
    const texte = async () => texteFermeture(await fermerCave("telecharge", dossierNeuf(), { b, maintenant: MAINTENANT, supprimerDossier: rien }));
    expect(await texte()).toContain("Dernier téléchargement des réservations ou des visiteurs par la cave : jamais");
    const telecharger = (fichier: string) => b.insert(s.journal).values({ caveId: cave.id, objet: "cave", objetId: cave.id, action: "donnees_telechargees", details: { fichier } });
    await telecharger("offres");
    expect(await texte()).toContain("par la cave : jamais");
    await telecharger("reservations");
    expect(await texte()).toContain("0 depuis");
    await reserver(b, cave);
    expect(await texte()).toContain("1 depuis");
  });

  it("7. des photos et pas de stockage : refus avant tout", async () => {
    const cave = await caveComplete(b, "photos", "+41791110007");
    const avant = await toutLire(b, cave.id);
    const dossier = dossierNeuf();
    expect((await fermerCave("photos", dossier, { b, maintenant: MAINTENANT, supprimerDossier: null })).blocages.join()).toMatch(/BLOB_READ_WRITE_TOKEN/);
    await expect(fermerCave("photos", dossier, { b, maintenant: MAINTENANT, confirmer: true, supprimerDossier: null })).rejects.toThrow(/BLOB_READ_WRITE_TOKEN/);
    expect(await toutLire(b, cave.id)).toEqual(avant);
    expect(existsSync(dossier)).toBe(false);
  });
});

/** Un propriétaire des tables qui n'est pas superutilisateur : la sécurité des lignes, forcée, s'impose à lui aussi. */
async function commeProprietaire(b: Base, url: string): Promise<Base> {
  const role = `proprietaire_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  await b.execute(sql.raw(`create role ${role} login password 'essai' nosuperuser nobypassrls`));
  await b.execute(sql.raw(`grant encave_app to ${role} with inherit false, set true`));
  for (const t of await tables(b)) await b.execute(sql.raw(`alter table "${t}" owner to ${role}`));
  const u = new URL(url);
  u.username = role;
  u.password = "essai";
  const acteur = connecter(u.toString());
  fermetures.push(() => acteur.$client.end());
  // Le rôle vaut pour tout le serveur : retiré une fois la base supprimée.
  fermetures.unshift(async () => {
    const admin = new Client({ connectionString: URL_TEST });
    await admin.connect();
    await admin.query(`drop role ${role}`);
    await admin.end();
  });
  return acteur;
}

describe.each(["superutilisateur", "22. propriétaire sans droit de passer outre la sécurité des lignes"])("la fermeture, caves A et B (%s)", (compte) => {
  /** `b` regarde, `acteur` ferme. */
  let b: Base;
  let acteur: Base;
  let caveA: Cave;
  let caveB: Cave;
  let avantA: Record<string, number>;
  let avantB: Record<string, string[]>;
  let effacees: Record<string, number>;
  let fluxA: string;
  const dossier = dossierNeuf();
  const supprimes: string[] = [];
  const supprimerDossier = async (prefixe: string) => {
    supprimes.push(prefixe);
    // Appelé après la validation : une autre connexion voit déjà la cave fermée.
    expect(await trouverCave("alpha", b)).toBeNull();
  };

  beforeAll(async () => {
    const t = await nouvelleBase();
    b = t.b;
    caveA = await caveComplete(b, "alpha", "+41791234567");
    caveB = await caveComplete(b, "beta", "+41797654321");
    await connecterPersonne(b, "paul@deux-caves.example");
    acteur = compte === "superutilisateur" ? b : await commeProprietaire(b, t.url);
    fluxA = await jetonFlux(caveA.id, b);
    avantA = await lignesDe(b, caveA.id);
    avantB = await toutLire(b, caveB.id);
  });

  it("8. toute table qui porte cave_id est effacée, ou c'est `caves` ou `journal`", async () => {
    expect((await tables(b, "cave_id")).filter((t) => t !== "journal").sort()).toEqual(Object.keys(TABLES_EFFACEES).sort());
  });

  it("9. toute table qui porte cave_id a une règle qui permet de supprimer", async () => {
    const { rows } = await b.execute(sql`select distinct tablename as t from pg_policies where schemaname = 'public' and cmd in ('ALL', 'DELETE')`);
    expect((await tables(b, "cave_id")).filter((t) => !rows.some((r) => r.t === t))).toEqual([]);
  });

  it("10. avant : au moins une ligne dans chaque table publique", async () => {
    const d = await toutLire(b);
    const vides = Object.keys(d).filter((t) => !["modeles_offre", "limites_acces", "environnement"].includes(t) && !(t in avantA ? avantA[t] : d[t].length));
    expect(vides).toEqual([]);
  });

  it("ferme la cave A", async () => {
    const f = await fermerCave("alpha", dossier, { b: acteur, maintenant: MAINTENANT, confirmer: true, supprimerDossier });
    expect(f).toMatchObject({ confirme: true, photos: "supprimees", restent: {} });
    expect(texteFermeture(f)).toContain(`fermee-${caveA.id}`);
    effacees = f.lignes;
  });

  it("11. après : plus une ligne de A, sauf `caves` et `journal`", async () => {
    expect(await restes(b, caveA.id)).toEqual([]);
  });

  it("12. après : aucun nom, contact, compte, adresse ni texte libre de A, nulle part", async () => {
    const tout = JSON.stringify(await toutLire(b)).toLowerCase();
    for (const trace of ["alpha", "41791234567"]) expect(tout).not.toContain(trace);
    expect(tout).toContain("beta");
  });

  it("13. la ligne `caves` : gardée, vidée, fermée, fiche libérée", async () => {
    const [c] = await b.select().from(s.caves).where(eq(s.caves.id, caveA.id));
    expect(c).toEqual({
      ...REGLAGES_DEPART_CAVE, id: caveA.id, creeeLe: caveA.creeeLe, slug: `fermee-${caveA.id}`, nom: "Cave fermée", validation: "fermee", adresse: "", email: null, telephone: null, signature: "",
      alertes: caveB.alertes, bilanDuMois: true, couleur: "#8a1c2c", logoUrl: null, moduleDelaiMinSecondes: 3, moduleDelaiMaxMinutes: 120, moduleMaxParVisiteur: 3, moduleMaxParAdresse: 20, moduleFenetreMinutes: 60,
      ageMinimum: 18, demonstration: false, assistantActif: true, assistantAutomatique: false, lienAvisGoogle: "", paiementCompte: null, paiementCompteReel: false, paiementPret: false, paiementTwint: false,
      whatsappNumeroId: null, whatsappNumero: null, whatsappCompte: null, origine: "manuelle", registreSlug: null, raisonSociale: "", formeJuridique: "", conditionsParticulieres: "", siteWeb: null, joursOuverture: null,
      pasOuverts: [], listeMasqueeLe: null, lienCopieLe: null, histoire: {}, cepages: [], gare: "", gareMinutes: null, parkingPlaces: null, accueilCars: false, liens: [], photos: [],
    });
  });

  it("14. journal : une ligne de plus, auteurs et détails vidés, sauf la trace de la fermeture", async () => {
    const lignes = await b.select().from(s.journal).where(eq(s.journal.caveId, caveA.id));
    expect(lignes).toHaveLength(avantA.journal + 1);
    const [trace, ...autres] = lignes.sort((x) => (x.action === "cave_fermee" ? -1 : 1));
    for (const l of autres) expect(l).toMatchObject({ auteur: null, details: {}, action: expect.stringMatching(/ouverte|creee/) });
    expect(trace).toMatchObject({ action: "cave_fermee", auteur: null, objet: "cave", objetId: caveA.id, details: { lignes: effacees, conditions: [{ version: "2026-09-01", le: "2026-10-01T10:00:00.000Z" }] } });
  });

  it("15. export : un fichier par table, autant de lignes qu'effacées, aucun secret, rien de B", async () => {
    expect(readdirSync(dossier).sort()).toEqual(TABLES_EXPORTEES.map((t) => `${t}.json`).sort());
    const tout = readdirSync(dossier).map((f) => readFileSync(join(dossier, f), "utf8")).join("\n");
    for (const t of TABLES_EXPORTEES) {
      const { lignes } = JSON.parse(readFileSync(join(dossier, `${t}.json`), "utf8"));
      if (t !== "caves" && t !== "journal") expect([t, lignes.length]).toEqual([t, effacees[t]]);
      expect([t, lignes.length]).toEqual([t, avantA[t]]);
    }
    for (const t of TABLES_EXCLUES) expect([t, effacees[t]]).toEqual([t, avantA[t]]);
    expect(tout).toContain("Anna alpha");
    for (const interdit of ["beta", caveB.id, fluxA, "jeton-wa-alpha", "acct_alpha", "alpha.ics"]) expect(tout).not.toContain(interdit);
  });

  it("16. la cave B est identique", async () => {
    expect(await toutLire(b, caveB.id)).toEqual(avantB);
  });

  it("17. sessions et codes : ceux d'A seulement partent, Paul garde la sienne pour B", async () => {
    const ouvre = async (email: string) => (await sessionDuJeton(jetonSession(email), { b, maintenant: MAINTENANT }))?.acces.map((a) => a.slug) ?? null;
    expect(await ouvre("claire@alpha.example")).toBeNull();
    expect(await ouvre("paul@deux-caves.example")).toEqual(["beta"]);
    expect(await ouvre("claire@beta.example")).toEqual(["beta"]);
    const attendues = ["ancien@beta.example", "claire@beta.example", "paul@deux-caves.example"];
    expect((await b.select({ e: s.sessions.email }).from(s.sessions)).map((x) => x.e).sort()).toEqual(attendues);
    expect((await b.select({ e: s.codesConnexion.email }).from(s.codesConnexion)).map((x) => x.e).sort()).toEqual(attendues);
  });

  it("18. l'ancien slug, le compte Stripe et le numéro WhatsApp ne trouvent plus rien", async () => {
    expect(await trouverCave("alpha", b)).toBeNull();
    expect(await trouverCavePublique("alpha", b)).toBeNull();
    expect(await trouverCavePublique(`fermee-${caveA.id}`, b)).toBeNull();
    expect(await fluxReservations("alpha", fluxA, MAINTENANT, b)).toBeNull();
    expect(await fluxReservations(`fermee-${caveA.id}`, fluxA, MAINTENANT, b)).toBeNull();
    expect(await caveDuNumero("wa-alpha", b)).toBeNull();
    expect(await b.select().from(s.caves).where(eq(s.caves.paiementCompte, "acct_alpha"))).toEqual([]);
  });

  it("20. la tâche du soir saute la cave fermée et n'y écrit rien", async () => {
    const avant = await toutLire(b, caveA.id);
    const vues: string[] = [];
    await pourChaqueCave(async (c) => vues.push(c.slug), b);
    expect(vues).toEqual(["beta"]);
    await libererPourToutes(MAINTENANT, b);
    expect(await toutLire(b, caveA.id)).toEqual(avant);
  });

  it("21. le stockage est appelé une fois, avec le dossier de la cave", () => {
    expect(supprimes).toEqual([`caves/${caveA.id}/`]);
  });

  it("19. une nouvelle cave reprend la fiche et le slug, sans rien voir d'A", async () => {
    const r = await ouvrirCave({ email: "claire@alpha.example", saisie: { nom: "Cave Alpha", commune: "Fully", site: "", prenom: "Claire", nomFamille: "Alpha" }, registreSlug: "fiche-alpha", ip: "10.0.0.1", b, env: {} });
    expect(r).toMatchObject({ etat: "ouverte", slug: "alpha", nomRegistre: "Cave alpha", antecedent: null });
    const neuve = (await trouverCave("alpha", b))!;
    expect(neuve.registreSlug).toBe("fiche-alpha");
    expect(neuve.id).not.toBe(caveA.id);
    const [resas, traces] = await avecCave(neuve.id, async (tx) => [await tx.select().from(s.reservations), await tx.select().from(s.journal)], b);
    expect(resas).toEqual([]);
    expect(traces).toHaveLength(1);
  });
});

describe("ce qui casse", () => {
  let b: Base;
  let url: string;
  beforeAll(async () => { ({ b, url } = await nouvelleBase()); });
  const fermer = (nom: string, options: Partial<Parameters<typeof fermerCave>[2]> = {}, dossier = dossierNeuf()) =>
    fermerCave(nom, dossier, { b, maintenant: MAINTENANT, confirmer: true, supprimerDossier: async () => undefined, ...options });

  it("23. une panne dans la transaction : rien n'est effacé, ni export ni stockage", async () => {
    const cave = await caveComplete(b, "panne", "+41792220023");
    const avant = await toutLire(b);
    await b.execute(sql`create function refuser() returns trigger language plpgsql as $$ begin raise exception 'panne'; end $$`);
    await b.execute(sql`create trigger panne before insert on journal for each row when (new.action = 'cave_fermee') execute function refuser()`);
    const supprimerDossier = vi.fn(async () => undefined);
    const dossier = dossierNeuf();
    await expect(fermer("panne", { supprimerDossier }, dossier)).rejects.toThrow();
    await b.execute(sql`drop trigger panne on journal`);
    expect(await toutLire(b)).toEqual(avant);
    expect(supprimerDossier).not.toHaveBeenCalled();
    expect(readdirSync(dossier)).toEqual([]);
    expect((await trouverCave("panne", b))!.id).toBe(cave.id);
  });

  it("24. une table oubliée qui garde une ligne : refus, le message la nomme", async () => {
    const cave = await caveComplete(b, "oubli", "+41792220024");
    await b.execute(sql`create table oubliee (cave_id uuid references caves(id), note text)`);
    await b.execute(sql`insert into oubliee values (${cave.id}, 'reste')`);
    const avant = await toutLire(b, cave.id);
    await expect(fermer("oubli")).rejects.toThrow(/oubliee/);
    expect(await toutLire(b, cave.id)).toEqual(avant);
    await b.execute(sql`drop table oubliee`);
  });

  it("25. une réservation modifiée pendant la fermeture : « relance », puis l'export porte la modification", async () => {
    const cave = await caveComplete(b, "modif", "+41792220025");
    // La fermeture a lu l'export et s'arrête sur les paiements, supprimés avant les réservations.
    const verrou = await tenir(b, "lock table paiements in share mode");
    const dossier = dossierNeuf();
    const essai = fermer("modif", {}, dossier);
    const refus = expect(essai).rejects.toThrow(/[Rr]elance/);
    await attendreBlocage(b);
    await b.update(s.reservations).set({ remarques: "changée entre-temps" }).where(eq(s.reservations.caveId, cave.id));
    const avant = await toutLire(b, cave.id);
    await verrou.lacher();
    await refus;
    expect(await toutLire(b, cave.id)).toEqual(avant);
    // Le même dossier sert à la relance : l'export d'une fermeture annulée ne reste pas.
    await fermer("modif", {}, dossier);
    expect(readFileSync(join(dossier, "reservations.json"), "utf8")).toContain("changée entre-temps");
    expect(await restes(b, cave.id)).toEqual([]);
  });

  it("26. une réservation créée pendant la fermeture attend, puis échoue", async () => {
    const cave = await caveComplete(b, "attend", "+41792220026");
    const [offre] = await b.select().from(s.offres).where(eq(s.offres.caveId, cave.id));
    const verrou = await tenir(b, "lock table paiements in share mode");
    const essai = fermer("attend");
    await attendreBlocage(b);
    const resa = creerReservation(cave, { offreId: offre.id, date: "2026-12-10", heure: "10:00", adultes: 2, enfants: 0, nom: "Zoé", contact: "zoe@example.com", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false }, MAINTENANT, b);
    const refus = expect(resa).rejects.toThrow(MESSAGES_RESERVATION.offre);
    await attendreBlocage(b, 2);
    await verrou.lacher();
    expect((await essai).restent).toEqual({});
    await refus;
    expect(await restes(b, cave.id)).toEqual([]);
  });

  it("26 bis. une demande écrite juste avant le verrou : elle est signalée, la relance l'efface", async () => {
    const cave = await caveComplete(b, "arrive", "+41792220126");
    // L'écriture est en cours quand la fermeture commence : l'instantané ne la voit pas, le verrou l'attend.
    const ecriture = await tenir(b, "insert into demandes (cave_id, canal, expediteur_contact, texte, etat, langue) values ($1, 'email', 'tard@example.com', 'Bonjour', 'brouillon', 'fr')", [cave.id]);
    const essai = fermer("arrive");
    await attendreBlocage(b);
    await ecriture.lacher();
    const f = await essai;
    expect(f.restent).toEqual({ demandes: 1 });
    expect(texteFermeture(f)).toContain(`pnpm cave:fermer fermee-${cave.id}`);
    expect((await fermer(`fermee-${cave.id}`)).restent).toEqual({});
    expect(await restes(b, cave.id)).toEqual([]);
  });

  it("26 ter. une demande écrite pendant la fermeture attend la fin ; la relance l'efface", async () => {
    const cave = await caveComplete(b, "pendant", "+41792220226");
    const verrou = await tenir(b, "lock table paiements in share mode");
    const essai = fermer("pendant");
    await attendreBlocage(b);
    const demande = b.insert(s.demandes).values({ caveId: cave.id, canal: "email", expediteurContact: "tard@example.com", texte: "Bonjour", etat: "brouillon", langue: "fr" }).then(() => undefined);
    await attendreBlocage(b, 2);
    await verrou.lacher();
    await Promise.all([essai, demande]);
    await fermer(`fermee-${cave.id}`);
    expect(await restes(b, cave.id)).toEqual([]);
  });

  it("26 quater. des réglages enregistrés pendant la fermeture : signalés, la relance les efface", async () => {
    const cave = await caveComplete(b, "reglages", "+41792220326");
    const verrou = await tenir(b, "lock table paiements in share mode");
    const essai = fermer("reglages");
    await attendreBlocage(b);
    const reglages = b.update(s.caves).set({ email: "claire@tard.example" }).where(eq(s.caves.id, cave.id)).then(() => undefined);
    await attendreBlocage(b, 2);
    await verrou.lacher();
    await reglages;
    await essai;
    // Rejoué sans hasard : l'écriture tombe entre la validation et le recomptage.
    const f = await fermer(`fermee-${cave.id}`, { supprimerDossier: async () => { await b.update(s.caves).set({ email: "claire@tard.example" }).where(eq(s.caves.id, cave.id)); } });
    expect(f.restent).toEqual({ caves: 1 });
    expect(texteFermeture(f)).toContain(`pnpm cave:fermer fermee-${cave.id}`);
    expect((await fermer(`fermee-${cave.id}`)).restent).toEqual({});
    expect((await b.select().from(s.caves).where(eq(s.caves.id, cave.id)))[0].email).toBeNull();
  });

  it("26 quinquies. l'export échoue au milieu : rien n'est effacé, seuls les fichiers de cette fermeture partent", async () => {
    const cave = await caveComplete(b, "disque", "+41792220426");
    const avant = await toutLire(b, cave.id);
    const dossier = dossierNeuf();
    // La fermeture attend le verrou, dossier déjà contrôlé : un fichier de même nom arrête l'écriture au milieu.
    const verrou = await tenir(b, "select id from caves where id = $1 for update", [cave.id]);
    const refus = expect(fermer("disque", {}, dossier)).rejects.toThrow(/EEXIST/);
    await attendreBlocage(b);
    mkdirSync(dossier);
    writeFileSync(join(dossier, "visiteurs.json"), "à quelqu'un d'autre");
    await verrou.lacher();
    await refus;
    expect(readdirSync(dossier)).toEqual(["visiteurs.json"]);
    expect(await toutLire(b, cave.id)).toEqual(avant);
  });

  it("26 sexies. deux caves, le même dossier : l'échec de l'une ne touche pas à l'export de l'autre, déjà effacée", async () => {
    const attend = await caveComplete(b, "seconde", "+41792220526");
    const passe = await caveComplete(b, "premiere", "+41792220626");
    const dossier = dossierNeuf();
    const verrou = await tenir(b, "select id from caves where id = $1 for update", [attend.id]);
    const refus = expect(fermer("seconde", {}, dossier)).rejects.toThrow(/EEXIST/);
    await attendreBlocage(b);
    await fermer("premiere", {}, dossier);
    await verrou.lacher();
    await refus;
    expect(await restes(b, passe.id)).toEqual([]);
    expect(readdirSync(dossier).sort()).toEqual(TABLES_EXPORTEES.map((t) => `${t}.json`).sort());
    expect(readFileSync(join(dossier, "visiteurs.json"), "utf8")).toContain("Anna premiere");
    expect((await trouverCave("seconde", b))!.id).toBe(attend.id);
  });

  it("26 septies. deux caves de la même personne fermées en même temps : sa session et ses codes partent", async () => {
    await caveComplete(b, "jumelle-a", "+41792220726");
    await caveComplete(b, "jumelle-b", "+41792220826");
    // Paul est membre des autres caves de cette base : la personne des deux jumelles a son adresse à elle.
    await b.update(s.membres).set({ email: "lea@jumelles.example" }).where(and(eq(s.membres.email, "paul@deux-caves.example"), sql`${s.membres.caveId} in (select id from caves where slug like 'jumelle-%')`));
    await connecterPersonne(b, "lea@jumelles.example");
    const connexions = async () => (await b.$count(s.sessions, eq(s.sessions.email, "lea@jumelles.example"))) + (await b.$count(s.codesConnexion, eq(s.codesConnexion.email, "lea@jumelles.example")));
    expect(await connexions()).toBeGreaterThan(0);
    // Les deux instantanés sont pris avant que l'une ou l'autre finisse.
    const verrou = await tenir(b, "lock table paiements in share mode");
    const essais = [fermer("jumelle-a"), fermer("jumelle-b")];
    await attendreBlocage(b, 2);
    await verrou.lacher();
    await Promise.all(essais);
    expect(await connexions()).toBe(0);
  });

  it("27. relance : l'ancien slug est inconnu, `fermee-<id>` n'efface que ce qui est arrivé après coup", async () => {
    const cave = await caveComplete(b, "relance", "+41792220027");
    const voisine = await caveComplete(b, "voisine", "+41792220127");
    await fermer("relance");
    const ferme = await toutLire(b, cave.id);
    const avantVoisine = await toutLire(b, voisine.id);
    await expect(fermer("relance")).rejects.toThrow(/Cave inconnue/);
    const vide = await fermer(`fermee-${cave.id}`);
    expect(Object.values(vide.lignes).every((x) => x === 0)).toBe(true);
    expect(await toutLire(b, cave.id)).toEqual(ferme);

    await b.insert(s.demandes).values({ caveId: cave.id, canal: "email", expediteurContact: "tard@example.com", texte: "Bonjour", etat: "brouillon", langue: "fr" });
    const dossier = dossierNeuf();
    expect((await fermer(`fermee-${cave.id}`, {}, dossier)).lignes).toMatchObject({ demandes: 1 });
    expect(readFileSync(join(dossier, "demandes.json"), "utf8")).toContain("tard@example.com");
    expect(await restes(b, cave.id)).toEqual([]);
    expect(await b.select().from(s.journal).where(and(eq(s.journal.caveId, cave.id), ne(s.journal.action, "cave_fermee"), sql`(auteur is not null or details <> '{}')`))).toEqual([]);
    expect(await toutLire(b, voisine.id)).toEqual(avantVoisine);
  });

  it.each([["suspendue", "suspecte", "en_attente", "suspendue"], ["refusée dès l'inscription", "usurpee", "refusee", "refusee"]] as const)("27 bis. une cave %s puis fermée : la même fiche ne se republie pas seule, même après une relance", async (_quoi, nom, decision, action) => {
    const cave = await caveComplete(b, nom, "+41792220227");
    if (decision === "refusee") await b.update(s.caves).set({ validation: "en_attente" }).where(eq(s.caves.id, cave.id));
    expect(await deciderInscription(nom, decision, b, MAINTENANT, `claire@${nom}.example`)).toBe(true);
    await fermer(nom);
    await fermer(`fermee-${cave.id}`);
    const lignes = await b.select().from(s.journal).where(and(eq(s.journal.caveId, cave.id), ne(s.journal.action, "cave_fermee")));
    expect(lignes.every((l) => l.auteur === null)).toBe(true);
    expect(lignes.filter((l) => Object.keys(l.details as object).length).map((l) => [l.action, l.details])).toEqual([[action, { registre: `fiche-${nom}` }]]);
    expect(JSON.stringify(lignes)).not.toContain("@");
    const r = await ouvrirCave({ email: `claire@${nom}.example`, saisie: { nom: `Cave ${nom}`, commune: "Fully", site: "", prenom: "Claire", nomFamille: "X" }, registreSlug: `fiche-${nom}`, ip: "10.0.0.2", b, env: {} });
    expect(r).toMatchObject({ etat: "ouverte", automatique: false, antecedent: expect.any(String) });
    expect((await cavesAValider(b)).find((c) => c.slug === nom)?.antecedent).toEqual(expect.any(String));
  });

  it("27 ter. une cave suspendue puis validée est en règle : rien ne reste de la suspension", async () => {
    const cave = await caveComplete(b, "enregle", "+41792220327");
    await deciderInscription("enregle", "en_attente", b, MAINTENANT);
    await deciderInscription("enregle", "validee", b, MAINTENANT);
    await fermer("enregle");
    expect(JSON.stringify((await toutLire(b, cave.id)).journal)).not.toContain("enregle");
  });

  it("28. le stockage en panne : la base est fermée, il reste des photos, la relance les supprime", async () => {
    const cave = await caveComplete(b, "stockage", "+41792220028");
    const f = await fermer("stockage", { supprimerDossier: async () => { throw new Error("stockage indisponible"); } });
    expect(f.photos).toBe("restent");
    expect(texteFermeture(f)).toContain(`pnpm cave:fermer fermee-${cave.id}`);
    expect(await restes(b, cave.id)).toEqual([]);
    const supprimerDossier = vi.fn(async () => undefined);
    expect((await fermer(`fermee-${cave.id}`, { supprimerDossier })).photos).toBe("supprimees");
    expect(supprimerDossier).toHaveBeenCalledWith(`caves/${cave.id}/`);
  });

  it("28 bis. la commande sort en erreur quand le stockage est en panne, et réussit sans photo", async () => {
    await caveComplete(b, "commande", "+41792220128");
    const lancer = (args: string[], env: Record<string, string> = {}) =>
      new Promise<{ code: number; sortie: string }>((ok) => {
        execFile("node_modules/.bin/tsx", ["src/db/fermer-cave.ts", ...args], { env: { PATH: process.env.PATH, DATABASE_URL: url, ...env } as unknown as NodeJS.ProcessEnv }, (e, out, err) => ok({ code: e ? Number(e.code) : 0, sortie: out + err }));
      });
    expect(await lancer(["commande"])).toMatchObject({ code: 1, sortie: expect.stringContaining("Usage") });
    const liste = await lancer(["commande", dossierNeuf()]);
    expect(liste).toMatchObject({ code: 0, sortie: expect.stringContaining("Rien n'a été modifié") });
    // Un faux stockage injoignable : personne n'écoute sur ce port.
    const panne = await lancer(["commande", dossierNeuf(), "--confirmer"], { BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_essai_factice", VERCEL_BLOB_API_URL: "http://127.0.0.1:1", VERCEL_BLOB_RETRIES: "0" });
    expect(panne).toMatchObject({ code: 1, sortie: expect.stringContaining("photos") });
    expect(await trouverCave("commande", b)).toBeNull();
  }, 60_000);

  it("29. deux lancements en même temps : la cave finit fermée, jamais à moitié", async () => {
    const cave = await caveComplete(b, "double", "+41792220029");
    const r = await Promise.allSettled([fermer("double"), fermer("double")]);
    expect(r.filter((x) => x.status === "fulfilled").length).toBeGreaterThanOrEqual(1);
    for (const x of r) if (x.status === "rejected") expect(String(x.reason)).toMatch(/[Rr]elance/);
    expect(await restes(b, cave.id)).toEqual([]);
    expect((await b.select().from(s.journal).where(and(eq(s.journal.caveId, cave.id), eq(s.journal.action, "cave_fermee"))))).toHaveLength(1);
  });
});
