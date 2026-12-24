// @vitest-environment node
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { effacerVisiteur, exporterCave, TABLES_EXCLUES, TABLES_EXPORTEES } from "./donnees-cave";
import { trouverCave, type Cave } from "./offres";
import {
  agendasExternes, caves, demandes, journal, membres, messagesCave, messagesVisiteur, offres, paiements, reservations, visiteurs, whatsappJetons,
} from "./schema";

let b: Base;
let fermer: () => Promise<void>;
let dossier: string;
let caveA: Cave;
let caveB: Cave;
const MAINTENANT = new Date("2026-12-01T08:00:00Z");

/** Une cave avec un visiteur (Anna), sa réservation, ses messages, un paiement, une demande et le journal. */
async function nouvelleCave(slug: string) {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    async (tx) => {
      await tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours: 180, demandeDelaiHeures: 48,
        paiementCompte: `acct_secret_${slug}`,
      });
      const [o] = await tx
        .insert(offres)
        .values({
          caveId: id, type: "degustation", modePrix: "par_personne", prixCentimes: 2500, personnesMin: 1, personnesMax: 12,
          languesParlees: ["fr"], languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 0,
          annulationGratuiteHeures: 24, modeDisponibilite: "sur_demande",
        })
        .returning({ id: offres.id });
      const [v] = await tx
        .insert(visiteurs)
        .values({ caveId: id, nom: "Anna Müller", email: "anna@exemple.ch", telephone: "+41791234567", langue: "de" })
        .returning({ id: visiteurs.id });
      const [r] = await tx
        .insert(reservations)
        .values({
          caveId: id, offreId: o.id, visiteurId: v.id, date: "2026-12-08", heure: "10:00", adultes: 2, langue: "de",
          canal: "telephone", statut: "confirmee", remarques: "Anna est allergique", noteApres: "Anna a aimé", montantCentimes: 5000,
        })
        .returning({ id: reservations.id });
      await tx.insert(messagesVisiteur).values({
        caveId: id, reservationId: r.id, type: "confirmation", langue: "de", destinataire: "anna@exemple.ch",
        sujet: "Bonjour Anna", details: { mot: "Chère Anna", montantCentimes: 5000 },
      });
      await tx.insert(messagesCave).values({ caveId: id, type: "nouvelle", reservationId: r.id, sujet: "Anna Müller, 2 personnes" });
      await tx.insert(paiements).values({ caveId: id, reservationId: r.id, sens: "encaissement", etat: "reussi", montantCentimes: 5000, fournisseur: "stripe", reference: "pi_1" });
      await tx.insert(demandes).values({
        caveId: id, canal: "whatsapp", expediteurNom: "Anna", expediteurContact: "+41791234567", texte: "C'est Anna", etat: "brouillon",
        langue: "de", reponse: "Liebe Anna", envoi: "a_envoyer", idExterne: "wamid.41791234567",
      });
      await tx.insert(journal).values({ caveId: id, objet: "reservation", objetId: r.id, action: "annulee", details: { motif: "Anna malade", mot: "Chère Anna", par: "cave" } });
      await tx.insert(membres).values({ caveId: id, email: `claire@${slug}.example`, nom: "Claire", role: "proprietaire" });
      await tx.insert(agendasExternes).values({ caveId: id, nom: "Agenda", url: `https://exemple.ch/secret-${slug}.ics` });
      await tx.insert(whatsappJetons).values({ caveId: id, jeton: `jeton-whatsapp-${slug}` });
    },
    b,
  );
  return (await trouverCave(slug, b))!;
}

/** Tout ce que la base garde d'une cave, pour prouver qu'on n'y a pas touché. */
const photo = (cave: Cave) =>
  avecCave(
    cave.id,
    async (tx) =>
      JSON.stringify([
        await tx.select().from(visiteurs), await tx.select().from(reservations), await tx.select().from(messagesVisiteur),
        await tx.select().from(messagesCave), await tx.select().from(demandes), await tx.select().from(journal), await tx.select().from(paiements),
      ]),
    b,
  );

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  dossier = mkdtempSync(join(tmpdir(), "encave-export-"));
  caveA = await nouvelleCave("cave-a");
  caveB = await nouvelleCave("cave-b");
});
afterAll(async () => {
  await fermer?.();
  if (dossier) rmSync(dossier, { recursive: true, force: true });
});

describe("export d'une cave", () => {
  it("toute table qui porte cave_id est exportée, ou exclue exprès", async () => {
    const { rows } = await b.execute(sql`select table_name from information_schema.columns where table_schema = 'public' and column_name = 'cave_id'`);
    const connues = [...TABLES_EXPORTEES, ...TABLES_EXCLUES];
    expect(rows.map((r) => r.table_name as string).filter((t) => !connues.includes(t))).toEqual([]);
  });

  it("écrit un fichier daté par table, sans secret et sans rien de la cave B", async () => {
    const cible = join(dossier, "a");
    await exporterCave("cave-a", cible, { b, maintenant: MAINTENANT });
    expect(readdirSync(cible).sort()).toEqual(TABLES_EXPORTEES.map((t) => `${t}.json`).sort());
    const tout = readdirSync(cible).map((f) => readFileSync(join(cible, f), "utf8")).join("\n");
    expect(tout).toContain("Anna Müller");
    expect(tout).toContain("claire@cave-a.example");
    expect(tout).not.toContain("cave-b");
    expect(tout).not.toContain(caveB.id);
    for (const secret of [caveA.fluxJeton, "acct_secret_cave-a", "secret-cave-a.ics", "jeton-whatsapp-cave-a"]) expect(tout).not.toContain(secret);
    const [r] = await avecCave(caveA.id, (tx) => tx.select({ jeton: reservations.jeton }).from(reservations), b);
    expect(tout).not.toContain(r.jeton);
    const f = JSON.parse(readFileSync(join(cible, "reservations.json"), "utf8"));
    expect(f).toMatchObject({ cave: "cave-a", table: "reservations", exporteLe: MAINTENANT.toISOString() });
    expect(f.lignes).toHaveLength(1);
  });

  it("refuse une cave inconnue", async () => {
    await expect(exporterCave("inconnue", join(dossier, "x"), { b })).rejects.toThrow(/inconnue/);
  });
});

describe("effacer un visiteur", () => {
  it("sans confirmer : liste ce qui serait effacé et n'écrit rien", async () => {
    const avant = await photo(caveA);
    const r = await effacerVisiteur("cave-a", "anna@exemple.ch", { b, maintenant: MAINTENANT });
    expect(r).toMatchObject({ confirme: false, demandes: 1, messages: 1 });
    expect(r.visiteurs).toHaveLength(1);
    expect(r.reservations).toEqual([expect.objectContaining({ date: "2026-12-08", aVenir: true })]);
    expect(await photo(caveA)).toBe(avant);
  });

  it("avec confirmer : anonymise, garde la comptabilité, trace sans recopier, ne touche pas la cave B", async () => {
    const avantB = await photo(caveB);
    const [avant] = await avecCave(caveA.id, (tx) => tx.select().from(reservations), b);
    await effacerVisiteur("cave-a", "079 123 45 67", { b, maintenant: MAINTENANT, confirmer: true });
    const apres = await photo(caveA);
    for (const trace of ["Anna", "anna@exemple.ch", "791234567"]) expect(apres).not.toContain(trace);
    const [r] = await avecCave(caveA.id, (tx) => tx.select().from(reservations), b);
    expect(r).toMatchObject({ numero: avant.numero, date: "2026-12-08", montantCentimes: 5000, statut: "confirmee", remarques: "" });
    expect(r.jeton).not.toBe(avant.jeton);
    const [p] = await avecCave(caveA.id, (tx) => tx.select().from(paiements), b);
    expect(p).toMatchObject({ montantCentimes: 5000, reference: "pi_1" });
    const [m] = await avecCave(caveA.id, (tx) => tx.select().from(messagesVisiteur), b);
    expect(m).toMatchObject({ etat: "bloque", destinataire: null, sujet: null, details: { montantCentimes: 5000 } });
    const [d] = await avecCave(caveA.id, (tx) => tx.select().from(demandes), b);
    expect(d).toMatchObject({ etat: "classee", envoi: "bloque", reponse: null, idExterne: null });
    const traces = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.action, "visiteur_efface")), b);
    expect(traces).toHaveLength(1);
    expect(await photo(caveB)).toBe(avantB);
  });

  it("un contact inconnu dans cette cave : rien à effacer, rien au journal", async () => {
    const avant = await photo(caveA);
    const r = await effacerVisiteur("cave-a", "personne@exemple.ch", { b, confirmer: true });
    expect(r).toMatchObject({ visiteurs: [], demandes: 0 });
    expect(await photo(caveA)).toBe(avant);
  });
});
