import { act, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { FormulaireReglage, type ResultatReglage } from "./formulaire-reglage";

const rendu = (enregistrer: () => Promise<ResultatReglage>) =>
  render(
    <FormulaireReglage enregistrer={enregistrer} version="1" adresse="/r" fait="Enregistré." className="form">
      <input aria-label="Nom" name="nom" />
    </FormulaireReglage>,
  );
const ecrire = (value: string) => fireEvent.input(screen.getByLabelText("Nom"), { target: { value } });
const envoyer = () => act(async () => void fireEvent.click(screen.getByRole("button", { name: "Enregistrer" })));
const rappel = () => screen.queryByText("Pas encore enregistré");

it("un réglage changé fait suivre « Enregistrer » à l'écran, jusqu'à l'enregistrement", async () => {
  rendu(async () => ({ version: "2" }));
  expect(rappel()).toBeNull();
  ecrire("a");
  expect(rappel()).toBeVisible();
  await envoyer();
  expect(rappel()).toBeNull();
  ecrire("b");
  expect(rappel()).toBeVisible();
});

it("un refus laisse le rappel", async () => {
  rendu(async () => ({ erreur: "Non." }));
  ecrire("a");
  await envoyer();
  expect(rappel()).toBeVisible();
});

it("une frappe pendant l'envoi reste à enregistrer", async () => {
  const attente = Promise.withResolvers<ResultatReglage>();
  rendu(vi.fn(() => attente.promise));
  ecrire("a");
  await envoyer();
  ecrire("ab");
  await act(async () => attente.resolve({ version: "2" }));
  expect(rappel()).toBeVisible();
});

it("le formulaire garde son action : touché avant que la page soit prête, rien ne part dans l'adresse", () => {
  const html = renderToString(
    <FormulaireReglage enregistrer={async () => ({ version: "2" })} version="1" adresse="/r" fait="" className="form">
      <input name="nom" />
    </FormulaireReglage>,
  );
  // React retient l'envoi et le rejoue une fois prêt ; un formulaire sans action partirait en GET.
  expect(html).toMatch(/<form[^>]* action="javascript:/);
});
