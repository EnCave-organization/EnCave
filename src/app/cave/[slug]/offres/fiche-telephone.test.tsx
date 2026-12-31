import { Activity } from "react";
import { renderToString } from "react-dom/server";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { FicheOffre } from "./fiche";
import { enregistrerFiche } from "./actions";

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
  const { unmount } = render(<FicheOffre paiementDisponible={false} paiementVisible={false} cave={cave} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />);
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
  render(<FicheOffre paiementDisponible={false} paiementVisible={false} cave={cave} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />);
  expect(screen.getByText("En allemand, le lieu et 2 options restent en français. Relis la traduction dans l'onglet Allemand.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /ai relu/ }));
  expect(screen.queryByText(/En allemand, .*en français/)).toBeNull();
});

it("dit qu'un texte écrit dans une langue absente de la cave ne sera pas vu", () => {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });
  const fiche = (langues: readonly ("fr" | "de")[]) =>
    <FicheOffre paiementDisponible={false} paiementVisible={false} cave={{ adresse: "Ici", langues }} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} langueInitiale="de" />;
  const { rerender } = render(fiche(["fr"]));
  expect(screen.getByText(/Tes visiteurs ne verront pas de texte en allemand : cette langue n'est pas cochée pour ta cave/)).toBeVisible();
  rerender(fiche(["fr", "de"]));
  expect(screen.queryByText(/texte en allemand : cette langue n'est pas cochée/)).toBeNull();
});

function fiche(slug: string) {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr", "de", "en"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });

  return <FicheOffre paiementDisponible={false} paiementVisible={false} cave={{ adresse: "Ici", langues: ["fr"] }} slug={slug} offreId={null} offre={offre} ageMaxEnfant={15} />;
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
  fireEvent.click(screen.getByText("Reprendre"));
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

  await commencer();
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(fiche("a"));
  const avant = titre();
  avant.value = "Visite du chai";
  render(fiche("a"), { container, hydrate: true });
  await act(async () => {});
  expect(sessionStorage.getItem("encave:creation:v1:a")).toContain("Visite du chai");
  expect(screen.queryByText(/Reprendre/)).toBeNull();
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

async function commencer() {
  sessionStorage.clear();
  const vue = render(fiche("a"));
  fireEvent.input(titre(), { target: { value: "Ancienne" } });
  await Promise.resolve();
  vue.unmount();
}

it("retire la proposition dès la première frappe et garde la nouvelle saisie", async () => {
  await commencer();
  const vue = render(fiche("a"));
  expect(screen.getByText(/Reprendre/)).toBeVisible();
  fireEvent.input(titre(), { target: { value: "Nouvelle frappe" } });
  expect(screen.queryByText(/Reprendre/)).toBeNull();
  await Promise.resolve();
  vue.unmount();
  render(fiche("a"));
  fireEvent.click(screen.getByText("Reprendre"));
  expect(titre()).toHaveValue("Nouvelle frappe");
});

it("recommencer efface la copie et sa photo", async () => {
  await commencer();
  sessionStorage.setItem("encave:creation:v1:a:photo", "data:image/jpeg;base64,YQ==");
  render(fiche("a"));
  fireEvent.click(screen.getByText("Recommencer"));
  expect(titre()).toHaveValue("");
  expect(screen.queryByText(/Reprendre/)).toBeNull();
  expect(sessionStorage.length).toBe(0);
});

it("propose la reprise au retour sur une page gardée par Next", async () => {
  sessionStorage.clear();
  const page = (visible: boolean) => <Activity mode={visible ? "visible" : "hidden"}>{fiche("a")}</Activity>;
  const vue = render(page(true));
  fireEvent.input(titre(), { target: { value: "Ancienne" } });
  await Promise.resolve();
  vue.rerender(page(false));
  vue.rerender(page(true));
  expect(screen.getByText("Reprendre")).toBeVisible();
  fireEvent.click(screen.getByText("Reprendre"));
  expect(titre()).toHaveValue("Ancienne");
});

it.each(["Continuer", "Le prix"])("%s sans frappe garde la proposition et la copie", async (nom) => {
  await commencer();
  const cle = "encave:creation:v1:a";
  const copie = sessionStorage.getItem(cle);
  sessionStorage.setItem(cle + ":photo", "data:image/jpeg;base64,YQ==");
  const vue = render(fiche("a"));
  titre().form!.scrollIntoView = vi.fn();
  fireEvent.click(screen.getByRole("button", { name: nom }));
  await Promise.resolve();
  expect(sessionStorage.getItem(cle)).toBe(copie);
  expect(sessionStorage.getItem(cle + ":photo")).toBe("data:image/jpeg;base64,YQ==");
  expect(screen.getByText("Reprendre")).toBeVisible();
  vue.unmount();
  render(fiche("a"));
  fireEvent.click(screen.getByText("Reprendre"));
  expect(titre()).toHaveValue("Ancienne");
});

it("une sélection de photo annulée laisse la copie intacte", async () => {
  await commencer();
  render(fiche("a"));
  fireEvent.change(screen.getByLabelText("Choisir une photo"), { target: { files: [] } });
  await Promise.resolve();
  expect(screen.getByText("Reprendre")).toBeVisible();
  expect(sessionStorage.getItem("encave:creation:v1:a")).toContain("Ancienne");
});

it("un raccourci de durée remplace la copie seulement si la durée change", async () => {
  await commencer();
  render(fiche("a"));
  titre().form!.scrollIntoView = vi.fn();
  fireEvent.click(screen.getByRole("button", { name: "Le déroulement" }));
  const durees = screen.getByRole("group", { name: "Durées courantes" });
  fireEvent.click(durees.querySelector('[aria-pressed="true"]')!);
  await Promise.resolve();
  expect(screen.getByText("Reprendre")).toBeVisible();
  fireEvent.click(durees.querySelector('[aria-pressed="false"]')!);
  await Promise.resolve();
  expect(screen.queryByText("Reprendre")).toBeNull();
  expect(sessionStorage.getItem("encave:creation:v1:a")).not.toContain("Ancienne");
});

it("quitter la fiche vide sans reprendre ne supprime pas l’offre en attente", async () => {
  await commencer();
  render(fiche("a"));
  const lien = screen.getByText("Abandonner la saisie");
  lien.addEventListener("click", e => e.preventDefault());
  fireEvent.click(lien);
  expect(sessionStorage.getItem("encave:creation:v1:a")).toContain("Ancienne");
});

it("un événement se confirme comme la cave l'a choisi, jamais par défaut", () => {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });
  Element.prototype.scrollIntoView = vi.fn();
  sessionStorage.clear();
  render(<FicheOffre paiementDisponible={false} paiementVisible={false} cave={{ adresse: "Ici", langues: ["fr"] }} slug="cave" offreId={null} offre={offre} ageMaxEnfant={15} />);
  const choix = (nom: RegExp) => screen.getByRole("radio", { name: nom, hidden: true });
  const type = (nom: RegExp) => fireEvent.click(choix(nom));
  expect(choix(/^Immédiate/)).toBeChecked();
  type(/^Événement daté/);
  expect(choix(/^Immédiate/)).not.toBeChecked();
  expect(choix(/^Je valide chaque demande/)).not.toBeChecked();
  type(/^Dégustation/);
  expect(choix(/^Immédiate/)).toBeChecked();
  type(/^Événement daté/);
  fireEvent.click(choix(/^Je valide chaque demande/));
  type(/^Dégustation/);
  expect(choix(/^Je valide chaque demande/)).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: /Relire et publier/ }));
  expect(screen.getByText("Je valide chaque demande. Le client attend ta réponse : tu dis oui ou non.")).toBeVisible();
});

it("enregistrement refusé : le bandeau le dit et vient à l'écran ; un « Publier » refusé ne dit pas que la saisie est perdue", async () => {
  const offre = nouvelleOffre({
    adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
    offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  });
  offre.statut = "publiee";
  const defiler = vi.fn();
  const avant = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = defiler;
  try {
    const message = "Indique le prix, ou choisis « Gratuit ».";
    const ecran = (etatInitial?: { message: string }) => <FicheOffre paiementDisponible={false} paiementVisible={false} cave={{ adresse: "Ici", langues: ["fr"] }} slug="cave" offreId="1" offre={offre} ageMaxEnfant={15} etatInitial={etatInitial} />;
    const { unmount } = render(ecran({ message }));
    expect(screen.getByRole("alert")).toHaveTextContent(`Rien n'est publié${message}`);
    expect(defiler).not.toHaveBeenCalled();
    unmount();
    vi.mocked(enregistrerFiche).mockResolvedValueOnce({ erreurs: { prix: message }, message });
    render(ecran());
    await act(async () => void fireEvent.click(screen.getByRole("button", { name: "Enregistrer" })));
    expect(screen.getByRole("alert")).toHaveTextContent(`Pas enregistré${message}`);
    expect(defiler.mock.contexts).toContain(screen.getByRole("alert"));
  } finally {
    Element.prototype.scrollIntoView = avant;
  }
});
