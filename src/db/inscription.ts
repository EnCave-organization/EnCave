/**
 * Ouvrir sa cave en libre-service (D-099). Une transaction : verrous sur l'adresse e-mail et sur la fiche,
 * contrôles des limites, puis la cave, son propriétaire et une ligne de journal. Tout ou rien.
 */
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { base, type Base, type Transaction } from "./client";
import { compterIp, noterIp } from "./limites";
import { caves, journal, membres, registreCaves } from "./schema";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { essaiPermis, normaliserEmail } from "@/domaine/connexion/regles";
import {
  aplatir,
  candidatsDeSlug,
  CAVES_PAR_ADRESSE_MAX,
  CAVES_PAR_IP_JOUR_MAX,
  domaineCorrespond,
  ESSAIS_SLUG_MAX,
  FENETRE_CAVES_IP_HEURES,
  LANGUE_DE_SAISIE,
  normaliserSite,
  type OuvertureValide,
  type RefusOuverture,
} from "@/domaine/inscription/regles";
import { publicationAutomatique } from "@/domaine/inscription/validation";
import { CONDITIONS_VERSION } from "@/lib/conditions";

export type EntreeOuverture = {
  /** L'adresse confirmée par le code : celle du propriétaire. */
  email: string;
  codeParEmail?: boolean;
  saisie: OuvertureValide;
  /** La fiche du registre choisie, ou rien pour une saisie à la main. */
  registreSlug: string | null;
  /** L'adresse IP de la personne, pour la limite du jour (comptée par empreinte). */
  ip: string;
  maintenant?: Date;
  b?: Base;
  env?: Record<string, string | undefined>;
  conditionsVersion?: string;
  /** Pour les tests : appelé dans la transaction, après l'écriture de la cave. Une erreur annule tout. */
  apresCave?: (tx: Transaction) => Promise<void>;
};

export type ResultatOuverture =
  | { etat: "ouverte"; caveId: string; slug: string; demonstration: boolean; automatique: boolean; antecedent: string | null; nomRegistre: string | null; siteRegistre: string | null }
  | { etat: "refusee"; raison: Exclude<RefusOuverture, "deja_ouverte"> }
  /** La personne a déjà ouvert cette cave (double envoi) : on la renvoie vers elle. */
  | { etat: "refusee"; raison: "deja_ouverte"; slug: string };

const HEURE = 3_600_000;

/** Une erreur « slug déjà pris » de Postgres (deux ouvertures qui se croisent), enveloppée ou non par Drizzle. */
function slugPris(e: unknown): boolean {
  const x = e as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  const c = x.cause ?? x;
  return c.code === "23505" && (c.constraint ?? "").includes("slug") && !(c.constraint ?? "").includes("registre");
}

export const dateSuisse = (d: Date) => d.toLocaleDateString("fr-CH", { timeZone: "Europe/Zurich" });
export const phrasePrecedent = (d: { action: string; le: Date }) => `Fiche déjà ${d.action === "refusee" ? "refusée" : "suspendue"} le ${dateSuisse(d.le)}`;

/** Un refus ou une fermeture (D-164) libère une fiche suspendue. Le journal est cloisonné, y compris pour le propriétaire.
 * On ne lit que la décision concernant la fiche demandée, avant de déclarer la nouvelle cave. */
async function precedent(tx: Transaction, slug: string) {
  const refusees = await tx.select({ id: caves.id }).from(caves).where(inArray(caves.validation, ["refusee", "fermee"]));
  let dernier: { action: string; le: Date } | undefined;
  for (const { id } of refusees) {
    await tx.execute(sql`select set_config('app.cave_id', ${id}, true)`);
    const [decision] = await tx.select({ action: journal.action, le: journal.le }).from(journal)
      .where(and(eq(journal.caveId, id), eq(journal.objet, "cave"), eq(journal.objetId, id),
        inArray(journal.action, ["refusee", "suspendue"]), sql`${journal.details}->>'registre' = ${slug}`))
      .orderBy(desc(journal.le), desc(sql`(${journal.action} = 'refusee')`)).limit(1);
    if (decision && (!dernier || decision.le > dernier.le)) dernier = decision;
  }
  if (!dernier) return null;
  return phrasePrecedent(dernier);
}

async function essayer(e: EntreeOuverture, b: Base): Promise<ResultatOuverture> {
  const email = normaliserEmail(e.email);
  const maintenant = e.maintenant ?? new Date();
  const env = e.env ?? process.env;
  const { saisie } = e;
  // Déjà normalisé par `validerOuverture` ; refait ici pour que la base n'écrive jamais un site brut.
  const site = normaliserSite(saisie.site) || null;
  return b.transaction(async (tx) => {
    // Deux ouvertures de la même adresse (ou de la même fiche) se suivent, elles ne se croisent pas.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`ouvrir-email:${email}`}))`);
    if (e.registreSlug) await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`ouvrir-fiche:${e.registreSlug}`}))`);

    const possedees = await tx
      .select({ slug: caves.slug, nom: caves.nom, validation: caves.validation })
      .from(membres)
      .innerJoin(caves, eq(caves.id, membres.caveId))
      .where(and(eq(membres.email, email), eq(membres.role, "proprietaire")));
    const nomVoulu = aplatir(saisie.nom);
    const meme = possedees.find((c) => c.validation !== "refusee" && aplatir(c.nom) === nomVoulu);
    if (meme) return { etat: "refusee" as const, raison: "deja_ouverte" as const, slug: meme.slug };
    if (possedees.length >= CAVES_PAR_ADRESSE_MAX) return { etat: "refusee" as const, raison: "trop_de_caves_adresse" as const };
    if ((await compterIp("cave", e.ip, new Date(maintenant.getTime() - FENETRE_CAVES_IP_HEURES * HEURE), tx)) >= CAVES_PAR_IP_JOUR_MAX) {
      return { etat: "refusee" as const, raison: "trop_de_caves_ip" as const };
    }

    // Une fiche du registre ne s'ouvre qu'une fois ; une fiche qui n'existe pas est ignorée (saisie à la main).
    const demonstration = essaiPermis(email, env);
    let fiche: { nom: string; slug: string; site: string | null; langues: (typeof REGLAGES_DEPART_CAVE.langues)[number][] } | null = null;
    if (e.registreSlug) {
      const [f] = await tx.select({ nom: registreCaves.nom, slug: registreCaves.slug, site: registreCaves.site, langues: registreCaves.langues }).from(registreCaves).where(eq(registreCaves.slug, e.registreSlug));
      if (f) {
        const [prise] = await tx.select({ id: caves.id }).from(caves).where(eq(caves.registreSlug, f.slug));
        if (prise) return { etat: "refusee" as const, raison: "fiche_prise" as const };
        fiche = f;
      }
    }

    const antecedent = fiche && !demonstration ? await precedent(tx, fiche.slug) : null;
    const automatique = !!fiche && !antecedent && !demonstration && !!e.codeParEmail && domaineCorrespond(email, fiche.site)
      && publicationAutomatique(email, e.codeParEmail, saisie.nom, fiche, await tx.select({ slug: registreCaves.slug, site: registreCaves.site }).from(registreCaves));

    const candidats = candidatsDeSlug(saisie.nom, saisie.commune);
    const pris = new Set((await tx.select({ slug: caves.slug }).from(caves).where(inArray(caves.slug, candidats))).map((c) => c.slug));
    const slug = candidats.find((c) => !pris.has(c));
    if (!slug) return { etat: "refusee" as const, raison: "trop_de_caves_adresse" as const };

    const caveId = crypto.randomUUID();
    const nomComplet = `${saisie.prenom} ${saisie.nomFamille}`;
    await tx.execute(sql`select set_config('app.cave_id', ${caveId}, true), set_config('app.auteur', ${`${nomComplet} <${email}>`}, true)`);
    await tx.insert(caves).values({
      ...REGLAGES_DEPART_CAVE,
      id: caveId,
      slug,
      nom: saisie.nom,
      adresse: saisie.commune,
      email,
      siteWeb: site,
      langues: fiche?.langues.length ? fiche.langues : [LANGUE_DE_SAISIE],
      origine: "inscription",
      registreSlug: demonstration ? null : fiche?.slug ?? null,
      demonstration,
      validation: demonstration || automatique ? "validee" : "en_attente",
      creeeLe: maintenant,
    });
    await e.apresCave?.(tx);
    await tx.insert(membres).values({
      caveId,
      email,
      nom: nomComplet,
      role: "proprietaire",
      ajouteLe: maintenant,
      conditionsAccepteesLe: maintenant,
      conditionsVersion: e.conditionsVersion ?? CONDITIONS_VERSION,
    });
    await tx.insert(journal).values({
      caveId,
      objet: "cave",
      objetId: caveId,
      action: "ouverte",
      details: { origine: "inscription", automatique, registre: fiche?.slug ?? null, domaineEmail: domaineCorrespond(email, fiche ? fiche.site : site) },
      le: maintenant,
    });
    await noterIp("cave", e.ip, maintenant, tx);
    return { etat: "ouverte" as const, caveId, slug, demonstration, automatique, antecedent, nomRegistre: fiche?.nom ?? null, siteRegistre: fiche?.site ?? null };
  });
}

/** Ouvre la cave. Si deux ouvertures se croisent sur le même slug, la perdante réessaie (trois fois au plus). */
export async function ouvrirCave(e: EntreeOuverture): Promise<ResultatOuverture> {
  const b = e.b ?? base();
  for (let essai = 1; ; essai++) {
    try {
      return await essayer(e, b);
    } catch (err) {
      if (!slugPris(err) || essai >= ESSAIS_SLUG_MAX) throw err;
    }
  }
}
