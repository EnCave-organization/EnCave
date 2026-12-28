import { render } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import ErreurCave from "@/app/cave/[slug]/error";
import ErreurVisiteur from "@/app/r/error";
import { signaler } from "./navigateur";

vi.mock("./navigateur", () => ({ signaler: vi.fn() }));

it.each([["la cave", ErreurCave], ["le visiteur", ErreurVisiteur]])("l'écran d'erreur de %s signale la panne", (_, Ecran) => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const panne = new Error("panne");
  render(<Ecran error={panne} retry={() => {}} />);
  expect(signaler).toHaveBeenLastCalledWith(panne);
});
