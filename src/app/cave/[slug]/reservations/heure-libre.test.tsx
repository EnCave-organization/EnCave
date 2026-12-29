import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { DISPONIBILITES_VIDES } from "@/domaine/calendrier/regles";
import { cleBrouillon } from "./brouillons";
import { Saisie, type Edition } from "./saisie";
import { enregistrer, modifier } from "./actions";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

// Référence, E3 : la cave note une visite hors des horaires de l'offre. L'heure ne saute jamais.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(async () => ({})), chercherVisiteur: vi.fn(async () => null) }));
beforeEach(() => vi.clearAllMocks());

const SAMEDI = "2027-01-16";
const DIMANCHE = "2027-01-17";
const offre: OffreSaisie = { id: "a", titre: "Dégustation", modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 1, personnesMax: 12, surDemande: false, mode: "reguliers", options: [], manques: {} };
const offres = [offre, { ...offre, id: "b", titre: "Visite" }, { ...offre, id: "s", titre: "Sortie", surDemande: true, mode: "sur_demande" as const }];
const donnees: DonneesSaisie = {
  offres, offreId: "a", date: SAMEDI, aujourdhui: "2026-12-25", horizon: "2027-06-23", jours: [SAMEDI], ouverts: [SAMEDI],
  creneaux: ["10:00", "15:00"].map((heure) => ({ heure, restantes: 12, capacite: 12, etat: "ouvert" as const })),
  calendrier: {
    ctx: { maintenant: new Date("2026-12-25T08:00Z"), dureeParDefautMinutes: 60 },
    offres: offres.map((o) => ({ id: o.id, statut: "publiee", archiveeLe: null, personnesMax: 12, dureeMinutes: 60, delaiMinHeures: 0, modeDisponibilite: o.mode })),
    dispo: {
      ...DISPONIBILITES_VIDES,
      horaires: [["a", "10:00"], ["a", "15:00"], ["b", "11:00"]].map(([offreId, heure]) => ({ offreId, heure, jour: 6 })),
      reservations: [{ offreId: "a", date: SAMEDI, heure: "16:30", personnes: 10 }],
      fermetures: [{ id: "f", du: "2027-01-23", au: "2027-01-24", motif: "" }],
    },
  },
};
const edition: Edition = { id: "1", version: "v", date: SAMEDI, heure: "14:30", adultes: 8, enfants: 0, remarques: "", nom: "Jean Rey", options: [], prixDevisCentimes: null };
const saisie = (m: Partial<Parameters<typeof Saisie>[0]> = {}) => <Saisie slug="cave" langueCave="fr" donnees={donnees} {...m} />;
const autreHeure = () => fireEvent.click(screen.getByRole("radio", { name: "Autre heure" }));
const champ = (nom = "Heure de la visite") => screen.getByRole("button", { name: new RegExp(`^${nom} :`) });
/** « Autre heure » ouvre la feuille ; sinon, on touche le champ. */
const taper = (heure: string, nom?: string) => {
  if (!screen.queryByRole("dialog")) fireEvent.click(champ(nom));
  fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: heure } });
  fireEvent.click(screen.getByRole("button", { name: `Choisir ${heure}` }));
};
const poste = () => Object.fromEntries(new FormData(screen.getByRole("form") as HTMLFormElement));
const allerLe = (date: string) => {
  fireEvent.click(screen.getByRole("button", { name: /Plus tard|janv/ }));
  if (!document.querySelector(`[data-date="${date}"]`)) fireEvent.click(screen.getByLabelText("Mois suivant"));
  fireEvent.click(document.querySelector(`[data-date="${date}"]`)!);
};
const bouton = () => document.querySelector('button[type="submit"]')!;

it("« Autre heure » : poste 14:30 et le drapeau ; un créneau de la grille ne le poste pas", () => {
  render(saisie());
  expect(poste()).toMatchObject({ heure: "10:00" });
  expect(poste()).not.toHaveProperty("libre");
  autreHeure();
  taper("14:30");
  expect(poste()).toMatchObject({ date: SAMEDI, heure: "14:30", libre: "oui" });
  expect(champ()).toHaveAccessibleName("Heure de la visite : 14:30");
  fireEvent.click(screen.getByRole("radio", { name: /15:00/ }));
  expect(poste()).toMatchObject({ heure: "15:00" });
  expect(poste()).not.toHaveProperty("libre");
});
it("« Autre heure » s'ouvre vide : on ne peut pas enregistrer sans avoir indiqué l'heure", () => {
  render(saisie());
  autreHeure();
  expect(screen.getByRole("dialog", { name: "Heure de la visite" })).toBeVisible();
  expect(bouton()).toBeDisabled();
  taper("14:30");
  expect(bouton()).toBeEnabled();
});
it("au-delà de l'horizon des visiteurs, un jour qui a des créneaux garde son point", () => {
  render(saisie({ donnees: { ...donnees, horizon: "2027-01-10" } }));
  fireEvent.click(screen.getByRole("button", { name: /Plus tard|janv/ }));
  if (!document.querySelector(`[data-date="${SAMEDI}"]`)) fireEvent.click(screen.getByLabelText("Mois suivant"));
  const point = (date: string) => document.querySelector(`[data-date="${date}"]`)!.hasAttribute("data-point");
  expect(point(SAMEDI)).toBe(true);
  expect(point(DIMANCHE)).toBe(false);
});
it("dimanche sans créneau : le champ s'affiche, sans reprendre une heure que la cave n'a pas choisie", () => {
  render(saisie());
  allerLe(DIMANCHE);
  expect(screen.getByText("Cette offre n'a pas d'heure prévue ce jour-là. Indique l'heure.")).toBeVisible();
  expect(champ()).toHaveAccessibleName(/Choisir l'heure/);
  expect(bouton()).toBeDisabled();
  taper("15:00");
  expect(poste()).toMatchObject({ date: DIMANCHE, heure: "15:00", libre: "oui" });
});
it("l'heure choisie dans la grille suit la cave sur un jour sans créneau", () => {
  render(saisie());
  fireEvent.click(screen.getByRole("radio", { name: /15:00/ }));
  allerLe(DIMANCHE);
  expect(poste()).toMatchObject({ date: DIMANCHE, heure: "15:00", libre: "oui" });
});
it("l'heure tapée reste quand on change de jour, d'offre ou de nombre de personnes", () => {
  render(saisie());
  allerLe(DIMANCHE);
  taper("14:30");
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  expect(poste()).toMatchObject({ heure: "14:30", adultes: "3" });
  fireEvent.click(screen.getByRole("radio", { name: "Samedi 16 janvier" }));
  expect(poste()).toMatchObject({ date: SAMEDI, heure: "14:30", libre: "oui" });
  fireEvent.click(screen.getByLabelText("Visite"));
  expect(poste()).toMatchObject({ offre: "b", heure: "14:30", libre: "oui" });
  fireEvent.click(screen.getByLabelText("Sortie"));
  expect(poste()).toMatchObject({ offre: "s", heure: "14:30" });
  expect(poste()).not.toHaveProperty("libre");
  fireEvent.click(screen.getByLabelText("Dégustation"));
  expect(poste()).toMatchObject({ offre: "a", heure: "14:30", libre: "oui" });
});
it("une heure tapée sur une offre sur demande reste en passant à une offre à créneaux", () => {
  render(saisie({ donnees: { ...donnees, offreId: "s", creneaux: [] } }));
  taper("17:20", "Heure");
  expect(poste()).not.toHaveProperty("libre");
  fireEvent.click(screen.getByLabelText("Dégustation"));
  expect(poste()).toMatchObject({ offre: "a", heure: "17:20", libre: "oui" });
});
it("modifier une visite de 14:30 ouvre « Autre heure » sur 14:30 ; passer de 8 à 10 ne la déplace pas", () => {
  render(saisie({ edition }));
  expect(screen.getByRole("radio", { name: "Autre heure" })).toBeChecked();
  expect(champ()).toHaveAccessibleName("Heure de la visite : 14:30");
  expect(screen.queryByText(/heure a changé/)).toBeNull();
  fireEvent.change(screen.getByLabelText("Combien (adultes)"), { target: { value: "10" } });
  expect(poste()).toMatchObject({ heure: "14:30", libre: "oui", adultes: "10" });
  fireEvent.submit(screen.getByRole("form"));
  expect(vi.mocked(modifier).mock.calls[0][3].get("heure")).toBe("14:30");
});
it("« Réserver » à 14:30 depuis l'agenda : l'heure demandée, pas la plus proche", () => {
  render(saisie({ heureVoulue: "14:30" }));
  expect(poste()).toMatchObject({ heure: "14:30", libre: "oui" });
});
it("une heure mal formée dans l'adresse est ignorée", () => {
  render(saisie({ heureVoulue: "abc" }));
  expect(poste()).toMatchObject({ heure: "10:00" });
  expect(poste()).not.toHaveProperty("libre");
});
it("jour fermé, puis places dépassées à cette heure : forcer est exigé, et retombe si l'heure change", () => {
  render(saisie());
  autreHeure();
  taper("16:30");
  expect(screen.queryByText(/Il reste/)).toBeNull();
  fireEvent.click(screen.getByLabelText("Un de plus (adultes)"));
  expect(screen.getByText("Il reste 2 places à cette heure, pas 3.")).toBeVisible();
  expect(bouton()).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Inscrire quand même"));
  expect(bouton()).toBeEnabled();
  allerLe("2027-01-24");
  expect(screen.getByText("La cave est fermée ce jour-là.")).toBeVisible();
  fireEvent.click(screen.getByLabelText("Inscrire quand même"));
  expect(bouton()).toBeEnabled();
  taper("17:00");
  expect(screen.getByLabelText("Inscrire quand même")).not.toBeChecked();
});
it("prévient que le créneau de 15:00 reste ouvert en ligne à 14:30, pas à 17:30 ni au-delà de l'horizon des visiteurs", () => {
  render(saisie());
  autreHeure();
  taper("14:30");
  const ligne = /L'heure de 15:00 reste ouverte en ligne\. Bloque-la dans l'agenda si tu n'as pas la place pour les deux\./;
  expect(screen.getByText(ligne)).toBeVisible();
  taper("17:30");
  expect(screen.queryByText(/reste ouverte en ligne/)).toBeNull();
});
it("au-delà de l'horizon des visiteurs : la date se choisit, sans annoncer un créneau en ligne", () => {
  render(saisie({ donnees: { ...donnees, horizon: "2027-01-15" }, heureVoulue: "14:30" }));
  expect(poste()).toMatchObject({ date: SAMEDI, heure: "14:30" });
  expect(screen.queryByText(/reste ouverte en ligne/)).toBeNull();
  allerLe("2027-02-06");
  expect(poste()).toMatchObject({ date: "2027-02-06", heure: "14:30" });
});
it("une date d'une autre année dit l'année", () => {
  render(saisie());
  allerLe(DIMANCHE);
  expect(screen.getByRole("button", { name: "Dim. 17 janv. 2027" })).toBeVisible();
});
it("la reconnexion garde l'heure libre et la clé du premier envoi", async () => {
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  vi.mocked(enregistrer).mockResolvedValueOnce({ connexion: "/connexion", reprise: "cle" });
  const { unmount } = render(saisie({ membre: "m", cleSoumission: "cle-1" }));
  autreHeure();
  taper("14:30");
  fireEvent.submit(screen.getByRole("form"));
  await vi.waitFor(() => expect(assign).toHaveBeenCalled());
  vi.unstubAllGlobals();
  expect(JSON.parse(sessionStorage.getItem(cleBrouillon("m", "cle"))!).valeurs).toMatchObject({ heure: "14:30", libre: "oui" });
  unmount();
  render(saisie({ membre: "m", reprise: "cle", cleSoumission: "cle-2" }));
  expect(await screen.findByText(/Saisie retrouvée/)).toBeVisible();
  expect(poste()).toMatchObject({ heure: "14:30", libre: "oui", soumission: "cle-1" });
});

it("la feuille de l'heure ne s'ouvre pas toute seule en changeant de jour", () => {
  render(saisie());
  autreHeure();
  fireEvent.click(screen.getByRole("button", { name: "Fermer le choix de l'heure" }));
  allerLe(DIMANCHE);
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("prévient qu'une autre visite de l'offre chevauche celle-ci, sans rien bloquer ; pas quand elles se suivent", () => {
  render(saisie());
  autreHeure();
  taper("16:00");
  expect(screen.getByText("Tu as déjà une visite à 16:30 ce jour-là : les deux se chevauchent.")).toBeVisible();
  expect(bouton()).toBeEnabled();
  taper("17:30");
  expect(screen.queryByText(/se chevauchent/)).toBeNull();
  taper("16:00");
  fireEvent.click(screen.getByLabelText("Visite"));
  expect(screen.queryByText(/se chevauchent/)).toBeNull();
});
it("même avertissement sur une heure de la grille, et sur une offre sur demande", () => {
  const dispo = { ...donnees.calendrier!.dispo, reservations: ["a", "s"].map((offreId) => ({ offreId, date: SAMEDI, heure: "14:30", personnes: 4 })) };
  render(saisie({ donnees: { ...donnees, calendrier: { ...donnees.calendrier!, dispo } } }));
  const ligne = "Tu as déjà une visite à 14:30 ce jour-là : les deux se chevauchent.";
  expect(screen.queryByText(ligne)).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: /15:00/ }));
  expect(screen.getByText(ligne)).toBeVisible();
  fireEvent.click(screen.getByLabelText("Sortie"));
  expect(poste()).toMatchObject({ offre: "s", heure: "15:00" });
  expect(screen.getByText(ligne)).toBeVisible();
});
