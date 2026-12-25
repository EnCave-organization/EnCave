import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GlisserReservations } from "./glisser";

// Référence, E3 : glisser vers une heure hors des horaires de l'offre est permis, et l'écran le dit avant d'enregistrer.
vi.mock("../calendrier-actions", () => ({ deplacerDate: vi.fn(), nouvelleFermeture: vi.fn() }));
vi.mock("../reservations/actions", () => ({ deplacer: vi.fn() }));
const elementFromPoint = document.elementFromPoint;
afterEach(() => { document.elementFromPoint = elementFromPoint; });

const creneau = { "data-c-offre": "a", "data-c-date": "2027-01-16", "data-c-restantes": "12", "data-c-etat": "ouvert" };
function glisserVers(cible: string, demande = false) {
  render(
    <GlisserReservations slug="cave" retour="/cave/cave/agenda" aujourdhui="2027-01-01">
      <section data-jour="2027-01-16" data-testid="samedi">
        <ul><li data-testid="visite" data-reservation="r1" data-r-offre="a" data-r-date="2027-01-16" data-r-heure="10:00" data-r-nom="Jean Rey" data-r-pers="8" {...(demande && { "data-r-demande": "" })} /></ul>
        <div data-testid="15:00" {...creneau} data-c-heure="15:00" />
        <div data-testid="14:30" {...creneau} data-c-heure="14:30" data-c-hors="" />
      </section>
      <section data-jour="2027-01-17" data-testid="dimanche" />
      <section data-jour="2027-01-18" data-ferme="" data-testid="ferme" />
      <div className="ag-cell" data-date="2027-01-23" data-r-grille="r0 r1" data-testid="mois-grille" />
      <div className="ag-cell" data-date="2027-01-24" data-r-grille="" data-testid="mois-hors" />
    </GlisserReservations>,
  );
  document.elementFromPoint = () => screen.getByTestId(cible);
  fireEvent.mouseDown(screen.getByTestId("visite"));
  fireEvent.mouseMove(window);
  fireEvent.mouseUp(window);
  return screen.getByRole("dialog", { name: "Déplacer la réservation" });
}
const bouton = () => screen.getByRole("button", { name: "Déplacer" });

it.each(["14:30", "dimanche", "mois-hors"])("vers %s : permis, avec « Hors horaires »", (cible) => {
  glisserVers(cible);
  expect(screen.getByText("Hors horaires")).toBeVisible();
  expect(bouton()).toBeEnabled();
});
it.each(["15:00", "mois-grille"])("vers %s, dans la grille : aucun avertissement", (cible) => {
  glisserVers(cible);
  expect(screen.queryByText("Hors horaires")).toBeNull();
  expect(bouton()).toBeEnabled();
});
it("vers un jour fermé : refusé, jamais forcé", () => {
  glisserVers("ferme");
  expect(screen.getByText("La cave est fermée ce jour-là.")).toBeVisible();
  expect(bouton()).toBeDisabled();
});
it("une offre sur demande n'a pas d'horaires : aucun avertissement", () => {
  glisserVers("dimanche", true);
  expect(screen.queryByText("Hors horaires")).toBeNull();
  expect(bouton()).toBeEnabled();
});
