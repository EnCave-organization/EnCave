/**
 * Lire et écrire les offres d'une cave (E1). Tout passe par `avecCave()` :
 * une cave ne voit et ne modifie jamais les offres d'une autre.
 */
import { and, asc, desc, eq, inArray, isNull, ne, notInArray, or, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction, estUuid } from "./client";
import { caves, journal, offreDates, offreHoraires, offreOptions, offrePhotos, offreTextes, offres, offresIncompatibles } from "./schema";
import { paireOrdonnee } from "@/domaine/calendrier/regles";
import type { CreneauxSaisis } from "@/domaine/calendrier/saisie-creneaux";
import { modeDisponibiliteParDefaut, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import {
  appliquerTexteFrancais,
  appliquerTraductions,
  optionsChangees,
  copieDeOffre,
  garderIdentifiants,
  languesAPublier,
  manquesEnLigne,
  nouvelleOffre,
  retirerLangues,
  verifierPublication,
  type Offre,
  type VerdictPublication,
} from "@/domaine/offres/regles";
import { schemaSaisieOffre, type OffreSaisie } from "@/domaine/offres/saisie";
import {
  DicteeImpossible,
  modeDicte,
  formatAudio,
  horairesDictes,
  saisieDepuisDictee,
  verifierEnregistrement,
  type Remplisseur,
  type Transcripteur,
} from "@/domaine/offres/dictee";
import { cheminPhoto, PhotoRefusee, verifierPhoto, type PhotoOffre, type Stockage } from "@/domaine/offres/photos";
import { MESSAGE_SANS_TITRE, TraductionImpossible, type Traducteur } from "@/domaine/offres/traduction";

export type Cave = typeof caves.$inferSelect;
export type OffreEnBase = Offre & {
  id: string;
  modifieeLe: Date;
  photos: PhotoOffre[];
  /** E1.8 — La transcription, si l'offre a été dictée. */
  dictee: string | null;
};

/** Retrouve une cave par son adresse (`/cave/<slug>`). Y compris avant sa publication. */
export async function trouverCave(slug: string, b?: Base): Promise<Cave | null> {
  const [cave] = await sansCave((tx) => tx.select().from(caves).where(eq(caves.slug, slug)), b);
  return cave ?? null;
}

/** Point d'entrée des pages, du module et des actions de réservation publiques. */
export async function trouverCavePublique(slug: string, b?: Base): Promise<Cave | null> {
  const cave = await trouverCave(slug, b);
  return cave?.validation === "validee" ? cave : null;
}

async function noter(tx: Transaction, caveId: string, offreId: string, action: string, details: object = {}) {
  await tx.insert(journal).values({ caveId, objet: "offre", objetId: offreId, action, details });
}

async function chargerOffres(tx: Transaction, filtre?: string): Promise<OffreEnBase[]> {
  const lignes = await tx
    .select()
    .from(offres)
    .where(filtre ? eq(offres.id, filtre) : undefined)
    .orderBy(asc(offres.creeeLe));
  if (!lignes.length) return [];
  const ids = lignes.map((l) => l.id);
  const textes = await tx.select().from(offreTextes).where(inArray(offreTextes.offreId, ids));
  const options = await tx
    .select()
    .from(offreOptions)
    .where(inArray(offreOptions.offreId, ids))
    .orderBy(asc(offreOptions.position));
  const photos = await tx
    .select()
    .from(offrePhotos)
    .where(inArray(offrePhotos.offreId, ids))
    .orderBy(asc(offrePhotos.position), asc(offrePhotos.ajouteeLe));
  return lignes.map((l) => ({
    id: l.id,
    type: l.type,
    statut: l.statut,
    archiveeLe: l.archiveeLe,
    modePrix: l.modePrix,
    prixCentimes: l.prixCentimes,
    prixEnfantCentimes: l.prixEnfantCentimes,
    dureeMinutes: l.dureeMinutes,
    personnesMin: l.personnesMin,
    personnesMax: l.personnesMax,
    languesParlees: l.languesParlees,
    languesPubliees: l.languesPubliees,
    confirmation: l.confirmation,
    delaiMinHeures: l.delaiMinHeures,
    annulationGratuiteHeures: l.annulationGratuiteHeures,
    modePaiement: l.modePaiement,
    acomptePourcent: l.acomptePourcent,
    lieu: l.lieu,
    infosPratiques: l.infosPratiques,
    modifieeLe: l.modifieeLe,
    dictee: l.dictee,
    modeDisponibilite: l.modeDisponibilite,
    textes: textes
      .filter((t) => t.offreId === l.id)
      .map((t) => ({ langue: t.langue, titre: t.titre, description: t.description, etat: t.etat, ...(t.lieu ? { lieu: t.lieu } : {}), ...(t.options.length ? { options: t.options } : {}) })),
    options: options
      .filter((o) => o.offreId === l.id)
      .map((o) => ({ id: o.id, nom: o.nom, prixCentimes: o.prixCentimes })),
    photos: photos.filter((p) => p.offreId === l.id).map((p) => ({ id: p.id, url: p.url })),
  }));
}

export function listerOffres(caveId: string, b?: Base): Promise<OffreEnBase[]> {
  return avecCave(caveId, (tx) => chargerOffres(tx), b);
}

export { chargerOffres };

export async function lireOffre(caveId: string, offreId: string, b?: Base): Promise<OffreEnBase | null> {
  if (!estUuid(offreId)) return null;
  const [o] = await avecCave(caveId, (tx) => chargerOffres(tx, offreId), b);
  return o ?? null;
}

async function ecrireTextesEtOptions(tx: Transaction, caveId: string, offreId: string, o: Offre) {
  await tx.delete(offreTextes).where(eq(offreTextes.offreId, offreId));
  if (o.textes.length) {
    await tx.insert(offreTextes).values(o.textes.map((t) => ({ ...t, offreId, caveId })));
  }
  // Une option gardée est mise à jour, pas recréée : une réservation en cours de saisie désigne encore la bonne.
  const gardees = o.options.flatMap((op) => (op.id ? [op.id] : []));
  await tx.delete(offreOptions).where(and(eq(offreOptions.offreId, offreId), gardees.length ? notInArray(offreOptions.id, gardees) : undefined));
  if (o.options.length) {
    await tx
      .insert(offreOptions)
      .values(o.options.map((op, position) => ({ id: op.id ?? crypto.randomUUID(), offreId, caveId, nom: op.nom, prixCentimes: op.prixCentimes, position })))
      .onConflictDoUpdate({ target: offreOptions.id, set: { nom: sql`excluded.nom`, prixCentimes: sql`excluded.prix_centimes`, position: sql`excluded.position` } });
  }
}

export function colonnesOffre(o: Offre) {
  return {
    type: o.type,
    statut: o.statut,
    archiveeLe: o.archiveeLe,
    modePrix: o.modePrix,
    prixCentimes: o.prixCentimes,
    prixEnfantCentimes: o.prixEnfantCentimes,
    dureeMinutes: o.dureeMinutes,
    personnesMin: o.personnesMin,
    personnesMax: o.personnesMax,
    languesParlees: o.languesParlees,
    languesPubliees: o.languesPubliees,
    confirmation: o.confirmation,
    delaiMinHeures: o.delaiMinHeures,
    annulationGratuiteHeures: o.annulationGratuiteHeures,
    modePaiement: o.modePaiement,
    acomptePourcent: o.acomptePourcent,
    lieu: o.lieu,
    infosPratiques: o.infosPratiques,
    modeDisponibilite: o.modeDisponibilite,
  };
}

/** Applique la saisie de la fiche sur une offre (le français est la langue de saisie). */
function appliquerSaisie(o: Offre, s: OffreSaisie): Offre {
  return {
    ...o,
    type: s.type,
    modePrix: s.modePrix,
    prixCentimes: s.prix,
    prixEnfantCentimes: s.prixEnfant,
    dureeMinutes: s.duree,
    personnesMin: s.personnesMin,
    personnesMax: s.personnesMax,
    languesParlees: s.languesParlees,
    confirmation: s.confirmation,
    delaiMinHeures: s.delaiMinHeures,
    annulationGratuiteHeures: s.annulationGratuiteHeures,
    modePaiement: s.modePaiement,
    acomptePourcent: s.modePaiement === "acompte" ? s.acomptePourcent : null,
    lieu: s.lieu,
    infosPratiques: s.infosPratiques,
    // Un lieu ou des noms d'options changés en français font relire ses traductions, comme le titre et la description.
    textes: appliquerTraductions(o.textes, appliquerTexteFrancais(o.textes, s.titre, s.description, o.lieu !== s.lieu || optionsChangees(o.options, s.options)), s.traductions),
    options: garderIdentifiants(o.options, s.options),
  };
}

/** Une nouvelle offre : réglages de la cave, saisie, puis le mode de disponibilité de son type (E2). */
function offreNeuve(cave: Cave, s: OffreSaisie): Offre {
  const o = appliquerSaisie(nouvelleOffre(cave), s);
  return { ...o, modeDisponibilite: modeDisponibiliteParDefaut(o.type) };
}

/** Le premier envoi de cette saisie était arrivé : l'offre existe déjà. */
export class OffreDejaCreee extends Error {
  constructor() {
    super("Cette offre est déjà créée.");
  }
}

/** Le deuxième pas allait créer une première offre, mais la cave en a déjà une : autre onglet, dictée, ou envoi d'avant arrivé. */
export class PremiereOffreDejaLa extends Error {
  constructor(public offreId: string) {
    super("Cette cave a déjà une offre.");
  }
}

/** `cle` : l'identifiant tiré par l'écran pour cette saisie. `reessai` : l'écran n'a pas eu la réponse de son envoi d'avant. `photo` : une photo suit, déposée après l'offre. */
export type EnvoiOffre = { cle?: string; reessai?: boolean; photo?: boolean };

/** Le brouillon laissé par l'envoi sans réponse, si personne n'y a touché depuis : la nouvelle saisie prend sa place. */
async function retirerPremierEnvoi(tx: Transaction, caveId: string, cle: string): Promise<boolean> {
  const [o] = await tx.select({ statut: offres.statut }).from(offres).where(and(eq(offres.id, cle), eq(offres.caveId, caveId))).for("update");
  if (o?.statut !== "brouillon") return false;
  const [touchee] = await tx.select({ id: journal.id }).from(journal).where(and(eq(journal.objetId, cle), ne(journal.action, "creee"))).limit(1);
  if (touchee) return false;
  // Une incompatibilité ajoutée ou retirée depuis l'autre offre n'est notée que chez elle : on compare au nombre noté à la création.
  // Une photo du premier envoi, peut-être encore en route, rejoindrait la nouvelle offre : pas de remplacement non plus.
  const [creation] = await tx.select({ details: journal.details }).from(journal).where(eq(journal.objetId, cle)).orderBy(desc(journal.le)).limit(1);
  const notees = creation?.details as { incompatibles?: number; photo?: boolean } | undefined;
  if (notees?.photo) return false;
  const paires = await tx.$count(offresIncompatibles, or(eq(offresIncompatibles.offreA, cle), eq(offresIncompatibles.offreB, cle)));
  if (paires !== (notees?.incompatibles ?? 0)) return false;
  await tx.delete(offres).where(and(eq(offres.id, cle), eq(offres.caveId, caveId)));
  return true;
}

/** Le même envoi reçu deux fois ne crée qu'une offre. */
async function insererOffre(tx: Transaction, caveId: string, o: Offre, { cle, reessai }: EnvoiOffre = {}): Promise<string> {
  const id = cle && estUuid(cle) ? cle : undefined;
  const inserer = () => tx.insert(offres).values({ ...colonnesOffre(o), caveId, ...(id && { id }) }).onConflictDoNothing({ target: offres.id }).returning({ id: offres.id });
  let [creee] = await inserer();
  if (!creee && id && reessai && (await retirerPremierEnvoi(tx, caveId, id))) [creee] = await inserer();
  if (!creee) throw new OffreDejaCreee();
  await ecrireTextesEtOptions(tx, caveId, creee.id, o);
  return creee.id;
}

/** E1.1 — Créer une offre (toujours en brouillon). */
export function creerOffre(cave: Cave, s: OffreSaisie, b?: Base, envoi?: EnvoiOffre): Promise<string> {
  return avecCave(
    cave.id,
    async (tx) => {
      const id = await insererOffre(tx, cave.id, offreNeuve(cave, s), envoi);
      await noter(tx, cave.id, id, "creee", { ...(envoi?.photo && { photo: true }) });
      return id;
    },
    b,
  );
}

/**
 * Refonte (D-088) — Créer une offre avec ses créneaux, en une transaction : l'offre, son mode de réservation,
 * ses heures ou ses dates, et les offres avec lesquelles elle ne peut pas avoir lieu.
 */
export function creerOffreAvecCreneaux(cave: Cave, s: OffreSaisie, c: CreneauxSaisis, b?: Base, envoi?: EnvoiOffre): Promise<string> {
  return avecCave(
    cave.id,
    async (tx) => {
      const ids = c.incompatibles;
      if (ids.length) {
        // Seules les offres de la cave sont visibles ici : une offre d'une autre cave n'est pas trouvée.
        const trouvees = await tx.select({ id: offres.id }).from(offres).where(inArray(offres.id, ids));
        if (trouvees.length !== ids.length) throw new Introuvable();
      }
      const id = await insererOffre(tx, cave.id, { ...offreNeuve(cave, s), modeDisponibilite: c.mode }, envoi);
      if (c.horaires.length) {
        await tx.insert(offreHoraires).values(c.horaires.map((h) => ({ offreId: id, caveId: cave.id, jour: h.jour, heure: h.heure }))).onConflictDoNothing();
      }
      if (c.dates.length) {
        await tx.insert(offreDates).values(c.dates.map((d) => ({ offreId: id, caveId: cave.id, date: d.date, heure: d.heure }))).onConflictDoNothing();
      }
      if (ids.length) {
        await tx.insert(offresIncompatibles).values(
          ids.map((autre) => {
            const [offreA, offreB] = paireOrdonnee(id, autre);
            return { caveId: cave.id, offreA, offreB };
          }),
        );
      }
      await noter(tx, cave.id, id, "creee", { mode: c.mode, horaires: c.horaires.length, dates: c.dates.length, incompatibles: ids.length, ...(envoi?.photo && { photo: true }) });
      return id;
    },
    b,
  );
}

class Introuvable extends Error {
  constructor() {
    super("Cette offre n'existe pas ou n'est pas à cette cave.");
  }
}
export { Introuvable as OffreIntrouvable };

/** La même offre a été enregistrée ailleurs depuis l'affichage du formulaire : l'écrire effacerait ce changement. */
export class OffrePerimee extends Error {
  constructor() {
    super("Cette offre a changé depuis son affichage.");
  }
}

/** Une offre publiée perdrait ce que la publication exige : rien n'est écrit, la fiche dit quel champ remplir. */
export class OffreIncomplete extends Error {
  constructor(public erreurs: Record<string, string>) {
    super("Cette offre est publiée : il lui manque une information.");
  }
}

async function charger(tx: Transaction, offreId: string, version?: string): Promise<OffreEnBase> {
  if (!estUuid(offreId)) throw new Introuvable();
  const [o] = await chargerOffres(tx, offreId);
  if (!o) throw new Introuvable();
  if (version !== undefined && version !== o.modifieeLe.toISOString()) throw new OffrePerimee();
  return o;
}

async function remplacer(tx: Transaction, caveId: string, offreId: string, o: Offre) {
  await tx
    .update(offres)
    .set({ ...colonnesOffre(o), modifieeLe: new Date() })
    .where(and(eq(offres.id, offreId), eq(offres.caveId, caveId)));
  await ecrireTextesEtOptions(tx, caveId, offreId, o);
}

/**
 * E1.1 — Modifier une offre. Rend les langues qu'une offre publiée vient de gagner (texte relu, langue de la cave).
 * `version` : la date de modification affichée par le formulaire (comme pour une réservation).
 */
export function enregistrerOffre(cave: Pick<Cave, "id" | "langues">, offreId: string, s: OffreSaisie, b?: Base, version?: string): Promise<Langue[]> {
  return avecCave(
    cave.id,
    async (tx) => {
      const avant = await chargerPourEcrire(tx, cave.id, offreId, version);
      const o = appliquerSaisie(avant, s);
      const manques = o.statut === "publiee" ? manquesEnLigne(o) : {};
      if (Object.keys(manques).length) throw new OffreIncomplete(manques);
      const languesPubliees = languesAPublier(o, cave.langues);
      const ajoutees = languesPubliees.filter((l) => !avant.languesPubliees.includes(l));
      await remplacer(tx, cave.id, offreId, { ...o, languesPubliees });
      await noter(tx, cave.id, offreId, "modifiee");
      if (ajoutees.length) await noter(tx, cave.id, offreId, "langue_publiee", { langues: ajoutees });
      return ajoutees;
    },
    b,
  );
}

/**
 * Verrouille l'offre (ou toutes celles de la cave, toujours dans le même ordre) avant de la lire pour la réécrire :
 * sinon une langue publiée entre la lecture et l'écriture serait retirée.
 */
async function verrouiller(tx: Transaction, caveId: string, offreId?: string) {
  await tx.select({ id: offres.id }).from(offres).where(and(eq(offres.caveId, caveId), offreId ? eq(offres.id, offreId) : undefined)).orderBy(asc(offres.id)).for("update");
}

/** L'offre verrouillée puis lue ; refusée si elle n'est plus celle que le formulaire montrait. */
async function chargerPourEcrire(tx: Transaction, caveId: string, offreId: string, version?: string): Promise<OffreEnBase> {
  if (estUuid(offreId)) await verrouiller(tx, caveId, offreId);
  return charger(tx, offreId, version);
}

/** Les langues de la cave changent : ses offres publiées gagnent celles dont le texte est déjà relu, sans rouvrir l'offre. */
export async function publierLanguesPretes(tx: Transaction, caveId: string, languesCave: readonly Langue[]): Promise<void> {
  await verrouiller(tx, caveId);
  for (const o of await chargerOffres(tx)) {
    const languesPubliees = languesAPublier(o, languesCave);
    const ajoutees = languesPubliees.filter((l) => !o.languesPubliees.includes(l));
    if (!ajoutees.length) continue;
    await tx.update(offres).set({ languesPubliees, modifieeLe: new Date() }).where(and(eq(offres.id, o.id), eq(offres.caveId, caveId)));
    await noter(tx, caveId, o.id, "langue_publiee", { langues: ajoutees });
  }
}

/**
 * Publier. Les langues publiées repartent des langues de la cave ; avec `sansLangues`,
 * la cave en retire explicitement (critère d'acceptation E1). Rien n'est écrit si
 * la publication est refusée.
 */
export function publierOffre(
  cave: Pick<Cave, "id" | "langues">,
  offreId: string,
  sansLangues: Langue[] = [],
  b?: Base,
): Promise<VerdictPublication> {
  return avecCave(
    cave.id,
    async (tx) => {
      const enBase = await chargerPourEcrire(tx, cave.id, offreId);
      const o = retirerLangues({ ...enBase, languesPubliees: [...cave.langues] }, sansLangues);
      const verdict = verifierPublication(o);
      if (!verdict.ok) return verdict;
      await remplacer(tx, cave.id, offreId, { ...o, statut: "publiee" });
      await noter(tx, cave.id, offreId, "publiee", { langues: o.languesPubliees });
      return verdict;
    },
    b,
  );
}

/** L'offre créée par l'envoi d'avant, à reprendre ; `null` si la cave n'en a aucune. Deux onglets passent l'un après l'autre. */
async function premierEnvoiArrive(tx: Transaction, caveId: string, { cle, reessai }: Pick<EnvoiOffre, "cle" | "reessai">): Promise<OffreEnBase | null> {
  await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`premiere-offre:${caveId}`}))`);
  const enService = await tx.select({ id: offres.id }).from(offres).where(and(eq(offres.caveId, caveId), isNull(offres.archiveeLe))).orderBy(asc(offres.creeeLe));
  if (!enService.length) return null;
  if (!reessai || !enService.some((o) => o.id === cle)) throw new PremiereOffreDejaLa(enService[0].id);
  const offre = await chargerPourEcrire(tx, caveId, cle!);
  const [touchee] = await tx.select({ id: journal.id }).from(journal).where(and(eq(journal.objetId, cle!), notInArray(journal.action, ["creee", "publiee"]))).limit(1);
  if (touchee) throw new PremiereOffreDejaLa(cle!);
  return offre;
}

/**
 * D-099, deuxième pas — Écrire la première offre et la publier, en une transaction : l'offre neuve (avec son mode
 * de réservation) ou la première offre déjà écrite, modifiée. Publiée en français, et dans les langues que la cave
 * a déjà relues : la traduction reste un geste de la cave. Si la publication est refusée, rien n'est écrit.
 * Sans `offreId`, l'écran n'a vu aucune offre : s'il y en a une, rien n'est créé (`PremiereOffreDejaLa`), sauf si c'est
 * son propre envoi resté sans réponse (`cle`, `reessai`), que personne n'a touché : la nouvelle saisie prend sa place.
 */
export function ecrirePremiereOffre(
  cave: Cave,
  s: OffreSaisie,
  opts: { offreId: string | null; mode: ModeDisponibilite; version?: string } & Pick<EnvoiOffre, "cle" | "reessai">,
  b?: Base,
): Promise<{ ok: true; id: string } | { ok: false; raisons: string[] }> {
  class PublicationRefusee extends Error {
    constructor(public raisons: string[]) {
      super("Publication refusée.");
    }
  }
  return avecCave(
    cave.id,
    async (tx) => {
      const sansLangues = cave.langues.filter((l) => l !== LANGUE_DE_SAISIE);
      const existante = opts.offreId ? await chargerPourEcrire(tx, cave.id, opts.offreId, opts.version) : await premierEnvoiArrive(tx, cave.id, opts);
      const ecrite = existante ? appliquerSaisie(existante, s) : offreNeuve(cave, s);
      const enFrancais = retirerLangues({ ...ecrite, modeDisponibilite: opts.mode, statut: "publiee", archiveeLe: null, languesPubliees: [...cave.langues] }, sansLangues);
      const finale = { ...enFrancais, languesPubliees: languesAPublier(enFrancais, cave.langues) };
      const verdict = verifierPublication(finale);
      if (!verdict.ok) throw new PublicationRefusee(verdict.raisons);
      let id: string;
      if (existante) {
        id = existante.id;
        await remplacer(tx, cave.id, id, finale);
        await noter(tx, cave.id, id, "modifiee");
      } else {
        id = await insererOffre(tx, cave.id, finale, { cle: opts.cle });
        await noter(tx, cave.id, id, "creee", { premiere: true });
      }
      await noter(tx, cave.id, id, "publiee", { langues: finale.languesPubliees });
      return { ok: true as const, id };
    },
    b,
  ).catch((e) => {
    if (e instanceof PublicationRefusee) return { ok: false as const, raisons: e.raisons };
    throw e;
  });
}

/** E1.1 — Dupliquer : un nouveau brouillon. */
export function dupliquerOffre(caveId: string, offreId: string, b?: Base): Promise<string> {
  return avecCave(
    caveId,
    async (tx) => {
      const source = await charger(tx, offreId);
      const id = await insererOffre(tx, caveId, copieDeOffre(source));
      // La copie montre les mêmes photos (mêmes fichiers) ; un fichier n'est supprimé que s'il ne sert plus.
      if (source.photos.length) {
        await tx.insert(offrePhotos).values(source.photos.map((p, position) => ({ offreId: id, caveId, url: p.url, position })));
      }
      // E2 — La copie garde les horaires réguliers (pas les dates, blocages ni incompatibilités).
      const horaires = await tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, offreId));
      if (horaires.length) {
        await tx.insert(offreHoraires).values(horaires.map((h) => ({ offreId: id, caveId, jour: h.jour, heure: h.heure })));
      }
      await noter(tx, caveId, id, "dupliquee", { depuis: offreId });
      return id;
    },
    b,
  );
}

/** E1.1 — Archiver : l'offre et ses réservations sont conservées. */
export function archiverOffre(caveId: string, offreId: string, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const o = await chargerPourEcrire(tx, caveId, offreId);
      if (o.archiveeLe) return;
      await remplacer(tx, caveId, offreId, { ...o, archiveeLe: new Date() });
      await noter(tx, caveId, offreId, "archivee");
    },
    b,
  );
}

/** Remettre en service : l'offre retrouve son statut d'avant (brouillon ou publiée). */
export function restaurerOffre(caveId: string, offreId: string, b?: Base): Promise<void> {
  return avecCave(
    caveId,
    async (tx) => {
      const o = await chargerPourEcrire(tx, caveId, offreId);
      if (!o.archiveeLe) return;
      await remplacer(tx, caveId, offreId, { ...o, archiveeLe: null });
      await noter(tx, caveId, offreId, "restauree");
    },
    b,
  );
}

/**
 * E1.7 — L'IA propose le texte d'une langue à partir du français. Le texte arrive
 * « à relire » : il n'est pas publié tant que la cave ne l'a pas validé.
 * Si l'IA échoue, rien n'est écrit.
 */
export async function proposerTraduction(
  caveId: string,
  offreId: string,
  langue: Langue,
  traduire: Traducteur,
  b?: Base,
): Promise<void> {
  if (langue === LANGUE_DE_SAISIE) throw new Error("Le français est la langue de saisie.");
  const o = await avecCave(caveId, (tx) => charger(tx, offreId), b);
  const fr = o.textes.find((t) => t.langue === LANGUE_DE_SAISIE);
  if (!fr?.titre.trim()) throw new TraductionImpossible(MESSAGE_SANS_TITRE);
  // L'appel à l'IA se fait hors transaction : il peut durer plusieurs secondes.
  const propose = await traduire({ titre: fr.titre, description: fr.description, lieu: o.lieu, options: o.options.map((x) => x.nom) }, langue);
  await avecCave(
    caveId,
    async (tx) => {
      // L'offre a changé pendant que l'IA écrivait (autre onglet) : sa proposition remplacerait un texte plus récent.
      await chargerPourEcrire(tx, caveId, offreId, o.modifieeLe.toISOString()).catch((e) => {
        throw e instanceof OffrePerimee ? new TraductionImpossible("L'offre a changé pendant que l'IA écrivait.") : e;
      });
      await tx.delete(offreTextes).where(and(eq(offreTextes.offreId, offreId), eq(offreTextes.langue, langue)));
      // Autant de noms que d'options : une réponse bancale de l'IA ne décale jamais un nom sur une autre option.
      const options = propose.options.length === o.options.length ? propose.options : [];
      await tx.insert(offreTextes).values({ offreId, caveId, langue, ...propose, options, etat: "a_relire" });
      await tx.update(offres).set({ modifieeLe: new Date() }).where(eq(offres.id, offreId));
      await noter(tx, caveId, offreId, "traduction_proposee", { langue });
    },
    b,
  );
}

/**
 * E1.6 — Ajouter une photo. Le fichier est déposé hors transaction ; si l'écriture
 * en base échoue ensuite, il est supprimé. Rien n'est écrit si la photo est refusée.
 * Une fiche dépassée (`version`) est refusée : la rafraîchir effacerait ce que la cave y tape.
 */
export async function ajouterPhoto(
  caveId: string,
  offreId: string,
  fichier: Blob,
  stockage: Stockage,
  b?: Base,
  version?: string,
): Promise<void> {
  const o = await avecCave(caveId, (tx) => charger(tx, offreId, version), b);
  const refus = verifierPhoto({ type: fichier.type, taille: fichier.size }, o.photos.length);
  if (refus) throw new PhotoRefusee(refus);
  const url = await stockage.deposer(cheminPhoto(caveId, offreId, fichier.type), fichier, fichier.type);
  try {
    await avecCave(
      caveId,
      async (tx) => {
        // Verrou sur l'offre : deux ajouts en même temps ne dépassent pas le maximum.
        await chargerPourEcrire(tx, caveId, offreId, version);
        const [{ n, fin }] = await tx
          .select({ n: sql<number>`count(*)::int`, fin: sql<number>`coalesce(max(${offrePhotos.position}), -1)::int` })
          .from(offrePhotos)
          .where(eq(offrePhotos.offreId, offreId));
        const refusTardif = verifierPhoto({ type: fichier.type, taille: fichier.size }, n);
        if (refusTardif) throw new PhotoRefusee(refusTardif);
        await tx.insert(offrePhotos).values({ offreId, caveId, url, position: fin + 1 });
        await noter(tx, caveId, offreId, "photo_ajoutee");
      },
      b,
    );
  } catch (e) {
    await stockage.supprimer(url).catch(() => undefined);
    throw e;
  }
}

/** E1.6 — Retirer une photo. Le fichier est supprimé s'il ne sert plus à aucune offre de la cave. */
export async function retirerPhoto(
  caveId: string,
  offreId: string,
  photoId: string,
  stockage: Stockage,
  b?: Base,
  version?: string,
): Promise<void> {
  if (!estUuid(photoId)) throw new Introuvable();
  const url = await avecCave(
    caveId,
    async (tx) => {
      await chargerPourEcrire(tx, caveId, offreId, version);
      const [p] = await tx
        .delete(offrePhotos)
        .where(and(eq(offrePhotos.id, photoId), eq(offrePhotos.offreId, offreId)))
        .returning();
      if (!p) throw new Introuvable();
      await noter(tx, caveId, offreId, "photo_retiree");
      const [encore] = await tx
        .select({ id: offrePhotos.id })
        .from(offrePhotos)
        .where(and(eq(offrePhotos.url, p.url), ne(offrePhotos.id, p.id)))
        .limit(1);
      return encore ? null : p.url;
    },
    b,
  );
  if (url) await stockage.supprimer(url);
}

/** E1.6 — Choisir la photo principale (la première montrée au visiteur). */
export function choisirPhotoPrincipale(caveId: string, offreId: string, photoId: string, b?: Base, version?: string): Promise<void> {
  if (!estUuid(photoId)) return Promise.reject(new Introuvable());
  return avecCave(
    caveId,
    async (tx) => {
      const o = await chargerPourEcrire(tx, caveId, offreId, version);
      if (!o.photos.some((p) => p.id === photoId)) throw new Introuvable();
      const ordre = [photoId, ...o.photos.map((p) => p.id).filter((id) => id !== photoId)];
      for (const [position, id] of ordre.entries()) {
        await tx.update(offrePhotos).set({ position }).where(eq(offrePhotos.id, id));
      }
      await noter(tx, caveId, offreId, "photo_principale");
    },
    b,
  );
}

/**
 * E1.8 — Dicter une offre : transcription, remplissage par l'IA, puis un brouillon
 * que la cave relit. Les appels à l'IA se font hors transaction ; rien n'est écrit s'ils échouent.
 */
export async function dicterOffre(
  cave: Cave,
  audio: Blob,
  transcrire: Transcripteur,
  remplir: Remplisseur,
  b?: Base,
): Promise<string> {
  const refus = verifierEnregistrement({ type: audio.type, taille: audio.size });
  if (refus) throw new DicteeImpossible(refus);
  const transcription = await transcrire(audio, formatAudio(audio.type)!);
  const extrait = await remplir(transcription);
  const lu = schemaSaisieOffre.safeParse(saisieDepuisDictee(extrait, nouvelleOffre(cave), transcription));
  if (!lu.success) throw new DicteeImpossible("L'IA n'a pas su remplir la fiche. Réessaie en donnant le nom de l'offre et son prix.");
  return avecCave(
    cave.id,
    async (tx) => {
      const mode = modeDicte(lu.data.type, extrait.horaires);
      const id = await insererOffre(tx, cave.id, { ...offreNeuve(cave, lu.data), modeDisponibilite: mode });
      await tx.update(offres).set({ dictee: transcription }).where(eq(offres.id, id));
      const horaires = mode === "reguliers" ? horairesDictes(extrait.horaires) : [];
      if (horaires.length) await tx.insert(offreHoraires).values(horaires.map((h) => ({ offreId: id, caveId: cave.id, ...h })));
      await noter(tx, cave.id, id, "dictee", { horaires: horaires.length });
      return id;
    },
    b,
  );
}
