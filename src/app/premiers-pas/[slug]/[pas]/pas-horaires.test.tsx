import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { CaveConnectee } from "@/app/acces";
import { PasHoraires } from "./pas-horaires";

const etat = vi.hoisted(() => ({ horaires: [] as { offreId: string; jour: number; heure: string }[] }));
vi.mock("@/db/calendrier", () => ({
  chargerCalendrier: async () => ({ offres: [{ id: "o1", statut: "publiee", modeDisponibilite: "reguliers", type: "degustation", dureeMinutes: 60, personnesMax: 8, archiveeLe: null, textes: [{ langue: "fr", titre: "Cinq vins" }] }], dispo: { horaires: etat.horaires } }),
}));
vi.mock("@/db/modeles", () => ({ listerModeles: async () => [] }));
vi.mock("../actions", () => ({ enregistrerHoraires: vi.fn() }));

const cave = { id: "c", slug: "cave" } as CaveConnectee;
const h = (jour: number, heure: string) => ({ offreId: "o1", jour, heure });

it("des heures différentes selon le jour se gardent telles quelles : aucun créneau inventé", async () => {
  etat.horaires = [h(6, "10:00"), h(7, "15:00")];
  const { container } = render(await PasHoraires({ cave, erreur: false }));
  expect(screen.getByText("Déjà choisies : samedi 10:00, dimanche 15:00.")).toBeVisible();
  expect(container.querySelector("form")).toBeNull();
  expect(screen.getByRole("link", { name: "Continuer" })).toHaveAttribute("href", "/premiers-pas/cave/lien");
});

it("les mêmes heures chaque jour, ou la cave qui veut les refaire : l'écran des jours et des heures", async () => {
  etat.horaires = [h(6, "10:00"), h(7, "10:00")];
  const { container, unmount } = render(await PasHoraires({ cave, erreur: false }));
  expect(new FormData(container.querySelector("form")!).getAll("jour")).toEqual(["6", "7"]);
  unmount();
  etat.horaires = [h(6, "10:00"), h(7, "15:00")];
  const refaite = render(await PasHoraires({ cave, erreur: false, refaire: true }));
  expect(refaite.container.querySelector("form")).not.toBeNull();
  refaite.unmount();
  expect(render(await PasHoraires({ cave, erreur: true })).container.querySelector("form")).not.toBeNull();
});
