// @vitest-environment node
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { effacerVisiteur, exporterCave, TABLES_EXCLUES, TABLES_EXPORTEES } from "./donnees-cave";
import { jetonFlux } from "./agendas";
import { trouverCave, type Cave } from "./offres";
import {
  accordsNouvelles, agendasExternes, caves, demandes, journal, membres, messagesCave, messagesVisiteur, offres, paiements, reservations, retraitsEquipe, visiteurs, whatsappJetons,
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
          caveId: id, offreId: o.id, visiteurId: v.id, date: "2026-12-08", heure: "10:00", adultes: 2, langue: "de", empreinteSoumission: "empreinte-privee",
          canal: "telephone", statut: "confirmee", remarques: "Anna est allergique", noteApres: "Anna a aimé", montantCentimes: 5000, annulationGratuiteHeures: 24,
        })
        .returning({ id: reservations.id });
      await tx.insert(messagesVisiteur).values({
        caveId: id, reservationId: r.id, type: "confirmation", langue: "de", destinataire: "anna@exemple.ch",
        sujet: "Bonjour Anna", details: { mot: "Chère Anna", montantCentimes: 5000 },
      });
      await tx.insert(messagesCave).values({ caveId: id, type: "nouvelle", reservationId: r.id, sujet: "Anna Müller, 2 personnes" });
      await tx.insert(paiements).values({ caveId: id, reservationId: r.id, sens: "encaissement", etat: "reussi", montantCentimes: 5000, fournisseur: "stripe", reference: "pi_1" });
      await tx.insert(paiements).values({ caveId: id, reservationId: r.id, sens: "remboursement", etat: "reussi", montantCentimes: 1000, fournisseur: "stripe", reference: "re_1", motif: "Geste pour Anna Müller" });
      await tx.insert(retraitsEquipe).values({ caveId: id, email: `ancien@${slug}.example` });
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
    // `retraits_equipe` se lit hors du rôle applicatif : le filtre sur la cave est écrit à la main.
    expect(tout).toContain("ancien@cave-a.example");
    expect(tout).not.toContain("cave-b");
    expect(tout).not.toContain(caveB.id);
    for (const secret of [await jetonFlux(caveA.id, b), "acct_secret_cave-a", "secret-cave-a.ics", "jeton-whatsapp-cave-a"]) expect(tout).not.toContain(secret);
    const [r] = await avecCave(caveA.id, (tx) => tx.select({ jeton: reservations.jeton }).from(reservations), b);
    expect(tout).not.toContain(r.jeton);
    expect(tout).not.toContain("empreinte-privee");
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
    expect(r.reservations).toEqual([expect.objectContaining({ date: "2026-12-08", avertissement: expect.stringContaining("ne pourra plus annuler en ligne") })]);
    expect(await photo(caveA)).toBe(avant);
  });

  it("avec confirmer : anonymise, garde la comptabilité, trace sans recopier, ne touche pas la cave B", async () => {
    const avantB = await photo(caveB);
    // D-201 : l'ancien nom du motif « Cave fermée » est un motif de la liste, pas un texte libre à effacer.
    await avecCave(caveA.id, (tx) => tx.update(reservations).set({ motifAnnulation: "Caveau fermé" }), b);
    const [avant] = await avecCave(caveA.id, (tx) => tx.select().from(reservations), b);
    await effacerVisiteur("cave-a", "079 123 45 67", { b, maintenant: MAINTENANT, confirmer: true });
    const apres = await photo(caveA);
    for (const trace of ["Anna", "anna@exemple.ch", "791234567"]) expect(apres).not.toContain(trace);
    const [r] = await avecCave(caveA.id, (tx) => tx.select().from(reservations), b);
    expect(r).toMatchObject({ numero: avant.numero, date: "2026-12-08", montantCentimes: 5000, statut: "confirmee", remarques: "", motifAnnulation: "Caveau fermé" });
    expect(r.jeton).not.toBe(avant.jeton);
    expect(r.empreinteSoumission).toBeNull();
    const argent = await avecCave(caveA.id, (tx) => tx.select().from(paiements).orderBy(paiements.montantCentimes), b);
    // Le motif d'un remboursement est un texte libre : remplacé. Montants, dates et références restent.
    expect(argent).toEqual([
      expect.objectContaining({ montantCentimes: 1000, reference: "re_1", motif: "effacé" }),
      expect.objectContaining({ montantCentimes: 5000, reference: "pi_1", motif: "" }),
    ]);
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

describe("effacer un visiteur : son accord pour recevoir des nouvelles", () => {
  it("30. listé sans confirmer, supprimé ensuite ; ceux d'un autre visiteur et de la cave B restent", async () => {
    const [d, e] = [await nouvelleCave("cave-d"), await nouvelleCave("cave-e")];
    for (const cave of [d, e]) {
      await avecCave(
        cave.id,
        async (tx) => {
          const [anna] = await tx.select({ id: visiteurs.id }).from(visiteurs);
          const [jean] = await tx.insert(visiteurs).values({ caveId: cave.id, nom: "Jean", email: "jean@exemple.ch", langue: "fr" }).returning({ id: visiteurs.id });
          for (const v of [anna, jean]) await tx.insert(accordsNouvelles).values({ caveId: cave.id, visiteurId: v.id, canal: "site", texte: "Oui", langue: "fr" });
        },
        b,
      );
    }
    const accords = (cave: Cave) => avecCave(cave.id, (tx) => tx.select({ nom: visiteurs.nom }).from(accordsNouvelles).innerJoin(visiteurs, eq(visiteurs.id, accordsNouvelles.visiteurId)).orderBy(visiteurs.nom), b);
    const tous = [{ nom: "Anna Müller" }, { nom: "Jean" }];
    expect(await effacerVisiteur("cave-d", "anna@exemple.ch", { b, maintenant: MAINTENANT })).toMatchObject({ accords: 1 });
    expect(await accords(d)).toEqual(tous);
    expect(await effacerVisiteur("cave-d", "anna@exemple.ch", { b, maintenant: MAINTENANT, confirmer: true })).toMatchObject({ accords: 1 });
    expect(await accords(d)).toEqual([{ nom: "Jean" }]);
    expect(await accords(e)).toEqual(tous);
  });
});

describe("effacer un visiteur : fiches en double et échec en cours de route", () => {
  let cave: Cave;
  let double: string;

  beforeAll(async () => {
    cave = await nouvelleCave("cave-c");
    // Le module en ligne cherche par e-mail : la même personne, notée au téléphone, a une seconde fiche.
    await avecCave(
      cave.id,
      async (tx) => {
        await tx.update(visiteurs).set({ telephone: null });
        const [v] = await tx.insert(visiteurs).values({ caveId: cave.id, nom: "Anna Muller", telephone: "+41791234567", langue: "de" }).returning({ id: visiteurs.id });
        double = v.id;
      },
      b,
    );
  });

  it("sans option : la fiche liée est signalée et reste intacte", async () => {
    const r = await effacerVisiteur("cave-c", "anna@exemple.ch", { b, maintenant: MAINTENANT });
    expect(r.liees).toEqual([expect.objectContaining({ id: double, raisons: ["même nom"] })]);
    expect(r.reservations[0].avertissement).toContain("ne pourra plus annuler en ligne");
  });

  it("refuse d'inclure une fiche qui n'est pas signalée", async () => {
    await expect(effacerVisiteur("cave-c", "anna@exemple.ch", { b, inclure: [crypto.randomUUID()], confirmer: true })).rejects.toThrow(/pas signalée/);
  });

  it("une étape échoue (la dernière, le journal) : rien n'est effacé", async () => {
    await b.execute(sql`create function refuser_maj() returns trigger language plpgsql as $$ begin raise exception 'panne'; end $$`);
    await b.execute(sql`create trigger panne before update on journal for each row execute function refuser_maj()`);
    const avant = await photo(cave);
    await expect(effacerVisiteur("cave-c", "anna@exemple.ch", { b, maintenant: MAINTENANT, confirmer: true })).rejects.toThrow();
    expect(await photo(cave)).toBe(avant);
    await b.execute(sql`drop trigger panne on journal`);
  });

  it("avec inclure : les deux fiches sont effacées", async () => {
    await effacerVisiteur("cave-c", "anna@exemple.ch", { b, maintenant: MAINTENANT, inclure: [double], confirmer: true });
    const fiches = await avecCave(cave.id, (tx) => tx.select().from(visiteurs), b);
    expect(fiches.map((v) => [v.nom, v.email, v.telephone])).toEqual([["Visiteur effacé", null, null], ["Visiteur effacé", null, null]]);
  });
});
