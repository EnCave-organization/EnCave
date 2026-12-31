import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { FormulaireIncompatibles } from "./incompatibles";

vi.mock("@/composants/attente", () => ({ AttenteEnvoi: () => null }));
afterEach(cleanup);

const autres = [{ id: "u", titre: "Apéro" }, { id: "v", titre: "Visite" }, { id: "w", titre: "Balade" }];
const ecran = (cochees: string[]) => <FormulaireIncompatibles action={() => undefined} retour="/r" autres={autres} cochees={cochees} />;
const envoye = () => new FormData(document.querySelector("form")!);

it("une offre ajoutée ailleurs se coche aussi sur un écran resté ouvert", () => {
  const { rerender } = render(ecran(["u"]));
  rerender(ecran(["u", "v"]));
  fireEvent.click(screen.getByLabelText("Balade"));
  expect(envoye().getAll("incompatibles")).toEqual(["u", "v", "w"]);
  expect(envoye().get("affichees")).toBe("u,v");
});

it("la page se met à jour sans rien changer à la liste : la case touchée reste", () => {
  const { rerender } = render(ecran(["u"]));
  fireEvent.click(screen.getByLabelText("Balade"));
  rerender(ecran(["u"]));
  expect(envoye().getAll("incompatibles")).toEqual(["u", "w"]);
});
