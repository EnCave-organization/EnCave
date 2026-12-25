import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import PageConditions from "./page";

it("précise la durée de la gratuité pour les caves fondatrices", () => {
  render(<PageConditions />);
  expect(screen.getByText("30 jours gratuits, sans carte. Pour les cinq caves fondatrices : trois mois gratuits au moins.")).toBeVisible();
});
