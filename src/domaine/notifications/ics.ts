/**
 * E4.1 — Le fichier d'agenda joint à la confirmation (iCalendar, RFC 5545).
 * Les heures sont écrites en UTC (suffixe Z) : chaque agenda les affiche dans le fuseau de son propriétaire.
 */

const echapper = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

const horodatage = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** RFC 5545, 3.1 : une ligne de plus de 75 octets continue sur la suivante, précédée d'une espace. */
function replier(ligne: string): string {
  const morceaux: string[] = [];
  let reste = ligne;
  let limite = 75;
  while (new TextEncoder().encode(reste).length > limite) {
    let n = limite;
    while (new TextEncoder().encode(reste.slice(0, n)).length > limite) n--;
    morceaux.push(reste.slice(0, n));
    reste = reste.slice(n);
    limite = 74; // la suite commence par une espace
  }
  morceaux.push(reste);
  return morceaux.join("\r\n ");
}

export function fichierAgenda(e: {
  uid: string;
  debut: Date;
  /** Inconnue (durée variable) : l'événement n'a pas d'heure de fin inventée. */
  dureeMinutes: number | null;
  titre: string;
  lieu: string;
  description: string;
  maintenant: Date;
}): string {
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EnCave//Reservations//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${horodatage(e.maintenant)}`,
    `DTSTART:${horodatage(e.debut)}`,
    ...(e.dureeMinutes ? [`DTEND:${horodatage(new Date(e.debut.getTime() + e.dureeMinutes * 60_000))}`] : []),
    `SUMMARY:${echapper(e.titre)}`,
    ...(e.lieu ? [`LOCATION:${echapper(e.lieu)}`] : []),
    ...(e.description ? [`DESCRIPTION:${echapper(e.description)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lignes.map(replier).join("\r\n") + "\r\n";
}
