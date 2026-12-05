import { describe, expect, it } from "vitest";
import { fichierAgenda, fluxAgenda, titreFlux } from "./ics";

const maintenant = new Date("2026-12-03T10:00:00Z");
const ev = (m: Partial<Parameters<typeof fluxAgenda>[0]["evenements"][number]> = {}) => ({
  uid: "reservation-1001@encave", debut: new Date("2026-12-19T14:00:00Z"), dureeMinutes: 60, titre: "Dégustation · Famille Dupont · 4 pers.",
  lieu: "Chemin des Murets 3, 1926 Fully", description: "N° 1001", ...m,
});
const lignes = (ics: string) => ics.replace(/\r\n /g, "").split("\r\n");

describe("E2.6 — fluxAgenda", () => {
  it("écrit un calendrier d'abonnement : nom, rafraîchissement, un événement par réservation", () => {
    const l = lignes(fluxAgenda({ nom: "Cave des Trois Murets", evenements: [ev(), ev({ uid: "reservation-1002@encave" })], maintenant }));
    expect(l[0]).toBe("BEGIN:VCALENDAR");
    expect(l).toContain("VERSION:2.0");
    expect(l).toContain("METHOD:PUBLISH");
    expect(l).toContain("X-WR-CALNAME:Réservations · Cave des Trois Murets");
    expect(l).toContain("REFRESH-INTERVAL;VALUE=DURATION:PT1H");
    expect(l).toContain("X-PUBLISHED-TTL:PT1H");
    expect(l.filter((x) => x === "BEGIN:VEVENT")).toHaveLength(2);
    expect(l.at(-2)).toBe("END:VCALENDAR");
    expect(l.at(-1)).toBe("");
  });
  it("un événement : UID stable en @encave, heures en UTC, titre, lieu, numéro", () => {
    const l = lignes(fluxAgenda({ nom: "Cave", evenements: [ev()], maintenant }));
    expect(l).toContain("UID:reservation-1001@encave");
    expect(l).toContain("DTSTART:20261219T140000Z");
    expect(l).toContain("DTEND:20261219T150000Z");
    expect(l).toContain("DTSTAMP:20261203T100000Z");
    expect(l).toContain("SUMMARY:Dégustation · Famille Dupont · 4 pers.");
    expect(l).toContain("LOCATION:Chemin des Murets 3\\, 1926 Fully");
    expect(l).toContain("DESCRIPTION:N° 1001");
  });
  it("sans durée connue : pas de DTEND", () => {
    expect(fluxAgenda({ nom: "Cave", evenements: [ev({ dureeMinutes: null })], maintenant })).not.toContain("DTEND");
  });
  it("sans réservation : un calendrier vide mais valide", () => {
    const ics = fluxAgenda({ nom: "Cave", evenements: [], maintenant });
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).not.toContain("BEGIN:VEVENT");
  });
  it("replie les lignes de plus de 75 octets, accents et symboles comptés en octets", () => {
    const ics = fluxAgenda({ nom: "Cave", evenements: [ev({ titre: "Dégustation découverte · Famille Müller-Bérard · 12 pers. ✓ " + "é".repeat(60) })], maintenant });
    for (const ligne of ics.split("\r\n")) expect(new TextEncoder().encode(ligne).length).toBeLessThanOrEqual(75);
    expect(lignes(ics).find((x) => x.startsWith("SUMMARY:"))).toContain("Müller-Bérard");
  });
  it("échappe les virgules, points-virgules, retours à la ligne du nom de la cave", () => {
    expect(lignes(fluxAgenda({ nom: "Cave\; des, Murets", evenements: [], maintenant }))).toContain("X-WR-CALNAME:Réservations · Cave\\; des\\, Murets");
  });
  it("le fichier joint d'une confirmation n'a pas changé", () => {
    const f = fichierAgenda({ uid: "u", debut: new Date("2026-12-19T14:00:00Z"), dureeMinutes: 60, titre: "T", lieu: "L", description: "D", maintenant });
    expect(f).toBe(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//EnCave//Reservations//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "BEGIN:VEVENT", "UID:u", "DTSTAMP:20261203T100000Z", "DTSTART:20261219T140000Z", "DTEND:20261219T150000Z", "SUMMARY:T", "LOCATION:L", "DESCRIPTION:D", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));
  });
});

describe("E2.6 — titreFlux", () => {
  it("« Dégustation · Famille Dupont · 4 pers. »", () => {
    expect(titreFlux({ offre: "Dégustation", nom: "Famille Dupont", personnes: 4, aConfirmer: false })).toBe("Dégustation · Famille Dupont · 4 pers.");
  });
  it("une demande : « À confirmer · »", () => {
    expect(titreFlux({ offre: "Dégustation", nom: "Famille Dupont", personnes: 4, aConfirmer: true })).toBe("À confirmer · Dégustation · Famille Dupont · 4 pers.");
  });
  it("une personne : « 1 pers. »", () => {
    expect(titreFlux({ offre: "Visite", nom: "Anna", personnes: 1, aConfirmer: false })).toBe("Visite · Anna · 1 pers.");
  });
});
