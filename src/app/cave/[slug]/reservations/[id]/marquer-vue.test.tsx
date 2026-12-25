import { renderToString } from "react-dom/server";
import { render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { ouvrirFiche } from "../actions";
import { MarquerVue } from "./marquer-vue";

vi.mock("../actions", () => ({ ouvrirFiche: vi.fn() }));
beforeEach(() => void vi.mocked(ouvrirFiche).mockReset().mockResolvedValue());

it("rendue sans être affichée, comme pour un préchargement : rien n'est écrit", () => {
  renderToString(<MarquerVue slug="cave" id="r1" />);
  expect(ouvrirFiche).not.toHaveBeenCalled();
});
it("affichée : la fiche est marquée ; sans réseau, l'écran tient", async () => {
  vi.mocked(ouvrirFiche).mockRejectedValue(new Error("hors ligne"));
  render(<MarquerVue slug="cave" id="r1" />);
  await waitFor(() => expect(ouvrirFiche).toHaveBeenCalledExactlyOnceWith("cave", "r1"));
});
