import { describe, expect, it } from "vitest";
import { montantEnLigne, aPayerEnLigne, etatEncaissement, libelleMois, moisVoisin, payeNet, releveCsv, remboursePar, remboursementPermis, remboursementPrevu, soldeVisiteur, totauxReleve, verseEnLigne, type LigneReleve } from "./regles";

describe("E8 — règles du paiement", () => {
  it("un groupe réduit puis agrandi laisse un solde visible après remboursement", () => {
    const ms = [
      { sens: "encaissement", etat: "reussi", montantCentimes: 12000 },
      { sens: "remboursement", etat: "en_attente", montantCentimes: 4000 },
    ] as const;
    const paiement = { mode: "complet", paye: payeNet([...ms]), rembourse: remboursePar([...ms]), annulee: false, aPayer: false } as const;
    expect(etatEncaissement({ ...paiement, montantCentimes: 8000 }).ton).toBe("ok");
    expect(etatEncaissement({ ...paiement, montantCentimes: 10000 })).toMatchObject({
      libelle: expect.stringContaining("solde de 20 CHF à vérifier"), ton: "attention",
    });
  });

  it("E8.1 : complet = tout, acompte arrondi au franc supérieur, sur place ou sans paiement = rien en ligne", () => {
    expect(aPayerEnLigne("complet", 15000, null)).toBe(15000);
    expect(aPayerEnLigne("acompte", 15050, 30)).toBe(4600);
    expect(aPayerEnLigne("acompte", 15000, null)).toBe(4500);
    expect(aPayerEnLigne("sur_place", 15000, null)).toBe(0);
    expect(aPayerEnLigne("complet", null, null)).toBe(0);
    expect(aPayerEnLigne("complet", 0, null)).toBe(0);
  });

  it("E8.3 : la cave rembourse toujours tout ; le visiteur, dans le délai seulement", () => {
    expect(remboursementPrevu({ paye: 5000, par: "cave", heuresAvant: 1, annulationGratuiteHeures: 24 })).toBe(5000);
    expect(remboursementPrevu({ paye: 5000, par: "visiteur", heuresAvant: 48, annulationGratuiteHeures: 24 })).toBe(5000);
    expect(remboursementPrevu({ paye: 5000, par: "visiteur", heuresAvant: 10, annulationGratuiteHeures: 24 })).toBe(0);
    expect(remboursementPrevu({ paye: 0, par: "cave", heuresAvant: 10, annulationGratuiteHeures: 24 })).toBe(0);
  });

  it("E8.4 : un remboursement manuel jamais plus que ce qui reste payé", () => {
    const paye = payeNet([
      { sens: "encaissement", etat: "reussi", montantCentimes: 10000 },
      { sens: "remboursement", etat: "reussi", montantCentimes: 2500 },
      { sens: "encaissement", etat: "echoue", montantCentimes: 10000 },
    ]);
    expect(paye).toBe(7500);
    expect(remboursementPermis(7500, paye)).toBe(true);
    expect(remboursementPermis(7501, paye)).toBe(false);
    expect(remboursementPermis(0, paye)).toBe(false);
  });

  it("un geste commercial ne redevient jamais une dette du visiteur ; un acompte laisse son vrai solde", () => {
    const enc = (montantCentimes: number, reference: string) => ({ sens: "encaissement" as const, etat: "reussi" as const, montantCentimes, reference, cible: "" });
    const rendu = (montantCentimes: number, cible: string) => ({ sens: "remboursement" as const, etat: "en_attente" as const, montantCentimes, reference: "", cible });
    // Tout payé (100), 20 rendus : rien à réclamer.
    expect(soldeVisiteur(10000, verseEnLigne([enc(10000, "pi_1"), rendu(2000, "pi_1")]))).toBe(0);
    // Acompte de 30 sur 100, 10 rendus : il reste les 70 jamais versés, pas 80.
    expect(soldeVisiteur(10000, verseEnLigne([enc(3000, "pi_1"), rendu(1000, "pi_1")]))).toBe(7000);
    // Acompte payé deux fois, le double rendu : le solde reste 70, pas 40.
    expect(soldeVisiteur(10000, verseEnLigne([enc(3000, "pi_1"), enc(3000, "pi_2"), rendu(3000, "pi_2")]))).toBe(7000);
    // Tout rendu : la somme versée reste connue.
    expect(verseEnLigne([enc(10000, "pi_1"), rendu(10000, "pi_1")])).toBe(10000);
    // En simulation, les remboursements n'ont pas de cible.
    expect(verseEnLigne([enc(10000, "sim_1"), rendu(2000, "")])).toBe(10000);
    expect(verseEnLigne([{ ...enc(10000, "pi_1"), etat: "echoue" }])).toBe(0);
  });

  it("D-083 : un remboursement en route chez Stripe compte déjà ; un encaissement en attente, non", () => {
    const ms = [
      { sens: "encaissement" as const, etat: "reussi" as const, montantCentimes: 10000 },
      { sens: "remboursement" as const, etat: "en_attente" as const, montantCentimes: 4000 },
      { sens: "remboursement" as const, etat: "echoue" as const, montantCentimes: 6000 },
      { sens: "encaissement" as const, etat: "en_attente" as const, montantCentimes: 10000 },
    ];
    expect(payeNet(ms)).toBe(6000);
    expect(remboursePar(ms)).toBe(4000);
  });

  it("ce que la fiche dit de l'argent", () => {
    expect(etatEncaissement({ mode: "acompte", montantCentimes: 15000, paye: 4500, annulee: false, aPayer: false }).libelle).toBe("Acompte payé, solde de 105 CHF sur place");
    expect(etatEncaissement({ mode: "complet", montantCentimes: 15000, paye: 15000, annulee: false, aPayer: false }).libelle).toBe("Payé en ligne");
    expect(etatEncaissement({ mode: "sur_place", montantCentimes: 5000, paye: 0, annulee: false, aPayer: false }).libelle).toBe("À encaisser sur place : 50 CHF");
    expect(etatEncaissement({ mode: "complet", montantCentimes: 8000, paye: 12000, annulee: false, aPayer: false }).libelle).toBe("Trop-perçu : 40 CHF à rembourser");
    // Campagne vigneron : un geste commercial de 300 sur 1300 ne laisse pas « 300 CHF à payer sur place ».
    expect(etatEncaissement({ mode: "complet", montantCentimes: 130000, paye: 100000, rembourse: 30000, annulee: false, aPayer: false }).libelle).toBe("Payé en ligne, 300 CHF remboursés, solde de 300 CHF à vérifier");
    expect(etatEncaissement({ mode: "acompte", montantCentimes: 15000, paye: 2500, rembourse: 2000, annulee: false, aPayer: false }).libelle).toBe("Payé en ligne, 20 CHF remboursés, solde de 125 CHF à vérifier");
    // Audit n° 4 : 150 payés, le total tombe à 100, la cave rend 20 : il reste 30 à rendre, pas « payé ».
    expect(etatEncaissement({ mode: "complet", montantCentimes: 10000, paye: 13000, rembourse: 2000, annulee: false, aPayer: false })).toEqual({ libelle: "Trop-perçu : 30 CHF à rembourser", ton: "attention" });
  });

  it("E8.5 : le relevé tombe juste au centime et s'ouvre dans Excel", () => {
    const l = (sens: LigneReleve["sens"], c: number): LigneReleve => ({ le: new Date("2026-12-05T10:00:00Z"), sens, montantCentimes: c, moyen: "twint", numero: 1001, nom: "Müller; Anna", offre: "Dégustation", reference: "sim_1" });
    const lignes = [l("encaissement", 4550), l("encaissement", 10000), l("remboursement", 4550)];
    expect(totauxReleve(lignes)).toEqual({ encaisse: 14550, rembourse: 4550, net: 10000 });
    const csv = releveCsv(lignes);
    expect(csv.split("\r\n")[1]).toBe('05.12.2026;Encaissement;45.50;TWINT;1001;"Müller; Anna";Dégustation;sim_1');
    expect(csv).toContain(";Net;100.00;");
    expect(csv.split("\r\n")[3]).toContain(";-45.50;");
  });
});

describe("export CSV", () => {
  it("un nom qui commence comme une formule n'est pas exécuté par Excel ; le montant négatif reste un nombre", () => {
    const l: LigneReleve = { le: new Date("2026-12-05T10:00:00Z"), sens: "remboursement", montantCentimes: 3000, moyen: "carte", numero: 7, nom: "=HYPERLINK(\"x\")", offre: "@SUM(A1)", reference: "a\rb" };
    const ligne = releveCsv([l]).split("\r\n")[1];
    expect(ligne).toBe(`05.12.2026;Remboursement;-30.00;Carte;7;"'=HYPERLINK(""x"")";'@SUM(A1);"a\rb"`);
  });

  it("le relevé garde exactement ses octets", () => {
    const l: LigneReleve = { le: new Date("2026-12-05T10:00:00Z"), sens: "encaissement", montantCentimes: 4550, moyen: "twint", numero: 1001, nom: "Zoé ; \"Rey\"", offre: "-10 %", reference: "+41791234567" };
    expect(releveCsv([l, { ...l, sens: "remboursement", montantCentimes: 5, moyen: null, nom: "Zoé", offre: "Dégustation", reference: "" }])).toBe(
      "Date;Mouvement;Montant CHF;Moyen;Réservation;Visiteur;Offre;Référence\r\n" +
        "05.12.2026;Encaissement;45.50;TWINT;1001;\"Zoé ; \"\"Rey\"\"\";'-10 %;'+41791234567\r\n" +
        "05.12.2026;Remboursement;-0.05;;1001;Zoé;Dégustation;\r\n" +
        ";Net;45.45;;;;;\r\n",
    );
  });
});

describe("mois du relevé", () => {
  it("passe d'une année à l'autre", () => {
    expect(moisVoisin("2026-12", 1)).toBe("2027-01");
    expect(moisVoisin("2027-01", -1)).toBe("2026-12");
    expect(libelleMois("2026-12")).toBe("décembre 2026");
  });
});

it("seule une réservation confirmée avec prestataire disponible se paie en ligne", () => {
  const offre = { modePaiement: "acompte" as const, acomptePourcent: 25 };
  expect(montantEnLigne("confirmee", true, offre, 1000)).toBe(300);
  expect(montantEnLigne("confirmee", false, offre, 1000)).toBe(0);
  for (const issue of ["demande", "devis", "paiement"] as const) expect(montantEnLigne(issue, true, offre, 1000)).toBe(0);
});
