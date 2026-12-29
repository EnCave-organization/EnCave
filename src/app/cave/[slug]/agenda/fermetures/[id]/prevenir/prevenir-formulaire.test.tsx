import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { VisiteurAPrevenir } from "@/db/prevenir-fermeture";
import type { DonneesMessage } from "@/domaine/notifications/regles";
import type { Langue } from "@/domaine/offres/choix";
import { PrevenirFormulaire } from "./prevenir-formulaire";

vi.mock("next/navigation", () => ({ useRouter: () => ({}) }));

const visiteur = (nom: string, langue: Langue = "fr", plus: Partial<VisiteurAPrevenir> = {}): VisiteurAPrevenir => {
  const message = (l: Langue): DonneesMessage => ({
    type: "fermeture", langue: l, cave: { nom: "Cave", telephone: null, signature: "", email: true }, offreTitre: l === "fr" ? "Raclette" : null, typeOffre: "degustation",
    date: "2027-01-15", heure: "19:00", personnes: 4, lieu: "Fully", modePrix: "gratuit", montantCentimes: null, numero: 7, nom, lien: null, details: { date: "2027-01-15", heure: "19:00" },
  });
  return { id: nom, nom, langue, date: "2027-01-15", heure: "19:00", personnes: 4, telephone: null, paye: 0, etat: "a_prevenir", messages: { fr: message("fr"), [langue]: message(langue) }, ...plus };
};
const afficher = (visiteurs: VisiteurAPrevenir[]) => render(<PrevenirFormulaire action={async () => {}} visiteurs={visiteurs} aujourdhui="2026-12-29" />);
const apercu = () => screen.getByTitle<HTMLIFrameElement>(/^Aperçu/).srcdoc;
const KELLER = visiteur("Keller", "fr", { etat: "sans_email", telephone: "+41790000012", messages: {} });

it("tous cochés, le message en français d'abord, puis dans la langue du visiteur", () => {
  afficher([visiteur("Morand"), KELLER, visiteur("Anna", "de"), visiteur("Beat", "de"), visiteur("Claudia", "de")]);
  expect(screen.getAllByRole("checkbox")).toHaveLength(4);
  for (const c of screen.getAllByRole("checkbox")) expect(c).toBeChecked();
  expect(screen.getByRole("button", { name: "Envoyer à 4 visiteurs" })).toBeEnabled();
  expect(screen.getByText("Keller reste à appeler.")).toBeInTheDocument();
  expect(screen.getByText("Pour Morand, en français.")).toBeVisible();
  expect(screen.getByRole("group", { name: "Lire le message en" })).toHaveTextContent("FrançaisAllemand");
  fireEvent.click(screen.getByRole("button", { name: "Allemand" }));
  expect(screen.getByText("Pour Anna, en allemand. 2 autres le reçoivent en allemand, avec leur réservation.")).toBeVisible();
  expect(apercu()).toContain("Anna");
  expect(apercu()).toContain("geschlossen");
});

it("le mot apparaît dans l'aperçu, sans jamais devenir du code", () => {
  afficher([visiteur("Anna", "de")]);
  expect(screen.getByText("Pour toi, en français. Anna le recevra en allemand.")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Un mot pour le visiteur (facultatif)"), { target: { value: "<b>À bientôt</b>" } });
  expect(apercu()).toContain("&lt;b&gt;À bientôt&lt;/b&gt;");
  expect(screen.getByTitle(/^Aperçu/)).toHaveAttribute("sandbox", "");
  expect(screen.queryByText("Tous les visiteurs cochés reçoivent le même mot.")).toBeNull();
});

it("décocher : la langue disparaît avec son dernier visiteur, et sans personne rien ne part", () => {
  afficher([visiteur("Morand"), visiteur("Anna", "de")]);
  fireEvent.click(screen.getByRole("button", { name: "Allemand" }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Anna/ }));
  expect(screen.queryByRole("group", { name: "Lire le message en" })).toBeNull();
  expect(screen.getByText("Pour Morand, en français.")).toBeVisible();
  fireEvent.click(screen.getByRole("checkbox", { name: /Morand/ }));
  expect(screen.getByText("Personne n'est coché.")).toBeVisible();
  expect(screen.getByRole("button", { name: "Coche au moins un visiteur" })).toBeDisabled();
});

it("« Tout décocher » n'apparaît que dans une longue liste", () => {
  const { unmount } = afficher(["1", "2", "3", "4", "5"].map((n) => visiteur(n)));
  expect(screen.queryByRole("button", { name: "Tout décocher" })).toBeNull();
  unmount();
  afficher(["1", "2", "3", "4", "5", "6"].map((n) => visiteur(n)));
  fireEvent.click(screen.getByRole("button", { name: "Tout décocher" }));
  expect(screen.getByRole("button", { name: "Coche au moins un visiteur" })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "Tout cocher" }));
  expect(screen.getByRole("button", { name: "Envoyer à 6 visiteurs" })).toBeEnabled();
});

it("un visiteur qui a payé : l'écran dit quoi faire de son argent", () => {
  afficher([visiteur("Anna", "de", { paye: 52000 })]);
  expect(screen.getByText(/520.CHF payés en ligne/)).toBeVisible();
  expect(screen.getByText(/annule-la avec le motif « Imprévu à la cave » : les 520.CHF sont remboursés automatiquement/)).toBeVisible();
});

it("personne n'a d'e-mail : ni message ni envoi, seulement qui appeler", () => {
  afficher([KELLER, visiteur("Roduit", "fr", { etat: "email_impossible", telephone: "+41790000013", messages: {} })]);
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByText("Le message")).toBeNull();
  expect(screen.getByRole("link", { name: "+41790000012" })).toHaveAttribute("href", "tel:+41790000012");
  expect(screen.getByText("Pas d'adresse e-mail")).toBeVisible();
  expect(screen.getByText("E-mail pas possible, à appeler")).toBeVisible();
});
