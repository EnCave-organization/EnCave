import { describe, expect, it } from "vitest";
import { instantDepuis } from "./heure";
import {
  chevauche,
  creneauxAVenir,
  creneauxDuJour,
  creneauxSurPlage,
  DISPONIBILITES_VIDES,
  etatOffreCalendrier,
  messageFermeture,
  personnesPendant,
  modeDisponibiliteParDefaut,
  paireOrdonnee,
  verifierDateOffre,
  verifierFermeture,
  bornesFermeture,
  joursOuverts,
  verifierHoraire,
  type Disponibilites,
  type OffreCalendrier,
} from "./regles";

const offre = (m: Partial<OffreCalendrier> = {}): OffreCalendrier => ({
  id: "A",
  statut: "publiee",
  archiveeLe: null,
  personnesMax: 10,
  dureeMinutes: 90,
  delaiMinHeures: 0,
  modeDisponibilite: "reguliers",
  ...m,
});
const dispo = (m: Partial<Disponibilites> = {}): Disponibilites => ({ ...DISPONIBILITES_VIDES, ...m });
const ctx = (maintenant = "2026-12-01T00:00:00Z", dureeParDefautMinutes: number | null = 60) => ({
  maintenant: new Date(maintenant),
  dureeParDefautMinutes,
});
const mardiSamedi = [2, 3, 4, 5, 6].flatMap((jour) => ["10:00", "15:00"].map((heure) => ({ offreId: "A", jour, heure })));

describe("E2.1 créneaux réguliers", () => {
  it("« du mardi au samedi, 10h et 15h » : 10 créneaux la semaine du 7.12.2026, ni lundi ni dimanche", () => {
    const o = offre();
    const c = creneauxSurPlage([o], "2026-12-07", "2026-12-13", dispo({ horaires: mardiSamedi }), ctx());
    expect(c).toHaveLength(10);
    expect(c.some((x) => x.date === "2026-12-07" || x.date === "2026-12-13")).toBe(false);
    expect(c[0]).toMatchObject({ date: "2026-12-08", heure: "10:00", capacite: 10, restantes: 10, etat: "ouvert" });
  });
  it("lundi 10:00 le 29.3.2027 (été) = 08:00 UTC ; rien le dimanche 28.3", () => {
    const d = dispo({ horaires: [{ offreId: "A", jour: 1, heure: "10:00" }] });
    expect(creneauxDuJour(offre(), "2027-03-28", [], d, ctx())).toEqual([]);
    expect(creneauxDuJour(offre(), "2027-03-29", [], d, ctx())[0].debut.toISOString()).toBe("2027-03-29T08:00:00.000Z");
  });
  it("dimanche 02:30 le 28.3.2027 : écarté ce jour-là, sans erreur", () => {
    const d = dispo({ horaires: [{ offreId: "A", jour: 7, heure: "02:30" }] });
    expect(creneauxDuJour(offre(), "2027-03-28", [], d, ctx())).toEqual([]);
    expect(creneauxDuJour(offre(), "2027-04-04", [], d, ctx())).toHaveLength(1);
  });
  it("le mode décide : des dates en base sont ignorées en mode réguliers", () => {
    const d = dispo({ dates: [{ offreId: "A", date: "2026-12-18", heure: "19:00" }] });
    expect(creneauxDuJour(offre(), "2026-12-18", [], d, ctx())).toEqual([]);
  });
});

describe("E2.2 dates ponctuelles", () => {
  const d = dispo({ horaires: mardiSamedi, dates: [{ offreId: "A", date: "2026-12-18", heure: "19:00" }] });
  it("un créneau ce jour-là, rien les autres jours, horaires ignorés", () => {
    const c = creneauxSurPlage([offre({ modeDisponibilite: "dates" })], "2026-12-14", "2026-12-20", d, ctx());
    expect(c.map((x) => `${x.date} ${x.heure}`)).toEqual(["2026-12-18 19:00"]);
  });
  it("une date à 02:30 le 28.3.2027 est refusée ; une date passée aussi", () => {
    expect(verifierDateOffre("2027-03-28", "02:30", new Date("2026-12-01"))).toMatch(/n'existe pas/);
    expect(verifierDateOffre("2026-11-30", "19:00", new Date("2026-12-01"))).toMatch(/passée/);
    expect(verifierDateOffre("2026-12-18", "19:00", new Date("2026-12-01"))).toBeNull();
    expect(verifierDateOffre("2026-02-30", "19:00", new Date("2026-01-01"))).toMatch(/date valide/);
  });
  it("02:30 le 31.10.2027 : un seul créneau, la première occurrence", () => {
    const c = creneauxDuJour(offre({ modeDisponibilite: "dates" }), "2027-10-31", [], dispo({ dates: [{ offreId: "A", date: "2027-10-31", heure: "02:30" }] }), ctx());
    expect(c).toHaveLength(1);
    expect(c[0].debut.toISOString()).toBe("2027-10-31T00:30:00.000Z");
  });
});

describe("E2.3 sur demande", () => {
  it("publiée sans créneau : réservable ; brouillon ou archivée : non", () => {
    expect(etatOffreCalendrier(offre({ modeDisponibilite: "sur_demande" }), 0)).toBe("reservable");
    expect(etatOffreCalendrier(offre({ modeDisponibilite: "sur_demande", statut: "brouillon" }), 0)).toBe("brouillon");
    expect(etatOffreCalendrier(offre({ modeDisponibilite: "sur_demande", archiveeLe: new Date() }), 0)).toBe("archivee");
    expect(etatOffreCalendrier(offre(), 0)).toBe("sans_creneau");
    expect(etatOffreCalendrier(offre(), 1)).toBe("reservable");
  });
  it("mode par défaut selon le type", () => {
    expect(modeDisponibiliteParDefaut("evenement")).toBe("dates");
    expect(modeDisponibiliteParDefaut("groupe")).toBe("sur_demande");
    expect(["degustation", "visite", "forfait"].map((t) => modeDisponibiliteParDefaut(t as "visite"))).toEqual(["reguliers", "reguliers", "reguliers"]);
  });
});

describe("E2.4 fermetures", () => {
  const fetes = { id: "f", du: "2026-12-24", au: "2027-01-04", motif: "Fêtes de fin d'année" };
  it("une fermeture l'emporte sur un horaire, une date et un blocage", () => {
    const d = dispo({
      horaires: mardiSamedi,
      dates: [{ offreId: "B", date: "2026-12-29", heure: "19:00" }],
      blocages: [{ offreId: "A", date: "2026-12-29", heure: "10:00", motif: "Livraison" }],
      fermetures: [fetes],
    });
    const c = creneauxSurPlage([offre(), offre({ id: "B", modeDisponibilite: "dates" })], "2026-12-29", "2026-12-29", d, ctx());
    expect(c).toHaveLength(3);
    expect(c.every((x) => x.etat === "ferme" && x.motif === fetes.motif)).toBe(true);
  });
  it("un seul jour : bornes incluses", () => {
    const d = dispo({ horaires: mardiSamedi, fermetures: [{ id: "f", du: "2026-12-15", au: "2026-12-15", motif: "Mise en bouteille" }] });
    const c = creneauxSurPlage([offre()], "2026-12-15", "2026-12-16", d, ctx());
    expect(c.map((x) => x.etat)).toEqual(["ferme", "ferme", "ouvert", "ouvert"]);
  });
  it("saisie : motif obligatoire, fin après début", () => {
    expect(verifierFermeture({ du: "2027-03-07", au: "2027-03-01", motif: "Vacances" })).toMatch(/avant la date de début/);
    expect(verifierFermeture({ du: "2027-03-01", au: "2027-03-07", motif: "  " })).toMatch(/motif/);
    expect(verifierFermeture({ du: "2027-03-01", au: "2027-03-01", motif: "Vacances" })).toBeNull();
  });
  it("champ « au » (retour 4.3) : il commence au jour choisi dans « du », jamais avant", () => {
    // Rien choisi dans « du » : « au » commence aujourd'hui.
    expect(bornesFermeture("", "", "2026-12-05")).toEqual({ minAu: "2026-12-05", au: "" });
    // Le 12.01 choisi : « au » s'ouvre sur le 12.01 (janvier), et se remplit du même jour.
    expect(bornesFermeture("2027-01-12", "", "2026-12-05")).toEqual({ minAu: "2027-01-12", au: "2027-01-12" });
    // Un « au » déjà choisi, après le début, ne bouge pas.
    expect(bornesFermeture("2027-01-12", "2027-01-14", "2026-12-05")).toEqual({ minAu: "2027-01-12", au: "2027-01-14" });
    // Un « au » devenu trop tôt suit le début.
    expect(bornesFermeture("2027-01-12", "2026-12-24", "2026-12-05")).toEqual({ minAu: "2027-01-12", au: "2027-01-12" });
    // Un début dans le passé ne descend pas sous aujourd'hui.
    expect(bornesFermeture("2026-11-30", "", "2026-12-05").minAu).toBe("2026-12-05");
  });
});

describe("5.6 — les jours proposés à la saisie : on peut aller plus loin que la première semaine", () => {
  const o = offre();
  const d = dispo({ horaires: mardiSamedi });
  const c = ctx();
  it("propose les 7 premiers jours ouverts, et dit d'où repartir pour les suivants", () => {
    const r = joursOuverts(o, [o], d, c, "2026-12-01", "2027-05-30", 7);
    expect(r.jours).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-08", "2026-12-09"]);
    expect(r.suite).toBe("2026-12-10");
  });
  it("repartir de `suite` donne les jours d'après, sans trou (la 3e page atteint plus de trois semaines)", () => {
    const p2 = joursOuverts(o, [o], d, c, "2026-12-10", "2027-05-30", 7);
    expect(p2.jours[0]).toBe("2026-12-10");
    const p3 = joursOuverts(o, [o], d, c, p2.suite!, "2027-05-30", 7);
    expect(p3.jours[0]).toBe("2026-12-19");
    expect(p3.jours.at(-1)! > "2026-12-24").toBe(true);
  });
  it("ne dépasse pas la fin donnée (l'horizon de la cave), et ne dit pas de suite quand il n'y en a plus", () => {
    const r = joursOuverts(o, [o], d, c, "2026-12-01", "2026-12-04", 7);
    expect(r).toEqual({ jours: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"], suite: null });
  });
  it("retour 5.1 : sans limite de nombre, rend tous les jours ouverts jusqu'à l'horizon (le calendrier grise les autres)", () => {
    const r = joursOuverts(o, [o], d, c, "2026-12-01", "2026-12-12", Number.POSITIVE_INFINITY);
    expect(r.jours).toEqual(["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-08", "2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12"]);
    expect(r.suite).toBeNull();
  });
  it("saute les jours fermés", () => {
    const f = dispo({ horaires: mardiSamedi, fermetures: [{ id: "f", du: "2026-12-02", au: "2026-12-04", motif: "Fête" }] });
    expect(joursOuverts(o, [o], f, c, "2026-12-01", "2027-05-30", 3).jours).toEqual(["2026-12-01", "2026-12-05", "2026-12-08"]);
  });
  it("audit n° 14 : saute un jour pris toute la journée dans Outlook, comme un jour bloqué", () => {
    const e = dispo({ horaires: mardiSamedi, externes: [{ uid: "x", debut: new Date("2026-12-01T23:00:00Z"), fin: new Date("2026-12-02T23:00:00Z"), journeeEntiere: true, titre: null }] });
    expect(joursOuverts(o, [o], e, c, "2026-12-01", "2027-05-30", 3).jours).toEqual(["2026-12-01", "2026-12-03", "2026-12-04"]);
  });
});

describe("Capacité, blocage, passé, délai", () => {
  const d = (m: Partial<Disponibilites> = {}) => dispo({ horaires: mardiSamedi, ...m });
  it("10 places réservées sur le créneau : complet ; ailleurs : sans effet", () => {
    const r = [{ offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 10 }];
    const [dix, quinze] = creneauxDuJour(offre(), "2026-12-08", [], d({ reservations: r }), ctx());
    expect(dix).toMatchObject({ etat: "complet", prises: 10, restantes: 0 });
    expect(quinze).toMatchObject({ etat: "ouvert", restantes: 10 });
  });
  it("E2.7 bloqué pour cette offre seulement", () => {
    const horaires = [...mardiSamedi, { offreId: "B", jour: 2, heure: "10:00" }];
    const c = creneauxSurPlage([offre(), offre({ id: "B" })], "2026-12-08", "2026-12-08", d({ horaires, blocages: [{ offreId: "A", date: "2026-12-08", heure: "10:00", motif: "Livraison" }] }), ctx());
    expect(c.filter((x) => x.heure === "10:00").map((x) => [x.offreId, x.etat])).toEqual([["A", "bloque"], ["B", "ouvert"]]);
  });
  it("un créneau commencé est passé", () => {
    const [dix, quinze] = creneauxDuJour(offre(), "2026-12-08", [], d(), ctx("2026-12-08T09:00:00Z"));
    expect([dix.etat, quinze.etat]).toEqual(["passe", "ouvert"]);
  });
  it("délai 24 h : la nuit de 25 h (31.10.2027) se mesure en instants", () => {
    const dd = dispo({ dates: [{ offreId: "A", date: "2027-10-30", heure: "18:00" }] });
    const o = offre({ modeDisponibilite: "dates", delaiMinHeures: 24 });
    const etat = (m: string) => creneauxDuJour(o, "2027-10-30", [], dd, ctx(instantDepuis(...(m.split(" ") as [string, string]))!.toISOString()))[0].etat;
    expect(etat("2027-10-29 18:30")).toBe("trop_proche");
    expect(etat("2027-10-29 17:59")).toBe("ouvert");
  });
  it("délai 24 h : la nuit de 23 h (28.3.2027) : réservable jusqu'à 17:00 la veille", () => {
    const dd = dispo({ dates: [{ offreId: "A", date: "2027-03-28", heure: "18:00" }] });
    const o = offre({ modeDisponibilite: "dates", delaiMinHeures: 24 });
    const etat = (h: string) => creneauxDuJour(o, "2027-03-28", [], dd, ctx(instantDepuis("2027-03-27", h)!.toISOString()))[0].etat;
    expect(etat("17:01")).toBe("trop_proche");
    expect(etat("17:00")).toBe("ouvert");
  });
});

describe("Horizon et créneaux à venir", () => {
  const d = dispo({ dates: [{ offreId: "A", date: "2027-01-12", heure: "10:00" }, { offreId: "A", date: "2027-01-13", heure: "10:00" }] });
  const o = offre({ modeDisponibilite: "dates" });
  it("horizon 42 jours depuis le 1.12.2026 : J+42 compté, J+43 non", () => {
    expect(creneauxAVenir(o, [o], d, ctx(), "2026-12-01", 42).map((c) => c.date)).toEqual(["2027-01-12"]);
  });
  it("tous les créneaux fermés : aucun à venir, « sans créneau »", () => {
    const f = { ...d, fermetures: [{ id: "f", du: "2027-01-01", au: "2027-01-31", motif: "Taille" }] };
    expect(creneauxAVenir(o, [o], f, ctx(), "2026-12-01", 60)).toHaveLength(0);
    expect(etatOffreCalendrier(o, 0)).toBe("sans_creneau");
  });
});

describe("Offres incompatibles", () => {
  const A = offre({ id: "A", dureeMinutes: 90, modeDisponibilite: "dates" });
  const B = (heure: string, m: Partial<OffreCalendrier> = {}) => [offre({ id: "B", dureeMinutes: 60, modeDisponibilite: "dates", ...m }), heure] as const;
  const etatB = (heure: string, m: Partial<Disponibilites> = {}, mb: Partial<OffreCalendrier> = {}) => {
    const [b] = B(heure, mb);
    const d = dispo({
      dates: [{ offreId: "A", date: "2026-12-08", heure: "10:00" }, { offreId: "B", date: "2026-12-08", heure }],
      incompatibles: [["A", "B"]],
      reservations: [{ offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 2 }],
      ...m,
    });
    return creneauxDuJour(b, "2026-12-08", [A, b], d, ctx())[0].etat;
  };
  it("A (90 min) réservée à 10:00 : B à 10:30 n'est pas proposée", () => expect(etatB("10:30")).toBe("occupe"));
  it("B à 11:30 (A finit à 11:30) : proposée", () => expect(etatB("11:30")).toBe("ouvert"));
  it("B à 09:30 (60 min, finit à 10:30) : pas proposée", () => expect(etatB("09:30")).toBe("occupe"));
  it("A sans réservation, ou seulement bloquée : B proposée", () => {
    expect(etatB("10:30", { reservations: [] })).toBe("ouvert");
    expect(etatB("10:30", { reservations: [], blocages: [{ offreId: "A", date: "2026-12-08", heure: "10:00", motif: "x" }] })).toBe("ouvert");
  });
  it("la paire vaut dans les deux sens", () => expect(etatB("10:30", { incompatibles: [["B", "A"]] })).toBe("occupe"));
  it("durée variable : la durée par défaut de la cave (60 min)", () => {
    expect(etatB("10:59", {}, { dureeMinutes: null })).toBe("occupe");
    expect(etatB("11:30", {}, { dureeMinutes: null })).toBe("ouvert");
  });
  it("une offre n'est pas incompatible avec elle-même", () => {
    expect(() => paireOrdonnee("A", "A")).toThrow(/elle-même/);
    expect(paireOrdonnee("B", "A")).toEqual(["A", "B"]);
  });
  it("chevauchement, fin exclue", () => {
    const t = (h: string) => instantDepuis("2026-12-08", h)!;
    expect(chevauche(t("10:00"), 90, t("11:30"), 60)).toBe(false);
    expect(chevauche(t("10:00"), 0, t("10:00"), 0)).toBe(true);
  });
});

describe("Saisie d'un horaire", () => {
  it("jour de 1 à 7, heure HH:MM", () => {
    expect(verifierHoraire(0, "10:00")).toMatch(/jour/);
    expect(verifierHoraire(2, "25:00")).toMatch(/heure/);
    expect(verifierHoraire(2, "10:00")).toBeNull();
  });
});

describe("E3 — réservations dans le calendrier", () => {
  const d = (m: Partial<Disponibilites> = {}) => dispo({ horaires: mardiSamedi, ...m });
  it("plusieurs réservations sur le même créneau s'additionnent", () => {
    const r = [
      { offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 4 },
      { offreId: "A", date: "2026-12-08", heure: "10:00", personnes: 3 },
    ];
    expect(creneauxDuJour(offre(), "2026-12-08", [], d({ reservations: r }), ctx())[0]).toMatchObject({ prises: 7, restantes: 3 });
  });
  it("une réservation hors grille reste visible, sans rendre l'offre réservable", () => {
    const r = [{ offreId: "A", date: "2026-12-07", heure: "11:00", personnes: 2 }];
    const [c] = creneauxDuJour(offre(), "2026-12-07", [], d({ reservations: r }), ctx());
    expect(c).toMatchObject({ heure: "11:00", prises: 2, horsGrille: true });
    expect(creneauxAVenir(offre(), [], dispo({ reservations: r }), ctx(), "2026-12-01", 30)).toEqual([]);
  });
  it("offre sur demande : la demande de groupe apparaît à son heure", () => {
    const o = offre({ modeDisponibilite: "sur_demande" });
    const r = [{ offreId: "A", date: "2026-12-17", heure: "16:00", personnes: 14 }];
    expect(creneauxDuJour(o, "2026-12-17", [], dispo({ reservations: r }), ctx())).toHaveLength(1);
  });
});

describe("E2.4 — fermer des jours qui ont des réservations (campagne métier du 3.12.2026)", () => {
  it("le message dit combien de réservations restent", () => {
    expect(messageFermeture(0)).toBe("Fermeture ajoutée. Aucune réservation ces jours-là.");
    expect(messageFermeture(1)).toMatch(/1 réservation tombe dans ces jours\. Elle n'est pas annulée/);
    expect(messageFermeture(3)).toMatch(/3 réservations tombent/);
  });
  it("compte les personnes réservées dans la plage, bornes comprises", () => {
    const r = [
      { offreId: "a", date: "2026-12-10", heure: "10:00", personnes: 14 },
      { offreId: "a", date: "2026-12-12", heure: "10:00", personnes: 2 },
      { offreId: "a", date: "2026-12-13", heure: "10:00", personnes: 5 },
    ];
    expect(personnesPendant({ du: "2026-12-10", au: "2026-12-12" }, r)).toBe(16);
  });
});
