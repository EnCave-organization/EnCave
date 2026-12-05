import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELAI_AJOUT_AUTO_MS } from "@/domaine/calendrier/choix";
import { CreneauxSaisie } from "./creneaux-saisie";

function montrer(mode: "reguliers" | "dates" = "reguliers") {
  return render(<CreneauxSaisie mode={mode} surMode={() => {}} capacite="12" autres={[]} aujourdhui="2026-12-05" />);
}

const lignesHorairesEnvoyees = (c: HTMLElement) => [...c.querySelectorAll<HTMLInputElement>('input[name="horaire"]')].map((i) => i.value);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("3.2 : les heures s'ajoutent d'elles-mêmes, sans jour présélectionné", () => {
  it("il n'y a plus de bouton « Ajouter l'heure » : l'heure choisie entre dans la liste", () => {
    montrer();
    expect(screen.queryByRole("button", { name: /Ajouter l.heure/ })).toBeNull();
    fireEvent.change(screen.getByLabelText("Heure à ajouter"), { target: { value: "10:00" } });
    act(() => void vi.advanceTimersByTime(DELAI_AJOUT_AUTO_MS + 50));
    expect(screen.getByText("10:00")).toBeTruthy();
    // Le champ est prêt pour l'heure suivante.
    expect((screen.getByLabelText("Heure à ajouter") as HTMLInputElement).value).toBe("");
  });

  it("l'heure s'ajoute tout de suite quand on quitte le champ ou qu'on tape Entrée", () => {
    montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "11:30" } });
    fireEvent.blur(champ);
    expect(screen.getByText("11:30")).toBeTruthy();
    fireEvent.change(champ, { target: { value: "15:00" } });
    fireEvent.keyDown(champ, { key: "Enter" });
    expect(screen.getByText("15:00")).toBeTruthy();
  });

  it("une heure encore en cours de frappe n'est pas ajoutée trop tôt (10:03 devient 10:30)", () => {
    montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:03" } });
    act(() => void vi.advanceTimersByTime(DELAI_AJOUT_AUTO_MS - 100));
    fireEvent.change(champ, { target: { value: "10:30" } });
    act(() => void vi.advanceTimersByTime(DELAI_AJOUT_AUTO_MS + 50));
    expect(screen.queryByText("10:03")).toBeNull();
    expect(screen.getByText("10:30")).toBeTruthy();
  });

  it("aucun jour n'est coché pour une nouvelle heure, et rien n'est envoyé tant qu'aucun jour n'est choisi", () => {
    const { container } = montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    for (const jour of ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]) {
      expect(screen.getByLabelText(`${jour} 10:00`).getAttribute("aria-pressed")).toBe("false");
    }
    expect(lignesHorairesEnvoyees(container)).toEqual([]);
    expect(container.querySelector("[data-creneau-invalide]")).not.toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("au moins un jour");
  });

  it("une deuxième heure ne reprend pas les jours de la première : elle commence vide aussi", () => {
    const { container } = montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    fireEvent.click(screen.getByLabelText("Samedi 10:00"));
    fireEvent.change(champ, { target: { value: "16:00" } });
    fireEvent.blur(champ);
    expect(screen.getByLabelText("Samedi 16:00").getAttribute("aria-pressed")).toBe("false");
    expect(lignesHorairesEnvoyees(container)).toEqual(["6|10:00"]);
  });

  it("cocher un jour envoie le créneau et fait disparaître le message", () => {
    const { container } = montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    fireEvent.click(screen.getByLabelText("Vendredi 10:00"));
    fireEvent.click(screen.getByLabelText("Samedi 10:00"));
    expect(lignesHorairesEnvoyees(container)).toEqual(["5|10:00", "6|10:00"]);
    expect(container.querySelector("[data-creneau-invalide]")).toBeNull();
  });

  it("une heure déjà dans la liste est signalée, pas doublée", () => {
    montrer();
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    expect(screen.getAllByText("10:00")).toHaveLength(1);
    expect(screen.getAllByRole("alert").map((a) => a.textContent).join(" ")).toContain("déjà");
  });
});

describe("3.2 : au moins un jour coché", () => {
  it("le message « coche un jour » n'apparaît qu'après un « Continuer » refusé, puis disparaît une fois le créneau complet", () => {
    const { container, rerender } = render(<CreneauxSaisie mode="reguliers" surMode={() => {}} capacite="12" autres={[]} aujourdhui="2026-12-05" tentatives={0} />);
    expect(container.querySelector("[data-creneau-vide]")).not.toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    rerender(<CreneauxSaisie mode="reguliers" surMode={() => {}} capacite="12" autres={[]} aujourdhui="2026-12-05" tentatives={1} />);
    expect(screen.getByRole("alert").textContent).toContain("au moins un jour");
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: "10:00" } });
    fireEvent.blur(champ);
    fireEvent.click(screen.getByLabelText("Samedi 10:00"));
    expect(container.querySelector("[data-creneau-vide]")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("3.2 : les dates précises s'ajoutent aussi toutes seules", () => {
  it("date puis heure choisies : la ligne entre dans la liste, sans bouton « Ajouter la date »", () => {
    const { container } = montrer("dates");
    expect(screen.queryByRole("button", { name: /Ajouter la date/ })).toBeNull();
    fireEvent.change(screen.getByLabelText("Date à ajouter"), { target: { value: "2026-12-12" } });
    expect(container.querySelectorAll('input[name="dateCreneau"]')).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Heure de cette date"), { target: { value: "15:00" } });
    act(() => void vi.advanceTimersByTime(DELAI_AJOUT_AUTO_MS + 50));
    expect([...container.querySelectorAll<HTMLInputElement>('input[name="dateCreneau"]')].map((i) => i.value)).toEqual(["2026-12-12|15:00"]);
  });
});
