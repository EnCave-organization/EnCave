import { describe, expect, it } from "vitest";
import { creneauAHeure, creneauxDuJour, creneauxOuvertsPendant, DISPONIBILITES_VIDES, estAVenir, type Disponibilites, type OffreCalendrier } from "./regles";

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
