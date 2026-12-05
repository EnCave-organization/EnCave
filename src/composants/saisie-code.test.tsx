import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { SaisieCode } from "./saisie-code";

function monter(erreur?: string) {
  const envoi = vi.fn((e: Event) => e.preventDefault());
  const { container } = render(
    <form onSubmit={(e) => envoi(e.nativeEvent)}>
      <SaisieCode erreur={erreur} />
    </form>,
  );
  const cases = screen.getAllByRole("textbox") as HTMLInputElement[];
  const champ = container.querySelector('input[name="code"]') as HTMLInputElement;
  return { cases, champ, envoi };
}

describe("SaisieCode : le code à 6 cases", () => {
  it("six cases numériques, la première propose le code reçu par message", () => {
    const { cases } = monter();
    expect(cases).toHaveLength(6);
    expect(cases[0]).toHaveAttribute("autocomplete", "one-time-code");
    expect(cases[1]).toHaveAttribute("autocomplete", "off");
    expect(cases[0]).toHaveAttribute("inputmode", "numeric");
    expect(screen.getByLabelText("Chiffre 3 sur 6")).toBe(cases[2]);
  });

  it("un chiffre tapé fait avancer le curseur à la case suivante", () => {
    const { cases } = monter();
    fireEvent.change(cases[0], { target: { value: "4" } });
    expect(cases[1]).toHaveFocus();
    expect(cases[0]).toHaveValue("4");
  });

  it("ce qui n'est pas un chiffre est ignoré", () => {
    const { cases } = monter();
    fireEvent.change(cases[0], { target: { value: "a" } });
    expect(cases[0]).toHaveValue("");
  });

  it("un code collé se répartit dans les six cases et part tout seul, sans toucher « Entrer »", () => {
    const { cases, champ, envoi } = monter();
    fireEvent.paste(cases[0], { clipboardData: { getData: () => "123 456" } });
    expect(cases.map((c) => c.value)).toEqual(["1", "2", "3", "4", "5", "6"]);
    expect(champ.value).toBe("123456");
    expect(envoi).toHaveBeenCalledTimes(1);
  });

  it("le remplissage automatique du téléphone (tout le code dans la première case) se répartit aussi", () => {
    const { cases, champ, envoi } = monter();
    fireEvent.change(cases[0], { target: { value: "654321" } });
    expect(cases.map((c) => c.value)).toEqual(["6", "5", "4", "3", "2", "1"]);
    expect(champ.value).toBe("654321");
    expect(envoi).toHaveBeenCalledTimes(1);
  });

  it("l'envoi ne part pas avant le 6e chiffre", () => {
    const { cases, envoi } = monter();
    for (let i = 0; i < 5; i++) fireEvent.change(cases[i], { target: { value: String(i) } });
    expect(envoi).not.toHaveBeenCalled();
    fireEvent.change(cases[5], { target: { value: "9" } });
    expect(envoi).toHaveBeenCalledTimes(1);
  });

  it("retour arrière dans une case vide : efface la précédente et y revient", () => {
    const { cases } = monter();
    fireEvent.change(cases[0], { target: { value: "7" } });
    cases[1].focus();
    fireEvent.keyDown(cases[1], { key: "Backspace" });
    expect(cases[0]).toHaveValue("");
    expect(cases[0]).toHaveFocus();
  });

  it("l'erreur se lit sous les cases et les cases sont marquées invalides", () => {
    const { cases } = monter("Ce n'est pas le bon code.");
    expect(screen.getByRole("alert")).toHaveTextContent("Ce n'est pas le bon code.");
    expect(cases[0]).toHaveAttribute("aria-invalid", "true");
    expect(cases[0]).toHaveAttribute("aria-describedby", "saisie-code-erreur");
  });

  it("sans erreur, aucune alerte", () => {
    monter();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
