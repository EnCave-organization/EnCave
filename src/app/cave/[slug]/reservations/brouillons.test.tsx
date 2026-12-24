import { act, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VeilleBrouillons } from "./brouillons";

afterEach(() => { vi.useRealTimers(); sessionStorage.clear(); });
const cle = "reservation:membre:cle";
it("efface un brouillon à quinze minutes même sans reprise", () => {
  vi.useFakeTimers();
  sessionStorage.setItem(cle, JSON.stringify({le: Date.now() - 60_000, valeurs:{nom:"Anna"}}));
  render(<VeilleBrouillons />);
  act(() => vi.advanceTimersByTime(839_999));
  expect(sessionStorage.getItem(cle)).toBeTruthy();
  act(() => vi.advanceTimersByTime(1));
  expect(sessionStorage.getItem(cle)).toBeNull();
});
it("à la déconnexion ne supprime que les brouillons de réservation", () => {
  sessionStorage.setItem(cle, JSON.stringify({le:Date.now()}));
  sessionStorage.setItem("preference", "fr");
  render(<VeilleBrouillons deconnexion />);
  expect(sessionStorage.getItem(cle)).toBeNull();
  expect(sessionStorage.getItem("preference")).toBe("fr");
});
