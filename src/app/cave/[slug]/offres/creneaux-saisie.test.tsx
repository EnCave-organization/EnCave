import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DELAI_AJOUT_AUTO_MS } from "@/domaine/calendrier/choix";
import { CreneauxSaisie } from "./creneaux-saisie";

function montrer(mode: "reguliers" | "dates" = "reguliers", joursOuverture?: number[]) {
  return render(<CreneauxSaisie mode={mode} surMode={() => {}} capacite="12" autres={[]} joursOuverture={joursOuverture} aujourdhui="2026-12-05" />);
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

describe("3.2 : les dates précises s'ajoutent aussi toutes seules", () => {
  it("date puis heure choisies : la ligne entre dans la liste, sans bouton « Ajouter la date »", () => {
    const { container } = montrer("dates");
    expect(screen.queryByRole("button", { name: /Ajouter la date/ })).toBeNull();
    // La date se choisit dans le calendrier maison (plus de champ natif du navigateur).
    expect(container.querySelector('input[type="date"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /^Date à ajouter/ }));
    fireEvent.click(screen.getByRole("button", { name: /samedi 12 décembre 2026/ }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(container.querySelectorAll('input[name="dateCreneau"]')).toHaveLength(0);
    fireEvent.change(screen.getByLabelText("Heure de cette date"), { target: { value: "15:00" } });
    act(() => void vi.advanceTimersByTime(DELAI_AJOUT_AUTO_MS + 50));
    expect([...container.querySelectorAll<HTMLInputElement>('input[name="dateCreneau"]')].map((i) => i.value)).toEqual(["2026-12-12|15:00"]);
  });
});

describe("D-171 : les jours d'ouverture de la cave, proposés sans être cochés", () => {
  const ajouter = (heure: string) => {
    const champ = screen.getByLabelText("Heure à ajouter");
    fireEvent.change(champ, { target: { value: heure } });
    fireEvent.blur(champ);
  };
  const raccourci = () => screen.queryByRole("button", { name: "Mes jours d'ouverture" });

  it("une heure ajoutée reste sans jour ; un toucher met les jours de la cave sur toutes les heures", () => {
    const { container } = montrer("reguliers", [4, 6]);
    ajouter("10:00");
    ajouter("16:00");
    expect(lignesHorairesEnvoyees(container)).toEqual([]);
    fireEvent.click(raccourci()!);
    expect(lignesHorairesEnvoyees(container)).toEqual(["4|10:00", "6|10:00", "4|16:00", "6|16:00"]);
    // Les jours restent ceux de la cave après une retouche à la main.
    fireEvent.click(screen.getByLabelText("Jeudi 10:00"));
    fireEvent.click(raccourci()!);
    expect(lignesHorairesEnvoyees(container)).toEqual(["4|10:00", "6|10:00", "4|16:00", "6|16:00"]);
  });

  it.each([["jours inconnus", undefined], ["aucun jour", []], ["les mêmes que « En semaine »", [1, 2, 3, 4, 5]]])("%s : pas de bouton de plus", (_, jours) => {
    montrer("reguliers", jours);
    ajouter("10:00");
    expect(raccourci()).toBeNull();
    expect(screen.getByRole("button", { name: "En semaine" })).toBeVisible();
  });
});

it("une heure sans jour ne prétend pas que la liste est vide", () => {
  montrer();
  const champ = screen.getByLabelText("Heure à ajouter");
  fireEvent.change(champ, { target: { value: "10:00" } });
  fireEvent.blur(champ);
  expect(screen.getByText(/Choisis au moins un jour/)).toBeVisible();
  expect(screen.queryByText(/Aucune heure/)).toBeNull();
});
