/**
 * Règles des réservations (E3), sans base ni écran.
 * Plan : docs/produit/plans/e3-reservations.md.
 */
import { LIBELLES_MOYEN, type MoyenPaiement } from "@/domaine/paiement/choix";
import type { Creneau, EtatCreneau } from "@/domaine/calendrier/regles";
import { LANGUES, PRIX_MAX_CENTIMES, type ModePrix } from "@/domaine/offres/choix";
import type { ModeDisponibilite } from "@/domaine/calendrier/choix";
import { emailValide, normaliserEmail } from "@/domaine/connexion/email";
import { formaterChf } from "@/domaine/offres/format";
import { CANAUX, LIBELLES_STATUT, type Canal, type EtatDevis, type StatutReservation } from "./choix";
import { majuscule } from "@/domaine/calendrier/format";

export * from "./choix";

/** Une option déjà vendue garde son prix, même retirée du catalogue. */
export function optionsEdition(catalogue: {id: string; nom: string; prixCentimes: number}[], reservees: OptionReservee[]) {
  const choix = catalogue.map(o => ({id:o.id, nom:o.nom, prixCentimes:o.prixCentimes, quantite:0}));
  reservees.forEach((o, i) => {
    const actuelle = choix.find(x => x.nom === o.nom && !x.quantite);
    if (actuelle) Object.assign(actuelle, o);
    else choix.push({...o, id: "reservee-" + i});
  });
  return choix;
}

export type OptionReservee = { nom: string; prixCentimes: number; quantite: number };

export const MESSAGES_RESERVATION = {
  surDevis: "L’offre est maintenant sur devis. Pour garder le prix convenu, laisser le groupe et les options inchangés.",
  perimee: "Cette réservation a changé entre-temps, recharge-la.",
  nom: "Indique au moins le nom du visiteur.",
  emailIncomplet: "Cette adresse e-mail n'est pas complète (exemple : nom@domaine.ch).",
  deuxEmails: "Indique un seul e-mail.",
  telephoneIncomplet: "Le téléphone semble incomplet.",
  telephoneCave: "Écris un seul numéro complet, par exemple 027 555 01 20.",
  adultes: "Il faut au moins un adulte.",
  enfants: "Le nombre d'enfants ne peut pas être négatif.",
  trop: "Plus de 999 personnes : vérifie le nombre.",
  langue: "Choisis la langue du visiteur.",
  canal: "Choisis par où la réservation est venue.",
  offre: "Cette offre ne se réserve pas : publie-la d'abord.",
  heure: "Cette offre n'a pas lieu à cette heure.",
  date: "Indique une date et une heure valides.",
  tropLoin: "Cette date est à plus de deux ans : vérifie l'année.",
  passe: "Cette heure est déjà passée.",
  bloque: "Cette heure est bloquée.",
  ferme: "La cave est fermée ce jour-là.",
  occupe: "Une offre incompatible est réservée à cette heure.",
  externe: "Un rendez-vous de ton agenda relié occupe cette heure.",
  motif: "Choisis un motif : il est noté dans l'historique.",
  action: "Cette action n'est plus possible pour cette réservation.",
  prix: "Indique un prix entre 0,01 et 100 000 CHF par personne, avec deux décimales au maximum.",
  introuvable: "Cette réservation n'existe pas ou n'est pas à cette cave.",
  premierEnvoi: "Ton premier envoi était arrivé : {visite}. Pour noter en plus la visite écrite ici, touche encore « Enregistrer ».",
  dejaInscrite: "Cette demande a déjà sa réservation : {visite}. Pour en noter une deuxième, touche encore « Enregistrer ».",
  options: "Les options de cette offre viennent de changer. Vérifie-les avec le client, puis enregistre.",
  prixChange: "Le prix de cette offre vient de changer. Vérifie le total avec le client, puis enregistre.",
  places: "Il n'y a plus assez de places à cette heure.",
} as const;
export type CleMessageReservation = keyof typeof MESSAGES_RESERVATION;

/**
 * E3 — La cave note une visite au-delà de l'horizon proposé aux visiteurs (un mariage en septembre).
 * Deux ans : garde-fou contre une année mal tapée.
 */
export const HORIZON_SAISIE_CAVE_JOURS = 730;

/** Le message « il reste n places » se construit : il n'a pas de clé fixe. */
export const placesInsuffisantes = (restantes: number, demandees: number) =>
  `Il reste ${restantes} ${restantes > 1 ? "places" : "place"} à cette heure, pas ${demandees}.`;

/** Le délai minimum ne vaut que pour les visiteurs. */
export function refusDuCreneau(etat: EtatCreneau): string | null {
  if (etat === "ouvert" || etat === "complet" || etat === "trop_proche") return null;
  return MESSAGES_RESERVATION[etat];
}

/**
 * E3.1 — L'heure que la saisie retient : celle que la cave a choisie si elle existe ce jour-là ;
 * sinon la première ouverte qui a la place pour le groupe, sinon la première pas encore passée.
 * La saisie fige cette heure dès que la cave change le nombre de personnes : elle ne saute jamais toute seule.
 */
export function heureRetenue(creneaux: Pick<Creneau, "heure" | "etat" | "restantes">[], choisie: string, personnesVoulues: number): string {
  if (creneaux.some((c) => c.heure === choisie)) return choisie;
  const libre = creneaux.find((c) => !refusDuCreneau(c.etat) && c.restantes >= personnesVoulues);
  return (libre ?? creneaux.find((c) => c.etat !== "passe"))?.heure ?? "";
}

export function personnes(r: { adultes: number; enfants: number }): number {
  return r.adultes + r.enfants;
}

/** E3.2 — Seules les réservations annulées libèrent leurs places. */
export const STATUTS_ANNULES: readonly StatutReservation[] = ["annulee_cave", "annulee_visiteur"];

/** E4.7 — Prise par un visiteur sur le site, et que personne de la cave n'a encore ouverte. */
export function estNouvelle(r: { canal: Canal; statut: StatutReservation; vueLe: Date | null }): boolean {
  return aMarquerVue(r) && (r.statut === "confirmee" || r.statut === "demandee");
}

/** E4.7 — Ouvrir cette fiche compte comme une première lecture, aussi quand la visite est déjà faite. Pas pendant le paiement : la réservation n'est pas encore prise. */
export function aMarquerVue(r: { canal: Canal; statut: StatutReservation; vueLe: Date | null }): boolean {
  return r.canal === "site" && r.statut !== "a_payer" && r.vueLe === null;
}

export function tientDesPlaces(statut: StatutReservation): boolean {
  return !STATUTS_ANNULES.includes(statut);
}

export function estAnnulee(statut: StatutReservation): boolean {
  return !tientDesPlaces(statut);
}

/** E8 — Un paiement en ligne jamais fini, son délai passé : les places sont rendues, la visite n'est plus attendue. */
export function paiementNonTermine(r: { statut: StatutReservation; tenueJusquAu?: Date | null }, maintenant: Date): boolean {
  return r.statut === "a_payer" && !!r.tenueJusquAu && r.tenueJusquAu < maintenant;
}

/** Une réservation qui compte encore dans les personnes d'un jour. */
export function compteEncore(r: { statut: StatutReservation; tenueJusquAu?: Date | null }, maintenant: Date): boolean {
  return tientDesPlaces(r.statut) && !paiementNonTermine(r, maintenant);
}

/** Le statut en mots. Entre la fin du délai de paiement et l'annulation par la tâche du soir, « en cours » serait faux. */
export function libelleStatut(r: { statut: StatutReservation; tenueJusquAu?: Date | null }, maintenant: Date): string {
  return paiementNonTermine(r, maintenant) ? "Paiement non terminé" : LIBELLES_STATUT[r.statut];
}

/** E1.3 et E3.4 — Le montant d'une réservation. `null` = à chiffrer (sur devis). */
export function montantReservation(
  offre: { modePrix: ModePrix; prixCentimes: number | null; prixEnfantCentimes: number | null },
  adultes: number,
  enfants: number,
  options: OptionReservee[],
  prixDevisCentimes: number | null = null,
): number | null {
  const extras = options.reduce((n, o) => n + o.prixCentimes * o.quantite, 0);
  switch (offre.modePrix) {
    case "par_personne": {
      const adulte = offre.prixCentimes ?? 0;
      return adultes * adulte + enfants * (offre.prixEnfantCentimes ?? adulte) + extras;
    }
    case "forfait_groupe":
      return (offre.prixCentimes ?? 0) + extras;
    case "gratuit":
      return extras;
    case "sur_devis":
      return prixDevisCentimes === null ? null : prixDevisCentimes * (adultes + enfants) + extras;
  }
}

/** E3 : depuis l'assistant, la cave peut dépasser la capacité sans lever une fermeture. */
export function verifierPlace(c: Pick<Creneau, "etat" | "restantes">, demandees: number, forcer: boolean | "capacite"): string | null {
  if (c.etat === "passe") return MESSAGES_RESERVATION.passe;
  if (forcer === true) return null;
  const refus = refusDuCreneau(c.etat);
  if (refus) return refus;
  if (forcer === "capacite") return null;
  if (demandees > c.restantes) return placesInsuffisantes(c.restantes, demandees);
  return null;
}

export type Action = "confirmer" | "refuser" | "chiffrer" | "accepter" | "modifier" | "annuler" | "venue" | "absente";

/** E3.3 — Ce que la cave peut faire d'une réservation, dans l'ordre des boutons. */
export function actionsPossibles(
  r: { statut: StatutReservation; devis: EtatDevis | null; date: string },
  aujourdhui: string,
): Action[] {
  switch (r.statut) {
    case "demandee":
      if (r.devis === "a_chiffrer") return ["chiffrer", "refuser"];
      if (r.devis === "envoye") return ["accepter", "chiffrer", "refuser"];
      return ["confirmer", "refuser"];
    case "confirmee": {
      const out: Action[] = [];
      if (r.date >= aujourdhui) out.push("annuler", "modifier");
      if (r.date <= aujourdhui) out.push("venue", "absente");
      return out;
    }
    // E8 — Un paiement jamais fait : la cave peut libérer les places sans attendre la tâche du soir.
    case "a_payer":
      return ["annuler"];
    case "venue":
      return ["absente"];
    case "absente":
      return ["venue"];
    default:
      return [];
  }
}

const HEURE_MS = 3_600_000;

/** Une demande tient ses places jusqu'à la réponse de la cave ; après le délai, elle est « en retard », jamais annulée seule. */
export function etatDemande(tenueJusquAu: Date, maintenant: Date): { depasse: boolean; heures: number } {
  const ecart = tenueJusquAu.getTime() - maintenant.getTime();
  return { depasse: ecart < 0, heures: Math.ceil(Math.abs(ecart) / HEURE_MS) };
}

/** Garde-fou contre une faute de frappe (un chiffre de trop), bien au-delà du plus grand groupe d'une cave. */
export const PERSONNES_MAX = 999;

export function retardDemande(heures: number) {
  return heures > 48 ? `En retard de ${Math.round(heures / 24)} jours` : `Délai dépassé depuis ${heures} h`;
}

/** Colonne montant_centimes, entier PostgreSQL signé. */
export const MONTANT_MAX_CENTIMES = 2_147_483_647;

/** Prix par personne en centimes. La saisie accepte la virgule et le point. */
export function prixDevis(texte: string): number | null {
  const valeur = texte.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(valeur)) return null;
  const prix = Math.round(Number(valeur.replace(",", ".")) * 100);
  return prix > 0 && prix <= PRIX_MAX_CENTIMES ? prix : null;
}

/** E3.1 — La saisie minimale. `null` = acceptée. */
export function verifierSaisie(s: { nom: string; adultes: number; enfants: number; langue: string; canal: string }): string | null {
  if (!s.nom.trim()) return MESSAGES_RESERVATION.nom;
  if (!Number.isInteger(s.adultes) || s.adultes < 1) return MESSAGES_RESERVATION.adultes;
  if (!Number.isInteger(s.enfants) || s.enfants < 0) return MESSAGES_RESERVATION.enfants;
  if (s.adultes + s.enfants > PERSONNES_MAX) return MESSAGES_RESERVATION.trop;
  if (!(LANGUES as readonly string[]).includes(s.langue)) return MESSAGES_RESERVATION.langue;
  if (!(CANAUX as readonly string[]).includes(s.canal)) return MESSAGES_RESERVATION.canal;
  return null;
}

/** Les caves d'EnCave sont suisses (rang 1) : un numéro qui commence par 0 est suisse. */
export const INDICATIF_PAR_DEFAUT = "+41";

/** Un numéro suisse sans le 0 du début compte 9 chiffres (79 123 45 67). */
export const CHIFFRES_TELEPHONE_MIN = 9;

/** Un seul champ « téléphone ou e-mail » : le mot avec « @ » est l'e-mail, le reste le téléphone. */
function couperContact(v: string): { emails: string[]; reste: string } {
  // La barre oblique sépare « 079…/luc@… », mais elle est permise avant le « @ » : « voyages/groupes@… » reste entier.
  const entiere = (m: string) => /^[^@/]*[a-z][^@/]*\/[^@]*@[^@/]+$/i.test(m);
  const mots = v.split(/[\s,;<>]+/).flatMap((m) => (entiere(m) ? [m] : m.split("/")));
  return {
    // Une adresse collée depuis une phrase : « (luc@example.com). »
    emails: mots.filter((m) => m.includes("@")).map((m) => normaliserEmail(m.replace(/^\(+|[).]+$/g, ""))),
    reste: mots.filter((m) => !m.includes("@")).join(" ").trim(),
  };
}

/** On reconnaît l'e-mail et le téléphone, et on les écrit d'une seule façon. */
export function normaliserContact(v: string): { email: string | null; telephone: string | null } {
  const { emails, reste } = couperContact(v);
  // « +41 (0)27 746 12 34 » : le (0) suisse ou allemand ne se compose pas depuis l'étranger (audit n° 13).
  let chiffres = reste.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
  if (chiffres.startsWith("00")) chiffres = `+${chiffres.slice(2)}`;
  else if (chiffres.startsWith("0")) chiffres = `${INDICATIF_PAR_DEFAUT}${chiffres.slice(1)}`;
  return { email: emails[0] ?? null, telephone: chiffres || null };
}

/** E3.1 — Un contact mal tapé se corrige à la saisie, pas quand la confirmation n'arrive pas. `null` = accepté, vide compris. */
export function refusContact(v: string): string | null {
  const { emails, reste } = couperContact(v);
  if (emails.length > 1) return MESSAGES_RESERVATION.deuxEmails;
  if (emails.length && !emailValide(emails[0])) return MESSAGES_RESERVATION.emailIncomplet;
  if (!reste) return null;
  const { telephone } = normaliserContact(reste);
  const indicatif = telephone?.startsWith(INDICATIF_PAR_DEFAUT) ? INDICATIF_PAR_DEFAUT.length - 1 : 0;
  return (telephone ?? "").replace(/\D/g, "").length < CHIFFRES_TELEPHONE_MIN + indicatif ? MESSAGES_RESERVATION.telephoneIncomplet : null;
}

const CHIFFRES_MAX = 15; // norme E.164
const CHIFFRES_SUISSE = 9; // après +41

/** Un numéro seul, au format international (« +4127… ») pour un lien `tel:` ; rien s'il est mal formé. */
export function numeroComposable(texte: string): string | null {
  if (!/^\+?[\d\s().\/-]+$/.test(texte) || refusContact(texte)) return null;
  const { telephone } = normaliserContact(texte);
  if (!telephone || telephone.length > CHIFFRES_MAX + 1) return null;
  // « 027 746 12 34/35 » se recolle en un numéro trop long, qui n'existe pas.
  return telephone.startsWith(INDICATIF_PAR_DEFAUT) && telephone.length !== INDICATIF_PAR_DEFAUT.length + CHIFFRES_SUISSE ? null : telephone;
}

/** Le téléphone de la cave (Réglages et premier pas) : un seul numéro complet, ou rien. `null` = accepté. */
export function refusTelephoneCave(v: string): string | null {
  return v.trim() && !numeroComposable(v.trim()) ? MESSAGES_RESERVATION.telephoneCave : null;
}

/**
 * E3.9 — La recherche ignore les accents et la casse : « muller » trouve Müller.
 * Les deux chaînes vont ensemble (même longueur) : la base fait le même remplacement avec `translate`.
 */
export const LETTRES_ACCENTUEES = { avec: "àáâäãåçèéêëìíîïñòóôöõùúûüýÿœæ", sans: "aaaaaaceeeeiiiinooooouuuuyyoa" } as const;

export function sansAccents(texte: string): string {
  const { avec, sans } = LETTRES_ACCENTUEES;
  return [...texte.toLowerCase()].map((c) => (avec.includes(c) ? sans[avec.indexOf(c)] : c)).join("");
}

/** E3.1 — Le nom tapé dit autre chose que la fiche du visiteur : « Rey » pour « Jean Rey » ne perd rien, « Marie Rey » oui. */
export function autreNom(tape: string, fiche: string): boolean {
  const mots = (nom: string) => sansAccents(nom).split(/[\s-]+/).filter(Boolean);
  const connus = mots(fiche);
  return mots(tape).some((m) => !connus.includes(m));
}

/** E3.9 — Les filtres de la liste, comme la maquette. */
export const FILTRES = [
  ["traiter", "À traiter"],
  ["avenir", "À venir"],
  ["passees", "Passées"],
  ["annulees", "Annulées"],
  ["toutes", "Toutes"],
] as const;
export type Filtre = (typeof FILTRES)[number][0];

export function filtrer(f: Filtre, r: { statut: StatutReservation; debut: Date; tenueJusquAu?: Date | null }, maintenant: Date): boolean {
  const aVenir = r.debut > maintenant;
  const annulee = !compteEncore(r, maintenant);
  if (f === "traiter") return r.statut === "demandee";
  if (f === "avenir") return aVenir && !annulee;
  if (f === "passees") return !aVenir && !annulee;
  if (f === "annulees") return annulee;
  return true;
}

/** Une ligne de l'historique d'une réservation (journal). */
export function libelleHistorique(action: string, d: Record<string, unknown>): string {
  const forcee = d.fermetureEtDepassement ? " (inscrite quand même : jour fermé et capacité dépassée)" : d.forcee ? " (inscrite quand même)" : "";
  switch (action) {
    case "creee":
      return d.marque === "reprise" ? `Réservation recopiée du carnet : confirmation non envoyée${forcee}` : `Réservation créée${forcee}`;
    case "demande_creee":
      return d.marque === "reprise" ? `Demande recopiée du carnet, à chiffrer${forcee}` : `Demande reçue, à chiffrer${forcee}`;
    case "demande_recue":
      return "Demande reçue, à valider";
    case "confirmee":
      return "Demande validée";
    case "refusee":
      return `Demande refusée. Motif : ${String(d.motif ?? "").toLowerCase()}`;
    case "annulee":
      return `Annulée. Motif : ${String(d.motif ?? "").toLowerCase()}${Number(d.rembourseCentimes) > 0 ? `. Remboursé : ${formaterChf(Number(d.rembourseCentimes))}` : ""}`;
    case "note_apres":
      return "Note après la visite";
    case "message_regle":
      return "Message non parti : visiteur prévenu par la cave";
    case "fermeture_prevenue":
      return `Prévenu de la fermeture par ${d.moyen === "telephone" ? "téléphone" : "e-mail"}`;
    case "fermeture_appel_retire":
      return "Appel noté par erreur, retiré";
    case "sans_reservation":
      return "Arrivés sans réservation";
    case "paiement_demande":
      return `Paiement demandé en ligne : ${formaterChf(Number(d.montantCentimes))}`;
    case "payee":
      return `Payé en ligne : ${formaterChf(Number(d.montantCentimes))}${d.moyen ? ` (${LIBELLES_MOYEN[d.moyen as MoyenPaiement] ?? d.moyen})` : ""}`;
    case "remboursee":
      return `Remboursé : ${formaterChf(Number(d.montantCentimes))}${d.motif ? `. Motif : ${String(d.motif).toLowerCase()}` : ""}`;
    case "modifiee":
    case "deplacee":
      return `${majuscule((d.changements as string[] | undefined)?.join(", ") ?? "modifiée")}${forcee}`;
    case "devis_envoye":
      return `Prix envoyé : ${formaterChf(Number(d.prixCentimes))} par personne`;
    case "devis_accepte":
      return "Prix accepté, réservation confirmée";
    case "venue":
      return "Arrivée cochée";
    case "pointage_annule":
      return "Pointage annulé";
    case "absente":
      return "Marquée absente";
    default:
      return majuscule(action.replaceAll("_", " "));
  }
}

/**
 * 5.6 — À la saisie, les offres courantes (horaires réguliers, prix connu) se choisissent d'un toucher ; les offres
 * sur devis et les événements ponctuels (sortie d'entreprise, soirée à dates précises) forment un groupe à part.
 */
export function separerOffres<T extends { mode: ModeDisponibilite; modePrix: ModePrix }>(offres: T[]): { courantes: T[]; ponctuelles: T[] } {
  const ponctuelle = (o: T) => o.mode !== "reguliers" || o.modePrix === "sur_devis";
  return { courantes: offres.filter((o) => !ponctuelle(o)), ponctuelles: offres.filter(ponctuelle) };
}

/**
 * 5.7 — Glisser une réservation dans l'agenda : le créneau visé peut-il la prendre (sans forcer, comme le serveur) ?
 * Dit le vrai motif avant la confirmation, au lieu d'un refus après coup. Sans refus (ou impossible à vérifier ici) : « null ».
 * Une heure hors de la grille est permise (E3) : le serveur contrôle le reste, et refuse au lieu de forcer.
 */
export function refusDeplacement(c: { existe: boolean; restantes: number; etat: string } | null, personnes: number): string | null {
  if (!c) return null;
  if (!c.existe) return c.etat === "ferme" ? MESSAGES_RESERVATION.ferme : null;
  return verifierPlace({ etat: c.etat as EtatCreneau, restantes: c.restantes }, personnes, false);
}
