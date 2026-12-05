import { describe, expect, it } from "vitest";
import { agendaPerime, enRetard, fenetreDeLecture, libelleAge, titreAffiche, verifierSaisieAgenda } from "./regles";

const MAINT = new Date("2026-12-08T10:00:00Z");
const ilYa = (minutes: number) => new Date(MAINT.getTime() - minutes * 60_000);

describe("fenetreDeLecture", () => {
  it("va de minuit la veille à la fin du jour qui suit l'horizon (heure suisse)", () => {
    const f = fenetreDeLecture(MAINT, 180);
    expect(f.du.toISOString()).toBe("2026-12-06T23:00:00.000Z"); // minuit suisse du 7.12
    // 8.12 + 180 jours = 6.6.2027 ; + 1 jour = 7.6.2027 ; fin exclue : minuit du 8.6.2027 (heure d'été)
    expect(f.au.toISOString()).toBe("2027-06-07T22:00:00.000Z");
  });
});

describe("fraîcheur", () => {
  it("jamais lu : à relire", () => expect(agendaPerime(null, MAINT)).toBe(true));
  it("4 minutes : frais", () => expect(agendaPerime(ilYa(4), MAINT)).toBe(false));
  it("exactement 5 minutes : périmé", () => expect(agendaPerime(ilYa(5), MAINT)).toBe(true));
  it("6 minutes : périmé", () => expect(agendaPerime(ilYa(6), MAINT)).toBe(true));
  it("en retard : plus d'une heure sans lecture réussie", () => {
    expect(enRetard(ilYa(59), MAINT)).toBe(false);
    expect(enRetard(ilYa(61), MAINT)).toBe(true);
    expect(enRetard(null, MAINT)).toBe(true);
  });
});

describe("libelleAge", () => {
  it.each([
    [0, "à l'instant"],
    [0.5, "à l'instant"],
    [2, "il y a 2 min"],
    [59, "il y a 59 min"],
    [60, "il y a 1 h"],
    [150, "il y a 2 h"],
    [60 * 24, "il y a 1 jour"],
    [60 * 24 * 3, "il y a 3 jours"],
  ])("%s min", (minutes, attendu) => expect(libelleAge(ilYa(minutes), MAINT)).toBe(attendu));
  it("jamais : « pas encore lu »", () => expect(libelleAge(null, MAINT)).toBe("pas encore lu"));
});

describe("titreAffiche", () => {
  it("la cave voit le titre", () => expect(titreAffiche("Dentiste", "bureau")).toBe("Dentiste"));
  it("l'accueil voit « Occupé »", () => expect(titreAffiche("Dentiste", "accueil")).toBe("Occupé"));
  it("un rendez-vous privé ou sans titre : « Occupé » pour tous", () => {
    expect(titreAffiche(null, "proprietaire")).toBe("Occupé");
    expect(titreAffiche("", "bureau")).toBe("Occupé");
  });
});

describe("verifierSaisieAgenda", () => {
  it("accepte un nom et une adresse", () => {
    expect(verifierSaisieAgenda("  Claire  ", "webcal://calendar.google.com/a.ics")).toEqual({ ok: true, nom: "Claire", url: "https://calendar.google.com/a.ics" });
  });
  it("refuse un nom vide", () => expect(verifierSaisieAgenda("  ", "https://calendar.google.com/a.ics")).toEqual({ ok: false, erreur: "nom" }));
  it("refuse un nom de plus de 80 caractères", () => expect(verifierSaisieAgenda("a".repeat(81), "https://calendar.google.com/a.ics")).toEqual({ ok: false, erreur: "nom" }));
  it("refuse une adresse qui n'en est pas une", () => expect(verifierSaisieAgenda("Claire", "http://x.ch/a.ics")).toEqual({ ok: false, erreur: "adresse" }));
});
