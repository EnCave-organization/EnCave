/**
 * E2.6 — Les noms de fuseau que les agendas écrivent : IANA (Google), noms Windows (Outlook),
 * ou un nom propre au fichier. Tout ce qui est inconnu se lit en heure suisse (règle E2).
 */
import { FUSEAU } from "@/domaine/offres/format";
import { fuseauConnu } from "@/domaine/calendrier/heure";

/** Les noms Windows d'Outlook et leur fuseau IANA (CLDR). L'Europe de l'Ouest et du Centre suit les règles suisses. */
const WINDOWS: Record<string, string> = {
  "w. europe standard time": "Europe/Zurich",
  "central europe standard time": "Europe/Zurich",
  "central european standard time": "Europe/Zurich",
  "romance standard time": "Europe/Zurich",
  "gmt standard time": "Europe/London",
  "greenwich standard time": "Atlantic/Reykjavik",
  "e. europe standard time": "Europe/Chisinau",
  "gtb standard time": "Europe/Bucharest",
  "fle standard time": "Europe/Kiev",
  "turkey standard time": "Europe/Istanbul",
  "russian standard time": "Europe/Moscow",
  "israel standard time": "Asia/Jerusalem",
  "egypt standard time": "Africa/Cairo",
  "south africa standard time": "Africa/Johannesburg",
  "w. central africa standard time": "Africa/Lagos",
  "morocco standard time": "Africa/Casablanca",
  "arab standard time": "Asia/Riyadh",
  "arabian standard time": "Asia/Dubai",
  "india standard time": "Asia/Calcutta",
  "china standard time": "Asia/Shanghai",
  "singapore standard time": "Asia/Singapore",
  "tokyo standard time": "Asia/Tokyo",
  "korea standard time": "Asia/Seoul",
  "w. australia standard time": "Australia/Perth",
  "aus eastern standard time": "Australia/Sydney",
  "e. australia standard time": "Australia/Brisbane",
  "new zealand standard time": "Pacific/Auckland",
  "hawaiian standard time": "Pacific/Honolulu",
  "alaskan standard time": "America/Anchorage",
  "pacific standard time": "America/Los_Angeles",
  "mountain standard time": "America/Denver",
  "us mountain standard time": "America/Phoenix",
  "central standard time": "America/Chicago",
  "eastern standard time": "America/New_York",
  "atlantic standard time": "America/Halifax",
  "newfoundland standard time": "America/St_Johns",
  "e. south america standard time": "America/Sao_Paulo",
  "argentina standard time": "America/Argentina/Buenos_Aires",
  "sa pacific standard time": "America/Bogota",
  "utc": "UTC",
};

/**
 * Le fuseau IANA d'un nom de fuseau d'agenda. Dans l'ordre : un nom IANA, un nom Windows,
 * le lieu que le VTIMEZONE du fichier annonce (`X-LIC-LOCATION`), sinon l'heure suisse.
 */
export function fuseauDe(tzid: string | undefined, lieuxDuFichier: ReadonlyMap<string, string> = new Map()): string {
  if (!tzid) return FUSEAU;
  const nom = tzid.trim().replace(/^"|"$/g, "");
  if (fuseauConnu(nom)) return nom;
  // Un préfixe de bibliothèque : « /mozilla.org/20050126_1/Europe/Paris ».
  const fin = nom.split("/").slice(-2).join("/");
  if (fin !== nom && fuseauConnu(fin)) return fin;
  const windows = WINDOWS[nom.toLowerCase()];
  if (windows) return windows;
  const lieu = lieuxDuFichier.get(nom);
  if (lieu && fuseauConnu(lieu)) return lieu;
  return FUSEAU;
}
