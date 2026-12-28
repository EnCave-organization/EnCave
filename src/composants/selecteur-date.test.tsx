import { useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { ChampDate, SelecteurDate } from "./selecteur-date";

afterEach(cleanup);

function Essai({ ouverts, max, depart = "" }: { ouverts?: string[]; max?: string; depart?: string }) {
  const [valeur, setValeur] = useState(depart);
  return (
    <form>
      <SelecteurDate nom="date" libelle="Date" valeur={valeur} surChangement={setValeur} aujourdhui="2026-12-05" min="2026-12-05" max={max} ouverts={ouverts} requis />
    </form>
  );
}
const ouvrir = () => fireEvent.click(screen.getByRole("button", { name: /^Date :/ }));
const jour = (nom: RegExp) => screen.getByRole("button", { name: nom });

describe("le calendrier de dates du back-office (retour 5.1)", () => {
  it("le champ dit la date choisie, et le formulaire reçoit « nom » (champ caché) ; sans date, l'envoi est refusé", () => {
    const { container } = render(<Essai />);
    expect(screen.getByRole("button", { name: "Date : Choisir une date" })).toBeTruthy();
    expect((container.querySelector('input[name="date"]') as HTMLInputElement).value).toBe("");
    expect((container.querySelector("input[required]") as HTMLInputElement).value).toBe("");
    ouvrir();
    fireEvent.click(jour(/samedi 12 décembre 2026/));
    expect(screen.getByRole("button", { name: "Date : Samedi 12 décembre" })).toBeTruthy();
    expect((container.querySelector('input[name="date"]') as HTMLInputElement).value).toBe("2026-12-12");
  });

  it("le champ n'est plus un champ natif du navigateur", () => {
    const { container } = render(<Essai />);
    expect(container.querySelector('input[type="date"]')).toBeNull();
  });

  it("choisir un jour ferme le calendrier (un seul toucher après l'ouverture)", () => {
    render(<Essai />);
    ouvrir();
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(jour(/mardi 8 décembre 2026/));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("les jours sans créneau sont désactivés, ceux avec créneaux portent le point, et un jour désactivé ne se choisit pas", () => {
    render(<Essai ouverts={["2026-12-08", "2026-12-12"]} />);
    ouvrir();
    expect(jour(/mercredi 9 décembre 2026/).getAttribute("aria-disabled")).toBe("true");
    expect(jour(/mardi 8 décembre 2026, des créneaux/).getAttribute("aria-disabled")).toBe("false");
    expect(jour(/mardi 8 décembre 2026/).getAttribute("data-point")).toBe("true");
    fireEvent.click(jour(/mercredi 9 décembre 2026/));
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Date : Choisir une date" })).toBeTruthy();
  });

  it("aujourd'hui est marqué, les jours passés sont désactivés", () => {
    render(<Essai />);
    ouvrir();
    expect(jour(/samedi 5 décembre 2026, aujourd'hui/).getAttribute("aria-current")).toBe("date");
    expect(jour(/vendredi 4 décembre 2026/).getAttribute("aria-disabled")).toBe("true");
  });

  it("les flèches changent de mois, et s'arrêtent aux bornes (pas avant aujourd'hui, pas après le maximum)", () => {
    render(<Essai max="2027-01-20" />);
    ouvrir();
    expect((screen.getByRole("button", { name: "Mois précédent" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Mois suivant" }));
    expect(screen.getByText("Janvier 2027")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Mois suivant" }) as HTMLButtonElement).disabled).toBe(true);
    expect(jour(/mercredi 20 janvier 2027/).getAttribute("aria-disabled")).toBe("false");
    expect(jour(/jeudi 21 janvier 2027/).getAttribute("aria-disabled")).toBe("true");
  });

  it("au clavier, les flèches déplacent le focus d'un jour (gauche, droite) ou d'une semaine (haut, bas), d'un mois à l'autre", () => {
    render(<Essai depart="2026-12-30" />);
    ouvrir();
    const grille = screen.getByRole("grid");
    expect(document.activeElement?.getAttribute("data-date")).toBe("2026-12-30");
    fireEvent.keyDown(grille, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2026-12-31");
    fireEvent.keyDown(grille, { key: "ArrowRight" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2027-01-01");
    expect(screen.getByText("Janvier 2027")).toBeTruthy();
    fireEvent.keyDown(grille, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2027-01-08");
    fireEvent.keyDown(grille, { key: "ArrowUp" });
    fireEvent.keyDown(grille, { key: "ArrowLeft" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2026-12-31");
  });

  it("le focus ne sort jamais des bornes (avant aujourd'hui)", () => {
    render(<Essai depart="2026-12-05" />);
    ouvrir();
    fireEvent.keyDown(screen.getByRole("grid"), { key: "ArrowLeft" });
    expect(document.activeElement?.getAttribute("data-date")).toBe("2026-12-05");
  });
});

it("chez le visiteur, le calendrier parle sa langue", () => {
  render(<ChampDate nom="date" libelle="Preferred date" aujourdhui="2026-12-05" min="2026-12-05" textes={TEXTES_MODULE.en.choix} />);
  fireEvent.click(screen.getByRole("button", { name: "Preferred date : Choose a date" }));
  expect(screen.getByText("December 2026")).toBeVisible();
  expect(screen.getByRole("button", { name: "Next month" })).toBeVisible();
  fireEvent.click(jour(/Saturday,? 12 December 2026/));
  expect(screen.getByRole("button", { name: /^Preferred date : Saturday/ })).toBeVisible();
});

it("un filtre s'efface d'un toucher, et la liste suit : le formulaire part avec une date vide", () => {
  const envois: FormDataEntryValue[] = [];
  render(
    <form onSubmit={(e) => (e.preventDefault(), envois.push(new FormData(e.currentTarget).get("d")!))}>
      <ChampDate nom="d" libelle="Filtrer par date" vide="Toutes les dates" valeurInitiale="2026-12-12" aujourdhui="2026-12-05" effacable />
    </form>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Effacer : Filtrer par date" }));
  expect(envois).toEqual([""]);
  expect(screen.getByRole("button", { name: "Filtrer par date : Toutes les dates" })).toBeVisible();
});
