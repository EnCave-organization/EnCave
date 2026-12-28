/**
 * Qui reçoit des données, pour quoi, et où (docs/technique/architecture.md, « Données et nLPD »).
 * Une seule liste pour la politique d'EnCave (`/confidentialite`) et celle de chaque cave (`/r/<cave>/confidentialite`).
 * Un nouveau prestataire s'annonce 30 jours avant (D-159).
 */
import type { Langue } from "@/domaine/offres/choix";

type Prestataire = { nom: Record<Langue, string>; role: Record<Langue, string>; ou: Record<Langue, string> };
const meme = (nom: string): Record<Langue, string> => ({ fr: nom, de: nom, en: nom });

const EUROPE_ET_USA: Record<Langue, string> = { fr: "Europe et États-Unis", de: "Europa und USA", en: "Europe and the United States" };
const USA_POSSIBLE: Record<Langue, string> = { fr: "États-Unis possible, société américaine", de: "USA möglich, amerikanisches Unternehmen", en: "possibly the United States, US company" };
const FRANCFORT: Record<Langue, string> = { fr: "Francfort, société américaine", de: "Frankfurt, amerikanisches Unternehmen", en: "Frankfurt, US company" };

export const PRESTATAIRES: Prestataire[] = [
  { nom: meme("Vercel"), role: { fr: "héberge l'application et les photos", de: "hostet die Anwendung und die Fotos", en: "hosts the application and the photos" }, ou: FRANCFORT },
  { nom: meme("Neon"), role: { fr: "héberge la base de données", de: "hostet die Datenbank", en: "hosts the database" }, ou: FRANCFORT },
  {
    nom: meme("Brevo"),
    role: { fr: "envoie les e-mails", de: "versendet die E-Mails", en: "sends the emails" },
    ou: { fr: "Union européenne, société française", de: "Europäische Union, französisches Unternehmen", en: "European Union, French company" },
  },
  {
    nom: { fr: "OpenRouter et les modèles d'IA qu'il appelle, dont Mistral", de: "OpenRouter und die damit genutzten KI-Modelle, darunter Mistral", en: "OpenRouter and the AI models it calls, including Mistral" },
    role: {
      fr: "traduit, transcrit une dictée ou un message vocal, lit une demande et répond dans l'assistant",
      de: "übersetzt, schreibt Diktate und Sprachnachrichten ab, liest Anfragen und antwortet im Assistenten",
      en: "translates, transcribes dictation and voice messages, reads requests and answers in the assistant",
    },
    ou: {
      fr: "traitement en Europe, sans conservation, OpenRouter est une société américaine",
      de: "Verarbeitung in Europa, ohne Speicherung, OpenRouter ist ein amerikanisches Unternehmen",
      en: "processed in Europe, not retained, OpenRouter is a US company",
    },
  },
  {
    nom: meme("GitHub"),
    role: {
      fr: "fait chaque nuit la copie de sauvegarde et l'essaie sur une de ses machines, puis la garde chiffrée",
      de: "erstellt jede Nacht die Sicherungskopie, prüft sie auf einem seiner Rechner und bewahrt sie verschlüsselt auf",
      en: "makes the backup every night, tests it on one of its machines, then keeps it encrypted",
    },
    ou: USA_POSSIBLE,
  },
  {
    nom: meme("Sentry"),
    role: {
      fr: "nous prévient quand un écran tombe en panne : la page, l'erreur et le type d'appareil, sans nom, contact ni message",
      de: "meldet uns, wenn eine Seite ausfällt: die Seite, den Fehler und die Art des Geräts, ohne Namen, Kontaktdaten oder Nachrichten",
      en: "alerts us when a screen breaks: the page, the error and the type of device, without names, contact details or messages",
    },
    ou: FRANCFORT,
  },
  { nom: meme("Google (Gmail)"), role: { fr: "reçoit les e-mails adressés à EnCave", de: "empfängt die E-Mails an EnCave", en: "receives the emails sent to EnCave" }, ou: EUROPE_ET_USA },
  {
    nom: meme("Anthropic (Claude)"),
    role: {
      fr: "aide à entretenir EnCave et peut lire des données quand il faut les corriger, les remettre ou les effacer",
      de: "hilft beim Unterhalt von EnCave und kann Daten lesen, wenn sie berichtigt, herausgegeben oder gelöscht werden müssen",
      en: "helps maintain EnCave and may read data when it has to be corrected, handed over or deleted",
    },
    ou: USA_POSSIBLE,
  },
  {
    nom: meme("Stripe"),
    role: { fr: "encaisse, si la cave propose le paiement en ligne", de: "wickelt die Zahlung ab, wenn der Weinkeller Online-Zahlung anbietet", en: "takes the payment, if the cellar offers online payment" },
    ou: EUROPE_ET_USA,
  },
  {
    nom: meme("Meta (WhatsApp)"),
    role: { fr: "transmet les messages, si la cave relie son WhatsApp", de: "übermittelt die Nachrichten, wenn der Weinkeller sein WhatsApp verbindet", en: "carries the messages, if the cellar connects its WhatsApp" },
    ou: EUROPE_ET_USA,
  },
];
