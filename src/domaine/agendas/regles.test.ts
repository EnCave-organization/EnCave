import { describe, expect, it } from "vitest";
import { bilanDepuisCle, cleBilan, messageSynchro, agendaPerime, enRetard, fenetreDeLecture, lectureLaPlusAncienne, libelleAge, nomSource, plageExterne, titreAffiche, verifierSaisieAgenda } from "./regles";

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

describe("nomSource : ce que dit une tuile occupée", () => {
  it("une seule source : son nom", () => {
    expect(nomSource(["outlook", "outlook"])).toBe("Outlook");
    expect(nomSource(["google"])).toBe("Google");
  });
  it("plusieurs sources, une source inconnue ou aucune : « ton agenda »", () => {
    expect(nomSource(["google", "outlook"])).toBe("ton agenda");
    expect(nomSource(["autre"])).toBe("ton agenda");
    expect(nomSource([])).toBe("ton agenda");
  });
});

describe("lectureLaPlusAncienne : le plus en retard des agendas", () => {
  it("rend la plus vieille lecture réussie", () => {
    expect(lectureLaPlusAncienne([{ derniereLectureOk: ilYa(2) }, { derniereLectureOk: ilYa(90) }])).toEqual(ilYa(90));
  });
  it("un agenda jamais lu l'emporte, une liste vide n'a rien à dire", () => {
    expect(lectureLaPlusAncienne([{ derniereLectureOk: ilYa(2) }, { derniereLectureOk: null }])).toBeNull();
    expect(lectureLaPlusAncienne([])).toBeNull();
  });
});

describe("plageExterne : l'heure d'un rendez-vous, un jour donné", () => {
  const rdv = (debut: string, fin: string, journeeEntiere = false) => ({ uid: "x", debut: new Date(debut), fin: new Date(fin), journeeEntiere, titre: null });
  it("de l'heure de début à l'heure de fin, en heure suisse", () => {
    expect(plageExterne(rdv("2026-12-08T09:00:00Z", "2026-12-08T10:30:00Z"), "2026-12-08")).toBe("10:00–11:30");
  });
  it("sans durée : l'heure de début seule", () => {
    expect(plageExterne(rdv("2026-12-08T09:00:00Z", "2026-12-08T09:00:00Z"), "2026-12-08")).toBe("10:00");
  });
  it("journée entière : « Journée »", () => {
    expect(plageExterne(rdv("2026-12-07T23:00:00Z", "2026-12-08T23:00:00Z", true), "2026-12-08")).toBe("Journée");
  });
  it("un rendez-vous qui déborde sur la nuit : de minuit ou jusqu'à minuit", () => {
    const nuit = rdv("2026-12-08T21:00:00Z", "2026-12-09T05:00:00Z");
    expect(plageExterne(nuit, "2026-12-08")).toBe("22:00–24:00");
    expect(plageExterne(nuit, "2026-12-09")).toBe("00:00–06:00");
  });
});

describe("4.4 Synchroniser maintenant : ce que le message dit", () => {
  const bilan = (m: Partial<Parameters<typeof messageSynchro>[0]> = {}) => ({ agendas: 1, lus: 1, enErreur: 0, dejaEnCours: 0, evenements: 12, ...m });
  it("tout lu : le nombre de rendez-vous", () => {
    expect(messageSynchro(bilan())).toBe("Agenda relu à l'instant : 12 rendez-vous.");
    expect(messageSynchro(bilan({ agendas: 2, lus: 2, evenements: 1 }))).toBe("2 agendas relus à l'instant : 1 rendez-vous.");
    expect(messageSynchro(bilan({ evenements: 0 }))).toBe("Agenda relu à l'instant : aucun rendez-vous.");
  });
  it("un agenda en erreur est dit, avec ce qui reste pris en compte", () => {
    expect(messageSynchro(bilan({ agendas: 2, lus: 1, enErreur: 1 }))).toBe("1 agenda sur 2 relu. 1 n'a pas pu être lu : les derniers rendez-vous connus restent pris en compte.");
    expect(messageSynchro(bilan({ lus: 0, enErreur: 1 }))).toBe("L'agenda n'a pas pu être lu : les derniers rendez-vous connus restent pris en compte.");
  });
  it("une lecture déjà en cours est dite", () => {
    expect(messageSynchro(bilan({ lus: 0, dejaEnCours: 1 }))).toBe("Une lecture est déjà en cours. Réessaie dans quelques secondes.");
  });
  it("aucun agenda relié", () => {
    expect(messageSynchro(bilan({ agendas: 0, lus: 0, evenements: 0 }))).toBe("Aucun agenda relié à relire.");
  });
  it("le bilan passe dans l'adresse par une clé, et seule une clé valide revient", () => {
    const b = bilan({ agendas: 3, lus: 2, enErreur: 1, dejaEnCours: 0, evenements: 40 });
    expect(bilanDepuisCle(cleBilan(b))).toEqual(b);
    expect(bilanDepuisCle("sync")).toBeNull();
    expect(bilanDepuisCle("sync_a_b_c_d_e")).toBeNull();
    expect(bilanDepuisCle("sync_1_1_0_0_-5")).toBeNull();
    expect(bilanDepuisCle(undefined)).toBeNull();
  });
});
