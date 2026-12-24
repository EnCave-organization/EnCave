import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { FicheOffre } from "./fiche";

vi.mock("./actions", () => ({ enregistrerFiche: vi.fn() }));

it("signale le lieu et les options encore en français avant publication", () => {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr", "de", "en"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });
  offre.languesPubliees = ["fr"];
  const cave = { adresse: "Rue du Vin 1", langues: ["fr", "de"] as const };
  offre.options = [{ nom: "Planchette", prixCentimes: 1800 }];
  offre.textes = [{ langue: "de", titre: "Besuch", description: "", etat: "relu" }];
  const { unmount } = render(<FicheOffre paiementDisponible={false} cave={cave} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />);
  expect(screen.getByText("En allemand, le lieu et une option restent en français. Tu peux compléter la traduction dans l'onglet Allemand.")).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Lieu de rendez-vous en allemand/), { target: { value: "Im Keller" } });
  expect(screen.getByText(/En allemand, une option reste en français/)).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Option « Planchette » en allemand/), { target: { value: "Plättli" } });
  expect(screen.queryByText(/En allemand, .*en français/)).toBeNull();
  expect(screen.queryByText(/En anglais, .*en français/)).toBeNull();
  fireEvent.change(screen.getByLabelText(/Lieu de rendez-vous en allemand/), { target: { value: "" } });
  for (const lieu of ["   ", " Rue du   Vin 1 "]) {
    fireEvent.change(screen.getByLabelText("Lieu de rendez-vous"), { target: { value: lieu } });
    expect(screen.queryByText(/En allemand, le lieu/)).toBeNull();
  }
  unmount();
  offre.options.push({ nom: "Vin", prixCentimes: 2400 });
  offre.textes = [{ langue: "de", titre: "Besuch", description: "", etat: "a_relire", lieu: "Im Keller", options: ["Plättli", "Wein"] }];
  render(<FicheOffre paiementDisponible={false} cave={cave} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />);
  expect(screen.getByText("En allemand, le lieu et 2 options restent en français. Relis la traduction dans l'onglet Allemand.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /ai relu/ }));
  expect(screen.queryByText(/En allemand, .*en français/)).toBeNull();
});
