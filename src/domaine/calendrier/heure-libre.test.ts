import { describe, expect, it } from "vitest";
import { creneauAHeure, creneauxDuJour, creneauxOuvertsPendant, DISPONIBILITES_VIDES, estAVenir, visitesPendant, type Disponibilites, type OffreCalendrier } from "./regles";

// La cave note une visite à une heure hors de la grille (référence, E3). Offre du mardi, 10:00 et 15:00.
const offre: OffreCalendrier = { id: "A", statut: "publiee", archiveeLe: null, personnesMax: 12, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: "reguliers" };
const autre: OffreCalendrier = { ...offre, id: "B" };
const horaires = ["10:00", "15:00"].map((heure) => ({ offreId: "A", jour: 2, heure }));
const ctx = { maintenant: new Date("2026-12-01T08:00:00Z"), dureeParDefautMinutes: 90 };
const MARDI = "2026-12-08";
const a = (heure: string, m: Partial<Disponibilites> = {}, date = MARDI) => creneauAHeure(offre, date, heure, [offre, autre], { ...DISPONIBILITES_VIDES, horaires, ...m }, ctx);

describe("creneauAHeure", () => {
  it("14:30 : ouvert, 12 places, hors grille, donc jamais proposé en ligne", () => {
    const c = a("14:30")!;
    expect(c).toMatchObject({ heure: "14:30", etat: "ouvert", restantes: 12, horsGrille: true });
    expect(estAVenir(c)).toBe(false);
  });
  it("10:00 : le créneau ordinaire de la grille", () => {
    const d = { ...DISPONIBILITES_VIDES, horaires };
    expect(a("10:00")).toEqual(creneauxDuJour(offre, MARDI, [offre, autre], d, ctx)[0]);
    expect(a("10:00")!.horsGrille).toBeUndefined();
  });
  it("les places se comptent à cette heure exacte", () => {
    const reservations = [{ offreId: "A", date: MARDI, heure: "14:30", personnes: 8 }, { offreId: "A", date: MARDI, heure: "15:00", personnes: 3 }];
    expect(a("14:30", { reservations })).toMatchObject({ prises: 8, restantes: 4 });
  });
  it("fermé : le motif de la fermeture", () => {
    expect(a("14:30", { fermetures: [{ id: "f", du: MARDI, au: MARDI, motif: "Vendanges" }] })).toMatchObject({ etat: "ferme", motif: "Vendanges" });
  });
  it("occupé par une offre incompatible qui chevauche", () => {
    const m = { incompatibles: [["A", "B"]] as [string, string][], reservations: [{ offreId: "B", date: MARDI, heure: "14:00", personnes: 2 }] };
    expect(a("14:30", m)!.etat).toBe("occupe");
    expect(a("16:00", m)!.etat).toBe("ouvert");
  });
  it("externe : un rendez-vous de l'agenda relié", () => {
    const externes = [{ uid: "x", titre: null, journeeEntiere: false, debut: new Date("2026-12-08T13:00:00Z"), fin: new Date("2026-12-08T14:00:00Z") }];
    expect(a("14:30", { externes })!.etat).toBe("externe");
  });
  it("28.3.2027 à 02:30 et une heure mal formée : aucun créneau", () => {
    expect(a("02:30", {}, "2027-03-28")).toBeUndefined();
    for (const h of ["", "14h30", "24:00", "9:00"]) expect(a(h)).toBeUndefined();
  });
});

describe("creneauxOuvertsPendant : les créneaux en ligne qu'une heure libre chevauche", () => {
  const jour = (m: Partial<Disponibilites> = {}) => creneauxDuJour(offre, MARDI, [offre], { ...DISPONIBILITES_VIDES, horaires, ...m }, ctx);
  it("14:30 touche 15:00 ; 17:30 et 16:00 n'en touchent aucun", () => {
    expect(creneauxOuvertsPendant(jour(), offre, MARDI, "14:30", ctx)).toEqual(["15:00"]);
    expect(creneauxOuvertsPendant(jour(), offre, MARDI, "17:30", ctx)).toEqual([]);
    expect(creneauxOuvertsPendant(jour(), offre, MARDI, "16:00", ctx)).toEqual([]);
  });
  it("durée variable : celle de la cave (90 minutes)", () => {
    expect(creneauxOuvertsPendant(jour(), { dureeMinutes: null }, MARDI, "13:45", ctx)).toEqual(["15:00"]);
  });
  it("l'heure de la grille elle-même, un créneau bloqué ou une heure vide : rien à signaler", () => {
    expect(creneauxOuvertsPendant(jour(), offre, MARDI, "15:00", ctx)).toEqual([]);
    expect(creneauxOuvertsPendant(jour({ blocages: [{ offreId: "A", date: MARDI, heure: "15:00", motif: "" }] }), offre, MARDI, "14:30", ctx)).toEqual([]);
    expect(creneauxOuvertsPendant(jour(), offre, MARDI, "", ctx)).toEqual([]);
  });
});

describe("visitesPendant : les autres visites de la même offre qu'une heure chevauche", () => {
  const visite = (heure: string, m: object = {}) => ({ offreId: "A", date: MARDI, heure, personnes: 4, ...m });
  const pendant = (heure: string, reservations: ReturnType<typeof visite>[], o: Partial<OffreCalendrier> = {}, h = horaires) =>
    visitesPendant({ ...offre, ...o }, MARDI, heure, { ...DISPONIBILITES_VIDES, horaires: h, reservations }, ctx);
  it("14:30 est pris : 15:00 et 14:00 le chevauchent ; 15:30 et 13:30 se suivent", () => {
    expect(["15:00", "14:00", "15:30", "13:30"].map((h) => pendant(h, [visite("14:30")]))).toEqual([["14:30"], ["14:30"], [], []]);
  });
  it("la même heure : dite hors de la grille, où l'écran ne montre pas les places ; pas dans la grille", () => {
    expect(pendant("14:30", [visite("14:30")])).toEqual(["14:30"]);
    expect(pendant("15:00", [visite("15:00")])).toEqual([]);
  });
  it("une autre offre ou un autre jour : rien, les incompatibilités s'en chargent", () => {
    expect(pendant("14:30", [visite("14:45", { offreId: "B" }), visite("14:45", { date: "2026-12-15" })])).toEqual([]);
  });
  it("deux heures de la grille qui se chevauchent : la cave les a voulues ainsi ; une heure libre entre les deux les nomme toutes", () => {
    const serrees = ["14:00", "14:30"].map((heure) => ({ offreId: "A", jour: 2, heure }));
    const prises = [visite("14:30"), visite("14:00")];
    expect(pendant("14:00", prises, {}, serrees)).toEqual([]);
    expect(pendant("14:15", prises, {}, serrees)).toEqual(["14:00", "14:30"]);
  });
  it("offre sur demande : toutes ses heures sont libres ; durée variable : celle de la cave (90 minutes)", () => {
    expect(pendant("15:00", [visite("14:30")], { modeDisponibilite: "sur_demande" })).toEqual(["14:30"]);
    // Cet écran-là ne montre pas les places : la même heure se dit aussi.
    expect(pendant("14:30", [visite("14:30")], { modeDisponibilite: "sur_demande" })).toEqual(["14:30"]);
    expect(pendant("15:45", [visite("14:30")], { dureeMinutes: null })).toEqual(["14:30"]);
  });
  it("une heure vide ou mal formée : rien", () => {
    for (const h of ["", "9:00"]) expect(pendant(h, [visite("14:30")])).toEqual([]);
  });
});
