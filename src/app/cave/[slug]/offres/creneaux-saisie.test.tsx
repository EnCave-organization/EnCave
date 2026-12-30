import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CreneauxSaisie } from "./creneaux-saisie";

function montrer(mode: "reguliers" | "dates" = "reguliers", joursOuverture?: number[], capacite = "12") {
  return render(<CreneauxSaisie mode={mode} surMode={() => {}} capacite={capacite} autres={[]} joursOuverture={joursOuverture} aujourdhui="2026-12-05" />);
}
const envoyes = (c: HTMLElement, nom = "horaire") => [...c.querySelectorAll<HTMLInputElement>(`input[name="${nom}"]`)].map((i) => i.value);
const bouton = (nom: string | RegExp) => screen.getByRole("button", { name: nom });
const choisirHeure = (heure: string) => {
  fireEvent.change(screen.getByRole("textbox", { name: /Taper l'heure/ }), { target: { value: heure } });
  fireEvent.click(bouton(`Choisir ${heure}`));
};
const ajouter = (heure: string) => {
  fireEvent.click(bouton("Ajouter une heure"));
  choisirHeure(heure);
};
afterEach(cleanup);

describe("les heures régulières (test de Sam, 1.6 et 2.4)", () => {
  it("rien ne reste ouvert : un bouton ouvre le choix, l'heure entre dans la liste, la feuille se ferme", () => {
    const { container } = montrer();
    expect(container.querySelector('input[type="time"]')).toBeNull();
    ajouter("10:00");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("10:00")).toBeVisible();
  });

  it("aucun jour n'est coché pour une nouvelle heure, et rien n'est envoyé tant qu'aucun jour n'est choisi", () => {
    const { container } = montrer();
    ajouter("10:00");
    for (const jour of ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"]) expect(bouton(`${jour} 10:00`)).toHaveAttribute("aria-pressed", "false");
    expect(envoyes(container)).toEqual([]);
    expect(container.querySelector("[data-creneau-invalide]")).not.toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("au moins un jour");
    expect(screen.getByText(/Choisis au moins un jour/)).toBeVisible();
    expect(screen.queryByText(/Aucune heure/)).toBeNull();
  });

  it("un jour coché à la main reste à son heure : la suivante commence vide", () => {
    const { container } = montrer();
    ajouter("10:00");
    fireEvent.click(bouton("Samedi 10:00"));
    ajouter("16:00");
    expect(bouton("Samedi 16:00")).toHaveAttribute("aria-pressed", "false");
    expect(envoyes(container)).toEqual(["6|10:00"]);
    fireEvent.click(bouton("Vendredi 16:00"));
    expect(envoyes(container)).toEqual(["6|10:00", "5|16:00"]);
    expect(container.querySelector("[data-creneau-invalide]")).toBeNull();
  });

  it("une heure déjà dans la liste est signalée, pas doublée", () => {
    montrer();
    ajouter("10:00");
    ajouter("10:00");
    expect(screen.getAllByText("10:00")).toHaveLength(1);
    expect(screen.getAllByRole("alert").map((a) => a.textContent).join(" ")).toContain("déjà");
  });
});

describe("les dates précises (test de Sam, 2.5 et 4.7)", () => {
  it("la date se voit dès qu'elle est choisie, puis son heure ; plus aucun champ vide ne reste", () => {
    const { container } = montrer("dates");
    fireEvent.click(bouton("Ajouter une date"));
    fireEvent.click(bouton(/samedi 12 décembre 2026/));
    expect(screen.getByRole("dialog", { name: "Samedi 12 décembre : à quelle heure" })).toBeVisible();
    choisirHeure("15:00");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(envoyes(container, "dateCreneau")).toEqual(["2026-12-12|15:00"]);
    expect(within(container).getByText("Samedi 12 décembre, 15:00")).toBeVisible();
  });

  it("feuille de l'heure fermée : la date reste, dit ce qui manque, bloque l'étape et ne part pas", () => {
    const { container } = montrer("dates");
    fireEvent.click(bouton("Ajouter une date"));
    fireEvent.click(bouton(/samedi 12 décembre 2026/));
    fireEvent.click(bouton("Fermer le choix de l'heure"));
    expect(screen.getByRole("alert")).toHaveTextContent("Il manque l'heure.");
    expect(screen.getByText("Choisis l'heure de ta date.")).toBeVisible();
    expect(container.querySelector("[data-creneau-invalide] button")).toHaveTextContent("Choisir l'heure");
    expect(envoyes(container, "dateCreneau")).toEqual([]);
    fireEvent.click(bouton("Choisir l'heure"));
    choisirHeure("15:00");
    expect(envoyes(container, "dateCreneau")).toEqual(["2026-12-12|15:00"]);
  });

  it("la même date à deux heures, mais pas deux fois à la même", () => {
    const { container } = montrer("dates");
    for (const heure of ["15:00", "18:00", "15:00"]) {
      fireEvent.click(bouton("Ajouter une date"));
      fireEvent.click(bouton(/samedi 12 décembre 2026/));
      choisirHeure(heure);
    }
    expect(envoyes(container, "dateCreneau")).toEqual(["2026-12-12|15:00", "2026-12-12|18:00"]);
    expect(screen.getByRole("alert")).toBeVisible();
  });
});

describe("la phrase des rendez-vous, à la place d'un compte", () => {
  it("suit la grille ; une heure encore sans jour n'y est pas", () => {
    montrer();
    ajouter("10:00");
    fireEvent.click(bouton("Vendredi 10:00"));
    fireEvent.click(bouton("Samedi 10:00"));
    ajouter("16:00");
    expect(screen.getByText("Le vendredi et le samedi à 10 h. Jusqu'à 12 personnes à chaque fois.")).toBeVisible();
    fireEvent.click(bouton("Samedi 16:00"));
    expect(screen.getByText("Le vendredi à 10 h. Le samedi à 10 h et à 16 h. Jusqu'à 12 personnes à chaque fois.")).toBeVisible();
  });

  it("capacité vide : la phrase s'en passe", () => {
    montrer("reguliers", undefined, "");
    ajouter("10:00");
    fireEvent.click(bouton("Samedi 10:00"));
    expect(screen.getByText("Le samedi à 10 h.")).toBeVisible();
  });

  it("dates précises : le jour et l'heure", () => {
    montrer("dates");
    fireEvent.click(bouton("Ajouter une date"));
    fireEvent.click(bouton(/samedi 12 décembre 2026/));
    choisirHeure("15:00");
    expect(screen.getByText("Samedi 12 décembre à 15 h. Jusqu'à 12 personnes.")).toBeVisible();
  });
});

describe("D-171 : les jours d'ouverture de la cave, proposés sans être cochés", () => {
  const raccourci = () => screen.queryByRole("button", { name: "Mes jours d'ouverture" });

  it("proposés avant la première heure : choisis d'abord, ils vont aux heures ajoutées ensuite", () => {
    const { container } = montrer("reguliers", [4, 6]);
    expect(raccourci()).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(raccourci()!);
    expect(raccourci()).toHaveAttribute("aria-pressed", "true");
    ajouter("10:00");
    ajouter("16:00");
    expect(envoyes(container)).toEqual(["4|10:00", "6|10:00", "4|16:00", "6|16:00"]);
  });

  it("choisis après, ils vont sur toutes les heures, même après une retouche à la main", () => {
    const { container } = montrer("reguliers", [4, 6]);
    ajouter("10:00");
    ajouter("16:00");
    expect(envoyes(container)).toEqual([]);
    fireEvent.click(raccourci()!);
    fireEvent.click(bouton("Jeudi 10:00"));
    expect(raccourci()).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(raccourci()!);
    expect(envoyes(container)).toEqual(["4|10:00", "6|10:00", "4|16:00", "6|16:00"]);
  });

  it.each([["jours inconnus", undefined], ["aucun jour", []], ["les mêmes que « En semaine »", [1, 2, 3, 4, 5]]])("%s : pas de bouton de plus", (_, jours) => {
    montrer("reguliers", jours);
    expect(raccourci()).toBeNull();
    expect(bouton("En semaine")).toBeVisible();
  });
});
