/**
 * E4.1 — Le fichier d'agenda joint à la confirmation (iCalendar, RFC 5545).
 * Les heures sont écrites en UTC (suffixe Z) : chaque agenda les affiche dans le fuseau de son propriétaire.
 */

const echapper = (v: string) => v.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

const horodatage = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/**
 * RFC 5545, 3.1 : une ligne de plus de 75 octets continue sur la suivante, précédée d'une espace.
 * Coupée entre deux caractères, jamais au milieu d'un émoji (« Famille Dupont 🍷 », audit n° 15).
 */
export function replier(ligne: string): string {
  const morceaux: string[] = [];
  let courant = "";
  let octets = 0;
  let limite = 75;
  for (const c of ligne) {
    const n = new TextEncoder().encode(c).length;
    if (octets + n > limite) {
      morceaux.push(courant);
      [courant, octets, limite] = ["", 0, 74]; // la suite commence par une espace
    }
    courant += c;
    octets += n;
  }
  morceaux.push(courant);
  return morceaux.join("\r\n ");
}

/**
 * L'identifiant d'une réservation dans un agenda : le même partout et pour toujours. Tiré de son identifiant et jamais de
 * son numéro : deux caves ont chacune leur N° 1001, et un visiteur peut avoir les deux dans son agenda.
 */
export const uidReservation = (id: string) => `reservation-${id}@encave`;

type EvenementAgenda = {
  uid: string;
  debut: Date;
  /** Inconnue (durée variable) : l'événement n'a pas d'heure de fin inventée. */
  dureeMinutes: number | null;
  titre: string;
  lieu: string;
  description: string;
};

function lignesEvenement(e: EvenementAgenda, maintenant: Date): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${horodatage(maintenant)}`,
    `DTSTART:${horodatage(e.debut)}`,
    ...(e.dureeMinutes ? [`DTEND:${horodatage(new Date(e.debut.getTime() + e.dureeMinutes * 60_000))}`] : []),
    `SUMMARY:${echapper(e.titre)}`,
    ...(e.lieu ? [`LOCATION:${echapper(e.lieu)}`] : []),
    ...(e.description ? [`DESCRIPTION:${echapper(e.description)}`] : []),
    "END:VEVENT",
  ];
}

export function fichierAgenda(e: EvenementAgenda & { maintenant: Date }): string {
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EnCave//Reservations//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...lignesEvenement(e, e.maintenant),
    "END:VCALENDAR",
  ];
  return lignes.map(replier).join("\r\n") + "\r\n";
}

/**
 * E2.6 — Le flux des réservations de la cave, à ajouter à Google Agenda ou Outlook « par URL ».
 * Un événement par réservation, à l'UID stable (`uidReservation`) : une réservation annulée disparaît du flux,
 * l'agenda la retire. Rien de personnel dans un événement : ni e-mail, ni téléphone, ni remarques, ni lien du visiteur.
 */
export function fluxAgenda(f: { nom: string; evenements: EvenementAgenda[]; maintenant: Date }): string {
  const lignes = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EnCave//Reservations//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${echapper(`Réservations · ${f.nom}`)}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...f.evenements.flatMap((e) => lignesEvenement(e, f.maintenant)),
    "END:VCALENDAR",
  ];
  return lignes.map(replier).join("\r\n") + "\r\n";
}

/** « Dégustation · Famille Dupont · 4 pers. » ; une demande pas encore confirmée commence par « À confirmer · ». */
export function titreFlux(r: { offre: string; nom: string; personnes: number; aConfirmer: boolean }): string {
  return `${r.aConfirmer ? "À confirmer · " : ""}${r.offre} · ${r.nom} · ${r.personnes} pers.`;
}
