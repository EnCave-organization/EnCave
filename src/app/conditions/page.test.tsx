import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import PageConfidentialite from "../confidentialite/page";
import PageConditions from "./page";
import { CONDITIONS_DATE, CONDITIONS_VERSION } from "@/lib/conditions";
import { EDITEUR } from "@/lib/editeur";

it("précise la durée de la gratuité pour les caves fondatrices", () => {
  render(<PageConditions />);
  expect(screen.getByText(/^Trois mois gratuits au moins pour les cinq premières caves, 30 jours pour les suivantes\. Sans carte\./)).toBeVisible();
});

it("donne le prix des formules ouvertes, et la moitié pour une cave fondatrice", () => {
  const { container } = render(<PageConditions />);
  expect(container).toHaveTextContent("Essentiel, 90 CHF par mois ; Cave, 190 CHF par mois");
  expect(container).toHaveTextContent("45 CHF ou 95 CHF");
  expect(container).not.toHaveTextContent("390");
});

it.each([
  ["conditions", PageConditions],
  ["confidentialité", PageConfidentialite],
])("%s : l'identité complète de l'éditeur et la date de la version, sans texte provisoire", (_, Page) => {
  const { container } = render(<Page />);
  const editeur = container.querySelector("address")!;
  for (const ligne of [EDITEUR.nom, EDITEUR.rue, EDITEUR.localite, EDITEUR.email]) expect(editeur).toHaveTextContent(ligne);
  expect(screen.getByText(`Version du ${CONDITIONS_DATE}`)).toBeVisible();
  expect(container).not.toHaveTextContent(/en préparation/);
});

it("nomme chaque société qui reçoit des données", () => {
  const { container } = render(<PageConfidentialite />);
  for (const nom of ["Vercel", "Neon", "Brevo", "OpenRouter", "GitHub", "Sentry", "Google", "Anthropic", "Stripe", "Meta"]) {
    expect([...container.querySelectorAll("li > strong")].filter((e) => e.textContent!.startsWith(nom)), nom).toHaveLength(1);
  }
});

it("la version enregistrée et la date affichée disent le même jour", () => {
  const affichee = new Intl.DateTimeFormat("fr-CH", { dateStyle: "long", timeZone: "UTC" }).format(new Date(CONDITIONS_VERSION));
  expect(affichee).toBe(CONDITIONS_DATE);
});
