/**
 * E5 — Le visiteur réserve seul, sur le site de la cave ou sur la page hébergée (`/r/<slug>`).
 * Même compteur de places que la saisie de la cave (règle « une seule vérité pour les places ») :
 * l'offre est verrouillée, le créneau revérifié au moment de valider. Rien ne part ici : les messages
 * sont préparés (mode essai, D-064) et `src/db/notifications.ts` les envoie.
 */
import { createHmac, randomUUID } from "node:crypto";
import { paiements } from "./schema";
import { enLigneDisponible, prestatairePour, referenceSimulee } from "@/connecteurs/paiement/prestataire";
import { montantEnLigne, REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { and, count, eq, gte, inArray, lt, or } from "drizzle-orm";
import { verrouiller } from "./limites";
import { avecCave, estUuid, type Base, type Transaction } from "./client";
import { contexteDe, lireDisponibilites } from "./calendrier";
import { actualiserAgendas } from "./agendas";
import { DELAI_CREATION_MS, DELAI_PAGE_MS } from "@/domaine/agendas/choix";
import { alerterCave } from "./notifications";
import { liberer } from "./paiements";
import { demandeEnLigneVerrouillee, lierDemandeEnLigne } from "./demandes";
import { chargerOffres, type Cave, type OffreEnBase } from "./offres";
import { quantiteOption } from "@/domaine/offres/quantite-option";
import { creneauVise, noter, offreVerrouillee, optionsChoisies, prevenir, SaisieReservationRefusee } from "./reservations";
import { accordsNouvelles, caves, journal, offreOptions, type offres, reservations, tentativesEnLigne, visiteurs } from "./schema";
import { verifierPhoto, type Stockage } from "@/domaine/offres/photos";
import { fermetureDu, creneauxDuJour, type OffreCalendrier } from "@/domaine/calendrier/regles";
import { ajouterJours, ajouterMois, dateLocale, debutDuMois, estDateLocale, estHeureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { couleurValide, creneauVisible, empreinte, issueEnLigne, refusCreneau, verifierFormulaire, type IssueEnLigne } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import type { AssistantIa } from "@/domaine/visibilite-ia/regles";
import { emailValide, normaliserEmail } from "@/domaine/connexion/regles";
import { LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { lieuDans, nomsOptionsDans, texteDans, textesEnFrancais } from "@/domaine/offres/regles";
import { montantReservation, normaliserContact, PERSONNES_MAX, type OptionReservee } from "@/domaine/reservations/regles";

const HEURE_MS = 3_600_000;

/** Une offre telle que le visiteur la voit, dans sa langue. */
export type OffreModule = {
  id: string;
  titre: string;
  description: string;
  type: OffreEnBase["type"];
  modePrix: OffreEnBase["modePrix"];
  prixCentimes: number | null;
  prixEnfantCentimes: number | null;
  dureeMinutes: number | null;
  personnesMin: number;
  personnesMax: number;
  confirmation: OffreEnBase["confirmation"];
  surDemande: boolean;
  annulationGratuiteHeures: number;
  delaiMinHeures: number;
  /** E8.1 — Comment le visiteur paie. */
  modePaiement: OffreEnBase["modePaiement"];
  acomptePourcent: number | null;
  lieu: string;
  lieuEnFrancais: boolean;
  /** Accès, parking (E1.6), en français seulement. */
  infosPratiques: string;
  photo: string | null;
  options: { id: string; nom: string; prixCentimes: number; enFrancais: boolean }[];
  /** Le premier jour où le visiteur peut réserver (vide : sur demande). */
  premierJour: string | null;
  /** L'offre n'est pas encore traduite dans la langue du visiteur : il la lit en français. */
  enFrancais: boolean;
};

/** Visible en ligne dans cette langue : publiée, la langue publiée, un titre relu (E1.7). */
function texteDansLaLangue(o: OffreEnBase, langue: Langue) {
  if (o.statut !== "publiee" || o.archiveeLe || !o.languesPubliees.includes(langue)) return null;
  const t = texteDans(o, langue);
  if (!t || !t.titre.trim() || (t.etat !== "relu" && langue !== LANGUE_DE_SAISIE)) return null;
  return t;
}

/**
 * Ce que le visiteur lit d'une offre : sa langue si elle est prête, sinon le français de la cave, signalé
 * (« en français »). Une offre pas encore traduite ne disparaît pas pour un touriste (campagne E5, D-073).
 */
function texteVisible(o: OffreEnBase, langue: Langue): { t: NonNullable<ReturnType<typeof texteDans>>; enFrancais: boolean } | null {
  const t = texteDansLaLangue(o, langue);
  if (t) return { t, enFrancais: false };
  const fr = langue === LANGUE_DE_SAISIE ? null : texteDansLaLangue(o, LANGUE_DE_SAISIE);
  return fr ? { t: fr, enFrancais: true } : null;
}

const enCalendrier = (o: OffreEnBase): OffreCalendrier => ({ ...o, id: o.id });

function modeVisiteur(cave: Cave, mode: OffreModule["modePaiement"]) {
  return (mode === "acompte" || mode === "complet") && !enLigneDisponible(cave) ? "sur_place" : mode;
}

function versModule(o: OffreEnBase, langue: Langue, cave: Cave, premierJour: string | null): OffreModule {
  const { t, enFrancais } = texteVisible(o, langue)!;
  const noms = nomsOptionsDans(o, langue);
  const repli = textesEnFrancais(texteDans(o, langue), langue, noms.length, o.lieu, cave.adresse);
  return {
    id: o.id,
    titre: t.titre.trim(),
    description: t.description.trim(),
    enFrancais,
    type: o.type,
    modePrix: o.modePrix,
    prixCentimes: o.prixCentimes,
    prixEnfantCentimes: o.prixEnfantCentimes,
    dureeMinutes: o.dureeMinutes,
    personnesMin: o.personnesMin,
    personnesMax: o.personnesMax,
    confirmation: o.confirmation,
    surDemande: o.modeDisponibilite === "sur_demande",
    annulationGratuiteHeures: o.annulationGratuiteHeures,
    modePaiement: modeVisiteur(cave, o.modePaiement),
    acomptePourcent: o.acomptePourcent,
    delaiMinHeures: o.delaiMinHeures,
    lieu: lieuDans(o, langue, cave.adresse),
    lieuEnFrancais: repli.lieu,
    infosPratiques: o.infosPratiques.trim(),
    photo: o.photos[0]?.url ?? null,
    // Retour des testeurs (D-091) : le nom de l'option dans la langue du visiteur, relu par la cave ; sinon en français.
    options: o.options.flatMap((x, i) => (x.id ? [{ id: x.id, nom: noms[i], enFrancais: repli.options[i], prixCentimes: x.prixCentimes }] : [])),
    premierJour,
  };
}

export type JourModule = { date: string; creneaux: { heure: string; restantes: number }[] };

/**
 * Tout ce que le module affiche, en une transaction (règle de performance D-057) :
 * les offres visibles dans la langue et, pour l'offre choisie, les créneaux du mois demandé.
 */
export async function lireModule(
  cave: Cave,
  langue: Langue,
  maintenant: Date,
  choix: { offreId?: string; mois?: string } = {},
  b?: Base,
): Promise<{ offres: OffreModule[]; offre: OffreModule | null; mois: string | null; jours: JourModule[]; fermeeJusquAu?: string; premierMois: string; aujourdhui: string; dernierJour: string }> {
  const aujourdhui = dateLocale(maintenant);
  const dernierJour = ajouterJours(aujourdhui, cave.horizonJours);
  // E2.6 — Les agendas reliés périmés sont relus avant, hors transaction (2,5 s au plus ; sinon, les derniers rendez-vous connus).
  await actualiserAgendas(cave, maintenant, DELAI_PAGE_MS, b);
  return avecCave(
    cave.id,
    async (tx) => {
      const toutes = await chargerOffres(tx);
      const visibles = toutes.filter((o) => texteVisible(o, langue));
      const dispo = await lireDisponibilites(tx, undefined, dernierJour);
      const calc = toutes.map(enCalendrier);
      const ctx = contexteDe(cave, maintenant);
      const ouverts = (o: OffreEnBase, date: string) =>
        creneauxDuJour(enCalendrier(o), date, calc, dispo, ctx).filter((c) => creneauVisible(c) && c.etat === "ouvert" && c.restantes >= Math.max(1, o.personnesMin));
      /** Le premier jour réservable : on s'arrête au premier trouvé (le plus souvent dans la semaine). */
      const premier = (o: OffreEnBase): string | null => {
        for (let d = aujourdhui; d <= dernierJour; d = ajouterJours(d, 1)) if (ouverts(o, d).length) return d;
        return null;
      };
      const liste: OffreModule[] = [];
      for (const o of visibles) {
        const surDemande = o.modeDisponibilite === "sur_demande";
        const p = surDemande ? null : premier(o);
        if (surDemande || p) liste.push(versModule(o, langue, cave, p));
      }
      // Les offres traduites d'abord ; celles en français ensuite (tri stable, l'ordre de la cave est gardé).
      liste.sort((a, b) => Number(a.enFrancais) - Number(b.enFrancais));
      const offre = liste.find((o) => o.id === choix.offreId) ?? null;
      let mois: string | null = null;
      const jours: JourModule[] = [];
      if (offre && !offre.surDemande) {
        const voulu = choix.mois && estDateLocale(`${choix.mois}-01`) ? `${choix.mois}-01` : debutDuMois(offre.premierJour ?? aujourdhui);
        mois = voulu < debutDuMois(aujourdhui) ? debutDuMois(aujourdhui) : voulu > debutDuMois(dernierJour) ? debutDuMois(dernierJour) : voulu;
        const o = visibles.find((x) => x.id === offre.id)!;
        const fin = ajouterMois(mois, 1);
        for (let d = mois; d < fin; d = ajouterJours(d, 1)) {
          if (d < aujourdhui || d > dernierJour) continue;
          const cs = creneauxDuJour(enCalendrier(o), d, calc, dispo, ctx).filter(creneauVisible);
          if (cs.length) jours.push({ date: d, creneaux: cs.map((c) => ({ heure: c.heure, restantes: c.etat === "ouvert" ? c.restantes : 0 })) });
        }
      }
      return { offres: liste, offre, mois, jours, fermeeJusquAu: fermetureDu(aujourdhui, dispo.fermetures)?.au, premierMois: debutDuMois(aujourdhui), aujourdhui, dernierJour };
    },
    b,
  );
}

/** TWINT (Stripe) — Les offres que montre la page des conditions : publiées et visibles dans la langue, sans calcul de créneaux. */
export function offresDesConditions(cave: Cave, langue: Langue, b?: Base): Promise<{ titre: string; annulationGratuiteHeures: number; modePaiement: OffreModule["modePaiement"] }[]> {
  return avecCave(
    cave.id,
    async (tx) =>
      (await chargerOffres(tx)).flatMap((o) => {
        const v = texteVisible(o, langue);
        return v ? [{ titre: v.t.titre.trim(), annulationGratuiteHeures: o.annulationGratuiteHeures, modePaiement: modeVisiteur(cave, o.modePaiement) }] : [];
      }),
    b,
  );
}

/* ---------- Réserver ---------- */

export type DemandeEnLigne = {
  cleSoumission: string;
  formulaire?: string;
  offreId: string;
  date: string;
  heure: string;
  adultes: number;
  enfants: number;
  options: { optionId: string; quantite: number }[];
  nom: string;
  email: string;
  telephone: string;
  remarques: string;
  accord: boolean;
  langue: Langue;
  /** Le total montré sur la page des coordonnées (`null` : sur devis). */
  montantAffiche?: number | null;
  /** Le jeton signé de la page des coordonnées (E5.8). */
  jetonFormulaire: string;
  /** Le champ piège : un humain ne le voit pas, un robot le remplit. */
  piege: string;
  /** H-34 — L'assistant IA qui a envoyé le visiteur, noté au journal de la réservation. */
  origine?: AssistantIa | null;
};

export type ContexteEnLigne = { maintenant: Date; adresseIp: string; cle: string };

export type ResultatEnLigne =
  | { ok: true; jeton: string | null; issue: IssueEnLigne["type"] }
  | { ok: false; refus: keyof (typeof TEXTES_MODULE)["fr"]["refus"] };

/** Les options demandées, bornées (comme le stepper de la maquette, au plus le nombre de personnes). */
function optionsBornees(d: DemandeEnLigne) {
  const n = d.adultes + d.enfants;
  return d.options.map((o) => ({ optionId: o.optionId, quantite: quantiteOption(o.quantite, n) }));
}

/** La fiche d'un visiteur connu ne reflète pas forcément ce qu'il a saisi. */
export function empreinteSoumission(caveId: string, d: DemandeEnLigne, cle: string): string {
  const options = optionsBornees(d).filter(o => o.quantite > 0)
    .map(o => [o.optionId.toLowerCase(), o.quantite] as const).sort(([a], [b]) => a.localeCompare(b));
  return createHmac("sha256", cle).update(JSON.stringify([
    "soumission", caveId, (d.formulaire ?? d.cleSoumission).toLowerCase(),
    d.nom.trim(), d.email.trim().toLowerCase(), d.telephone.trim(), d.offreId.toLowerCase(),
    d.date, d.heure, d.adultes, d.enfants, options, d.langue, d.remarques.trim(), d.accord,
  ])).digest("hex");
}

/** E5.3 à E5.8 — Le visiteur valide. Tout est revérifié ici, rien n'est cru de ce que la page a montré. */
export async function reserverEnLigne(cave: Cave, d: DemandeEnLigne, ctx: ContexteEnLigne, b?: Base): Promise<ResultatEnLigne> {
  if (cave.validation !== "validee") return { ok: false, refus: "indisponible" };
  // Un robot a rempli le champ piège : on lui répond comme à tout le monde, sans rien écrire.
  if (d.piege.trim()) return { ok: true, jeton: null, issue: "confirmee" };
  const verdict = verifierFormulaire(d.jetonFormulaire, ctx.maintenant, ctx.cle, { delaiMinSecondes: cave.moduleDelaiMinSecondes, delaiMaxMinutes: cave.moduleDelaiMaxMinutes });
  if (verdict === "faux" || verdict === "trop_vite") return { ok: false, refus: "robot" };
  if (verdict === "expire") return { ok: false, refus: "expire" };
  if (!d.nom.trim()) return { ok: false, refus: "nom" };
  if (!emailValide(d.email)) return { ok: false, refus: "email" };
  if (!estDateLocale(d.date) || !estHeureLocale(d.heure) || !instantDepuis(d.date, d.heure)) return { ok: false, refus: "date" };
  if (!Number.isInteger(d.adultes) || !Number.isInteger(d.enfants) || d.adultes < 1 || d.enfants < 0 || d.adultes + d.enfants > PERSONNES_MAX) return { ok: false, refus: "personnes" };

  if (!estUuid(d.cleSoumission) || (d.formulaire !== undefined && !estUuid(d.formulaire))) return { ok: false, refus: "robot" };
  const signature = empreinteSoumission(cave.id, d, ctx.cle);

  const cleVisiteur = `email:${empreinte(cave.id, d.email, ctx.cle)}`;
  const cleAdresse = `ip:${empreinte(cave.id, ctx.adresseIp || "inconnue", ctx.cle)}`;
  const depuis = new Date(ctx.maintenant.getTime() - cave.moduleFenetreMinutes * 60_000);
  async function plafondAtteint(tx: Transaction) {
    const lignes = await tx.select({ cle: tentativesEnLigne.cle, n: count() }).from(tentativesEnLigne)
      .where(and(inArray(tentativesEnLigne.cle, [cleVisiteur, cleAdresse]), gte(tentativesEnLigne.le, depuis)))
      .groupBy(tentativesEnLigne.cle);
    const compte = (cle: string) => lignes.find((l) => l.cle === cle)?.n ?? 0;
    return compte(cleVisiteur) >= cave.moduleMaxParVisiteur || compte(cleAdresse) >= cave.moduleMaxParAdresse;
  }

  // Préfiltre sans verrou : aucun appel externe au plafond. Un double envoi doit encore retrouver son résultat.
  const bloque = await avecCave(cave.id, plafondAtteint, b);
  if (!bloque) await actualiserAgendas(cave, ctx.maintenant, DELAI_CREATION_MS, b);
  return avecCave(cave.id, async (tx): Promise<ResultatEnLigne> => {
    await verrouiller(tx, "soumission", cave.id + ":" + (d.formulaire ?? d.cleSoumission).toLowerCase());
    const anciennes = await tx.select({
      signature: reservations.empreinteSoumission, issue: reservations.issueSoumission,
      id: reservations.id, jeton: reservations.jeton, statut: reservations.statut, cle: reservations.cleSoumission, tenueJusquAu: reservations.tenueJusquAu,
    }).from(reservations).where(and(eq(reservations.caveId, cave.id), or(
      eq(reservations.empreinteSoumission, signature), eq(reservations.cleSoumission, d.cleSoumission),
    )));
    // Une clé de saisie privée ne peut jamais servir dans le module public.
    if (anciennes.some(r => !r.issue)) return { ok: false, refus: "robot" };
    const precedente = anciennes.find(r => r.signature === signature && ["demandee", "confirmee", "a_payer"].includes(r.statut));
    // Délai de paiement dépassé : la place n'est plus tenue. Le même formulaire la redemande, si le créneau en a encore.
    const expiree = precedente?.statut === "a_payer" && !!precedente.tenueJusquAu && precedente.tenueJusquAu < ctx.maintenant;
    if (precedente?.issue && !expiree) {
      return { ok: true, issue: precedente.issue, jeton: precedente.jeton };
    }

    if (bloque) return { ok: false, refus: "limite" };
    // D-126 : soumission, e-mail, IP, demande éventuelle, offre, cave. Recompter sous verrou.
    await verrouiller(tx, "module-email", cleVisiteur);
    await verrouiller(tx, "module-ip", cleAdresse);
    if (await plafondAtteint(tx)) return { ok: false, refus: "limite" };
    let resultat: ResultatEnLigne;
    try {
      const clePrise = anciennes.some(r => r.cle === d.cleSoumission.toLowerCase());
      resultat = (precedente && await reprendrePaiement(tx, cave, d, precedente.id, ctx.maintenant)) || await ecrire(tx, cave, { ...d, cleSoumission: clePrise ? randomUUID() : d.cleSoumission }, ctx.maintenant, signature);
    } catch (e) {
      if (!(e instanceof SaisieReservationRefusee)) throw e;
      resultat = { ok: false, refus: "indisponible" };
    }
    // La clé étrangère prend KEY SHARE sur la cave. Avant l’offre, deux visiteurs
    // pourraient chacun empêcher l’autre de verrouiller la cave. Un refus compte aussi.
    await tx.delete(tentativesEnLigne).where(lt(tentativesEnLigne.le, depuis));
    await tx.insert(tentativesEnLigne).values([cleVisiteur, cleAdresse].map((cle) => ({ caveId: cave.id, cle, le: ctx.maintenant })));
    return resultat;
  }, b).catch((erreur: unknown): ResultatEnLigne => {
    // Deux formulaires distincts ont des verrous différents. Si la même clé
    // arrive sur les deux, laisser Postgres annuler toute la seconde écriture.
    const e = erreur as { cause?: unknown } | null;
    const pg = (e?.cause ?? erreur) as { code?: string; constraint?: string } | null;
    if (pg?.code === "23505" && pg.constraint === "reservations_soumission_idx") return { ok: false, refus: "robot" };
    throw erreur;
  });
}

/**
 * E8 — Le délai de paiement est passé et le visiteur renvoie le même formulaire : la même réservation tient à nouveau ses places.
 * La même, pas une seconde : sa page Stripe peut être encore ouverte, et deux réservations se paieraient deux fois.
 * `null` : elle n'est plus à payer (annulée, ou libérée par la tâche du soir) ou la cave a déplacé sa date ; on réserve comme la première fois.
 */
async function reprendrePaiement(tx: Transaction, cave: Cave, d: DemandeEnLigne, id: string, maintenant: Date): Promise<ResultatEnLigne | null> {
  // Réservation, puis offre et cave : le même ordre que l'annulation et la confirmation du paiement.
  const [r] = await tx.select().from(reservations).where(eq(reservations.id, id)).for("update");
  // Payée pendant qu'on attendait le verrou.
  if (r?.statut === "confirmee") return { ok: true, jeton: r.jeton, issue: "paiement" };
  if (r?.statut !== "a_payer" || r.date !== d.date || r.heure !== d.heure) return null;
  const o = await offreVerrouillee(tx, r.offreId);
  // La cave a changé un prix, une option ou le mode de paiement : l'ancienne tombe (payée malgré tout, elle est remboursée),
  // et le visiteur revoit le prix du jour et ses options avant de s'engager.
  const [p] = await tx.select().from(paiements).where(and(eq(paiements.reservationId, id), eq(paiements.sens, "encaissement"), eq(paiements.etat, "en_attente")));
  if (!p || !(await memesConditions(tx, cave, o, r, p))) {
    await liberer(tx, cave.id, id, maintenant);
    return { ok: false, refus: "conditions" };
  }
  const c = await creneauVise(tx, cave, o, r.date, r.heure, maintenant, r.id);
  const refus = refusCreneau(c, r.adultes + r.enfants, o, ajouterJours(dateLocale(maintenant), cave.horizonJours));
  if (refus) return { ok: false, refus };
  await tx.update(reservations).set({ tenueJusquAu: finDeTenue(maintenant), modifieeLe: maintenant }).where(eq(reservations.id, id));
  // Une page Stripe peut se rouvrir à partir de maintenant : la fermeture d'une cave compte le délai depuis cette date (D-164).
  await tx.update(paiements).set({ creeLe: maintenant }).where(eq(paiements.id, p.id));
  return { ok: true, jeton: r.jeton, issue: "paiement" };
}

/** Les places sont tenues 15 minutes pendant le paiement. */
const finDeTenue = (maintenant: Date) => new Date(maintenant.getTime() + REGLES_PAIEMENT.tenueMinutes * 60_000);

/** Aux conditions actuelles de l'offre, la même réservation coûterait-elle autant, en ligne comme au total ? */
async function memesConditions(tx: Transaction, cave: Cave, o: typeof offres.$inferSelect, r: typeof reservations.$inferSelect, p: typeof paiements.$inferSelect) {
  const prises = r.options as OptionReservee[];
  // Par nom et prix : la réservation garde ce qui a été vendu, pas l'identifiant de l'option.
  const actuelles = prises.length ? await tx.select().from(offreOptions).where(eq(offreOptions.offreId, o.id)) : [];
  const montant = montantReservation(o, r.adultes, r.enfants, prises);
  return prises.every((x) => actuelles.some((a) => a.nom === x.nom && a.prixCentimes === x.prixCentimes))
    && montant === r.montantCentimes
    && montantEnLigne(issueEnLigne(o).type, enLigneDisponible(cave), o, montant) === p.montantCentimes
    && prestatairePour(cave).nom === p.fournisseur;
}

async function ecrire(tx: Transaction, cave: Cave, d: DemandeEnLigne, maintenant: Date, signature: string): Promise<ResultatEnLigne> {
  const email = normaliserEmail(d.email);
  const demandeId = await demandeEnLigneVerrouillee(tx, email, d.offreId);
  const o = await offreVerrouillee(tx, d.offreId);
  const [complete] = await chargerOffres(tx, o.id);
  if (!complete || !texteVisible(complete, d.langue)) return { ok: false, refus: "indisponible" };
  // Sans tarif enfant, le module ne demande pas d'enfants (maquette) : chacun compte comme un adulte.
  const adultes = o.prixEnfantCentimes === null ? d.adultes + d.enfants : d.adultes;
  const enfants = o.prixEnfantCentimes === null ? 0 : d.enfants;
  const n = adultes + enfants;
  const dernierJour = ajouterJours(dateLocale(maintenant), cave.horizonJours);
  const c = await creneauVise(tx, cave, o, d.date, d.heure, maintenant);
  const refus = refusCreneau(c, n, o, dernierJour);
  if (refus) return { ok: false, refus };
  // Une option demandée n'existe plus : la cave a changé son offre. Jamais de réservation amputée en silence.
  const voulues = optionsBornees(d).filter((x) => x.quantite > 0);
  const options: OptionReservee[] = await optionsChoisies(tx, o.id, voulues);
  if (options.length < voulues.length) return { ok: false, refus: "conditions" };
  const montant = montantReservation(o, adultes, enfants, options);
  // Le prix a changé depuis l'affichage : le visiteur le revoit avant de s'engager.
  if (d.montantAffiche !== undefined && d.montantAffiche !== montant) return { ok: false, refus: "conditions" };

  const issue = issueEnLigne(o);
  const langue = d.langue;
  const { telephone } = normaliserContact(d.telephone);
  // Visiteur retrouvé par son e-mail, jamais par le nom ; un inconnu ne modifie jamais une fiche existante.
  const [connu] = await tx.select().from(visiteurs).where(eq(visiteurs.email, email)).limit(1);
  let visiteurId = connu?.id;
  if (!connu) {
    const [v] = await tx.insert(visiteurs).values({ caveId: cave.id, nom: d.nom.trim(), email, telephone, langue }).returning({ id: visiteurs.id });
    visiteurId = v.id;
    await noter(tx, cave.id, "visiteur", v.id, "cree", { canal: "site" }, "visiteur");
  }
  // E8 — Paiement en ligne demandé : la réservation attend le paiement, places tenues 15 minutes, rien n'est encore annoncé.
  // Sans prestataire prêt (réel, cave sans Stripe), l'offre se paie sur place : jamais de refus faute de Stripe.
  const aPayer = montantEnLigne(issue.type, enLigneDisponible(cave), o, montant);
  const statut = aPayer > 0 ? ("a_payer" as const) : issue.statut;
  const [r] = await tx
    .insert(reservations)
    .values({
      caveId: cave.id,
      offreId: o.id,
      annulationGratuiteHeures: o.annulationGratuiteHeures,
      cleSoumission: d.cleSoumission,
      empreinteSoumission: signature,
      issueSoumission: statut === "a_payer" ? "paiement" : issue.type,
      visiteurId: visiteurId!,
      date: d.date,
      heure: d.heure,
      adultes,
      enfants,
      // Règle transverse : la langue du visiteur est mémorisée à sa première réservation.
      langue: connu?.langue ?? langue,
      canal: "site",
      statut,
      devis: issue.devis,
      remarques: d.remarques.trim().slice(0, 1000),
      options,
      montantCentimes: montant,
      tenueJusquAu:
        statut === "a_payer" ? finDeTenue(maintenant) : issue.statut === "demandee" ? new Date(maintenant.getTime() + cave.demandeDelaiHeures * HEURE_MS) : null,
    })
    .returning();
  // E6.6 — La demande est inscrite dès que ses places sont réservées, même avant paiement.
  if (demandeId) await lierDemandeEnLigne(tx, cave.id, demandeId, r.id);
  if (statut === "a_payer") {
    // La page de paiement Stripe se crée quand le visiteur touche « Payer », hors transaction (D-057, D-083).
    const prestataire = prestatairePour(cave);
    const reference = prestataire.nom === "simulation" ? referenceSimulee("sim") : "";
    await tx.insert(paiements).values({ caveId: cave.id, reservationId: r.id, sens: "encaissement", etat: "en_attente", montantCentimes: aPayer, fournisseur: prestataire.nom, reference });
    await noter(tx, cave.id, "reservation", r.id, "paiement_demande", { canal: "site", montantCentimes: aPayer, ...(d.origine ? { origine: d.origine } : {}) }, "visiteur");
    if (d.accord) await tx.insert(accordsNouvelles).values({ caveId: cave.id, visiteurId: visiteurId!, reservationId: r.id, canal: "site", texte: TEXTES_MODULE[langue].accord, langue });
    return { ok: true, jeton: r.jeton, issue: "paiement" };
  }
  await noter(tx, cave.id, "reservation", r.id, issue.type === "confirmee" ? "creee" : issue.type === "devis" ? "demande_creee" : "demande_recue", { canal: "site", ...(d.origine ? { origine: d.origine } : {}) }, "visiteur");
  await prevenir(tx, cave.id, r, issue.type === "confirmee" ? "confirmation" : "demande_recue");
  await alerterCave(tx, cave.id, r.id, "nouvelle", issue.type === "confirmee" ? {} : { demande: true });
  // E5.7 — L'accord est séparé de la réservation, daté, et ne se retire pas en décochant une autre fois.
  if (d.accord) await tx.insert(accordsNouvelles).values({ caveId: cave.id, visiteurId: visiteurId!, reservationId: r.id, canal: "site", texte: TEXTES_MODULE[langue].accord, langue });
  return { ok: true, jeton: r.jeton, issue: issue.type };
}

// La clé des empreintes et la lecture de l'adresse IP vivent dans le domaine (D-099 : la connexion s'en sert aussi).
export { adresseIp, cleFormulaire } from "@/domaine/module/regles";

/* ---------- Réglages du module (E5.5) ---------- */

export class ReglageModuleRefuse extends Error {}

/** E5.5 — La couleur principale de la cave. */
export function enregistrerCouleur(caveId: string, couleur: string, b?: Base): Promise<void> {
  if (!couleurValide(couleur)) return Promise.reject(new ReglageModuleRefuse("Choisis une couleur, par exemple #8a1c2c."));
  return avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ couleur: couleur.trim().toLowerCase() }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "couleur", details: { couleur } });
    },
    b,
  );
}

/** E5.5 — Le logo : déposé hors transaction comme les photos (E1.6) ; l'ancien fichier est supprimé. */
export async function changerLogo(caveId: string, fichier: Blob | null, stockage: Stockage, b?: Base): Promise<void> {
  if (fichier) {
    const refus = verifierPhoto({ type: fichier.type, taille: fichier.size }, 0);
    if (refus) throw new ReglageModuleRefuse(refus.replace("photo", "image"));
  }
  const url = fichier ? await stockage.deposer(`caves/${caveId}/logo`, fichier, fichier.type) : null;
  const ancien = await avecCave(
    caveId,
    async (tx) => {
      const [c] = await tx.select({ logoUrl: caves.logoUrl }).from(caves).where(eq(caves.id, caveId)).for("update");
      await tx.update(caves).set({ logoUrl: url }).where(eq(caves.id, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: url ? "logo_change" : "logo_retire" });
      return c?.logoUrl ?? null;
    },
    b,
  ).catch(async (e) => {
    if (url) await stockage.supprimer(url).catch(() => undefined);
    throw e;
  });
  if (ancien) await stockage.supprimer(ancien).catch(() => undefined);
}
