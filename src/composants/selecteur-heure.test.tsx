import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { ChampHeure, FeuilleHeure } from "./selecteur-heure";

const bouton = (nom: string | RegExp) => screen.getByRole("button", { name: nom });
const poste = (c: HTMLElement) => c.querySelector<HTMLInputElement>('input[name="heure"]')!.value;

it("au doigt : 14, puis 30, puis « Choisir 14:30 » ; le formulaire reçoit l'heure, sans champ du navigateur", () => {
  const { container } = render(<ChampHeure nom="heure" libelle="Heure" requis />);
  expect(container.querySelector('input[type="time"]')).toBeNull();
  expect(container.querySelector<HTMLInputElement>("input[required]")!.value).toBe("");
  fireEvent.click(bouton("Heure : Choisir l'heure"));
  expect(bouton("30 min")).toBeDisabled();
  fireEvent.click(bouton("14 h"));
  expect(bouton("Choisir 14:00")).toBeEnabled();
  fireEvent.click(bouton("30 min"));
  fireEvent.click(bouton("Choisir 14:30"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(bouton("Heure : 14:30")).toBeVisible();
  expect(poste(container)).toBe("14:30");
});

it("changer d'heure garde les minutes ; fermer sans choisir garde l'heure d'avant", () => {
  const { container } = render(<ChampHeure nom="heure" libelle="Heure" valeurInitiale="14:07" />);
  fireEvent.click(bouton("Heure : 14:07"));
  fireEvent.click(bouton("16 h"));
  expect(bouton("Choisir 16:07")).toBeEnabled();
  fireEvent.click(bouton("Fermer le choix de l'heure"));
  expect(poste(container)).toBe("14:07");
});

it.each([["1430", "14:30"], ["14h30", "14:30"], ["9", "09:00"], ["930", "09:30"]])("au clavier, « %s » et Entrée donnent %s", (tape, heure) => {
  const choisir = vi.fn();
  render(<FeuilleHeure titre="Heure" surChoix={choisir} surFermeture={() => {}} />);
  const champ = screen.getByRole("textbox");
  fireEvent.change(champ, { target: { value: tape } });
  fireEvent.keyDown(champ, { key: "Enter" });
  expect(choisir).toHaveBeenCalledWith(heure);
});

it.each(["", "25:00", "14:3", "abc"])("« %s » n'est pas une heure : rien ne part", (tape) => {
  const choisir = vi.fn();
  render(<FeuilleHeure titre="Heure" surChoix={choisir} surFermeture={() => {}} />);
  const champ = screen.getByRole("textbox");
  fireEvent.change(champ, { target: { value: tape } });
  fireEvent.keyDown(champ, { key: "Enter" });
  expect(choisir).not.toHaveBeenCalled();
});

it("chez le visiteur : par quart d'heure, dans sa langue", () => {
  render(<ChampHeure nom="heure" libelle="Gewünschte Uhrzeit" pas={15} textes={TEXTES_MODULE.de.choix} />);
  fireEvent.click(bouton("Gewünschte Uhrzeit : Uhrzeit wählen"));
  expect(screen.getAllByRole("button", { name: / min$/ })).toHaveLength(4);
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "14:07" } });
  expect(bouton("14:00 wählen")).toBeEnabled();
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "14:15" } });
  expect(bouton("14:15 wählen")).toBeEnabled();
});

it("au doigt, la feuille rouverte part de l'heure déjà choisie", () => {
  render(<FeuilleHeure titre="Heure" depart="14:30" surChoix={() => {}} surFermeture={() => {}} />);
  expect(bouton("14 h")).toHaveFocus();
});
