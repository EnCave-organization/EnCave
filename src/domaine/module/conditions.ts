/**
 * TWINT (Stripe) — Les mentions légales et les conditions de réservation de la cave, sur sa page (`/r/<cave>/conditions`),
 * en français, allemand et anglais (règle E4 : un visiteur germanophone ne lit aucun mot de français).
 * Elles disent les règles qu'EnCave applique vraiment : délai d'annulation de chaque offre, remboursements (E8.3),
 * âge minimum (D-074). Les conditions propres à la cave s'ajoutent à la fin, dans la langue où elle les a écrites.
 */
import type { Langue } from "@/domaine/offres/choix";
import type { ModePaiement } from "@/domaine/paiement/choix";
import { delai } from "@/domaine/notifications/textes";
import { estFormeJuridique, type FormeJuridique } from "@/domaine/caves/mentions";

export type CaveConditions = {
  nom: string;
  raisonSociale: string;
  formeJuridique: string;
  adresse: string;
  email: string | null;
  telephone: string | null;
  ageMinimum: number;
  conditionsParticulieres: string;
};

export type OffreConditions = { titre: string; annulationGratuiteHeures: number; modePaiement: ModePaiement };

export type Section = { titre: string; lignes: string[] };

const FORMES: Record<Langue, Record<FormeJuridique, string>> = {
  fr: { raison_individuelle: "raison individuelle", societe_simple: "société simple", sarl: "Sàrl", sa: "SA", cooperative: "société coopérative", association: "association" },
  de: { raison_individuelle: "Einzelunternehmen", societe_simple: "einfache Gesellschaft", sarl: "GmbH", sa: "AG", cooperative: "Genossenschaft", association: "Verein" },
  en: { raison_individuelle: "sole proprietorship", societe_simple: "simple partnership", sarl: "limited liability company (Sàrl)", sa: "company limited by shares (SA)", cooperative: "cooperative", association: "association" },
};

type Textes = {
  titre: string;
  qui: string;
  exploitant: (nom: string, forme: string | null) => string;
  adresse: string;
  email: string;
  telephone: string;
  role: (cave: string) => string;
  prix: string;
  prixLigne: string;
  reservation: string;
  reservationLignes: string[];
  paiement: string;
  paiementSurPlace: string;
  paiementEnLigne: string;
  annulation: string;
  annulationLien: string;
  annulationOffre: (titre: string, heures: number) => string;
  annulationRemboursement: string;
  annulationCave: string;
  age: string;
  ageLigne: (ans: number) => string;
  donnees: string;
  donneesLignes: string[];
  particulieres: string;
  enFrancais: string;
};

const TEXTES: Record<Langue, Textes> = {
  fr: {
    titre: "Mentions légales et conditions de réservation",
    qui: "Qui vous reçoit",
    exploitant: (nom, forme) => (forme ? `${nom} (${forme})` : nom),
    adresse: "Adresse",
    email: "E-mail",
    telephone: "Téléphone",
    role: (cave) => `${cave} organise les visites et dégustations réservées sur cette page et en est responsable. EnCave fournit l'outil de réservation.`,
    prix: "Prix",
    prixLigne: "Les prix sont en francs suisses (CHF), TVA incluse.",
    reservation: "Réservation",
    reservationLignes: [
      "Une offre « confirmée tout de suite » est réservée dès l'envoi du formulaire : vous recevez une confirmation par e-mail.",
      "Une offre sur demande est réservée quand la cave l'accepte : vous recevez alors un e-mail. Pour un groupe, la cave peut d'abord vous proposer un prix.",
    ],
    paiement: "Paiement",
    paiementSurPlace: "Selon l'offre, vous payez sur place, à la cave.",
    paiementEnLigne: "Pour certaines offres, vous payez en ligne à la réservation (acompte ou total), par TWINT ou par carte, sur la page sécurisée de Stripe. L'argent va directement à la cave.",
    annulation: "Annulation et changement",
    annulationLien: "Vous pouvez annuler ou changer l'heure avec le lien personnel reçu par e-mail, ou en appelant la cave.",
    annulationOffre: (titre, h) => (h > 0 ? `${titre} : annulation gratuite jusqu'à ${delai(h, "fr")} avant.` : `${titre} : annulation gratuite jusqu'à la dernière minute.`),
    annulationRemboursement: "Un paiement en ligne est remboursé en entier si vous annulez dans ce délai. Après ce délai, ou si vous ne venez pas, il n'est pas remboursé.",
    annulationCave: "Si la cave annule, vous êtes toujours remboursé en entier.",
    age: "Âge",
    ageLigne: (ans) => `Le vin n'est servi qu'aux personnes de ${ans} ans et plus.`,
    donnees: "Vos données",
    donneesLignes: [
      "Votre nom, votre e-mail et votre téléphone servent à gérer votre réservation et à vous écrire à son sujet. Ils ne sont jamais vendus.",
      "Ils sont hébergés en Europe (Francfort) par EnCave, pour la cave. Pour les consulter ou les faire effacer, écrivez à la cave.",
    ],
    particulieres: "Conditions de la cave",
    enFrancais: "",
  },
  de: {
    titre: "Impressum und Buchungsbedingungen",
    qui: "Gastgeber",
    exploitant: (nom, forme) => (forme ? `${nom} (${forme})` : nom),
    adresse: "Adresse",
    email: "E-Mail",
    telephone: "Telefon",
    role: (cave) => `${cave} organisiert die auf dieser Seite gebuchten Besuche und Degustationen und ist dafür verantwortlich. EnCave stellt das Buchungswerkzeug bereit.`,
    prix: "Preise",
    prixLigne: "Alle Preise in Schweizer Franken (CHF), inklusive MWST.",
    reservation: "Buchung",
    reservationLignes: [
      "Ein sofort bestätigtes Angebot ist mit dem Absenden des Formulars gebucht: Sie erhalten eine Bestätigung per E-Mail.",
      "Ein Angebot auf Anfrage ist gebucht, sobald der Weinkeller zusagt: Sie erhalten dann eine E-Mail. Für Gruppen kann der Weinkeller zuerst einen Preis vorschlagen.",
    ],
    paiement: "Bezahlung",
    paiementSurPlace: "Je nach Angebot bezahlen Sie vor Ort im Weinkeller.",
    paiementEnLigne: "Bei manchen Angeboten bezahlen Sie bei der Buchung online (Anzahlung oder Gesamtbetrag), mit TWINT oder Karte, auf der sicheren Seite von Stripe. Das Geld geht direkt an den Weinkeller.",
    annulation: "Stornierung und Änderung",
    annulationLien: "Sie können mit dem persönlichen Link aus der E-Mail stornieren oder die Uhrzeit ändern, oder den Weinkeller anrufen.",
    annulationOffre: (titre, h) => (h > 0 ? `${titre}: kostenlose Stornierung bis ${delai(h, "de")} vorher.` : `${titre}: kostenlose Stornierung bis zur letzten Minute.`),
    annulationRemboursement: "Eine Online-Zahlung wird vollständig erstattet, wenn Sie innerhalb dieser Frist stornieren. Danach, oder wenn Sie nicht erscheinen, wird sie nicht erstattet.",
    annulationCave: "Sagt der Weinkeller ab, erhalten Sie immer den vollen Betrag zurück.",
    age: "Alter",
    ageLigne: (ans) => `Wein wird nur an Personen ab ${ans} Jahren ausgeschenkt.`,
    donnees: "Ihre Daten",
    donneesLignes: [
      "Ihr Name, Ihre E-Mail-Adresse und Ihre Telefonnummer dienen zur Verwaltung Ihrer Buchung und zur Kontaktaufnahme dazu. Sie werden nie verkauft.",
      "Sie werden von EnCave für den Weinkeller in Europa (Frankfurt) gespeichert. Für Auskunft oder Löschung schreiben Sie dem Weinkeller.",
    ],
    particulieres: "Bedingungen des Weinkellers",
    enFrancais: "(vom Weinkeller auf Französisch verfasst)",
  },
  en: {
    titre: "Legal notice and booking terms",
    qui: "Your host",
    exploitant: (nom, forme) => (forme ? `${nom} (${forme})` : nom),
    adresse: "Address",
    email: "Email",
    telephone: "Phone",
    role: (cave) => `${cave} runs the visits and tastings booked on this page and is responsible for them. EnCave provides the booking tool.`,
    prix: "Prices",
    prixLigne: "Prices are in Swiss francs (CHF), VAT included.",
    reservation: "Booking",
    reservationLignes: [
      "An instantly confirmed offer is booked as soon as you send the form: you receive a confirmation by email.",
      "An offer on request is booked once the cellar accepts it: you then receive an email. For a group, the cellar may first suggest a price.",
    ],
    paiement: "Payment",
    paiementSurPlace: "Depending on the offer, you pay at the cellar.",
    paiementEnLigne: "For some offers, you pay online when booking (deposit or full amount), with TWINT or by card, on Stripe's secure page. The money goes straight to the cellar.",
    annulation: "Cancelling and changing",
    annulationLien: "You can cancel or change the time with the personal link in your email, or by calling the cellar.",
    annulationOffre: (titre, h) => (h > 0 ? `${titre}: free cancellation up to ${delai(h, "en")} before.` : `${titre}: free cancellation until the last minute.`),
    annulationRemboursement: "An online payment is refunded in full if you cancel within this time. After that, or if you do not come, it is not refunded.",
    annulationCave: "If the cellar cancels, you are always refunded in full.",
    age: "Age",
    ageLigne: (ans) => `Wine is only served to people aged ${ans} and over.`,
    donnees: "Your data",
    donneesLignes: [
      "Your name, email and phone number are used to manage your booking and to write to you about it. They are never sold.",
      "They are stored in Europe (Frankfurt) by EnCave, for the cellar. To see them or have them deleted, write to the cellar.",
    ],
    particulieres: "The cellar's own terms",
    enFrancais: "(written by the cellar in French)",
  },
};

/** TWINT demande un e-mail ou un téléphone : le téléphone d'abord ; l'e-mail seulement sans téléphone (D-112 : le moins publié possible). */
export function contactPublic({ telephone, email }: Pick<CaveConditions, "telephone" | "email">, langue: Langue): string[] {
  const T = TEXTES[langue];
  const sep = langue === "fr" ? " : " : ": ";
  if (telephone?.trim()) return [`${T.telephone}${sep}${telephone.trim()}`];
  return email?.trim() ? [`${T.email}${sep}${email.trim()}`] : [];
}

export const titreConditions = (langue: Langue) => TEXTES[langue].titre;

/** Les sections de la page, dans la langue du visiteur. */
export function sectionsConditions(cave: CaveConditions, offres: OffreConditions[], langue: Langue): Section[] {
  const T = TEXTES[langue];
  // L'espace avant les deux-points est français.
  const sep = langue === "fr" ? " : " : ": ";
  const forme = estFormeJuridique(cave.formeJuridique) ? FORMES[langue][cave.formeJuridique] : null;
  const nomLegal = cave.raisonSociale.trim() || cave.nom;
  const enLigne = offres.some((o) => o.modePaiement === "acompte" || o.modePaiement === "complet");
  const surPlace = offres.some((o) => o.modePaiement === "sur_place") || !enLigne;
  const sections: Section[] = [
    {
      titre: T.qui,
      lignes: [
        T.exploitant(nomLegal, forme),
        `${T.adresse}${sep}${cave.adresse}`,
        ...contactPublic(cave, langue),
        T.role(cave.nom),
      ],
    },
    { titre: T.prix, lignes: [T.prixLigne] },
    { titre: T.reservation, lignes: T.reservationLignes },
    { titre: T.paiement, lignes: [...(surPlace ? [T.paiementSurPlace] : []), ...(enLigne ? [T.paiementEnLigne] : [])] },
    {
      titre: T.annulation,
      lignes: [T.annulationLien, ...offres.map((o) => T.annulationOffre(o.titre, o.annulationGratuiteHeures)), ...(enLigne ? [T.annulationRemboursement, T.annulationCave] : [])],
    },
    { titre: T.age, lignes: [T.ageLigne(cave.ageMinimum)] },
    { titre: T.donnees, lignes: T.donneesLignes },
  ];
  const propres = cave.conditionsParticulieres.trim();
  if (propres) sections.push({ titre: T.particulieres, lignes: [...(T.enFrancais ? [T.enFrancais] : []), ...propres.split(/\n+/).map((l) => l.trim()).filter(Boolean)] });
  return sections;
}
