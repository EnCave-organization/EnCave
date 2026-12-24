import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { FicheOffre } from "./fiche";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("./reduire-photo", () => ({ reduire: async (f: File) => f }));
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

function fiche(slug: string) {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr", "de", "en"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });

  return <FicheOffre paiementDisponible={false} cave={{ adresse: "Ici", langues: ["fr"] }} slug={slug} offreId={null} offre={offre} ageMaxEnfant={15} />;
}

const titre = () => document.querySelector<HTMLInputElement>('[name="titre"]')!;

it("reprend la création après rechargement dans la seule cave concernée", async () => {
  const a = render(fiche("a"));
  fireEvent.input(titre(), { target: { value: "Vendanges" } });
  const fichier = new File(["photo"], "cave.jpg", { type: "image/jpeg" });
  fireEvent.change(screen.getByLabelText("Choisir une photo"), { target: { files: [fichier] } });
  await waitFor(() => expect(sessionStorage.getItem("encave:creation:v1:a:photo")).toContain("image/jpeg"));
  a.unmount();
  const b = render(fiche("b"));
  expect(titre()).toHaveValue("");
  b.unmount();
  const reprise = render(fiche("a"));
  fireEvent.click(screen.getByText("Reprendre ta saisie"));
  expect(titre()).toHaveValue("Vendanges");
  expect(screen.getByAltText("Photo choisie")).toBeVisible();
  expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);
  const { enregistrerFiche } = await import("./actions");
  vi.mocked(enregistrerFiche).mockResolvedValueOnce({ destination: "/cave/a/offres" });
  fireEvent.click(screen.getByText("Enregistrer le brouillon"));
  await waitFor(() => expect(sessionStorage.getItem("encave:creation:v1:a")).toBeNull());
  expect(sessionStorage.getItem("encave:creation:v1:a:photo")).toBeNull();
  reprise.unmount();
});

it("garde le même champ et son contenu pendant l’hydratation", async () => {

  sessionStorage.clear();
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(fiche("a"));
  const avant = titre();
  avant.value = "Visite du chai";
  render(fiche("a"), { container, hydrate: true });
  await act(async () => {});
  expect(sessionStorage.getItem("encave:creation:v1:a")).toContain("Visite du chai");
  expect(titre() === avant).toBe(true);
  expect(titre()).toHaveValue("Visite du chai");
  expect(window.dispatchEvent(new Event("beforeunload", { cancelable: true }))).toBe(false);
});

it("signale une photo qui ne tient pas dans le stockage", async () => {
  sessionStorage.clear();
  render(fiche("a"));
  const stockage = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); });
  try {
    fireEvent.change(screen.getByLabelText("Choisir une photo"), { target: { files: [new File(["x"], "a.jpg", { type: "image/jpeg" })] } });
    expect(await screen.findByText(/La photo n.a pas pu être gardée/)).toBeVisible();
  } finally { stockage.mockRestore(); }
});

it("à la déconnexion retire les offres des caves de cet onglet uniquement", async () => {
  const { effacerCreations } = await import("./reprise");
  sessionStorage.setItem("encave:creation:v1:a", "a");
  sessionStorage.setItem("encave:creation:v1:b:photo", "photo");
  sessionStorage.setItem("autre", "x");
  effacerCreations();
  expect(Object.keys(sessionStorage)).toEqual(["autre"]);
  sessionStorage.clear();
});
