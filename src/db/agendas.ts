/**
 * E2.6 — Les agendas Outlook et Google d'une cave : les relier, les relire, les retirer, et le jeton de son flux de sortie.
 * Tout passe par `avecCave()` : une cave ne voit jamais les agendas d'une autre. L'adresse secrète d'un agenda
 * ne sort jamais d'ici : ni dans les listes, ni dans le journal, ni dans une erreur.
 * La lecture du réseau se fait HORS transaction (règle de performance D-057) ; l'écriture, en une transaction.
 */
import { timingSafeEqual } from "node:crypto";
import { and, asc, eq, gte, isNull, lt, lte, notInArray, or, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction, estUuid } from "./client";
import type { Cave } from "./offres";
import { agendasExternes, caves, evenementsExternes, fluxJetons, journal, offreTextes, offres, reservations, visiteurs } from "./schema";
import { ajouterJours, dateLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { fluxAgenda, titreFlux, uidReservation } from "@/domaine/notifications/ics";
import { TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";
import { STATUTS_ANNULES } from "@/domaine/reservations/regles";
import { lireAdresse, modeLocal } from "@/connecteurs/agendas/lire";
import { adressePubliqueGoogle, hoteAffiche, sourceDe } from "@/domaine/agendas/adresse";
import { AGENDAS_MAX, DELAI_ESSAI_MS, PEREMPTION_MINUTES, VERROU_SECONDES, type ErreurAgenda, type ErreurRelier, type EvenementExterne, type SourceAgenda } from "@/domaine/agendas/choix";
import { lireIcs } from "@/domaine/agendas/lire-ics";
import { fenetreDeLecture, verifierSaisieAgenda } from "@/domaine/agendas/regles";
import { HORIZON_SAISIE_CAVE_JOURS } from "@/domaine/reservations/regles";

const MINUTE = 60_000;

type CavePourLire = Pick<Cave, "id" | "horizonJours">;

/** Ce que l'écran sait d'un agenda relié. Jamais son adresse. */
export type AgendaEtat = {
  id: string;
  nom: string;
  source: SourceAgenda;
  /** Seul l'hôte de l'adresse : « calendar.google.com ». */
  hote: string;
  derniereTentative: Date | null;
  derniereLectureOk: Date | null;
  derniereErreur: ErreurAgenda | null;
  nbEvenements: number;
  tronque: boolean;
};

export type ResultatRelier =
  | { ok: true; id: string; nbEvenements: number; tronque: boolean }
  | { ok: false; erreur: ErreurRelier };

async function noter(tx: Transaction, caveId: string, objetId: string, action: "relie" | "retire" | "flux_regenere", details: object = {}) {
  await tx.insert(journal).values({ caveId, objet: "agenda", objetId, action, details });
}

/** Lignes par insertion : sous la limite de 65 535 paramètres de Postgres (7 colonnes par ligne). */
const LIGNES_PAR_INSERTION = 500;

/** Remplace les rendez-vous d'un agenda par ceux qu'on vient de lire, par paquets (limite de paramètres de Postgres). */
async function remplacerEvenements(tx: Transaction, caveId: string, agendaId: string, liste: EvenementExterne[]) {
  await tx.delete(evenementsExternes).where(eq(evenementsExternes.agendaId, agendaId));
  for (let i = 0; i < liste.length; i += LIGNES_PAR_INSERTION) {
    await tx.insert(evenementsExternes).values(liste.slice(i, i + LIGNES_PAR_INSERTION).map((e) => ({ caveId, agendaId, uid: e.uid, debut: e.debut, fin: e.fin, journeeEntiere: e.journeeEntiere, titre: e.titre })));
  }
}

/**
 * Lit et lit-ics en un coup : ce qui a été lu, ou la clé de ce qui a échoué. Hors transaction.
 * La cave note plus loin que les visiteurs : ses rendez-vous se lisent aussi loin.
 */
async function lire(url: string, cave: CavePourLire, maintenant: Date, delaiMs: number) {
  const brut = await lireAdresse(url, delaiMs);
  if (!brut.ok) return brut;
  const lu = lireIcs(brut.texte, fenetreDeLecture(maintenant, Math.max(cave.horizonJours, HORIZON_SAISIE_CAVE_JOURS)));
  return lu.ok ? lu : ({ ok: false, erreur: lu.erreur } as const);
}

/**
 * Relier un agenda : lecture d'essai (6 s) AVANT d'enregistrer. Une adresse qui ne se lit pas n'est pas gardée,
 * et la cave sait pourquoi. Au plus cinq agendas par cave, jamais deux fois la même adresse.
 */
export async function relierAgenda(
  cave: CavePourLire,
  saisie: { nom: string; adresse: string },
  maintenant: Date,
  b?: Base,
  options: { delaiMs?: number } = {},
): Promise<ResultatRelier> {
  const v = verifierSaisieAgenda(saisie.nom, saisie.adresse, modeLocal());
  if (!v.ok) return { ok: false, erreur: v.erreur };

  const refus = await avecCave(
    cave.id,
    async (tx) => {
      const existants = await tx.select({ url: agendasExternes.url }).from(agendasExternes);
      if (existants.some((a) => a.url === v.url)) return "doublon" as const;
      return existants.length >= AGENDAS_MAX ? ("limite" as const) : null;
    },
    b,
  );
  if (refus) return { ok: false, erreur: refus };

  const lu = await lire(v.url, cave, maintenant, options.delaiMs ?? DELAI_ESSAI_MS);
  if (!lu.ok) return { ok: false, erreur: lu.erreur === "introuvable" && adressePubliqueGoogle(v.url) ? "publique" : lu.erreur };

  try {
    return await avecCave(
      cave.id,
      async (tx) => {
        // Deux personnes qui relient en même temps : la cave est verrouillée le temps de compter.
        await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, cave.id)).for("update");
        const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(agendasExternes);
        if (n >= AGENDAS_MAX) return { ok: false, erreur: "limite" } as const;
        const [a] = await tx
          .insert(agendasExternes)
          .values({
            caveId: cave.id,
            nom: v.nom,
            url: v.url,
            derniereTentative: maintenant,
            derniereLectureOk: maintenant,
            nbEvenements: lu.evenements.length,
            tronque: lu.tronque,
          })
          .returning({ id: agendasExternes.id });
        await remplacerEvenements(tx, cave.id, a.id, lu.evenements);
        await noter(tx, cave.id, a.id, "relie", { source: sourceDe(v.url), nbEvenements: lu.evenements.length });
        return { ok: true, id: a.id, nbEvenements: lu.evenements.length, tronque: lu.tronque } as const;
      },
      b,
    );
  } catch (e) {
    // Même adresse reliée entre-temps (contrainte d'unicité).
    if ((e as { code?: string; cause?: { code?: string } }).code === "23505" || (e as { cause?: { code?: string } }).cause?.code === "23505") return { ok: false, erreur: "doublon" };
    // L'erreur de la base porte les paramètres de la requête, dont l'adresse secrète : on ne la relance pas telle quelle.
    const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code ?? "inconnu";
    throw new Error(`Relier un agenda : erreur de la base (${code}).`);
  }
}

/** Les agendas reliés, leur état de lecture. Sans leur adresse. */
export function listerAgendas(caveId: string, b?: Base): Promise<AgendaEtat[]> {
  return avecCave(caveId, (tx) => lireAgendas(tx), b);
}

/** Comme `listerAgendas`, dans une transaction déjà ouverte (l'Agenda lit tout en une fois). */
export async function lireAgendas(tx: Transaction): Promise<AgendaEtat[]> {
  const lignes = await tx.select().from(agendasExternes).orderBy(asc(agendasExternes.creeLe), asc(agendasExternes.nom));
  return lignes.map((a) => ({
    id: a.id,
    nom: a.nom,
    source: sourceDe(a.url),
    hote: hoteAffiche(a.url),
    derniereTentative: a.derniereTentative,
    derniereLectureOk: a.derniereLectureOk,
    derniereErreur: a.derniereErreur,
    nbEvenements: a.nbEvenements,
    tronque: a.tronque,
  }));
}

/** Retirer un agenda : ses rendez-vous partent avec lui. `false` : cet agenda n'est pas à cette cave. */
export async function retirerAgenda(caveId: string, agendaId: string, b?: Base): Promise<boolean> {
  if (!estUuid(agendaId)) return false;
  return avecCave(
    caveId,
    async (tx) => {
      const [a] = await tx.delete(agendasExternes).where(eq(agendasExternes.id, agendaId)).returning({ id: agendasExternes.id, url: agendasExternes.url });
      if (!a) return false;
      await noter(tx, caveId, a.id, "retire", { source: sourceDe(a.url) });
      return true;
    },
    b,
  );
}

/** Ce qu'a donné la relecture d'un agenda : lu (avec son nombre de rendez-vous), en erreur, ou déjà en cours ailleurs. */
type IssueRelecture = { etat: "lu"; evenements: number } | { etat: "erreur" } | { etat: "en_cours" };

/**
 * Relire un agenda, si personne ne le lit déjà : le verrou se prend d'un coup (`UPDATE … WHERE verrou expiré`).
 * Un échec ne touche aucun rendez-vous : on garde les derniers connus et on note pourquoi.
 */
async function relireAgenda(cave: CavePourLire, agendaId: string, maintenant: Date, delaiMs: number, b?: Base): Promise<IssueRelecture> {
  const pris = await avecCave(
    cave.id,
    (tx) =>
      tx
        .update(agendasExternes)
        .set({ verrouJusqua: new Date(maintenant.getTime() + VERROU_SECONDES * 1000) })
        .where(and(eq(agendasExternes.id, agendaId), or(isNull(agendasExternes.verrouJusqua), lt(agendasExternes.verrouJusqua, maintenant))))
        .returning({ url: agendasExternes.url }),
    b,
  );
  if (!pris.length) return { etat: "en_cours" };

  const lu = await lire(pris[0].url, cave, maintenant, delaiMs);
  await avecCave(
    cave.id,
    async (tx) => {
      if (lu.ok) {
        await remplacerEvenements(tx, cave.id, agendaId, lu.evenements);
        await tx
          .update(agendasExternes)
          .set({ derniereTentative: maintenant, derniereLectureOk: maintenant, derniereErreur: null, nbEvenements: lu.evenements.length, tronque: lu.tronque, verrouJusqua: null })
          .where(eq(agendasExternes.id, agendaId));
      } else {
        await tx.update(agendasExternes).set({ derniereTentative: maintenant, derniereErreur: lu.erreur, verrouJusqua: null }).where(eq(agendasExternes.id, agendaId));
      }
    },
    b,
  );
  return lu.ok ? { etat: "lu", evenements: lu.evenements.length } : { etat: "erreur" };
}

/** Ce que dit « Synchroniser maintenant » : combien d'agendas, combien lus, combien en erreur, combien déjà en cours de lecture. */
export type BilanSynchro = { agendas: number; lus: number; enErreur: number; dejaEnCours: number; evenements: number };

/**
 * 4.4 — « Synchroniser maintenant » : relit tous les agendas reliés tout de suite, sans attendre les 5 minutes,
 * et rend un bilan que l'écran montre. Ne lève jamais : un agenda qui échoue garde ses derniers rendez-vous connus.
 */
export async function synchroniserAgendas(cave: CavePourLire, maintenant: Date, delaiMs: number, b?: Base): Promise<BilanSynchro> {
  const bilan: BilanSynchro = { agendas: 0, lus: 0, enErreur: 0, dejaEnCours: 0, evenements: 0 };
  try {
    const tous = await avecCave(cave.id, (tx) => tx.select({ id: agendasExternes.id }).from(agendasExternes), b);
    bilan.agendas = tous.length;
    const issues = await Promise.all(tous.map((a) => relireAgenda(cave, a.id, maintenant, delaiMs, b).catch((): IssueRelecture => ({ etat: "erreur" }))));
    for (const i of issues) {
      if (i.etat === "lu") [bilan.lus, bilan.evenements] = [bilan.lus + 1, bilan.evenements + i.evenements];
      else if (i.etat === "erreur") bilan.enErreur++;
      else bilan.dejaEnCours++;
    }
  } catch {
    // Jamais d'adresse ni de détail : le bilan dit ce qui a été fait.
    bilan.enErreur = Math.max(bilan.enErreur, bilan.agendas - bilan.lus - bilan.dejaEnCours);
  }
  return bilan;
}

/**
 * « Moins de 5 minutes » sans cron : relit les agendas de la cave dont la dernière tentative a 5 minutes ou plus.
 * À appeler AVANT la transaction qui calcule les créneaux (page du visiteur, création d'une réservation),
 * avec un délai court (`DELAI_PAGE_MS`, `DELAI_CREATION_MS`) ; dans le back-office, depuis `after()`.
 * Ne lève jamais : au pire, on continue avec les derniers rendez-vous connus.
 */
export async function actualiserAgendas(cave: CavePourLire, maintenant: Date, delaiMs: number, b?: Base): Promise<void> {
  try {
    const seuil = new Date(maintenant.getTime() - PEREMPTION_MINUTES * MINUTE);
    const perimes = await avecCave(
      cave.id,
      (tx) => tx.select({ id: agendasExternes.id }).from(agendasExternes).where(or(isNull(agendasExternes.derniereTentative), lte(agendasExternes.derniereTentative, seuil))),
      b,
    );
    if (!perimes.length) return;
    await Promise.all(perimes.map((a) => relireAgenda(cave, a.id, maintenant, delaiMs, b).catch(() => undefined)));
  } catch {
    // Jamais d'adresse ni de détail dans un journal : on continue avec les derniers rendez-vous connus.
  }
}

/* ---------- Le flux de sortie ---------- */

/** Le secret de l'adresse du flux iCal des réservations de la cave. Créé au premier appel s'il manque. */
export async function jetonFlux(caveId: string, b?: Base): Promise<string> {
  return avecCave(
    caveId,
    async (tx) => {
      const lire = () => tx.select({ jeton: fluxJetons.jeton }).from(fluxJetons);
      let [f] = await lire();
      if (!f) {
        // Deux appels en même temps : un seul écrit, les deux relisent la même ligne.
        await tx.insert(fluxJetons).values({ caveId }).onConflictDoNothing();
        [f] = await lire();
      }
      return f.jeton;
    },
    b,
  );
}

/** Une nouvelle adresse de flux : l'ancienne cesse de marcher, partout où elle avait été ajoutée. */
export async function regenererJetonFlux(caveId: string, b?: Base): Promise<string> {
  return avecCave(
    caveId,
    async (tx) => {
      const [f] = await tx
        .insert(fluxJetons)
        .values({ caveId })
        .onConflictDoUpdate({ target: fluxJetons.caveId, set: { jeton: sql`excluded.jeton`, creeLe: new Date() } })
        .returning({ jeton: fluxJetons.jeton });
      await noter(tx, caveId, caveId, "flux_regenere");
      return f.jeton;
    },
    b,
  );
}

/** Le flux remonte de 30 jours : un agenda qui s'abonne voit aussi la semaine qui vient de passer. */
const JOURS_EN_ARRIERE = 30;

/** Comparaison en temps constant ; des longueurs différentes ne se devinent pas au temps de réponse. */
function memeJeton(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  if (x.length !== y.length) {
    timingSafeEqual(x, x);
    return false;
  }
  return timingSafeEqual(x, y);
}

/**
 * E2.6 — Le fichier iCal des réservations d'une cave, ou `null` (slug inconnu ou mauvais jeton : même réponse).
 * Une transaction, trois requêtes : la cave par son adresse, son jeton une fois la cave déclarée, puis ses réservations.
 */
export async function fluxReservations(slug: string, jeton: string, maintenant: Date, b?: Base): Promise<string | null> {
  return sansCave(async (tx) => {
    const [cave] = await tx
      .select({ id: caves.id, nom: caves.nom, adresse: caves.adresse, dureeDefaut: caves.offreDureeMinutesDefaut })
      .from(caves)
      .where(eq(caves.slug, slug));
    if (!cave) return null;

    await tx.execute(sql`select set_config('app.cave_id', ${cave.id}, true)`);
    const [secret] = await tx.select({ jeton: fluxJetons.jeton }).from(fluxJetons);
    if (!secret || !memeJeton(jeton, secret.jeton)) return null;

    const depuis = ajouterJours(dateLocale(maintenant), -JOURS_EN_ARRIERE);
    const lignes = await tx
      .select({
        id: reservations.id,
        numero: reservations.numero,
        date: reservations.date,
        heure: reservations.heure,
        statut: reservations.statut,
        personnes: sql<number>`(${reservations.adultes} + ${reservations.enfants})::int`,
        nom: visiteurs.nom,
        type: offres.type,
        duree: offres.dureeMinutes,
        lieu: offres.lieu,
        titre: offreTextes.titre,
      })
      .from(reservations)
      .innerJoin(visiteurs, eq(visiteurs.id, reservations.visiteurId))
      .innerJoin(offres, eq(offres.id, reservations.offreId))
      .leftJoin(offreTextes, and(eq(offreTextes.offreId, reservations.offreId), eq(offreTextes.langue, "fr")))
      .where(
        and(
          gte(reservations.date, depuis),
          notInArray(reservations.statut, [...STATUTS_ANNULES]),
          // Une réservation en cours de paiement dont le délai est passé libère ses places : elle n'a pas lieu.
          sql`not (${reservations.statut} = 'a_payer' and ${reservations.tenueJusquAu} < ${maintenant})`,
        ),
      )
      .orderBy(asc(reservations.date), asc(reservations.heure), asc(reservations.numero));

    const evenements = lignes.flatMap((r) => {
      const debut = instantDepuis(r.date, r.heure);
      if (!debut) return [];
      return [
        {
          uid: uidReservation(r.id),
          debut,
          dureeMinutes: r.duree ?? cave.dureeDefaut,
          titre: titreFlux({ offre: r.titre || TYPE_OFFRE_PAR_LANGUE.fr[r.type], nom: r.nom, personnes: r.personnes, aConfirmer: r.statut === "demandee" }),
          lieu: r.lieu || cave.adresse,
          description: `N° ${r.numero}`,
        },
      ];
    });
    return fluxAgenda({ nom: cave.nom, evenements, maintenant });
  }, b);
}
