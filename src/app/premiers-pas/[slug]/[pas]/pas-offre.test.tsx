import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { CaveConnectee } from "@/app/acces";
import { PasOffre } from "./pas-offre";

// Pilote : la dictée réussie revient sur la même page (`?offre=…&dicte=1`), et Next garde l'écran monté.
const offre = (id: string, titre: string, prixCentimes: number) => ({ id, prixCentimes, dureeMinutes: 90, personnesMax: 10, archiveeLe: null, modifieeLe: new Date("2026-12-25T10:00:00Z"), textes: { fr: { titre, description: "", lieu: "", etat: "relu" } } });
const offres = vi.hoisted(() => ({ liste: [] as unknown[], horaires: [] as unknown[] }));
vi.mock("@/db/calendrier", () => ({ chargerCalendrier: async () => ({ offres: offres.liste, dispo: { horaires: offres.horaires } }) }));
vi.mock("@/db/modeles", () => ({ listerModeles: async () => [] }));
vi.mock("@/domaine/offres/regles", () => ({ titreOffre: (o: { textes: { fr: { titre: string } } }) => o.textes.fr.titre }));
vi.mock("../actions", () => ({ dicterPremiereOffre: vi.fn(), enregistrerPremiereOffre: vi.fn() }));
vi.mock("@/app/cave/[slug]/offres/dicter/dictaphone", async () => {
  const { useState } = await import("react");
  return { Dictaphone: function Dictaphone() {
    const [etat, setEtat] = useState("pret");
    return <button type="button" onClick={() => setEtat("L'IA écoute")}>{etat}</button>;
  } };
});

const cave = { id: "c", slug: "cave" } as CaveConnectee;

it("l'offre dictée remplace les champs déjà affichés, et le dictaphone redevient prêt", async () => {
  offres.liste = [];
  const { container, rerender } = render(await PasOffre({ cave, dictee: false }));
  fireEvent.click(screen.getByRole("button", { name: "pret" }));
  offres.liste = [offre("o1", "Balade dans les vignes", 3000)];
  rerender(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  const poste = () => Object.fromEntries(new FormData(container.querySelector("form")!));
  expect(poste()).toMatchObject({ offreId: "o1", titre: "Balade dans les vignes", prix: "30", duree: "90", places: "10" });
  expect(screen.getByRole("button", { name: "pret" })).toBeVisible();
});

it("les heures dictées se lisent avant de publier", async () => {
  offres.liste = [{ ...offre("o1", "Balade dans les vignes", 3000), statut: "brouillon" }];
  offres.horaires = [{ offreId: "o1", jour: 7, heure: "15:00" }, { offreId: "o1", jour: 6, heure: "10:00" }, { offreId: "autre", jour: 1, heure: "08:00" }];
  render(await PasOffre({ cave, offreDemandee: "o1", dictee: true }));
  expect(screen.getByText("Heures proposées aux visiteurs : samedi 10:00, dimanche 15:00.")).toBeVisible();
});
