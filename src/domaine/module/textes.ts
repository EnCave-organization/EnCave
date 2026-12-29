/**
 * E5.4 — Les textes du module de réservation, en français, allemand et anglais.
 * Repris de la maquette (`docs/maquettes/app/e-visiteur.js`). Règle E4 : un visiteur germanophone
 * ne lit aucun mot de français, donc chaque libellé existe dans les trois langues.
 */
import type { TextesChoix } from "@/composants/textes-choix";
import type { Langue } from "@/domaine/offres/choix";
import { delai, delaiInnert } from "@/domaine/notifications/textes";
import type { RefusEnLigne } from "./regles";

export type TextesModule = {
  reserver: string;
  etapes: [string, string, string, string];
  /** « Étape 2 sur 4 », au-dessus de la barre de progression. */
  etapeSur: (n: number, total: number) => string;
  etapeRetour: string;
  choisirOffre: string;
  aucuneOffre: string;
  quand: string;
  fermeture: (date: string) => string;
  ferme: string;
  suivant: string;
  retour: string;
  moisPrecedent: string;
  moisSuivant: string;
  parPersonne: string;
  parGroupe: string;
  gratuit: string;
  surDevis: string;
  places: (n: number) => string;
  plusQue: string;
  complet: string;
  /** Légende du calendrier : un jour grisé (fermé, passé, trop proche, trop loin). « Non réservable » reste vrai dans tous ces cas. */
  sansVisite: string;
  aucunCreneau: string;
  choisirJour: string;
  aucunJour: string;
  minMax: (min: number, max: number) => string;
  adultes: string;
  /** Les boutons − et + du compteur de personnes (étape 3). */
  moins: string;
  plusUn: string;
  enfants: (ageMax: number) => string;
  options: string;
  total: string;
  nom: string;
  email: string;
  telephone: string;
  remarque: string;
  accord: string;
  /** Titres des étapes 3 et 4 (l'étape 2 a « quand », l'étape 1 « choisirOffre »). */
  titrePersonnes: string;
  titreCoord: string;
  annulation: (heures: number) => string;
  immediate: string;
  /** `null` : la visite commence avant la fin du délai de la cave (`delaiReponse`). */
  parLaCave: (heures: number | null) => string;
  devisTexte: string;
  surPlace: string;
  /** E8 — Paiement en ligne : tout, ou un acompte et le reste sur place. */
  payerComplet: (montant: string) => string;
  payerAcompte: (acompte: string, solde: string) => string;
  payer: (montant: string) => string;
  paiementTitre: string;
  paiementTenue: (minutes: number) => string;
  paiementEssai: string;
  paiementTwint: string;
  paiementCarte: string;
  paiementSurPlace: string;
  paiementExpire: string;
  paiementFait: string;
  /** Stripe (D-083) : la page de paiement de la cave, TWINT ou carte. */
  paiementStripe: (twint: boolean) => string;
  paiementTest: string;
  paiementAttente: string;
  paiementErreur: string;
  age: (ans: number) => string;
  confirmer: (montant: string | null) => string;
  envoyerDemande: string;
  dateSouhaitee: string;
  heureSouhaitee: string;
  /** Le calendrier et le choix de l'heure d'une offre sur demande. */
  choix: TextesChoix;
  envies: string;
  fait: string;
  faitTexte: string;
  demoSansEmail: string;
  demande: string;
  demandeTexte: (heures: number | null) => string;
  devis: string;
  devisFin: string;
  encore: string;
  erreurPage: string;
  reessayer: string;
  voirReservation: string;
  voirDemande: string;
  reverifiees: string;
  /** Une offre pas encore traduite, montrée dans le français de la cave. */
  enFrancais: string;
  par: string;
  /** TWINT (Stripe) : le lien vers les mentions légales et conditions de la cave, au pied de chaque page. */
  conditions: string;
  /** Le lien vers ce que deviennent les données du visiteur, à côté des conditions. */
  confidentialite: string;
  langue: string;
  fermer: string;
  personnes: (n: number) => string;
  refus: Record<RefusEnLigne | "nom" | "email" | "robot" | "limite" | "expire" | "conditions" | "date", string>;
  introuvable: string;
};

export const TEXTES_MODULE: Record<Langue, TextesModule> = {
  fr: {
    reserver: "Réserver",
    etapes: ["Offre", "Date", "Personnes", "Coordonnées"],
    etapeSur: (n, t) => `Étape ${n} sur ${t}`,
    etapeRetour: "Revenir à l'étape",
    choisirOffre: "Que souhaitez-vous faire ?",
    aucuneOffre: "Aucune offre n'est ouverte à la réservation en ligne pour le moment.",
    fermeture: date => `Cave fermée jusqu’au ${date} inclus`,
    ferme: "Fermé ce jour",
    quand: "Choisissez une date et une heure",
    suivant: "Continuer",
    retour: "Retour",
    moisPrecedent: "Mois précédent",
    moisSuivant: "Mois suivant",
    parPersonne: "/ pers.",
    parGroupe: "/ groupe",
    gratuit: "Gratuit",
    surDevis: "Sur devis",
    places: (n) => `${n} ${n > 1 ? "places" : "place"}`,
    plusQue: "Plus que",
    complet: "Complet",
    sansVisite: "Non réservable",
    aucunCreneau: "Aucun créneau ce jour-là.",
    choisirJour: "Choisissez un jour en gras.",
    aucunJour: "Aucun jour libre ce mois-ci.",
    minMax: (a, b) => (a === b ? `${a} personnes` : `De ${a} à ${b} personnes`),
    adultes: "Adultes",
    moins: "Retirer un",
    plusUn: "Ajouter un",
    enfants: (age) => `Enfants (jusqu'à ${age} ans)`,
    options: "Options",
    total: "Total",
    nom: "Prénom et nom",
    email: "E-mail",
    telephone: "Téléphone (facultatif)",
    remarque: "Une remarque ? (facultatif)",
    accord: "Je veux bien recevoir des nouvelles de la cave, quelques fois par an.",
    titrePersonnes: "Combien serez-vous ?",
    titreCoord: "Vos coordonnées",
    annulation: (h) => (h > 0 ? `Annulation gratuite jusqu'à ${delai(h, "fr")} avant.` : "Annulation gratuite jusqu'à la dernière minute."),
    immediate: "Confirmation immédiate.",
    parLaCave: (h) => `La cave confirme votre demande ${h === null ? "avant la visite" : `sous ${delai(h, "fr")}`}.`,
    devisTexte: "La cave vous envoie une proposition et un prix par e-mail.",
    surPlace: "Vous payez sur place.",
    payerComplet: (m) => `Vous payez ${m} maintenant, par TWINT ou par carte.`,
    payerAcompte: (a, s) => `Vous payez un acompte de ${a} maintenant, par TWINT ou par carte ; le solde de ${s} sur place.`,
    payer: (m) => `Payer · ${m}`,
    paiementTitre: "Paiement",
    paiementTenue: (n) => `Vos places sont gardées pour vous ${n} minutes, le temps de payer.`,
    paiementEssai: "Mode démonstration : rien n'est débité.",
    paiementTwint: "Payer avec TWINT",
    paiementCarte: "Payer par carte",
    paiementSurPlace: "Le paiement en ligne est indisponible. Contactez la cave pour confirmer votre réservation.",
    paiementExpire: "Le délai de paiement est dépassé et vos places ne sont plus réservées. Vous n'avez pas payé ? Vous pouvez refaire une réservation. Vous venez de payer ? Attendez notre e-mail avant de réserver à nouveau : il confirme votre visite s'il reste de la place, sinon vous êtes remboursé en entier.",
    paiementFait: "Cette réservation est déjà payée.",
    paiementStripe: (twint) => (twint ? "Vous payez sur la page sécurisée de Stripe, par TWINT ou par carte. L'argent va directement à la cave." : "Vous payez par carte sur la page sécurisée de Stripe. L'argent va directement à la cave."),
    paiementTest: "Mode test : aucun argent réel n'est débité.",
    paiementAttente: "Votre paiement est en cours de confirmation. Rechargez cette page dans un instant.",
    paiementErreur: "La page de paiement n'a pas pu s'ouvrir. Réessayez dans un instant.",
    age: (ans) => `La dégustation de vin est réservée aux personnes de ${ans} ans et plus.`,
    confirmer: (m) => (m ? `Réserver · ${m}` : "Réserver"),
    envoyerDemande: "Envoyer la demande",
    dateSouhaitee: "Date souhaitée",
    heureSouhaitee: "Heure souhaitée",
    choix: {
      locale: "fr-CH", fermer: "Fermer", moisPrecedent: "Mois précédent", moisSuivant: "Mois suivant", choisirDate: "Choisir une date", choisirHeure: "Choisir l'heure",
      aujourdhui: "aujourd'hui", indisponible: "indisponible", heures: "Heure", minutes: "Minutes", taper: "Taper l'heure, par exemple 14:30", valider: "Choisir {heure}",
    },
    envies: "Vos envies",
    fait: "C'est réservé",
    faitTexte: "La confirmation arrive par e-mail, avec le lieu, l'heure et un fichier pour votre agenda.",
    demoSansEmail: "Cave de démonstration : aucun e-mail ne part vers les visiteurs.",
    demande: "Demande envoyée",
    demandeTexte: (h) => `La cave vous répond ${h === null ? "avant la visite" : `sous ${delai(h, "fr")}`}. Vos places sont gardées en attendant.`,
    devis: "Demande envoyée",
    devisFin: "La cave vous envoie une proposition et un prix par e-mail.",
    encore: "Faire une autre réservation",
    erreurPage: "Cette page n’a pas pu s’afficher.",
    reessayer: "Réessayer",
    voirReservation: "Voir ma réservation",
    voirDemande: "Voir ma demande",
    reverifiees: "Les places viennent d'être vérifiées.",
    enFrancais: "En français",
    par: "Réservation par EnCave",
    conditions: "Mentions légales et conditions",
    confidentialite: "Confidentialité",
    langue: "Langue",
    fermer: "Fermer",
    personnes: (n) => `${n} ${n > 1 ? "personnes" : "personne"}`,
    refus: {
      indisponible: "Ce créneau n'est plus disponible. Choisissez-en un autre.",
      places: "Il n'y a plus assez de places sur ce créneau. Choisissez-en un autre.",
      personnes: "Ce nombre de personnes n'est pas possible pour cette offre.",
      nom: "Indiquez votre prénom et votre nom.",
      email: "Indiquez une adresse e-mail valable.",
      robot: "Votre demande n'a pas pu être vérifiée. Réessayez dans un instant.",
      limite: "Vous avez déjà fait plusieurs réservations à l'instant. Réessayez plus tard ou appelez la cave.",
      expire: "La page est restée ouverte trop longtemps. Vérifiez vos informations et validez à nouveau.",
      conditions: "La cave a modifié cette offre entre-temps. Vérifiez le prix et refaites votre choix, puis continuez.",
      date: "Choisissez une date et une heure à venir.",
    },
    introuvable: "Cette page de réservation n'existe pas.",
  },
  de: {
    reserver: "Buchen",
    etapes: ["Angebot", "Datum", "Personen", "Kontakt"],
    etapeSur: (n, t) => `Schritt ${n} von ${t}`,
    etapeRetour: "Zurück zum Schritt",
    choisirOffre: "Was möchten Sie erleben?",
    aucuneOffre: "Im Moment ist kein Angebot online buchbar.",
    fermeture: date => `Weinkeller bis einschliesslich ${date} geschlossen`,
    ferme: "An diesem Tag geschlossen",
    quand: "Wählen Sie Datum und Uhrzeit",
    suivant: "Weiter",
    retour: "Zurück",
    moisPrecedent: "Vorheriger Monat",
    moisSuivant: "Nächster Monat",
    parPersonne: "/ Pers.",
    parGroupe: "/ Gruppe",
    gratuit: "Kostenlos",
    surDevis: "Auf Anfrage",
    places: (n) => `${n} ${n > 1 ? "Plätze" : "Platz"}`,
    plusQue: "Nur noch",
    complet: "Ausgebucht",
    sansVisite: "Nicht buchbar",
    aucunCreneau: "An diesem Tag gibt es keinen Termin.",
    choisirJour: "Wählen Sie einen fett markierten Tag.",
    aucunJour: "In diesem Monat ist kein Tag frei.",
    minMax: (a, b) => (a === b ? `${a} Personen` : `${a} bis ${b} Personen`),
    adultes: "Erwachsene",
    moins: "Einen weniger",
    plusUn: "Einen mehr",
    enfants: (age) => `Kinder (bis ${age} Jahre)`,
    options: "Zusatzangebote",
    total: "Total",
    nom: "Vor- und Nachname",
    email: "E-Mail",
    telephone: "Telefon (freiwillig)",
    remarque: "Eine Bemerkung? (freiwillig)",
    accord: "Ich möchte gern ein paar Mal im Jahr Neuigkeiten vom Weinkeller erhalten.",
    titrePersonnes: "Wie viele Personen kommen?",
    titreCoord: "Ihre Angaben",
    annulation: (h) => (h > 0 ? `Kostenlose Stornierung bis ${delai(h, "de")} vorher.` : "Kostenlose Stornierung bis zur letzten Minute."),
    immediate: "Sofortige Bestätigung.",
    parLaCave: (h) => `Der Weinkeller bestätigt Ihre Anfrage ${h === null ? "vor dem Besuch" : delaiInnert(h)}.`,
    devisTexte: "Der Weinkeller sendet Ihnen ein Angebot mit Preis per E-Mail.",
    surPlace: "Sie bezahlen vor Ort.",
    payerComplet: (m) => `Sie bezahlen ${m} jetzt, mit TWINT oder Karte.`,
    payerAcompte: (a, s) => `Sie bezahlen jetzt eine Anzahlung von ${a}, mit TWINT oder Karte; den Restbetrag von ${s} vor Ort.`,
    payer: (m) => `Bezahlen · ${m}`,
    paiementTitre: "Zahlung",
    paiementTenue: (n) => `Ihre Plätze bleiben ${n} Minuten für Sie reserviert, solange Sie bezahlen.`,
    paiementEssai: "Demomodus: Es wird nichts belastet.",
    paiementTwint: "Mit TWINT bezahlen",
    paiementCarte: "Mit Karte bezahlen",
    paiementSurPlace: "Die Online-Zahlung ist nicht verfügbar. Bitte kontaktieren Sie das Weingut, um Ihre Reservierung zu bestätigen.",
    paiementExpire: "Die Zahlungsfrist ist abgelaufen und Ihre Plätze sind nicht mehr reserviert. Sie haben nicht bezahlt? Dann können Sie erneut buchen. Sie haben soeben bezahlt? Warten Sie bitte auf unsere E-Mail, bevor Sie erneut buchen: Sie bestätigt Ihren Besuch, wenn noch Platz ist, sonst erhalten Sie den ganzen Betrag zurück.",
    paiementFait: "Diese Buchung ist bereits bezahlt.",
    paiementStripe: (twint) => (twint ? "Sie bezahlen auf der sicheren Seite von Stripe, mit TWINT oder Karte. Das Geld geht direkt an den Weinkeller." : "Sie bezahlen mit Karte auf der sicheren Seite von Stripe. Das Geld geht direkt an den Weinkeller."),
    paiementTest: "Testmodus: Es wird kein echtes Geld belastet.",
    paiementAttente: "Ihre Zahlung wird bestätigt. Laden Sie diese Seite gleich neu.",
    paiementErreur: "Die Zahlungsseite konnte nicht geöffnet werden. Bitte versuchen Sie es gleich noch einmal.",
    age: (ans) => `Die Weindegustation ist Personen ab ${ans} Jahren vorbehalten.`,
    confirmer: (m) => (m ? `Buchen · ${m}` : "Buchen"),
    envoyerDemande: "Anfrage senden",
    dateSouhaitee: "Gewünschtes Datum",
    heureSouhaitee: "Gewünschte Uhrzeit",
    choix: {
      locale: "de-CH", fermer: "Schliessen", moisPrecedent: "Vorheriger Monat", moisSuivant: "Nächster Monat", choisirDate: "Datum wählen", choisirHeure: "Uhrzeit wählen",
      aujourdhui: "heute", indisponible: "nicht verfügbar", heures: "Stunde", minutes: "Minuten", taper: "Uhrzeit eingeben, zum Beispiel 14:30", valider: "{heure} wählen",
    },
    envies: "Ihre Wünsche",
    fait: "Ihre Buchung ist bestätigt",
    faitTexte: "Die Bestätigung kommt per E-Mail, mit Ort, Uhrzeit und einer Datei für Ihren Kalender.",
    demoSansEmail: "Demo-Weinkeller: Es werden keine E-Mails an Gäste verschickt.",
    demande: "Anfrage gesendet",
    demandeTexte: (h) => `Der Weinkeller antwortet Ihnen ${h === null ? "vor dem Besuch" : delaiInnert(h)}. Ihre Plätze bleiben bis dahin für Sie reserviert.`,
    devis: "Anfrage gesendet",
    devisFin: "Der Weinkeller sendet Ihnen ein Angebot mit Preis per E-Mail.",
    encore: "Weitere Buchung",
    erreurPage: "Diese Seite konnte nicht angezeigt werden.",
    reessayer: "Erneut versuchen",
    voirReservation: "Meine Buchung ansehen",
    voirDemande: "Meine Anfrage ansehen",
    reverifiees: "Die Plätze wurden soeben geprüft.",
    enFrancais: "Auf Französisch",
    par: "Buchung mit EnCave",
    conditions: "Impressum und Bedingungen",
    confidentialite: "Datenschutz",
    langue: "Sprache",
    fermer: "Schliessen",
    personnes: (n) => `${n} ${n > 1 ? "Personen" : "Person"}`,
    refus: {
      indisponible: "Dieser Termin ist nicht mehr verfügbar. Bitte wählen Sie einen anderen.",
      places: "Für diesen Termin gibt es nicht mehr genug Plätze. Bitte wählen Sie einen anderen.",
      personnes: "Diese Personenzahl ist für dieses Angebot nicht möglich.",
      nom: "Bitte geben Sie Vor- und Nachnamen an.",
      email: "Bitte geben Sie eine gültige E-Mail-Adresse an.",
      robot: "Ihre Anfrage konnte nicht geprüft werden. Bitte versuchen Sie es gleich nochmals.",
      limite: "Sie haben soeben schon mehrere Buchungen gemacht. Versuchen Sie es später oder rufen Sie den Weinkeller an.",
      expire: "Die Seite war zu lange offen. Prüfen Sie Ihre Angaben und bestätigen Sie nochmals.",
      conditions: "Die Kellerei hat dieses Angebot inzwischen geändert. Prüfen Sie den Preis, wählen Sie nochmals aus und fahren Sie dann fort.",
      date: "Bitte wählen Sie ein Datum und eine Uhrzeit in der Zukunft.",
    },
    introuvable: "Diese Buchungsseite gibt es nicht.",
  },
  en: {
    reserver: "Book",
    etapes: ["Experience", "Date", "Guests", "Details"],
    etapeSur: (n, t) => `Step ${n} of ${t}`,
    etapeRetour: "Back to step",
    choisirOffre: "What would you like to do?",
    aucuneOffre: "No experience can be booked online at the moment.",
    fermeture: date => `Winery closed through ${date}`,
    ferme: "Closed on this day",
    quand: "Choose a date and time",
    suivant: "Continue",
    retour: "Back",
    moisPrecedent: "Previous month",
    moisSuivant: "Next month",
    parPersonne: "/ person",
    parGroupe: "/ group",
    gratuit: "Free",
    surDevis: "On request",
    places: (n) => `${n} left`,
    plusQue: "Only",
    complet: "Full",
    sansVisite: "Not bookable",
    aucunCreneau: "No time slot on that day.",
    choisirJour: "Choose a day in bold.",
    aucunJour: "No free day this month.",
    minMax: (a, b) => (a === b ? `${a} guests` : `${a} to ${b} guests`),
    adultes: "Adults",
    moins: "Remove one",
    plusUn: "Add one",
    enfants: (age) => `Children (up to ${age})`,
    options: "Extras",
    total: "Total",
    nom: "First and last name",
    email: "Email",
    telephone: "Phone (optional)",
    remarque: "Anything to add? (optional)",
    accord: "I'm happy to hear from the cellar a few times a year.",
    titrePersonnes: "How many of you are coming?",
    titreCoord: "Your details",
    annulation: (h) => (h > 0 ? `Free cancellation up to ${delai(h, "en")} before.` : "Free cancellation until the last minute."),
    immediate: "Instant confirmation.",
    parLaCave: (h) => `The cellar confirms your request ${h === null ? "before the visit" : `within ${delai(h, "en")}`}.`,
    devisTexte: "The cellar will email you a proposal and a price.",
    surPlace: "You pay at the cellar.",
    payerComplet: (m) => `You pay ${m} now, by TWINT or card.`,
    payerAcompte: (a, s) => `You pay a deposit of ${a} now, by TWINT or card; the balance of ${s} at the cellar.`,
    payer: (m) => `Pay · ${m}`,
    paiementTitre: "Payment",
    paiementTenue: (n) => `We hold your places for ${n} minutes while you pay.`,
    paiementEssai: "Demo mode: nothing is charged.",
    paiementTwint: "Pay with TWINT",
    paiementCarte: "Pay by card",
    paiementSurPlace: "Online payment is unavailable. Please contact the winery to confirm your booking.",
    paiementExpire: "The payment time has run out and your places are no longer reserved. Haven't paid? You can book again. Just paid? Please wait for our email before booking again: it confirms your visit if there is still room, otherwise you are refunded in full.",
    paiementFait: "This booking is already paid.",
    paiementStripe: (twint) => (twint ? "You pay on Stripe's secure page, with TWINT or by card. The money goes straight to the cellar." : "You pay by card on Stripe's secure page. The money goes straight to the cellar."),
    paiementTest: "Test mode: no real money is charged.",
    paiementAttente: "Your payment is being confirmed. Reload this page in a moment.",
    paiementErreur: "The payment page could not open. Please try again in a moment.",
    age: (ans) => `Wine tasting is for people aged ${ans} and over.`,
    confirmer: (m) => (m ? `Book · ${m}` : "Book"),
    envoyerDemande: "Send request",
    dateSouhaitee: "Preferred date",
    heureSouhaitee: "Preferred time",
    choix: {
      locale: "en-GB", fermer: "Close", moisPrecedent: "Previous month", moisSuivant: "Next month", choisirDate: "Choose a date", choisirHeure: "Choose a time",
      aujourdhui: "today", indisponible: "unavailable", heures: "Hour", minutes: "Minutes", taper: "Type the time, for example 14:30", valider: "Choose {heure}",
    },
    envies: "Your wishes",
    fait: "You're booked",
    faitTexte: "A confirmation email is on its way, with the place, the time and a calendar file.",
    demoSansEmail: "Demo cellar: no emails are sent to visitors.",
    demande: "Request sent",
    demandeTexte: (h) => `The cellar will reply ${h === null ? "before the visit" : `within ${delai(h, "en")}`}. We keep your places for you until then.`,
    devis: "Request sent",
    devisFin: "The cellar will email you a proposal and a price.",
    encore: "Make another booking",
    erreurPage: "This page couldn’t be displayed.",
    reessayer: "Try again",
    voirReservation: "See my booking",
    voirDemande: "See my request",
    reverifiees: "Availability was just checked.",
    enFrancais: "In French",
    par: "Booking by EnCave",
    conditions: "Legal notice and terms",
    confidentialite: "Privacy",
    langue: "Language",
    fermer: "Close",
    personnes: (n) => `${n} ${n > 1 ? "guests" : "guest"}`,
    refus: {
      indisponible: "This time slot is no longer available. Please choose another one.",
      places: "There are not enough places left on this time slot. Please choose another one.",
      personnes: "This number of guests is not possible for this experience.",
      nom: "Please enter your first and last name.",
      email: "Please enter a valid email address.",
      robot: "Your request could not be checked. Please try again in a moment.",
      limite: "You have just made several bookings. Please try again later or call the cellar.",
      expire: "The page stayed open too long. Check your details and confirm again.",
      conditions: "The winery has changed this offer in the meantime. Check the price and make your choice again, then continue.",
      date: "Please choose a date and time in the future.",
    },
    introuvable: "This booking page does not exist.",
  },
};
