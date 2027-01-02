/**
 * Ce que deviennent les données d'un visiteur qui réserve (`/r/<cave>/confidentialite`), en français, allemand et anglais.
 * La cave est responsable de ces données, EnCave les traite pour elle : le fond suit la politique d'EnCave
 * (`/confidentialite`, D-159), réduite à ce qui concerne le visiteur. Quand l'une change sur le fond, l'autre aussi.
 */
import type { Langue } from "@/domaine/offres/choix";
import { contactPublic, type CaveConditions, type Section } from "./conditions";
import { EDITEUR } from "@/lib/editeur";
import { PRESTATAIRES } from "@/lib/prestataires";

type CaveConfidentialite = Pick<CaveConditions, "nom" | "raisonSociale" | "adresse" | "email" | "telephone">;

type Textes = {
  titre: string;
  qui: string;
  quiLignes: (cave: string) => string[];
  quoi: string;
  quoiLignes: string[];
  ia: string;
  iaLignes: string[];
  prestataires: string;
  prestatairesFin: string[];
  cookies: string;
  cookiesLignes: string[];
  duree: string;
  dureeLignes: string[];
  droits: string;
  droitsLignes: (email: string) => string[];
};

const TEXTES: Record<Langue, Textes> = {
  fr: {
    titre: "Politique de confidentialité",
    qui: "Qui est responsable",
    quiLignes: (cave) => [`${cave} est responsable des données de votre réservation. EnCave fournit l'outil de réservation et traite ces données pour la cave.`],
    quoi: "Vos données et leur usage",
    quoiLignes: [
      "Votre nom, votre e-mail, votre téléphone, votre langue, votre visite, vos messages et vos remarques servent à organiser la visite et à vous écrire à son sujet.",
      "La cave vous envoie des nouvelles seulement si vous l'avez accepté.",
      "Aucune donnée n'est vendue ni utilisée pour de la publicité. Une cave ne voit jamais les réservations ni les visiteurs d'une autre.",
      "Pour limiter les abus, EnCave garde votre adresse IP seulement sous forme d'empreinte. L'hébergeur tient aussi ses propres journaux techniques.",
      "Si une page tombe en panne, EnCave reçoit un rapport technique : la page, l'erreur et le type d'appareil. Ni votre nom, ni votre contact, ni vos messages.",
    ],
    ia: "L'intelligence artificielle",
    iaLignes: [
      "Si vous écrivez à la cave, une IA peut lire votre message, le traduire et préparer une réponse. La cave décide, ou choisit elle-même les réponses qui partent toutes seules.",
      "La cave a aussi un assistant IA pour gérer ses réservations. Quand elle lui pose une question, il peut lire votre nom, votre contact, votre visite et vos remarques.",
      "Tout est traité en Europe et n'est pas conservé par les fournisseurs d'IA.",
    ],
    prestataires: "Qui reçoit des données",
    prestatairesFin: [
      "Des sociétés américaines peuvent, dans certains cas, accéder aux données depuis les États-Unis, où leur protection n'est pas toujours la même qu'en Suisse. Les contrats de Neon et d'OpenRouter prévoient pour cela les clauses contractuelles types de l'Union européenne. Pour les autres prestataires, écrivez à EnCave.",
      "Si la cave relie son agenda Google ou Outlook, ses réservations y apparaissent aussi.",
    ],
    cookies: "Cookies",
    cookiesLignes: ["Cette page ne pose que des cookies utiles : garder votre saisie en cours, et savoir pendant une journée que vous venez d'un assistant IA. Pas de publicité ni de mesure d'audience."],
    duree: "Combien de temps",
    dureeLignes: [
      "Les données restent tant que la cave utilise EnCave, puis elles lui sont remises et effacées. Les copies de sauvegarde sont effacées après 30 jours. Ce que la loi oblige à garder, comme les pièces comptables, reste le temps qu'elle fixe.",
    ],
    droits: "Vos droits",
    droitsLignes: (email) => [
      `Vous pouvez demander à voir vos données, à les corriger, à les recevoir ou à les faire effacer. Adressez-vous à la cave. Vous pouvez aussi écrire à EnCave (${email}), qui transmet votre demande à la cave.`,
      "Vous pouvez aussi vous adresser au Préposé fédéral à la protection des données (www.edoeb.admin.ch), ou à l'autorité de votre pays si vous vivez dans l'Union européenne.",
    ],
  },
  de: {
    titre: "Datenschutzerklärung",
    qui: "Wer verantwortlich ist",
    quiLignes: (cave) => [`${cave} ist für die Daten Ihrer Buchung verantwortlich. EnCave stellt das Buchungswerkzeug bereit und bearbeitet diese Daten im Auftrag des Weinkellers.`],
    quoi: "Ihre Daten und wozu sie dienen",
    quoiLignes: [
      "Ihr Name, Ihre E-Mail-Adresse, Ihre Telefonnummer, Ihre Sprache, Ihr Besuch, Ihre Nachrichten und Ihre Bemerkungen dienen dazu, den Besuch zu organisieren und Ihnen dazu zu schreiben.",
      "Neuigkeiten schickt Ihnen der Weinkeller nur, wenn Sie zugestimmt haben.",
      "Daten werden weder verkauft noch für Werbung verwendet. Ein Weinkeller sieht nie die Buchungen oder Gäste eines anderen.",
      "Zum Schutz vor Missbrauch speichert EnCave Ihre IP-Adresse nur als Prüfwert (Hash). Der Hosting-Anbieter führt zudem eigene technische Protokolle.",
      "Fällt eine Seite aus, erhält EnCave einen technischen Bericht: die Seite, den Fehler und die Art des Geräts. Weder Ihren Namen noch Ihre Kontaktdaten oder Nachrichten.",
    ],
    ia: "Künstliche Intelligenz",
    iaLignes: [
      "Wenn Sie dem Weinkeller schreiben, kann eine KI Ihre Nachricht lesen, übersetzen und eine Antwort vorbereiten. Der Weinkeller entscheidet, oder er legt selbst fest, welche Antworten automatisch verschickt werden.",
      "Der Weinkeller hat auch einen KI-Assistenten für seine Buchungen. Stellt er ihm eine Frage, kann der Assistent Ihren Namen, Ihre Kontaktdaten, Ihren Besuch und Ihre Bemerkungen lesen.",
      "Alles wird in Europa verarbeitet und von den KI-Anbietern nicht gespeichert.",
    ],
    prestataires: "Wer Daten erhält",
    prestatairesFin: [
      "Amerikanische Unternehmen können in bestimmten Fällen aus den USA auf die Daten zugreifen, wo der Datenschutz nicht immer dem der Schweiz entspricht. Die Verträge von Neon und OpenRouter sehen dafür die Standardvertragsklauseln der Europäischen Union vor. Zu den anderen Dienstleistern gibt EnCave Auskunft.",
      "Verbindet der Weinkeller seinen Google- oder Outlook-Kalender, erscheinen seine Buchungen auch dort.",
    ],
    cookies: "Cookies",
    cookiesLignes: ["Diese Seite setzt nur notwendige Cookies: um Ihre Eingaben zu behalten und um einen Tag lang zu wissen, dass Sie über einen KI-Assistenten gekommen sind. Keine Werbung, keine Besucherstatistik."],
    duree: "Wie lange",
    dureeLignes: [
      "Die Daten bleiben gespeichert, solange der Weinkeller EnCave nutzt. Danach werden sie ihm übergeben und gelöscht. Sicherungskopien werden nach 30 Tagen gelöscht. Was gesetzlich aufbewahrt werden muss, zum Beispiel Buchhaltungsbelege, bleibt so lange, wie das Gesetz es verlangt.",
    ],
    droits: "Ihre Rechte",
    droitsLignes: (email) => [
      `Sie können Ihre Daten einsehen, berichtigen, erhalten oder löschen lassen. Wenden Sie sich an den Weinkeller. Sie können auch EnCave schreiben (${email}); EnCave leitet Ihr Anliegen an den Weinkeller weiter.`,
      "Sie können sich auch an den Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten wenden (www.edoeb.admin.ch) oder, wenn Sie in der Europäischen Union leben, an die Behörde Ihres Landes.",
    ],
  },
  en: {
    titre: "Privacy policy",
    qui: "Who is responsible",
    quiLignes: (cave) => [`${cave} is responsible for the data in your booking. EnCave provides the booking tool and processes this data for the cellar.`],
    quoi: "Your data and how it is used",
    quoiLignes: [
      "Your name, email, phone number, language, visit, messages and comments are used to organise the visit and to write to you about it.",
      "The cellar only sends you news if you have agreed to it.",
      "No data is sold or used for advertising. A cellar never sees another cellar's bookings or visitors.",
      "To limit abuse, EnCave stores your IP address only as a hash. The hosting provider also keeps its own technical logs.",
      "If a page breaks, EnCave receives a technical report: the page, the error and the type of device. Not your name, contact details or messages.",
    ],
    ia: "Artificial intelligence",
    iaLignes: [
      "If you write to the cellar, an AI may read your message, translate it and draft a reply. The cellar decides, or chooses which replies are sent automatically.",
      "The cellar also has an AI assistant to manage its bookings. When the cellar asks it a question, it may read your name, contact details, visit and comments.",
      "Everything is processed in Europe and is not kept by the AI providers.",
    ],
    prestataires: "Who receives data",
    prestatairesFin: [
      "In some cases, US companies may access the data from the United States, where data protection is not always the same as in Switzerland. The contracts with Neon and OpenRouter include the European Union's standard contractual clauses for this. For the other providers, write to EnCave.",
      "If the cellar connects its Google or Outlook calendar, its bookings also appear there.",
    ],
    cookies: "Cookies",
    cookiesLignes: ["This page only sets useful cookies: to keep what you have typed, and to know for one day that you came from an AI assistant. No advertising and no audience tracking."],
    duree: "How long",
    dureeLignes: [
      "Data is kept for as long as the cellar uses EnCave, then handed over to the cellar and deleted. Backups are deleted after 30 days. Anything the law requires to be kept, such as accounting records, is kept for as long as the law says.",
    ],
    droits: "Your rights",
    droitsLignes: (email) => [
      `You can ask to see your data, correct it, receive it or have it deleted. Contact the cellar. You can also write to EnCave (${email}), which will pass your request on to the cellar.`,
      "You can also contact the Federal Data Protection and Information Commissioner (www.edoeb.admin.ch), or the authority in your country if you live in the European Union.",
    ],
  },
};

export const titreConfidentialite = (langue: Langue) => TEXTES[langue].titre;

/** Les sections de la page, dans la langue du visiteur. */
export function sectionsConfidentialite(cave: CaveConfidentialite, langue: Langue): Section[] {
  const T = TEXTES[langue];
  const responsable = cave.raisonSociale.trim() || cave.nom;
  const sep = langue === "fr" ? " : " : ": ";
  return [
    { titre: T.qui, lignes: [...T.quiLignes(responsable), cave.adresse, ...contactPublic(cave, langue)].filter(Boolean) },
    { titre: T.quoi, lignes: T.quoiLignes },
    { titre: T.ia, lignes: T.iaLignes },
    { titre: T.prestataires, lignes: [...PRESTATAIRES.map((p) => `${p.nom[langue]}${sep}${p.role[langue]} (${p.ou[langue]}).`), ...T.prestatairesFin] },
    { titre: T.cookies, lignes: T.cookiesLignes },
    { titre: T.duree, lignes: T.dureeLignes },
    { titre: T.droits, lignes: T.droitsLignes(EDITEUR.email) },
  ];
}
