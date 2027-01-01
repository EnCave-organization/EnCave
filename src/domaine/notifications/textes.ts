/**
 * Les textes des messages au visiteur, en français, allemand et anglais (E4.1, E4.6).
 * Les modèles de départ reprennent la maquette validée (`docs/maquettes/app/e-messages.js`) ;
 * chaque cave peut les réécrire (table `modeles_messages`). Règle E4 : un visiteur
 * germanophone ne lit aucun mot de français, donc chaque libellé existe dans les trois langues.
 */
import type { MoyenPaiement } from "@/domaine/paiement/choix";
import type { Langue, TypeOffre } from "@/domaine/offres/choix";
import { MOTIF_CAVE_FERMEE_ANCIEN, type TypeMessage } from "@/domaine/reservations/choix";
import type { StatutReservation } from "@/domaine/reservations/regles";

export type Modele = { sujet: string; texte: string };

/** E4.6 — Ce que la cave peut réécrire : un sujet et un paragraphe par message et par langue. */
export const MODELES_DEPART: Record<TypeMessage, Record<Langue, Modele>> = {
  confirmation: {
    fr: { sujet: "Votre réservation est confirmée", texte: "Nous nous réjouissons de vous accueillir. Voici le détail de votre visite." },
    de: { sujet: "Ihre Buchung ist bestätigt", texte: "Wir freuen uns auf Ihren Besuch. Hier sind die Einzelheiten." },
    en: { sujet: "Your booking is confirmed", texte: "We look forward to welcoming you. Here are the details of your visit." },
  },
  modification: {
    fr: { sujet: "Votre réservation a changé", texte: "Voici les détails de votre visite après la modification." },
    de: { sujet: "Ihre Buchung wurde geändert", texte: "Hier finden Sie die Angaben zu Ihrem Besuch nach der Änderung." },
    en: { sujet: "Your booking has changed", texte: "Here are your updated booking details." },
  },
  annulation: {
    fr: { sujet: "Votre réservation est annulée", texte: "Votre réservation ci-dessous est annulée." },
    de: { sujet: "Ihre Buchung wurde storniert", texte: "Die untenstehende Buchung wurde storniert." },
    en: { sujet: "Your booking is cancelled", texte: "The booking below has been cancelled." },
  },
  devis: {
    fr: { sujet: "Votre devis", texte: "Merci pour votre demande. En acceptant ce devis, vous confirmez votre réservation." },
    de: { sujet: "Ihre Offerte", texte: "Vielen Dank für Ihre Anfrage. Wenn Sie unsere Offerte annehmen, bestätigen Sie Ihre Buchung." },
    en: { sujet: "Your quote", texte: "Thank you for your enquiry. Accepting this quote confirms your booking." },
  },
  demande_recue: {
    fr: { sujet: "Nous avons bien reçu votre demande", texte: "Merci pour votre demande. Nous vérifions nos disponibilités et nous vous répondrons par e-mail. Votre visite reste à confirmer." },
    de: { sujet: "Wir haben Ihre Anfrage erhalten", texte: "Vielen Dank für Ihre Anfrage. Wir prüfen die Verfügbarkeit und melden uns per E-Mail. Ihr Besuch ist noch nicht bestätigt." },
    en: { sujet: "We have received your request", texte: "Thank you for your request. We'll check availability and reply by email. Your visit is not yet confirmed." },
  },
  remerciement: {
    fr: { sujet: "Merci pour votre visite", texte: "Merci d'avoir pris le temps de venir nous voir. Nous avons eu beaucoup de plaisir à vous accueillir." },
    de: { sujet: "Danke für Ihren Besuch", texte: "Schön, dass Sie bei uns waren. Wir hoffen, Sie bald wiederzusehen." },
    en: { sujet: "Thank you for your visit", texte: "It was lovely to have you with us. We hope to see you again." },
  },
  remboursement: {
    fr: { sujet: "Votre remboursement", texte: "Voici le montant de votre remboursement." },
    de: { sujet: "Ihre Rückerstattung", texte: "Unten finden Sie den Betrag Ihrer Rückerstattung." },
    en: { sujet: "Your refund", texte: "You'll find the refund amount below." },
  },
  rappel: {
    fr: { sujet: "Votre visite", texte: "Nous nous réjouissons de vous accueillir." },
    de: { sujet: "Ihr Besuch", texte: "Wir freuen uns auf Ihren Besuch." },
    en: { sujet: "Your visit", texte: "We look forward to seeing you." },
  },
  /** E2.4 — La suite (« Répondez à cet e-mail… ») vient de `fermetureSuite`, selon ce que la cave a donné pour la joindre. */
  fermeture: {
    fr: { sujet: "Nous sommes fermés le jour de votre visite", texte: "Notre cave est fermée ce jour-là. Nous ne pouvons pas vous accueillir à la date prévue et nous en sommes désolés." },
    de: { sujet: "Wir haben am Tag Ihres Besuchs geschlossen", texte: "Unser Weinkeller ist an diesem Tag geschlossen. Leider können wir Sie nicht wie geplant empfangen." },
    en: { sujet: "We are closed on the day of your visit", texte: "Our cellar is closed that day. We are sorry that we cannot welcome you as planned." },
  },
};

/** Refuser une demande jamais confirmée (E3.7) : le message parle de la demande, il n'y a pas eu de réservation. */
export const MODELES_REFUS: Record<Langue, Modele> = {
  fr: { sujet: "Votre demande n'a pas pu être acceptée", texte: "Merci pour votre demande. Nous ne pouvons malheureusement pas l'accepter." },
  de: { sujet: "Ihre Anfrage konnte nicht angenommen werden", texte: "Vielen Dank für Ihre Anfrage. Leider können wir sie nicht annehmen." },
  en: { sujet: "Your request could not be accepted", texte: "Thank you for your request. Unfortunately, we are unable to accept it." },
};

/** Le visiteur retire une demande jamais confirmée : là non plus, pas de réservation annulée. */
export const MODELES_RETRAIT: Record<Langue, Modele> = {
  fr: { sujet: "Votre demande est retirée", texte: "Nous avons bien noté que vous retirez votre demande." },
  de: { sujet: "Ihre Anfrage wurde zurückgezogen", texte: "Wir haben notiert, dass Sie Ihre Anfrage zurückziehen." },
  en: { sujet: "Your request has been withdrawn", texte: "We have noted that you are withdrawing your request." },
};

/** Les libellés fixes autour du texte de la cave. */
export const LIBELLES: Record<
  Langue,
  {
    bonjour: string;
    offre: string;
    date: string;
    personnes: (n: number) => string;
    qui: string;
    lieu: string;
    options: string;
    /** Accès, parking : écrit par la cave en français seulement (E1.6). */
    infos: string;
    infosEnFrancais: string;
    montant: string;
    prixPropose: (parPersonne: string, total: string) => string;
    numero: string;
    gratuit: string;
    surPlace: (montant: string) => string;
    agenda: string;
    gerer: string;
    visite: string;
    aideRemboursement: string;
    avis: string;
    /** E8.5 — Le reçu dans la confirmation, et le remboursement. */
    paye: (montant: string, moyen: string) => string;
    /** Le moyen de paiement, dans la langue du visiteur. */
    moyens: Record<MoyenPaiement, string>;
    solde: (montant: string) => string;
    demande: string;
    ouvert: string;
    contact: string;
    salutations: string;
    lance: string;
    echec: string;
    inconnu: string;
    rembourse: string;
    motif: string;
    /** Un motif écrit par la cave, sans traduction (E3.7). */
    motifEnFrancais: string;
    /** La ligne qui annonce le mot de la cave, repris tel quel ; rien à annoncer à un francophone. */
    motDeLaCave: string | null;
    /** E2.4 — Comment choisir une autre date : répondre si la cave a un e-mail, sinon l'appeler ; rien si elle n'a donné ni l'un ni l'autre. */
    fermetureSuite: (repondre: boolean, telephone?: string) => string;
    aBientot: string;
    pied: (cave: string) => string;
    heure: (h: string) => string;
  }
> = {
  fr: {
    bonjour: "Bonjour",
    offre: "Offre",
    date: "Date",
    personnes: (n) => `${n} ${n > 1 ? "personnes" : "personne"}`,
    qui: "Personnes",
    lieu: "Lieu",
    options: "Options",
    infos: "Informations pratiques",
    infosEnFrancais: "Informations pratiques",
    montant: "Montant",
    prixPropose: (p, t) => `${p} par personne, ${t} en tout`,
    numero: "Numéro",
    gratuit: "Gratuit",
    surPlace: (m) => `${m}, à régler sur place`,
    agenda: "Ajouter à mon agenda",
    gerer: "Modifier ou annuler",
    visite: "Visite du",
    aideRemboursement: "Pour que nous puissions vérifier le remboursement, contactez-nous en indiquant votre numéro de réservation.",
    avis: "Laisser un avis sur Google",
    paye: (m, moyen) => `${m} payés en ligne (${moyen})`,
    moyens: { twint: "TWINT", carte: "carte" },
    solde: (m) => `solde de ${m} à régler sur place`,
    demande: "Voir ou retirer ma demande",
    ouvert: "En cas d'empêchement, vous pouvez encore annuler en ligne avec le lien ci-dessous.",
    contact: "Le délai d'annulation en ligne est passé. En cas d'empêchement, contactez-nous.",
    salutations: "Meilleures salutations,",
    lance: "Remboursement lancé",
    echec: "Le remboursement n'a pas abouti",
    inconnu: "Montant du remboursement",
    rembourse: "Remboursement effectué",
    motif: "Motif",
    motifEnFrancais: "Motif",
    motDeLaCave: null,
    fermetureSuite: (repondre, t) => (repondre ? "Répondez à cet e-mail pour choisir une autre date." : t ? `Appelez-nous au ${t} pour choisir une autre date.` : ""),
    aBientot: "À bientôt à la cave,",
    pied: (c) => `Vous recevez ce message au sujet de votre visite à ${c}. Aucune publicité ne vous sera envoyée sans votre accord.`,
    heure: (h) => h,
  },
  de: {
    bonjour: "Guten Tag",
    offre: "Angebot",
    date: "Datum",
    personnes: (n) => `${n} ${n > 1 ? "Personen" : "Person"}`,
    qui: "Personen",
    lieu: "Ort",
    options: "Zusatzangebote",
    infos: "Praktische Informationen",
    infosEnFrancais: "Praktische Informationen, auf Französisch",
    montant: "Betrag",
    prixPropose: (p, t) => `${p} pro Person, ${t} insgesamt`,
    numero: "Nummer",
    gratuit: "Kostenlos",
    surPlace: (m) => `${m}, vor Ort zu bezahlen`,
    agenda: "In meinen Kalender eintragen",
    gerer: "Ändern oder stornieren",
    visite: "Besuch am",
    aideRemboursement: "Bitte kontaktieren Sie uns mit Ihrer Buchungsnummer, damit wir die Rückerstattung prüfen können.",
    avis: "Bewertung auf Google schreiben",
    paye: (m, moyen) => `${m} online bezahlt (${moyen})`,
    moyens: { twint: "TWINT", carte: "Karte" },
    solde: (m) => `Restbetrag von ${m} vor Ort zu bezahlen`,
    demande: "Anfrage ansehen oder zurückziehen",
    ouvert: "Falls Sie verhindert sind, können Sie über den Link unten noch online stornieren.",
    contact: "Die Frist für eine Online-Stornierung ist abgelaufen. Falls Sie verhindert sind, kontaktieren Sie uns bitte.",
    salutations: "Freundliche Grüsse",
    lance: "Rückerstattung eingeleitet",
    echec: "Rückerstattung fehlgeschlagen",
    inconnu: "Rückerstattungsbetrag",
    rembourse: "Rückerstattung ausgeführt",
    motif: "Grund",
    motifEnFrancais: "Grund, auf Französisch",
    motDeLaCave: "Nachricht des Weinkellers, auf Französisch:",
    fermetureSuite: (repondre, t) => (repondre ? "Antworten Sie auf diese E-Mail, um ein anderes Datum zu wählen." : t ? `Rufen Sie uns unter ${t} an, um ein anderes Datum zu wählen.` : ""),
    aBientot: "Bis bald,",
    pied: (c) => `Diese Nachricht betrifft Ihren Besuch bei ${c}. Ohne Ihre Zustimmung erhalten Sie keine Werbung.`,
    heure: (h) => `${h} Uhr`,
  },
  en: {
    bonjour: "Hello",
    offre: "Experience",
    date: "Date",
    personnes: (n) => `${n} ${n > 1 ? "guests" : "guest"}`,
    qui: "Guests",
    lieu: "Where",
    options: "Extras",
    infos: "Practical information",
    infosEnFrancais: "Practical information, in French",
    montant: "Amount",
    prixPropose: (p, t) => `${p} per person, ${t} in total`,
    numero: "Reference",
    gratuit: "Free",
    surPlace: (m) => `${m}, due on arrival`,
    agenda: "Add to my calendar",
    gerer: "Change or cancel",
    visite: "Visit on",
    aideRemboursement: "Please contact us with your booking reference so we can check the refund.",
    avis: "Leave a review on Google",
    paye: (m, moyen) => `${m} paid online (${moyen})`,
    moyens: { twint: "TWINT", carte: "card" },
    solde: (m) => `balance of ${m} due on arrival`,
    demande: "View or withdraw my request",
    ouvert: "If you can't make it, you can still cancel online using the link below.",
    contact: "The online cancellation deadline has passed. If you can't make it, please contact us.",
    salutations: "Kind regards,",
    lance: "Refund initiated",
    echec: "Refund unsuccessful",
    inconnu: "Refund amount",
    rembourse: "Refund issued",
    motif: "Reason",
    motifEnFrancais: "Reason, in French",
    motDeLaCave: "Message from the cellar, in French:",
    fermetureSuite: (repondre, t) => (repondre ? "Reply to this email to choose another date." : t ? `Call us on ${t} to choose another date.` : ""),
    aBientot: "See you soon,",
    pied: (c) => `You are receiving this message about your visit to ${c}. No advertising will be sent without your consent.`,
    heure: (h) => h,
  },
};

/** Quand une offre n'a pas de titre relu dans la langue du visiteur : le nom de son type, jamais le titre français. */
export const TYPE_OFFRE_PAR_LANGUE: Record<Langue, Record<TypeOffre, string>> = {
  fr: { degustation: "Dégustation", visite: "Visite", evenement: "Événement", groupe: "Visite de groupe", forfait: "Forfait" },
  de: { degustation: "Degustation", visite: "Führung", evenement: "Anlass", groupe: "Gruppenbesuch", forfait: "Pauschalangebot" },
  en: { degustation: "Tasting", visite: "Tour", evenement: "Event", groupe: "Group visit", forfait: "Package" },
};

/**
 * Les motifs d'annulation proposés à la cave (E3.7), traduits. Un motif écrit à la main
 * par la cave part tel quel, annoncé dans la langue du visiteur (règle E4 sur la langue).
 */
export const MOTIFS_TRADUITS: Record<string, Record<Langue, string>> = {
  "Météo": { fr: "Météo", de: "Wetter", en: "Weather" },
  "Imprévu à la cave": { fr: "Imprévu à la cave", de: "Unvorhergesehenes im Weinkeller", en: "Unforeseen event at the cellar" },
  "À la demande du visiteur": { fr: "À votre demande", de: "Auf Ihren Wunsch", en: "At your request" },
  "Plus de place ce jour-là": { fr: "Plus de place ce jour-là", de: "An diesem Tag ist kein Platz mehr frei", en: "No places left that day" },
  "Cave fermée": { fr: "Cave fermée", de: "Weinkeller geschlossen", en: "Cellar closed" },
  // L'ancien nom de ce motif (D-201), encore noté sur des demandes refusées avant le 1.1.2027.
  [MOTIF_CAVE_FERMEE_ANCIEN]: { fr: "Cave fermée", de: "Weinkeller geschlossen", en: "Cellar closed" },
  "Demande hors de nos offres": { fr: "Demande hors de nos offres", de: "Anfrage ausserhalb unseres Angebots", en: "Request outside our offers" },
};

/** Les dates et les montants, écrits à la manière de chaque langue (Suisse). */
export const LOCALES: Record<Langue, string> = { fr: "fr-CH", de: "de-CH", en: "en-GB" };

/** E4.3 — La page du lien personnel, dans la langue du visiteur. */
/** Un délai dit comme on le dit : « 7 jours » plutôt que « 168 heures » quand il tombe sur des jours entiers. */
const UNITES: Record<Langue, { jour: [string, string]; heure: [string, string] }> = {
  fr: { jour: ["jour", "jours"], heure: ["heure", "heures"] },
  de: { jour: ["Tag", "Tage"], heure: ["Stunde", "Stunden"] },
  en: { jour: ["day", "days"], heure: ["hour", "hours"] },
};
const HEURES_PAR_JOUR = 24;
/** Comme les réglages de la cave (`libelleAnnulation`) : en jours à partir de deux jours entiers. */
const JOURS_DES = 2 * HEURES_PAR_JOUR;

export function delai(heures: number, langue: Langue): string {
  const enJours = heures >= JOURS_DES && heures % HEURES_PAR_JOUR === 0;
  const n = enJours ? heures / HEURES_PAR_JOUR : heures;
  const [un, plusieurs] = UNITES[langue][enJours ? "jour" : "heure"];
  return `${n} ${n > 1 ? plusieurs : un}`;
}

/** Après « innert », l'allemand prend le datif : « innert 2 Tagen », mais « bis 2 Tage vorher ». */
export const delaiInnert = (heures: number) => `innert ${delai(heures, "de").replace(/Tage$/, "Tagen")}`;

export const TEXTES_LIEN: Record<
  Langue,
  {
    titre: string;
    annuler: string;
    confirmerAnnulation: string;
    annulee: string;
    /** Une demande jamais confirmée : ni « réservation », ni « annulée » (retour des testeurs, 25.12.2026). */
    titreDemande: string;
    retirer: string;
    confirmerRetrait: string;
    demandeRefusee: string;
    demandeRetiree: string;
    demandeInactive: string;
    demandeRetireeOk: string;
    confirmee: string;
    annuleeOk: string;
    telephone: string;
    tropTard: (tel: string) => string;
    tropTardSansTel: string;
    passee: string;
    annulationGratuite: (heures: number) => string;
    autresHeures: string;
    /** Retour de Sam (5.12.2026) : changer d'heure demande d'abord une validation. */
    questionHeure: (de: string, vers: string) => string;
    confirmerHeure: string;
    garderHeure: string;
    heureChangee: string;
    accepter: string;
    accepte: string;
    prixPropose: string;
    attenteCave: string;
    places: (n: number) => string;
    agenda: string;
    securite: string;
    introuvable: string;
    erreur: string;
  }
> = {
  fr: {
    titre: "Votre réservation",
    annuler: "Annuler la réservation",
    confirmerAnnulation: "Oui, annuler",
    annulee: "Cette réservation est annulée.",
    titreDemande: "Votre demande",
    retirer: "Retirer ma demande",
    confirmerRetrait: "Oui, retirer",
    demandeRefusee: "La cave n'a pas pu accepter votre demande.",
    demandeRetiree: "Vous avez retiré cette demande.",
    demandeInactive: "Cette demande n'est plus active.",
    demandeRetireeOk: "Demande retirée. La cave est prévenue et vous recevez un message de confirmation.",
    confirmee: "Réservation confirmée",
    annuleeOk: "Réservation annulée. La cave est prévenue et vous recevez un message de confirmation.",
    telephone: "Téléphone",
    tropTard: (t) => `Il est trop tard pour modifier ou annuler en ligne. Appelez la cave au ${t}.`,
    tropTardSansTel: "Il est trop tard pour modifier ou annuler en ligne. Répondez au message reçu pour écrire à la cave.",
    passee: "Cette visite a eu lieu. Merci de votre venue.",
    annulationGratuite: (h) => (h > 0 ? `Annulation gratuite jusqu'à ${delai(h, "fr")} avant la visite.` : "Annulation gratuite jusqu'au début de la visite."),
    autresHeures: "Changer d'heure, le même jour",
    questionHeure: (de, vers) => `Passer de ${de} à ${vers} ?`,
    confirmerHeure: "Oui, changer l'heure",
    garderHeure: "Garder mon heure",
    heureChangee: "Nouvelle heure enregistrée. Un message de confirmation vous est envoyé.",
    accepter: "Accepter le prix",
    accepte: "Merci, votre réservation est confirmée.",
    prixPropose: "Prix proposé par la cave",
    attenteCave: "La cave étudie votre demande et vous répond bientôt.",
    places: (n) => `${n} ${n > 1 ? "places" : "place"}`,
    agenda: "Ajouter à mon agenda",
    securite: "Lien personnel, sans compte ni mot de passe. Ne le transmettez pas.",
    introuvable: "Ce lien ne correspond à aucune réservation.",
    erreur: "Cette action n'est plus possible. Rechargez la page.",
  },
  de: {
    titre: "Ihre Buchung",
    annuler: "Buchung stornieren",
    confirmerAnnulation: "Ja, stornieren",
    annulee: "Diese Buchung wurde storniert.",
    titreDemande: "Ihre Anfrage",
    retirer: "Anfrage zurückziehen",
    confirmerRetrait: "Ja, zurückziehen",
    demandeRefusee: "Der Weinkeller konnte Ihre Anfrage leider nicht annehmen.",
    demandeRetiree: "Sie haben diese Anfrage zurückgezogen.",
    demandeInactive: "Diese Anfrage ist nicht mehr aktiv.",
    demandeRetireeOk: "Anfrage zurückgezogen. Der Weinkeller ist informiert, eine Bestätigung wird Ihnen gesendet.",
    confirmee: "Buchung bestätigt",
    annuleeOk: "Storniert. Der Weinkeller ist informiert, eine Bestätigung wird Ihnen gesendet.",
    telephone: "Telefon",
    tropTard: (t) => `Für eine Online-Änderung oder Stornierung ist es zu spät. Rufen Sie den Weinkeller an: ${t}.`,
    tropTardSansTel: "Für eine Online-Änderung oder Stornierung ist es zu spät. Antworten Sie auf die erhaltene Nachricht, um dem Weinkeller zu schreiben.",
    passee: "Dieser Besuch hat stattgefunden. Danke, dass Sie da waren.",
    annulationGratuite: (h) => (h > 0 ? `Kostenlose Stornierung bis ${delai(h, "de")} vor dem Besuch.` : "Kostenlose Stornierung bis zum Beginn des Besuchs."),
    autresHeures: "Uhrzeit ändern, am selben Tag",
    questionHeure: (de, vers) => `Von ${de} auf ${vers} wechseln?`,
    confirmerHeure: "Ja, Uhrzeit ändern",
    garderHeure: "Meine Uhrzeit behalten",
    heureChangee: "Neue Uhrzeit gespeichert. Eine Bestätigung wird Ihnen gesendet.",
    accepter: "Preis annehmen",
    accepte: "Vielen Dank, Ihre Buchung ist bestätigt.",
    prixPropose: "Preisvorschlag des Weinkellers",
    attenteCave: "Der Weinkeller prüft Ihre Anfrage und antwortet Ihnen bald.",
    places: (n) => `${n} ${n > 1 ? "Plätze" : "Platz"}`,
    agenda: "In meinen Kalender eintragen",
    securite: "Persönlicher Link, ohne Konto und ohne Passwort. Bitte nicht weitergeben.",
    introuvable: "Dieser Link gehört zu keiner Buchung.",
    erreur: "Diese Aktion ist nicht mehr möglich. Laden Sie die Seite neu.",
  },
  en: {
    titre: "Your booking",
    annuler: "Cancel the booking",
    confirmerAnnulation: "Yes, cancel",
    annulee: "This booking is cancelled.",
    titreDemande: "Your request",
    retirer: "Withdraw my request",
    confirmerRetrait: "Yes, withdraw",
    demandeRefusee: "The cellar was unable to accept your request.",
    demandeRetiree: "You have withdrawn this request.",
    demandeInactive: "This request is no longer active.",
    demandeRetireeOk: "Request withdrawn. The cellar has been notified and a confirmation is on its way to you.",
    confirmee: "Booking confirmed",
    annuleeOk: "Booking cancelled. The cellar has been notified and a confirmation is on its way to you.",
    telephone: "Phone",
    tropTard: (t) => `It is too late to change or cancel online. Please call the cellar on ${t}.`,
    tropTardSansTel: "It is too late to change or cancel online. Reply to the message you received to write to the cellar.",
    passee: "This visit has taken place. Thank you for coming.",
    annulationGratuite: (h) => (h > 0 ? `Free cancellation up to ${delai(h, "en")} before the visit.` : "Free cancellation until the visit starts."),
    autresHeures: "Change the time, same day",
    questionHeure: (de, vers) => `Change from ${de} to ${vers}?`,
    confirmerHeure: "Yes, change the time",
    garderHeure: "Keep my time",
    heureChangee: "New time saved. A confirmation is on its way to you.",
    accepter: "Accept the price",
    accepte: "Thank you, your booking is confirmed.",
    prixPropose: "Price proposed by the cellar",
    attenteCave: "The cellar is looking at your request and will reply soon.",
    places: (n) => `${n} ${n > 1 ? "places" : "place"}`,
    agenda: "Add to my calendar",
    securite: "Personal link, no account or password. Please do not share it.",
    introuvable: "This link does not match any booking.",
    erreur: "This action is no longer possible. Please reload the page.",
  },
};

/** Ce que lit le visiteur quand sa visite n'aura pas lieu : réservation annulée, demande refusée ou retirée. Un doublon écarté par la cave n'est pas un refus (D-068). */
export function phraseSansVisite(langue: Langue, r: { statut: StatutReservation; jamaisConfirmee: boolean; ecarteeParErreur: boolean }): string {
  const t = TEXTES_LIEN[langue];
  return !r.jamaisConfirmee ? t.annulee : r.ecarteeParErreur ? t.demandeInactive : r.statut === "annulee_visiteur" ? t.demandeRetiree : t.demandeRefusee;
}
