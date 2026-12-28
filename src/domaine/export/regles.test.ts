import { describe, expect, it } from "vitest";
import { nomFichier, offresCsv, reservationsCsv, visiteursCsv, type OffreExportee, type ReservationExportee, type VisiteurExporte } from "./regles";

const reservation = (r: Partial<ReservationExportee> = {}): ReservationExportee => ({
  numero: 1001, date: "2026-12-08", heure: "10:00", offre: "Dégustation", adultes: 2, enfants: 1, statut: "confirmee", motifAnnulation: null,
  canal: "telephone", langue: "de", nom: "Anna Müller", email: "anna@example.com", telephone: "+41791234567",
  options: [], montantCentimes: 4550, remarques: "", noteApres: "", creeeLe: new Date("2026-12-01T09:05:00Z"), ...r,
});
const visiteur = (v: Partial<VisiteurExporte> = {}): VisiteurExporte => ({
  nom: "Anna Müller", email: "anna@example.com", telephone: "+41791234567", langue: "de", nbReservations: 2, derniere: "2026-12-08",
  accord: null, creeLe: new Date("2026-12-01T09:05:00Z"), ...v,
});
const ligne = (csv: string) => csv.split("\r\n")[1];

const ENTETE_RESERVATIONS =
  "N°;Date;Heure;Offre;Adultes;Enfants;Statut;Motif d'annulation;Reçue par;Langue;Visiteur;E-mail;Téléphone;Options;Prix total CHF;Remarques;Note après la visite;Enregistrée le\r\n";
const ENTETE_VISITEURS =
  "Nom;E-mail;Téléphone;Langue;Réservations;Dernière ou prochaine visite;D'accord pour recevoir des nouvelles;Accord donné le;Accord donné par;Texte accepté;Fiche créée le\r\n";

describe("fichier des réservations", () => {
  it("écrit statut, canal et langue en mots, le prix à deux décimales", () => {
    expect(ligne(reservationsCsv([reservation()]))).toBe(
      "1001;08.12.2026;10:00;Dégustation;2;1;Confirmée;;Téléphone;Allemand;Anna Müller;anna@example.com;+41 79 123 45 67;;45.50;;;01.12.2026 10:05",
    );
  });

  it("garde le motif d'une annulation", () => {
    const impaye = reservation({ statut: "a_payer", tenueJusquAu: new Date("2026-12-01T09:20:00Z") });
    expect(ligne(reservationsCsv([impaye], new Date("2026-12-01T09:10:00Z")))).toContain(";Paiement en cours;");
    expect(ligne(reservationsCsv([impaye], new Date("2026-12-01T09:30:00Z")))).toContain(";Paiement non terminé;");
    expect(ligne(reservationsCsv([reservation({ statut: "annulee_cave", motifAnnulation: "Météo" })]))).toContain(";Annulée par la cave;Météo;");
  });

  it("laisse le prix vide quand la demande n'est pas chiffrée, et liste les options prises", () => {
    const options = [
      { nom: "Planchette", prixCentimes: 1500, quantite: 2 },
      { nom: "Pain", prixCentimes: 100, quantite: 0 },
      { nom: "Verre gravé", prixCentimes: 900, quantite: 1 },
    ];
    expect(ligne(reservationsCsv([reservation({ montantCentimes: null, options })]))).toContain(";2 × Planchette, 1 × Verre gravé;;");
  });

  it("neutralise un nom, une remarque ou une note qui commence comme une formule", () => {
    const l = ligne(reservationsCsv([reservation({ nom: "=1+1", remarques: "@SUM(A1)", noteApres: "-2 bouteilles" })]));
    for (const texte of [";'=1+1;", ";'@SUM(A1);", ";'-2 bouteilles;"]) expect(l).toContain(texte);
  });

  it("garde un texte à plusieurs lignes dans un seul champ", () => {
    expect(reservationsCsv([reservation({ remarques: 'Zoé ; "sans gluten"\nà côté' })])).toContain(';"Zoé ; ""sans gluten""\nà côté";');
  });

  it("date l'enregistrement en heure suisse, hiver comme été", () => {
    expect(ligne(reservationsCsv([reservation({ creeeLe: new Date("2026-12-31T23:30:00Z") })]))).toMatch(/;01\.01\.2027 00:30$/);
    expect(ligne(reservationsCsv([reservation({ creeeLe: new Date("2026-07-01T22:30:00Z") })]))).toMatch(/;02\.07\.2026 00:30$/);
  });

  it("sans réservation : les en-têtes seuls", () => {
    expect(reservationsCsv([])).toBe(ENTETE_RESERVATIONS);
  });
});

describe("fichier des visiteurs", () => {
  it("donne la preuve de l'accord : date, canal et texte exact", () => {
    const accord = { le: new Date("2026-12-31T23:30:00Z"), canal: "site" as const, texte: "Ja ; gerne" };
    expect(ligne(visiteursCsv([visiteur({ accord })]))).toBe(
      'Anna Müller;anna@example.com;+41 79 123 45 67;Allemand;2;08.12.2026;Oui;01.01.2027 00:30;Site;"Ja ; gerne";01.12.2026 10:05',
    );
  });

  it("sans accord ni réservation : « Non », 0 et des cellules vides", () => {
    expect(ligne(visiteursCsv([visiteur({ email: null, telephone: null, nbReservations: 0, derniere: null })]))).toBe(
      "Anna Müller;;;Allemand;0;;Non;;;;01.12.2026 10:05",
    );
  });

  it("sans visiteur : les en-têtes seuls", () => {
    expect(visiteursCsv([])).toBe(ENTETE_VISITEURS);
  });
});

const offre = (o: Partial<OffreExportee> = {}): OffreExportee => ({
  type: "degustation", statut: "publiee", archiveeLe: null, modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: null, dureeMinutes: 60,
  personnesMin: 2, personnesMax: 12, languesParlees: ["fr", "de"], languesPubliees: ["fr"], confirmation: "immediate", delaiMinHeures: 24,
  annulationGratuiteHeures: 48, modePaiement: "sur_place", acomptePourcent: null, lieu: "Au caveau", infosPratiques: "", modeDisponibilite: "reguliers",
  textes: [{ langue: "fr", titre: "Cinq cépages", description: "Au frais", etat: "relu" }], options: [], horaires: [], dates: [], photos: [], ...o,
});
const ENTETE_OFFRES =
  "Offre;Description;Type;État;Prix;Prix CHF;Prix enfant CHF;Options;Durée (minutes);Personnes au minimum;Personnes au maximum;Réservation;Créneaux réguliers;Dates;Confirmation;Délai avant la visite;Annulation gratuite jusqu'à;Paiement;Acompte %;Lieu;Infos pratiques;Langues parlées;Langues publiées;" +
  "Titre en allemand;Description en allemand;Lieu en allemand;Options en allemand;Relecture de l'allemand;Titre en anglais;Description en anglais;Lieu en anglais;Options en anglais;Relecture de l'anglais;Photos\r\n";
/** Une cellule de la première ligne, par le nom de sa colonne (sans champ à point-virgule). */
const cellule = (o: Partial<OffreExportee>, colonne: string) => ligne(offresCsv([offre(o)])).split(";")[ENTETE_OFFRES.trimEnd().split(";").indexOf(colonne)];

describe("fichier des offres", () => {
  it("écrit une offre avec les mots de l'application", () => {
    expect(ligne(offresCsv([offre()]))).toBe(
      "Cinq cépages;Au frais;Dégustation;Publiée;Par personne;25.00;;;60;2;12;Créneaux réguliers;;;Immédiate;24 heures;2 jours avant;Paiement sur place;;Au caveau;;Français, Allemand;Français;;;;;;;;;;;",
    );
  });

  it("dit si l'offre est un brouillon ou archivée", () => {
    expect(cellule({ statut: "brouillon" }, "État")).toBe("Brouillon");
    expect(cellule({ archiveeLe: new Date("2026-12-31T23:30:00Z") }, "État")).toBe("Archivée le 01.01.2027");
  });

  it("range les créneaux par jour, et garde toutes les dates, passées comprises", () => {
    const horaires = [{ jour: 6, heure: "14:00" }, { jour: 2, heure: "17:00" }, { jour: 6, heure: "10:00" }];
    expect(cellule({ horaires }, "Créneaux réguliers")).toBe("Mardi 17:00 / Samedi 10:00, 14:00");
    expect(cellule({ modeDisponibilite: "dates", dates: [{ date: "2027-01-09", heure: "18:00" }, { date: "2025-12-05", heure: "19:30" }] }, "Dates")).toBe("05.12.2025 19:30, 09.01.2027 18:00");
  });

  it("dit que les créneaux d'un ancien mode ne servent plus", () => {
    const o: Partial<OffreExportee> = { modeDisponibilite: "sur_demande", horaires: [{ jour: 2, heure: "10:00" }], dates: [{ date: "2027-01-09", heure: "18:00" }] };
    expect(cellule(o, "Réservation")).toBe("Sur demande");
    expect(cellule(o, "Créneaux réguliers")).toBe("Ne sert plus : Mardi 10:00");
    expect(cellule(o, "Dates")).toBe("Ne sert plus : 09.01.2027 18:00");
  });

  it("garde le prix de chaque option, et ses noms traduits", () => {
    const o: Partial<OffreExportee> = {
      options: [{ nom: "Planchette", prixCentimes: 1550 }, { nom: "Verre gravé", prixCentimes: 900 }],
      textes: [
        { langue: "de", titre: "Fünf Rebsorten", description: "", etat: "a_relire", lieu: "Im Keller", options: ["Plättli", "Glas"] },
        { langue: "fr", titre: "Cinq cépages", description: "", etat: "relu" },
      ],
    };
    expect(cellule(o, "Options")).toBe("Planchette (15.50 CHF), Verre gravé (9.00 CHF)");
    expect(cellule(o, "Titre en allemand")).toBe("Fünf Rebsorten");
    expect(cellule(o, "Lieu en allemand")).toBe("Im Keller");
    expect(cellule(o, "Options en allemand")).toBe("Plättli, Glas");
    expect(cellule(o, "Relecture de l'allemand")).toBe("À relire");
    expect(cellule(o, "Relecture de l'anglais")).toBe("");
  });

  it("laisse vide un prix ou une durée absents, et zéro délai se lit", () => {
    const o: Partial<OffreExportee> = { modePrix: "sur_devis", prixCentimes: null, dureeMinutes: null, delaiMinHeures: 0, annulationGratuiteHeures: 0, textes: [] };
    expect([cellule(o, "Offre"), cellule(o, "Prix"), cellule(o, "Prix CHF"), cellule(o, "Durée (minutes)")]).toEqual(["Sans titre", "Sur devis", "", ""]);
    expect([cellule(o, "Délai avant la visite"), cellule(o, "Annulation gratuite jusqu'à")]).toEqual(["Aucun", "La dernière minute"]);
  });

  it("neutralise une formule et garde un texte à plusieurs lignes dans un seul champ", () => {
    const csv = offresCsv([offre({ lieu: "=1+1", infosPratiques: 'Parking ;\n"derrière"', textes: [{ langue: "fr", titre: "@A1", description: "-5 vins", etat: "relu" }] })]);
    for (const x of ["'@A1;'-5 vins;", ";'=1+1;", ';"Parking ;\n""derrière""";']) expect(csv).toContain(x);
  });

  it("sans offre : les en-têtes seuls", () => {
    expect(offresCsv([])).toBe(ENTETE_OFFRES);
  });
});

it("le nom du fichier porte la cave et la date suisse", () => {
  expect(nomFichier("trois-murets", "visiteurs", new Date("2026-12-31T23:30:00Z"))).toBe("encave-trois-murets-visiteurs-2027-01-01.csv");
});
