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
  offre.options = [{ nom: "Planchette", prixCentimes: 1800 }];
  offre.textes = [{ langue: "de", titre: "Besuch", description: "", etat: "relu" }];
  render(<FicheOffre slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />);
  expect(screen.getByText(/En allemand, le lieu et certaines options restent en français/)).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Lieu de rendez-vous en allemand/), { target: { value: "Im Keller" } });
  expect(screen.getByText(/En allemand, certaines options restent en français/)).toBeVisible();
  fireEvent.change(screen.getByLabelText(/Option « Planchette » en allemand/), { target: { value: "Plättli" } });
  expect(screen.queryByText(/En allemand, .*en français/)).toBeNull();
});
