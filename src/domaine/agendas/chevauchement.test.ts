import { describe, expect, it } from "vitest";
import { lireIcs } from "./lire-ics";
import { creneauxDuJour, DISPONIBILITES_VIDES, type Contexte, type OffreCalendrier } from "@/domaine/calendrier/regles";

/** Du fichier iCal au créneau : un rendez-vous qui touche une partie de la dégustation la bloque (retour 4.4 de Sam). */
const FENETRE = { du: new Date("2026-12-01T00:00:00Z"), au: new Date("2028-01-01T00:00:00Z") };
const agenda = (...evenements: string[]) => ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Test//FR", ...evenements, "END:VCALENDAR", ""].join("\r\n");
const evt = (...lignes: string[]) => ["BEGIN:VEVENT", ...lignes, "END:VEVENT"].join("\r\n");
const offre = (m: Partial<OffreCalendrier> = {}): OffreCalendrier => ({
  id: "A", statut: "publiee", archiveeLe: null, personnesMax: 10, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: "reguliers", ...m,
});
const ctx: Contexte = { maintenant: new Date("2026-12-01T00:00:00Z"), dureeParDefautMinutes: 60 };
const mardi10 = { offreId: "A", jour: 2, heure: "10:00" };

function etat(ics: string, o = offre(), c = ctx, date = "2026-12-08", heure = "10:00") {
  const lu = lireIcs(ics, FENETRE);
  if (!lu.ok) throw new Error("lecture refusée");
  const d = { ...DISPONIBILITES_VIDES, horaires: [mardi10], externes: lu.evenements };
  return creneauxDuJour(o, date, [o], d, c).find((x) => x.heure === heure)!.etat;
}

describe("4.4 agenda relié : chevauchement partiel", () => {
  it("un rendez-vous Google de 10:15 à 11:30 (heure de Zurich) bloque la dégustation de 10:00 à 11:00", () => {
    const ics = agenda(evt("UID:g1@google.com", "DTSTART;TZID=Europe/Zurich:20261208T101500", "DTEND;TZID=Europe/Zurich:20261208T113000", "SUMMARY:Dentiste"));
    expect(etat(ics)).toBe("externe");
  });
  it("le même rendez-vous écrit en UTC bloque aussi", () => {
    const ics = agenda(evt("UID:g2@google.com", "DTSTART:20261208T091500Z", "DTEND:20261208T103000Z"));
    expect(etat(ics)).toBe("externe");
  });
  it("un rendez-vous qui finit à 10:15 bloque, un rendez-vous qui finit à 10:00 ne bloque pas", () => {
    expect(etat(agenda(evt("UID:a", "DTSTART;TZID=Europe/Zurich:20261208T090000", "DTEND;TZID=Europe/Zurich:20261208T101500")))).toBe("externe");
    expect(etat(agenda(evt("UID:b", "DTSTART;TZID=Europe/Zurich:20261208T090000", "DTEND;TZID=Europe/Zurich:20261208T100000")))).toBe("ouvert");
  });
  it("un rendez-vous qui commence à 11:00 pile ne bloque pas", () => {
    expect(etat(agenda(evt("UID:c", "DTSTART;TZID=Europe/Zurich:20261208T110000", "DTEND;TZID=Europe/Zurich:20261208T120000")))).toBe("ouvert");
  });
  it("un rendez-vous qui commence à 10:59 bloque", () => {
    expect(etat(agenda(evt("UID:d", "DTSTART;TZID=Europe/Zurich:20261208T105900", "DTEND;TZID=Europe/Zurich:20261208T120000")))).toBe("externe");
  });
  it("le fuseau compte : 10:15 à New York ne touche pas 10:00 à Zurich", () => {
    expect(etat(agenda(evt("UID:e", "DTSTART;TZID=America/New_York:20261208T101500", "DTEND;TZID=America/New_York:20261208T113000")))).toBe("ouvert");
  });
  it("un rendez-vous répété chaque mardi à 10:15 bloque le mardi suivant", () => {
    const ics = agenda(evt("UID:r@google.com", "DTSTART;TZID=Europe/Zurich:20261201T101500", "DTEND;TZID=Europe/Zurich:20261201T113000", "RRULE:FREQ=WEEKLY;BYDAY=TU"));
    expect(etat(ics)).toBe("externe");
  });
  it("une occurrence retirée (EXDATE) d'une série ne bloque plus", () => {
    const ics = agenda(evt("UID:r2@google.com", "DTSTART;TZID=Europe/Zurich:20261201T101500", "DTEND;TZID=Europe/Zurich:20261201T113000", "RRULE:FREQ=WEEKLY;BYDAY=TU", "EXDATE;TZID=Europe/Zurich:20261208T101500"));
    expect(etat(ics)).toBe("ouvert");
  });
  it("une série commencée en hiver garde 10:15 en été", () => {
    const ics = agenda(evt("UID:r3@x", "DTSTART;TZID=Europe/Zurich:20261201T101500", "DTEND;TZID=Europe/Zurich:20261201T113000", "RRULE:FREQ=WEEKLY;BYDAY=TU"));
    expect(etat(ics, offre(), ctx, "2027-07-06")).toBe("externe");
  });
  it("une offre sans durée propre prend la durée par défaut de la cave", () => {
    const ics = agenda(evt("UID:f", "DTSTART;TZID=Europe/Zurich:20261208T101500", "DTEND;TZID=Europe/Zurich:20261208T113000"));
    expect(etat(ics, offre({ dureeMinutes: null }), ctx)).toBe("externe");
  });
  it("sans aucune durée connue (ni offre ni cave), seul un rendez-vous qui couvre l'heure de début bloque", () => {
    const sans = { ...ctx, dureeParDefautMinutes: null };
    const o = offre({ dureeMinutes: null });
    expect(etat(agenda(evt("UID:g", "DTSTART;TZID=Europe/Zurich:20261208T101500", "DTEND;TZID=Europe/Zurich:20261208T113000")), o, sans)).toBe("ouvert");
    expect(etat(agenda(evt("UID:h", "DTSTART;TZID=Europe/Zurich:20261208T095000", "DTEND;TZID=Europe/Zurich:20261208T103000")), o, sans)).toBe("externe");
  });
});
