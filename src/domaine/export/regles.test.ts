import { describe, expect, it } from "vitest";
import { nomFichier, reservationsCsv, visiteursCsv, type ReservationExportee, type VisiteurExporte } from "./regles";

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

it("le nom du fichier porte la cave et la date suisse", () => {
  expect(nomFichier("trois-murets", "visiteurs", new Date("2026-12-31T23:30:00Z"))).toBe("encave-trois-murets-visiteurs-2027-01-01.csv");
});
