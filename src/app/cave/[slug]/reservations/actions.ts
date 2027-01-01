"use server";
import { exigerAccesAction, sessionCourante } from "@/app/acces";
import type { Partie } from "@/domaine/connexion/regles";
/**
 * Les actions de la cave sur ses réservations et ses visiteurs (E3).
 * Elles préparent les messages ; `envoyerBientot` les envoie juste après la réponse (E4, garde-fou D-064).
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { DemandeDejaInscrite, inscrireSaisie } from "@/db/demandes";
import {
  accepterDevis,
  annulerReservation,
  chiffrerDemande,
  confirmerDemande,
  creerReservation,
  deplacerReservation,
  doublonsPossibles,
  type DoublonPossible,
  marquerPresence,
  marquerVue,
  modifierReservation,
  modifierVisiteur,
  type ReservationCreee,
  type SuiteModification,
  PremierEnvoiArrive,
  SaisieReservationRefusee,
} from "@/db/reservations";
import { rembourserManuellement } from "@/db/paiements";
import { MESSAGES_PAIEMENT } from "@/domaine/paiement/regles";
import { dateLocale } from "@/domaine/calendrier/heure";
import type { Langue } from "@/domaine/offres/choix";
import { MESSAGES_RESERVATION, MOTIF_ERREUR, type CleMessageReservation } from "@/domaine/reservations/regles";
import { peutPrevenir } from "./envoi";
import { normaliserContact, prixDevis } from "@/domaine/reservations/regles";
import { retourValide } from "../retour";

/** Ce que les formulaires reçoivent quand l'enregistrement est refusé. */
export type EtatFormulaire = {
  erreur?: string;
  connexion?: string;
  reprise?: string;
  /** Réservation enregistrée par un premier envoi, différente de la saisie : le prochain envoi est une autre réservation. */
  premierEnvoi?: string;
  /** La demande du visiteur a déjà cette réservation. Renvoyée avec la saisie, elle dit que la cave l'a vue et en veut une autre. */
  dejaInscrite?: string;
};

/** Le navigateur ne garde un brouillon qu’en cas d’expiration. Aucune coordonnée dans l’URL. */
function reconnexion(chemin: string) {
  const reprise = crypto.randomUUID();
  const suite = avec(chemin, { reprise });
  return { reprise, connexion: "/connexion?suite=" + encodeURIComponent(suite) };
}

async function cave(slug: string, partie: Partie, suite: string | null) {
  const c = await exigerAccesAction(slug, partie, suite);
  // Après la réponse, donc après l'écriture de l'action : les messages qu'elle a préparés partent (E4.1).
  envoyerBientot(c.id);
  return c;
}

function actualiser(slug: string) {
  revalidatePath(`/cave/${slug}`, "layout");
  revalidatePath(`/cave/${slug}/reservations/[id]/modifier`, "page");
}

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "").trim();
const entier = (fd: FormData, cle: string) => Number(texte(fd, cle) || "0");
/** Le total que montrait l'écran ; vide : sur devis. */
const montantAffiche = (fd: FormData) => (texte(fd, "montantAffiche") ? entier(fd, "montantAffiche") : null);

function avec(chemin: string, params: Record<string, string>): string {
  const [base, requete = ""] = chemin.split("?");
  const q = new URLSearchParams(requete);
  for (const k of ["fait", "erreur"]) q.delete(k);
  for (const [k, v] of Object.entries(params)) q.set(k, v);
  const [sansAncre, ancre] = base.split("#");
  return `${sansAncre}?${q.toString()}${ancre ? `#${ancre}` : ""}`;
}

const cleDe = (message: string) =>
  message.startsWith("Il reste") ? "places" : (Object.keys(MESSAGES_RESERVATION) as CleMessageReservation[]).find((k) => MESSAGES_RESERVATION[k] === message) ?? "autre";

/** Pour les boutons de la fiche : une saisie refusée revient avec la clé du message (jamais de texte libre dans l'adresse). */
async function faire(slug: string, chemin: string, ecrire: () => Promise<unknown>, fait: string) {
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) redirect(avec(chemin, { erreur: `r-${cleDe(e.message)}` }));
    throw e;
  }
  actualiser(slug);
  redirect(avec(chemin, { fait }));
}

/** Comme `faire`, mais le succès ramène à l'écran de départ, avec le message que rend `ecrire` ; un refus reste sur la fiche, qui l'explique. */
async function faireEtRevenir(slug: string, id: string, retour: string, ecrire: () => Promise<string>) {
  let fait: string;
  try {
    fait = await ecrire();
  } catch (e) {
    // La fiche garde l'écran de départ, pour que « ← » y mène encore.
    if (e instanceof SaisieReservationRefusee) redirect(avec(fiche(slug, id), { erreur: `r-${cleDe(e.message)}`, de: retour }));
    throw e;
  }
  actualiser(slug);
  redirect(avec(retour, { fait, r: id }));
}

/** Pour les formulaires : le refus revient dans le formulaire, qui garde la saisie. */
async function essayer(ecrire: () => Promise<void>): Promise<EtatFormulaire | undefined> {
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof PremierEnvoiArrive) return { erreur: e.message, premierEnvoi: e.reservationId };
    if (e instanceof DemandeDejaInscrite) return { erreur: e.message, dejaInscrite: e.reservationId };
    if (e instanceof SaisieReservationRefusee) return { erreur: e.message };
    throw e;
  }
}

/** Un e-mail ou un téléphone ne dépasse jamais cette longueur ; au-delà, on ne cherche pas. */
const LONGUEUR_CONTACT_MAX = 200;

/**
 * E3.1 — Pendant la saisie : le visiteur est-il déjà connu de la cave (pour reprendre sa langue) ?
 * 5.9 — A-t-il déjà une réservation ce jour-là (doublon possible) ? Lecture seule.
 */
export async function chercherVisiteur(slug: string, contact: string, date: string): Promise<{ envoi: boolean; adresseFiche?: string; nom: string; langue: Langue; doublons: DoublonPossible["reservations"] } | null> {
  const c = await exigerAccesAction(slug, "gerer_reservations").catch(() => null);
  if (!c) return null;
  const v = await doublonsPossibles(c.id, contact.slice(0, LONGUEUR_CONTACT_MAX), date.slice(0, 10));
  const envoi = peutPrevenir(c, v?.email ?? normaliserContact(contact).email);
  if (!v) return envoi ? { envoi, nom: "", langue: "fr", doublons: [] } : null;
  // La fiche n'est jamais écrasée : si une autre adresse est tapée, la cave sait où part la confirmation.
  const tapee = normaliserContact(contact).email;
  const adresseFiche = tapee && v.email && tapee !== v.email ? v.email : undefined;
  return { envoi, adresseFiche, nom: v.nom, langue: v.langue, doublons: v.reservations };
}

const fiche = (slug: string, id: string) => `/cave/${slug}/reservations/${id}`;

/** E3.1 — Nouvelle réservation. */
export async function enregistrer(slug: string, _avant: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const choix = new URLSearchParams({ o: texte(fd, "offre"), d: texte(fd, "date"), h: texte(fd, "heure") });
  if (texte(fd, "visiteur")) choix.set("v", texte(fd, "visiteur"));
  // La réservation d'une demande reçue : la demande est réglée avec elle.
  const demande = texte(fd, "demande");
  if (demande) choix.set("demande", demande);
  const suite = `/cave/${slug}/reservations/nouvelle?${choix}`;
  if (!await sessionCourante()) return reconnexion(suite);
  const c = await cave(slug, "gerer_reservations", suite);
  let creee: ReservationCreee;
  const refus = await essayer(async () => {
    const saisie = {
      passeConfirme: fd.get("passe") === "oui",
      cleSoumission: texte(fd, "soumission"),
      // Absent : une page ouverte avant cette version.
      montantAffiche: fd.has("montantAffiche") ? montantAffiche(fd) : undefined,
      offreId: texte(fd, "offre"),
      date: texte(fd, "date"),
      heure: texte(fd, "heure"),
      adultes: entier(fd, "adultes"),
      enfants: entier(fd, "enfants"),
      nom: texte(fd, "nom"),
      contact: texte(fd, "contact"),
      langue: texte(fd, "langue"),
      canal: texte(fd, "canal"),
      remarques: texte(fd, "remarques"),
      options: fd.getAll("option").map((o) => ({ optionId: String(o), quantite: entier(fd, `quantite-${o}`) })),
      forcer: fd.get("forcer") === "oui",
      heureLibre: fd.get("libre") === "oui",
      visiteurId: texte(fd, "visiteur") || undefined,
      marque: fd.get("reprise") === "oui" ? ("reprise" as const) : undefined,
    };
    creee = demande ? await inscrireSaisie(c, demande, saisie, new Date(), texte(fd, "dejaInscrite")) : await creerReservation(c, saisie, new Date());
  });
  // Le formulaire reste ouvert avec la saisie, et reçoit les options et le prix d'aujourd'hui.
  if (refus?.erreur === MESSAGES_RESERVATION.options || refus?.erreur === MESSAGES_RESERVATION.prixChange) actualiser(slug);
  if (refus) return refus;
  actualiser(slug);
  redirect(`${fiche(slug, creee!.id)}?fait=${creee!.deja ? "deja" : creee!.nomFiche ? "creee-connu" : "creee"}`);
}

/** E3.6 — Modifier date, heure, personnes, remarque. */
export async function modifier(slug: string, id: string, _avant: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const suite = `${fiche(slug, id)}/modifier`;
  if (!await sessionCourante()) return reconnexion(suite);
  const c = await cave(slug, "gerer_reservations", suite);
  let suiteModification: SuiteModification;
  const refus = await essayer(async () => {
    suiteModification = await modifierReservation(
      c,
      id,
      {
        version: texte(fd, "version"),
        montantAffiche: montantAffiche(fd),
        options: fd.getAll("option").map(o => ({
          optionId: String(o),
          quantite: texte(fd, `quantite-${o}`) ? entier(fd, `quantite-${o}`) : NaN,
        })),
        date: texte(fd, "date"),
        heure: texte(fd, "heure"),
        adultes: entier(fd, "adultes"),
        enfants: entier(fd, "enfants"),
        remarques: texte(fd, "remarques"),
        forcer: fd.get("forcer") === "oui",
        heureLibre: fd.get("libre") === "oui",
      },
      new Date(),
    );
  });
  if (refus) return refus;
  actualiser(slug);
  redirect(`${fiche(slug, id)}?fait=${suiteModification!}`);
}

/** E3.7 — Annuler ou refuser, avec motif. */
export async function annuler(slug: string, id: string, _avant: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await cave(slug, "gerer_reservations", null);
  const refus = await essayer(() => annulerReservation(c.id, id, texte(fd, "motif"), texte(fd, "mot"), undefined, new Date(), texte(fd, "version")));
  if (refus) return refus;
  actualiser(slug);
  // D-068 : une erreur de saisie s'annule sans message ; le toast le dit.
  const sansMessage = texte(fd, "motif") === MOTIF_ERREUR || fd.get("sansEnvoi") === "oui";
  // Refonte : refuser ou annuler ramène à l'écran de départ (la liste par défaut, avec son filtre), avec un message qui rouvre la fiche.
  const de = retourValide(slug, texte(fd, "de")) ?? `/cave/${slug}/reservations`;
  const refusee = texte(fd, "refus") === "1";
  redirect(avec(de, { fait: `${refusee ? "refusee" : "annulee"}${sansMessage ? "-sans-message" : ""}`, r: id }));
}

/** Après « Confirmer » : retour à l'écran de départ (la liste par défaut), avec un message qui rouvre la fiche. */
export async function confirmer(slug: string, id: string, fd: FormData) {
  const c = await cave(slug, "gerer_reservations", fiche(slug, id));
  const retour = retourValide(slug, texte(fd, "de")) ?? `/cave/${slug}/reservations`;
  await faireEtRevenir(slug, id, retour, async () => {
    const email = await confirmerDemande(c.id, id, undefined, texte(fd, "version"));
    return peutPrevenir(c, email) ? "confirmee" : "confirmee-sans-message";
  });
}

export async function presence(slug: string, id: string, statut: "venue" | "absente" | "confirmee", version: string) {
  const c = await cave(slug, "arrivees", fiche(slug, id));
  await faire(slug, fiche(slug, id), () => marquerPresence(c.id, id, statut, dateLocale(new Date()), undefined, version ?? ""), statut === "confirmee" ? "pointage_annule" : statut);
}

/** E3.8 — Le prix par personne, en CHF (« 58 » ou « 58.50 »). */
export async function chiffrer(slug: string, id: string, fd: FormData) {
  const c = await cave(slug, "gerer_reservations", null);
  const prix = prixDevis(texte(fd, "prix"));
  await faire(slug, fiche(slug, id), () => chiffrerDemande(c.id, id, prix ?? 0, undefined, texte(fd, "version")), "chiffree");
}

export async function accepter(slug: string, id: string, fd: FormData) {
  const c = await cave(slug, "gerer_reservations", fiche(slug, id));
  const retour = retourValide(slug, texte(fd, "de")) ?? `/cave/${slug}/reservations`;
  await faireEtRevenir(slug, id, retour, async () => {
    await accepterDevis(c.id, id, undefined, texte(fd, "version"));
    return "acceptee";
  });
}

/** Glisser une réservation dans l'agenda (D-062), après confirmation. */
export async function deplacer(slug: string, id: string, fd: FormData) {
  const c = await cave(slug, "gerer_reservations", fiche(slug, id));
  const retour = retourValide(slug, texte(fd, "retour")) ?? `/cave/${slug}/agenda`;
  await faire(slug, retour, () => deplacerReservation(c, id, texte(fd, "date"), texte(fd, "heure"), new Date(), undefined, texte(fd, "version")), "reservation-deplacee");
}

/** E3.5 — Coordonnées d'un visiteur. */
export async function enregistrerVisiteur(slug: string, id: string, _avant: EtatFormulaire, fd: FormData): Promise<EtatFormulaire> {
  const c = await cave(slug, "gerer_reservations", null);
  let remis = 0;
  const refus = await essayer(async () => {
    remis = await modifierVisiteur(c.id, id, { nom: texte(fd, "nom"), email: texte(fd, "email"), telephone: texte(fd, "telephone"), langue: texte(fd, "langue") });
  });
  if (refus) return refus;
  actualiser(slug);
  redirect(`/cave/${slug}/visiteurs/${id}?fait=${remis ? "visiteur-message" : "visiteur"}`);
}

/** E8.4 — Rembourser en tout ou en partie, en CHF (« 30 » ou « 12.50 »). Le visiteur est prévenu dans sa langue. */
export async function rembourser(slug: string, id: string, fd: FormData) {
  const c = await cave(slug, "paiements", null);
  const montant = Math.round(Number(texte(fd, "montant").replace(",", ".")) * 100);
  const chemin = fiche(slug, id);
  try {
    await rembourserManuellement(c, id, Number.isFinite(montant) ? montant : 0, texte(fd, "motif"), new Date(), undefined, texte(fd, "paye") ? entier(fd, "paye") : NaN);
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) {
      const cle = (Object.keys(MESSAGES_PAIEMENT) as (keyof typeof MESSAGES_PAIEMENT)[]).find((k) => MESSAGES_PAIEMENT[k] === e.message) ?? "montant";
      redirect(avec(chemin, { erreur: `p-${cle}` }));
    }
    throw e;
  }
  actualiser(slug);
  redirect(avec(chemin, { fait: "remboursee" }));
}

/** E4.7 — La fiche s'affiche chez une personne de la cave, accueil compris : la pastille « Nouvelle » s'en va partout. */
export async function ouvrirFiche(slug: string, id: string): Promise<void> {
  const c = await exigerAccesAction(slug, "reservations");
  if (await marquerVue(c.id, id)) actualiser(slug);
}
