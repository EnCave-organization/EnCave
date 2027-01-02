import { afterEach, describe, expect, it } from "vitest";
import { DISPONIBILITES_VIDES, type Disponibilites, type OffreCalendrier } from "@/domaine/calendrier/regles";
import { rendezVousDe, rendezVousDuJour, rendezVousPour, suivantAvecPlaces } from "./rendez-vous";

const AUJ = "2026-12-29"; // mardi
const DERNIER = "2028-12-28";
const ctx = { maintenant: new Date("2026-12-29T11:00Z"), dureeParDefautMinutes: 60 };
const offre: OffreCalendrier = { id: "o", statut: "publiee", archiveeLe: null, personnesMax: 12, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: "reguliers" };
const dispo = (d: Partial<Disponibilites>): Disponibilites => ({ ...DISPONIBILITES_VIDES, ...d });
const samedi = (...heures: string[]) => heures.map((heure) => ({ offreId: "o", jour: 6, heure }));
const pris = (date: string, heure: string, personnes: number) => ({ offreId: "o", date, heure, personnes });
const liste = (d: Partial<Disponibilites>, o = offre, combien = 7) => rendezVousDe(o, [o], dispo(d), ctx, AUJ, DERNIER, combien);
const jours = (...a: Parameters<typeof liste>) => liste(...a).map((r) => r.date);

describe("rendezVousDe", () => {
  it("une date unique au-delà de l'horizon des visiteurs est rendue", () => {
    expect(jours({ dates: [{ offreId: "o", date: "2028-05-14", heure: "11:00" }] }, { ...offre, modeDisponibilite: "dates" })).toEqual(["2028-05-14"]);
  });
  it("un jour fermé, bloqué ou pris ailleurs est absent", () => {
    expect(jours({
      horaires: samedi("10:00"),
      fermetures: [{ id: "f", du: "2027-01-02", au: "2027-01-02", motif: "" }],
      blocages: [{ offreId: "o", date: "2027-01-09", heure: "10:00", motif: "" }],
      externes: [{ uid: "x", titre: null, debut: new Date("2027-01-16T08:00Z"), fin: new Date("2027-01-16T12:00Z"), journeeEntiere: false }],
    }, offre, 2)).toEqual(["2027-01-23", "2027-01-30"]);
  });
  it("aujourd'hui avec une heure passée et une à venir est présent ; sans heure à venir, absent", () => {
    const mardi = (...heures: string[]) => heures.map((heure) => ({ offreId: "o", jour: 2, heure }));
    expect(liste({ horaires: mardi("10:00", "15:00") })[0]).toMatchObject({ date: AUJ, creneaux: [{ heure: "10:00", etat: "passe" }, { heure: "15:00", etat: "ouvert" }] });
    expect(jours({ horaires: mardi("10:00") })[0]).toBe("2027-01-05");
  });
  it("un jour complet, ou occupé par une offre incompatible, reste montré", () => {
    const autre = { ...offre, id: "autre" };
    const d = dispo({ horaires: samedi("10:00"), incompatibles: [["autre", "o"]], reservations: [pris("2027-01-02", "10:00", 12), { offreId: "autre", date: "2027-01-09", heure: "10:00", personnes: 2 }] });
    expect(rendezVousDe(offre, [offre, autre], d, ctx, AUJ, DERNIER, 2)).toMatchObject([{ creneaux: [{ etat: "complet" }] }, { creneaux: [{ etat: "occupe" }] }]);
  });
  it("aucune date sur 730 jours : liste vide", () => {
    expect(liste({})).toEqual([]);
  });
  it("une visite notée hors horaire n'ajoute ni jour ni heure", () => {
    expect(liste({ horaires: samedi("10:00"), reservations: [pris("2027-01-02", "14:30", 4)] }, offre, 1)[0].creneaux.map((c) => c.heure)).toEqual(["10:00"]);
  });
});

describe("5.6 — les jours proposés à la saisie, de mardi à samedi", () => {
  const horaires = [2, 3, 4, 5, 6].map((jour) => ({ offreId: "o", jour, heure: "10:00" }));
  const c = { ...ctx, maintenant: new Date("2026-12-01T00:00:00Z") };
  const de = (d: Partial<Disponibilites>, depuis: string, fin: string, combien: number) => rendezVousDe(offre, [offre], dispo({ horaires, ...d }), c, depuis, fin, combien).map((r) => r.date);
  it("les 7 premiers jours ouverts, et les suivants depuis un autre jour", () => {
    expect(de({}, "2026-12-01", "2027-05-30", 7)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-08", "2026-12-09"]);
    expect(de({}, "2026-12-10", "2027-05-30", 1)).toEqual(["2026-12-10"]);
  });
  it("ne dépasse pas la fin donnée", () => {
    expect(de({}, "2026-12-01", "2026-12-04", 7)).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  });
  it("saute les jours fermés", () => {
    expect(de({ fermetures: [{ id: "f", du: "2026-12-02", au: "2026-12-04", motif: "Fête" }] }, "2026-12-01", "2027-05-30", 3)).toEqual(["2026-12-01", "2026-12-05", "2026-12-08"]);
  });
  it("audit n° 14 : saute un jour pris toute la journée dans Outlook, comme un jour bloqué", () => {
    const externes = [{ uid: "x", debut: new Date("2026-12-01T23:00:00Z"), fin: new Date("2026-12-02T23:00:00Z"), journeeEntiere: true, titre: null }];
    expect(de({ externes }, "2026-12-01", "2027-05-30", 3)).toEqual(["2026-12-01", "2026-12-03", "2026-12-04"]);
  });
});

describe("rendezVousDuJour", () => {
  const jour = (date: string, d: Partial<Disponibilites> = {}) => rendezVousDuJour(offre, date, [offre], dispo({ horaires: samedi("10:00"), ...d }), ctx);
  it("un jour fermé ou passé est rendu avec son état ; un jour sans horaire, non", () => {
    expect(jour("2027-01-02", { fermetures: [{ id: "f", du: "2027-01-02", au: "2027-01-02", motif: "" }] })).toMatchObject({ date: "2027-01-02", creneaux: [{ heure: "10:00", etat: "ferme" }] });
    expect(jour("2026-12-26")).toMatchObject({ creneaux: [{ etat: "passe" }] });
    expect(jour("2027-01-03", { reservations: [pris("2027-01-03", "10:00", 2)] })).toBeUndefined();
  });
});

describe("rendezVousPour", () => {
  const horaires = samedi("10:00", "15:00");
  const pour = (choix: Partial<Parameters<typeof rendezVousPour>[1]>, reservations = [pris("2027-01-02", "10:00", 11)], n = 2) => rendezVousPour(liste({ horaires, reservations }), { jour: "", heure: "", libre: false, ...choix }, n);
  it("le jour est gardé, avec la même heure si elle existe, même complète", () => {
    expect(pour({ jour: "2027-01-09", heure: "15:00" })).toEqual({ date: "2027-01-09", heure: "15:00" });
    expect(pour({ jour: "2027-01-02", heure: "10:00" })).toEqual({ date: "2027-01-02", heure: "10:00" });
  });
  it("le jour est gardé, sinon la première heure qui a assez de places", () => {
    expect(pour({ jour: "2027-01-02", heure: "11:00" })).toEqual({ date: "2027-01-02", heure: "15:00" });
    expect(pour({ jour: "2027-01-02", heure: "11:00" }, undefined, 20)).toEqual({ date: "2027-01-02", heure: "10:00" });
  });
  it("sans cet événement ce jour-là : la première date qui a assez de places, sinon la première", () => {
    expect(pour({ jour: "2027-01-05", heure: "15:00" })).toEqual({ date: "2027-01-02", heure: "15:00" });
    expect(pour({}, [pris("2027-01-02", "10:00", 11), pris("2027-01-02", "15:00", 12)])).toEqual({ date: "2027-01-09", heure: "10:00" });
    expect(pour({}, undefined, 20)).toEqual({ date: "2027-01-02", heure: "10:00" });
  });
  it("une heure tapée : rien ne bouge", () => {
    expect(pour({ jour: "2027-01-05", heure: "14:30", libre: true })).toEqual({ date: "2027-01-05", heure: "14:30" });
  });
  it("aucune date : rien à prendre", () => {
    expect(rendezVousPour([], { jour: "2027-01-05", heure: "10:00", libre: false }, 2)).toBeUndefined();
  });
});

describe("suivantAvecPlaces", () => {
  const horaires = samedi("10:00", "15:00");
  it("le suivant qui a 12 places, le même jour compris", () => {
    const l = liste({ horaires, reservations: [pris("2027-01-02", "10:00", 12), pris("2027-01-02", "15:00", 1), pris("2027-01-09", "10:00", 1)] }, offre, 60);
    expect(suivantAvecPlaces(l, { date: "2027-01-02", heure: "10:00" }, 12)).toEqual({ date: "2027-01-09", heure: "15:00" });
    expect(suivantAvecPlaces(l, { date: "2027-01-02", heure: "10:00" }, 11)).toEqual({ date: "2027-01-02", heure: "15:00" });
  });
  it("aucun en 60 jours ouverts : rien", () => {
    expect(suivantAvecPlaces(liste({ horaires }, offre, 60), { date: "2027-01-02", heure: "10:00" }, 13)).toBeUndefined();
  });
});

describe("à New York", () => {
  const fuseau = process.env.TZ;
  afterEach(() => { if (fuseau === undefined) delete process.env.TZ; else process.env.TZ = fuseau; });
  it("mêmes dates", () => {
    process.env.TZ = "America/New_York";
    expect(jours({ horaires: samedi("00:30") }, offre, 2)).toEqual(["2027-01-02", "2027-01-09"]);
  });
});
