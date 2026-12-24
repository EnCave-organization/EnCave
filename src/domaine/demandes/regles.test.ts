import { describe, expect, it } from "vitest";
import type { Creneau } from "@/domaine/calendrier/regles";
import type { Analyse } from "./analyse";
import { composerReponse, creneauxLibres, propositionsIndisponibles, decider, type ContexteDecision, type OffreDemande } from "./regles";

const DEG: OffreDemande = { id: "deg", titre: "Dégustation", modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 2, personnesMax: 12, confirmation: "immediate", surDemande: false };
const VIS: OffreDemande = { ...DEG, id: "vis", titre: "Visite", confirmation: "par_la_cave" };

const cr = (date: string, heure: string, restantes: number, etat: Creneau["etat"] = "ouvert"): Creneau => ({
  offreId: "deg", date, heure, debut: new Date(`${date}T${heure}:00Z`), capacite: 12, prises: 12 - restantes, restantes, etat,
});

/** Samedi 12 : 10:00 (3 places), 15:00 (8), 17:00 complet ; dimanche fermé ; lundi 14 : 15:00 (12). */
const AGENDA: Record<string, Creneau[]> = {
  "2026-12-12": [cr("2026-12-12", "10:00", 3), cr("2026-12-12", "15:00", 8), cr("2026-12-12", "17:00", 0, "complet")],
  "2026-12-13": [cr("2026-12-13", "15:00", 12, "ferme")],
  "2026-12-14": [cr("2026-12-14", "15:00", 12)],
};

const ctx = (m: Partial<ContexteDecision> = {}): ContexteDecision => ({
  assistantActif: true, assistantAutomatique: false, offres: [DEG, VIS], aujourdhui: "2026-12-08", dernierJour: "2027-06-01",
  creneauxDu: (_o, d) => AGENDA[d] ?? [], ...m,
});

const lu = (m: Partial<Analyse> = {}): Analyse => ({
  categorie: "reservation", langue: "de", nom: "Anna Müller", offreId: "deg", date: "2026-12-12", heure: "15:00", adultes: 6, enfants: 0,
  remarques: "", enFrancais: "", doutes: [], ...m,
});

describe("E6 — décider de la suite d'une demande", () => {
  it("un message sans rapport est ignoré (ni gardé ni lu en détail)", () => {
    expect(decider(lu({ categorie: "hors_sujet" }), ctx())).toEqual({ etat: "ignorer" });
  });

  it("créneau demandé libre : brouillon avec ce seul créneau", () => {
    const d = decider(lu(), ctx());
    expect(d).toMatchObject({ etat: "brouillon", offreId: "deg", creneaux: [{ date: "2026-12-12", heure: "15:00", restantes: 8 }], alternatives: false, envoiAuto: false });
  });

  it("ne propose jamais un créneau trop petit ou complet (critère E6)", () => {
    const d = decider(lu({ heure: "17:00", adultes: 4 }), ctx());
    expect(d.etat).toBe("brouillon");
    if (d.etat !== "brouillon") return;
    expect(d.creneaux.map((c) => c.heure)).toEqual(["15:00"]);
  });

  it("jour complet ou fermé : propose d'autres jours", () => {
    const d = decider(lu({ date: "2026-12-13", adultes: 10 }), ctx());
    expect(d).toMatchObject({ etat: "brouillon", alternatives: true, creneaux: [{ date: "2026-12-14", heure: "15:00" }] });
  });

  it("automatique simple : seulement l'heure exacte libre, sur une offre à confirmation immédiate", () => {
    expect(decider(lu(), ctx({ assistantAutomatique: true }))).toMatchObject({ envoiAuto: true });
    expect(decider(lu({ heure: null }), ctx({ assistantAutomatique: true }))).toMatchObject({ envoiAuto: false });
    expect(decider(lu({ offreId: "vis" }), ctx({ assistantAutomatique: true }))).toMatchObject({ envoiAuto: false });
  });

  it("groupe ou trop de monde : à chiffrer ; réclamation et presse : à la main, sans brouillon", () => {
    expect(decider(lu({ categorie: "groupe" }), ctx()).etat).toBe("a_chiffrer");
    expect(decider(lu({ adultes: 30 }), ctx()).etat).toBe("a_chiffrer");
    expect(decider(lu({ categorie: "reclamation" }), ctx()).etat).toBe("a_la_main");
    expect(decider(lu({ categorie: "presse" }), ctx()).etat).toBe("a_la_main");
  });

  it("en cas de doute (date, personnes, offre), la main passe à la cave avec la raison", () => {
    expect(decider(lu({ date: null }), ctx())).toMatchObject({ etat: "a_la_main", raison: "La date manque." });
    expect(decider(lu({ adultes: null }), ctx())).toMatchObject({ etat: "a_la_main", raison: "Le nombre de personnes manque." });
    expect(decider(lu({ offreId: null }), ctx())).toMatchObject({ etat: "a_la_main" });
    expect(decider(lu({ offreId: null }), ctx({ offres: [DEG] }))).toMatchObject({ etat: "brouillon" });
    expect(decider(lu({ doutes: ["Le 12 ou le 19 ?"] }), ctx())).toMatchObject({ etat: "a_la_main", raison: "Le 12 ou le 19 ?" });
    expect(decider(lu({ date: "2026-12-01" }), ctx())).toMatchObject({ etat: "a_la_main", raison: "La date demandée est passée." });
    expect(decider(lu({ offreId: "inventee" }), ctx())).toMatchObject({ etat: "a_la_main" });
  });

  it("assistant coupé : tout passe à la main", () => {
    expect(decider(lu(), ctx({ assistantActif: false }))).toMatchObject({ etat: "a_la_main" });
  });

  it("trie les créneaux libres par proximité de l'heure voulue", () => {
    expect(creneauxLibres(AGENDA["2026-12-12"], 2, "10:30").map((c) => c.heure)).toEqual(["10:00", "15:00"]);
  });
});

describe("E6.4 — la réponse au visiteur", () => {
  const base = {
    nom: "Anna Müller",
    offre: { ...DEG, titre: "Degustation", modeDisponibilite: "reguliers", acomptePourcent: 30 },
    enLigneDisponible: true,
    dateVoulue: "2026-12-12",
    personnes: { adultes: 6, enfants: 0 },
    creneaux: [{ date: "2026-12-12", heure: "15:00", restantes: 8 }],
    alternatives: false,
    lien: "https://encave.test/r/x?offre=deg",
    signature: "Pierre & Claire",
    modePaiement: "sur_place" as const,
  };

  it("annonce le paiement conditionnel des options sans les ajouter au prix de base", () => {
    const offre = { ...base.offre, prixCentimes: 0, options: [{ prixCentimes: 500 }] };
    const p = { ...base, offre, langue: "fr" as const, modePaiement: "complet" as const };
    expect(composerReponse(p).texte).toContain("Si vous choisissez une option payante, vous réglez en totalité en ligne");
    expect(composerReponse({ ...p, enLigneDisponible: false }).texte).toContain("vous pourrez régler sur place");
    expect(composerReponse({ ...p, offre: { ...offre, options: [] } }).texte).not.toContain("en ligne");
  });

  it("en allemand, avec le créneau, le prix d'EnCave et le lien, sans un mot de français", () => {
    const r = composerReponse({ ...base, langue: "de" });
    expect(r.texte).toContain("Guten Tag Anna Müller,");
    expect(r.texte).toContain("Samstag, 12. Dezember um 15:00 Uhr (8 freie Plätze)");
    expect(r.texte).toMatch(/Preis: 25 CHF pro Person, also 150 CHF für 6 Personen\./);
    expect(r.texte).toContain("https://encave.test/r/x?offre=deg");
    expect(r.texte).not.toMatch(/Bonjour|places|personne\b/);
    expect(r.sujet).toBe("Ihre Anfrage: Degustation · Samstag, 12. Dezember, 15:00 Uhr");
  });

  it.each([
    ["fr", "acompte", "en totalité", "1 personne."],
    ["de", "Anzahlung", "gesamten Betrag", "1 Person."],
    ["en", "deposit", "in full", "1 person."],
  ] as const)("paiement et singulier en %s", (langue, acompte, complet, personne) => {
    const p = { ...base, langue, personnes: { adultes: 1, enfants: 0 } };
    expect(composerReponse({ ...p, modePaiement: "acompte" }).texte).toContain(acompte);
    expect(composerReponse({ ...p, modePaiement: "complet" }).texte).toContain(complet);
    const sans = composerReponse({ ...p, modePaiement: "aucun" }).texte;
    expect(sans).toContain(personne);
    expect(sans).not.toMatch(/sur place|vor Ort|on site|we can welcome you/);
  });

  it.each(["acompte", "complet"] as const)("%s : pas de paiement en ligne sans confirmation immédiate ou prestataire prêt", (modePaiement) => {
    const p = { ...base, langue: "fr" as const, modePaiement };
    for (const cas of [
      { ...p, offre: { ...p.offre, confirmation: "par_la_cave" as const } },
      { ...p, offre: { ...p.offre, modeDisponibilite: "sur_demande" } },
      { ...p, enLigneDisponible: false },
    ]) {
      const { texte } = composerReponse(cas);
      expect(texte).toContain("Vous pourrez régler sur place.");
      expect(texte).not.toContain("en ligne");
    }
  });

  it("montant nul : aucune consigne de paiement", () => {
    const r = composerReponse({ ...base, langue: "fr", modePaiement: "complet", offre: { ...base.offre, prixCentimes: 0 } });
    expect(r.texte).not.toMatch(/en ligne|sur place/);
  });

  it("plusieurs heures possibles le même jour figurent dans l'objet", () => {
    const r = composerReponse({ ...base, langue: "fr", creneaux: [...base.creneaux, { ...base.creneaux[0], heure: "17:00" }] });
    expect(r.sujet).toContain("samedi 12 décembre, 15:00 / 17:00");
  });

  it("jour complet : le dit et propose les autres jours", () => {
    const r = composerReponse({ ...base, langue: "fr", alternatives: true, creneaux: [{ date: "2026-12-14", heure: "15:00", restantes: 12 }] });
    expect(r.texte).toContain("sommes complets le samedi 12 décembre");
    expect(r.texte).toContain("- lundi 14 décembre à 15:00 (12 places libres)");
  });
});

it("revérifie toutes les propositions, y compris celle qui a disparu de la grille", () => {
  const c = cr("2026-12-12", "15:00", 8);
  const d = { offreId: DEG.id, adultes: 6, enfants: 0, creneaux: [c] };
  expect(propositionsIndisponibles(d, ctx())).toBe(0);
  expect(propositionsIndisponibles(d, ctx({ offres: [] }))).toBe(1);
  expect(propositionsIndisponibles(d, ctx({ creneauxDu: () => [{ ...c, horsGrille: true }] }))).toBe(1);
  expect(propositionsIndisponibles(d, ctx({ creneauxDu: () => [{ ...c, etat: "passe" }] }))).toBe(1);
  expect(propositionsIndisponibles({ ...d, creneaux: [c, { ...c, heure: "11:00" }] }, ctx())).toBe(1);
  expect(propositionsIndisponibles({ ...d, creneaux: [c, cr("2026-12-14", "15:00", 12)] }, ctx({ aujourdhui: "2026-12-13" }))).toBe(1);
});
