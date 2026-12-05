import { describe, expect, it } from "vitest";
import { creneauxAVenir, creneauxDuJour, externesDuCreneau, DISPONIBILITES_VIDES, estAVenir, resumerCalendrier, type Disponibilites, type OffreCalendrier } from "./regles";
import { libelleEtatCreneau } from "./format";
import { heureRetenue, MESSAGES_RESERVATION, verifierPlace } from "@/domaine/reservations/regles";
import { creneauVisible, refusCreneau } from "@/domaine/module/regles";
import type { EvenementExterne } from "@/domaine/agendas/choix";

const offre = (m: Partial<OffreCalendrier> = {}): OffreCalendrier => ({
  id: "A", statut: "publiee", archiveeLe: null, personnesMax: 10, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: "reguliers", ...m,
});
const dispo = (m: Partial<Disponibilites> = {}): Disponibilites => ({ ...DISPONIBILITES_VIDES, ...m });
const ctx = { maintenant: new Date("2026-12-01T00:00:00Z"), dureeParDefautMinutes: 60 };
/** Mardi 8.12.2026 à 10:00 heure suisse = 09:00 UTC. */
const mardi10 = { offreId: "A", jour: 2, heure: "10:00" };
const externe = (debut: string, fin: string, m: Partial<EvenementExterne> = {}): EvenementExterne => ({
  uid: "x", debut: new Date(debut), fin: new Date(fin), journeeEntiere: false, titre: "Médecin", ...m,
});
const etatDu = (d: Disponibilites, o = offre(), heure = "10:00") => creneauxDuJour(o, "2026-12-08", [o], d, ctx).find((c) => c.heure === heure)!.etat;

describe("E2.6 créneau externe : chevauchements", () => {
  const horaires = [mardi10];
  it("un rendez-vous qui couvre le créneau le rend externe", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T09:00:00Z", "2026-12-08T10:00:00Z")] }))).toBe("externe");
  });
  it("un rendez-vous qui commence pendant le créneau (60 min) le rend externe", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T09:30:00Z", "2026-12-08T11:00:00Z")] }))).toBe("externe");
  });
  it("un rendez-vous qui finit pendant le créneau le rend externe", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T08:00:00Z", "2026-12-08T09:15:00Z")] }))).toBe("externe");
  });
  it("la fin est exclue : un rendez-vous qui finit à l'heure de début laisse le créneau ouvert", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T08:00:00Z", "2026-12-08T09:00:00Z")] }))).toBe("ouvert");
  });
  it("un rendez-vous qui commence à la fin du créneau laisse le créneau ouvert", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T10:00:00Z", "2026-12-08T11:00:00Z")] }))).toBe("ouvert");
  });
  it("un rendez-vous de durée nulle pile à l'heure du créneau le rend externe", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T09:00:00Z", "2026-12-08T09:00:00Z")] }))).toBe("externe");
  });
  it("un rendez-vous de durée nulle au milieu du créneau le rend externe, juste avant il le laisse ouvert", () => {
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T09:30:00Z", "2026-12-08T09:30:00Z")] }))).toBe("externe");
    expect(etatDu(dispo({ horaires, externes: [externe("2026-12-08T08:59:00Z", "2026-12-08T08:59:00Z")] }))).toBe("ouvert");
  });
  it("une journée entière bloque tous les créneaux du jour", () => {
    const e = externe("2026-12-07T23:00:00Z", "2026-12-08T23:00:00Z", { journeeEntiere: true });
    const d = dispo({ horaires: [mardi10, { offreId: "A", jour: 2, heure: "15:00" }], externes: [e] });
    expect(etatDu(d)).toBe("externe");
    expect(etatDu(d, offre(), "15:00")).toBe("externe");
  });
  it("une journée entière ne déborde pas sur le jour d'après", () => {
    const e = externe("2026-12-07T23:00:00Z", "2026-12-08T23:00:00Z", { journeeEntiere: true });
    const d = dispo({ horaires: [{ offreId: "A", jour: 3, heure: "00:30" }], externes: [e] });
    expect(creneauxDuJour(offre(), "2026-12-09", [offre()], d, ctx)[0].etat).toBe("ouvert");
  });
  it("un rendez-vous de la veille au soir qui déborde sur le matin est vu", () => {
    const e = externe("2026-12-07T20:00:00Z", "2026-12-08T09:30:00Z");
    expect(etatDu(dispo({ horaires, externes: [e] }))).toBe("externe");
  });
  it("un créneau sans durée connue (0) n'est bloqué que par un rendez-vous qui le couvre", () => {
    const o = offre({ dureeMinutes: null });
    const c = { ...ctx, dureeParDefautMinutes: null };
    const d = dispo({ horaires, externes: [externe("2026-12-08T09:30:00Z", "2026-12-08T10:30:00Z")] });
    expect(creneauxDuJour(o, "2026-12-08", [o], d, c)[0].etat).toBe("ouvert");
  });
});

describe("E2.6 créneau externe : priorités", () => {
  const horaires = [mardi10];
  const ext = [externe("2026-12-08T09:00:00Z", "2026-12-08T10:00:00Z")];
  it("fermé l'emporte sur externe", () => {
    expect(etatDu(dispo({ horaires, externes: ext, fermetures: [{ id: "f", du: "2026-12-08", au: "2026-12-08", motif: "Vendanges" }] }))).toBe("ferme");
  });
  it("bloqué l'emporte sur externe", () => {
    expect(etatDu(dispo({ horaires, externes: ext, blocages: [{ offreId: "A", date: "2026-12-08", heure: "10:00", motif: "Salon" }] }))).toBe("bloque");
  });
  it("passé l'emporte sur externe", () => {
    const c = { ...ctx, maintenant: new Date("2026-12-08T09:30:00Z") };
    const o = offre();
    expect(creneauxDuJour(o, "2026-12-08", [o], dispo({ horaires, externes: ext }), c)[0].etat).toBe("passe");
  });
  it("externe l'emporte sur complet, occupé et trop proche", () => {
    const o = offre({ delaiMinHeures: 24 * 30 });
    const reservations = [{ offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 10 }];
    expect(etatDu(dispo({ horaires, externes: ext, reservations }), o)).toBe("externe");
    const o2 = offre();
    const autre = offre({ id: "B" });
    const d = dispo({ horaires, externes: ext, incompatibles: [["A", "B"]], reservations: [{ offreId: "B", date: "2026-12-08", heure: "10:00", personnes: 2 }] });
    expect(creneauxDuJour(o2, "2026-12-08", [o2, autre], d, ctx)[0].etat).toBe("externe");
  });
  it("les réservations déjà prises restent comptées sur un créneau externe", () => {
    const c = creneauxDuJour(offre(), "2026-12-08", [offre()], dispo({ horaires, externes: ext, reservations: [{ offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 4 }] }), ctx)[0];
    expect(c).toMatchObject({ etat: "externe", prises: 4, restantes: 6 });
  });
  it("une offre sur demande n'est pas bloquée par un rendez-vous externe", () => {
    const o = offre({ modeDisponibilite: "sur_demande" });
    const reservations = [{ offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 2 }];
    const c = creneauxDuJour(o, "2026-12-08", [o], dispo({ externes: ext, reservations }), ctx)[0];
    expect(c.etat).toBe("ouvert");
  });
  it("sans rendez-vous externe, rien ne change", () => {
    expect(etatDu(dispo({ horaires }))).toBe("ouvert");
  });
});

describe("E2.6 créneau externe : ce qu'il devient ailleurs", () => {
  const ext = [externe("2026-12-08T09:00:00Z", "2026-12-08T10:00:00Z")];
  const d = dispo({ horaires: [mardi10], externes: ext });
  it("n'est pas « à venir », comme un blocage", () => {
    const c = creneauxDuJour(offre(), "2026-12-08", [offre()], d, ctx)[0];
    expect(estAVenir(c)).toBe(false);
    expect(creneauxAVenir(offre(), [offre()], d, ctx, "2026-12-08", 0)).toEqual([]);
  });
  it("une offre dont tous les créneaux sont externes n'a plus de créneau à venir", () => {
    const r = resumerCalendrier([offre()], d, ctx, "2026-12-08", 0);
    expect(r.get("A")!.nbAVenir).toBe(0);
  });
  it("la cave peut forcer, le visiteur jamais", () => {
    expect(verifierPlace({ etat: "externe", restantes: 10 }, 2, false)).toBe(MESSAGES_RESERVATION.externe);
    expect(verifierPlace({ etat: "externe", restantes: 10 }, 2, true)).toBeNull();
    const c = creneauxDuJour(offre(), "2026-12-08", [offre()], d, ctx)[0];
    expect(creneauVisible(c)).toBe(false);
    expect(refusCreneau(c, 2, { personnesMin: 1, personnesMax: 10 }, "2027-06-01")).toBe("indisponible");
  });
  it("la saisie de la cave ne retient pas d'elle-même une heure externe", () => {
    expect(heureRetenue([{ heure: "10:00", etat: "externe", restantes: 10 }, { heure: "15:00", etat: "ouvert", restantes: 10 }], "11:00", 2)).toBe("15:00");
  });
  it("a un libellé", () => {
    expect(libelleEtatCreneau({ etat: "externe", motif: undefined })).toBe("Occupé dans un agenda relié");
  });
});

describe("E2.6 externesDuCreneau : quels rendez-vous occupent ce créneau", () => {
  const o = offre();
  const d = dispo({
    horaires: [mardi10],
    externes: [
      externe("2026-12-08T09:30:00Z", "2026-12-08T11:00:00Z", { uid: "chevauche", agendaId: "g" }),
      externe("2026-12-08T13:00:00Z", "2026-12-08T14:00:00Z", { uid: "loin", agendaId: "o" }),
    ],
  });
  it("rend ceux qui chevauchent le créneau, pas les autres", () => {
    const c = creneauxDuJour(o, "2026-12-08", [o], d, ctx)[0];
    expect(externesDuCreneau(c, o, d, ctx).map((e) => e.uid)).toEqual(["chevauche"]);
  });
  it("rien quand rien n'est relié", () => {
    const c = creneauxDuJour(o, "2026-12-08", [o], dispo({ horaires: [mardi10] }), ctx)[0];
    expect(externesDuCreneau(c, o, dispo(), ctx)).toEqual([]);
  });
});
