import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { nouvelleOffre } from "@/domaine/offres/regles";
import Erreur from "./error";
import { FicheOffre } from "./offres/fiche";
import { enregistrerFiche } from "./offres/actions";
import { FormulaireReglage, type ResultatReglage } from "./reglages/formulaire-reglage";
import { NoteApres } from "./aujourdhui/note";
import { Coller } from "./demandes/coller";
import { annuler, enregistrerVisiteur } from "./reservations/actions";
import { FormulaireAnnulation } from "./reservations/[id]/annuler/formulaire";
import { Coordonnees } from "./visiteurs/[id]/coordonnees";

// Vigneron novice, 31.12.2026 : le réseau coupe à l'envoi, et tout l'écran partait avec le texte tapé.
vi.mock("next/navigation", async (vrai) => ({ ...(await vrai<object>()), useRouter: () => ({ replace: vi.fn() }) }));
vi.mock("./offres/actions", () => ({ enregistrerFiche: vi.fn() }));
vi.mock("./reservations/actions", () => ({ annuler: vi.fn(), enregistrerVisiteur: vi.fn() }));
beforeEach(() => {
  vi.clearAllMocks();
  sessionStorage.clear();
  Element.prototype.scrollIntoView = vi.fn();
});
const RESEAU = /Le réseau a coupé : ce n'est pas confirmé/;
const coupe = () => new TypeError("Failed to fetch");

const offre = () => ({
  ...nouvelleOffre({
    adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation", offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
    offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
  }),
});
const fiche = (offreId: string | null) => render(<FicheOffre paiementDisponible={false} paiementVisible={false} cave={{ adresse: "Ici", langues: ["fr"] }} slug="cave" offreId={offreId} version="v" offre={offre()} ageMaxEnfant={15} aujourdhui="2026-12-31" />);
const envoyerFiche = () => act(async () => { fireEvent.submit(document.querySelector("form.offer-form")!); });

it("fiche d'une offre : la description reste ; si le premier envoi était arrivé, l'écran ne dit pas « Pas enregistré »", async () => {
  vi.mocked(enregistrerFiche).mockRejectedValueOnce(coupe()).mockResolvedValueOnce({ perimee: true });
  fiche("1");
  const description = document.querySelector<HTMLTextAreaElement>("textarea[name=description]")!;
  fireEvent.change(description, { target: { value: "Cinq vins du coteau" } });
  await envoyerFiche();
  expect(screen.getByText(RESEAU)).toBeVisible();
  expect(description).toHaveValue("Cinq vins du coteau");
  // Deux touchers de suite : le premier envoi est toujours sans réponse, le message ne change pas.
  vi.mocked(enregistrerFiche).mockResolvedValue({ perimee: true });
  for (let i = 0; i < 2; i++) {
    await envoyerFiche();
    expect(screen.queryByText(RESEAU)).toBeNull();
    expect(screen.getByText("Peut-être déjà enregistré")).toBeVisible();
    expect(screen.queryByText("Pas enregistré")).toBeNull();
  }
});

it("nouvelle offre : le second essai porte la même clé, l'écran d'après une autre", async () => {
  vi.mocked(enregistrerFiche).mockRejectedValueOnce(coupe()).mockResolvedValue({ erreurs: {} });
  const { unmount } = fiche(null);
  await envoyerFiche();
  await envoyerFiche();
  unmount();
  fiche(null);
  await envoyerFiche();
  const cles = vi.mocked(enregistrerFiche).mock.calls.map((c) => c[3].get("cle"));
  expect(cles[0]).toMatch(/^[0-9a-f-]{36}$/);
  expect(cles[1]).toBe(cles[0]);
  expect(cles[2]).not.toBe(cles[0]);
  expect(vi.mocked(enregistrerFiche).mock.calls.map((c) => c[3].has("reessai"))).toEqual([false, true, false]);
});

it("nouvelle offre déjà créée et touchée depuis : la saisie reste, avec un lien vers l'offre", async () => {
  vi.mocked(enregistrerFiche).mockResolvedValue({ dejaCreee: "/cave/cave/offres/1" });
  fiche(null);
  const titre = document.querySelector<HTMLInputElement>("input[name=titre]")!;
  fireEvent.change(titre, { target: { value: "Écrit après la coupure" } });
  await envoyerFiche();
  expect(screen.getByText("Cette offre est déjà créée")).toBeVisible();
  expect(screen.getByRole("link", { name: "Ouvrir l'offre" })).toHaveAttribute("href", "/cave/cave/offres/1");
  expect(titre).toHaveValue("Écrit après la coupure");
});

it("annuler une réservation : le motif et le mot restent, puis l'écran dit que c'est peut-être déjà fait", async () => {
  vi.mocked(annuler).mockRejectedValueOnce(coupe()).mockResolvedValue({ erreur: MESSAGES_RESERVATION.perimee });
  render(<FormulaireAnnulation slug="cave" id="1" version="v" motifs={["Imprévu à la cave"]} refus={false} prevenu="Le visiteur reçoit un message." retour="/r" />);
  fireEvent.click(screen.getByRole("radio"));
  const mot = screen.getByLabelText("Un mot pour le visiteur (facultatif)");
  fireEvent.change(mot, { target: { value: "Désolé, la presse est en panne." } });
  const envoyer = () => act(async () => { fireEvent.submit(screen.getByRole("form")); });
  await envoyer();
  expect(screen.getByText(RESEAU)).toBeVisible();
  expect(mot).toHaveValue("Désolé, la presse est en panne.");
  expect(screen.getByRole("radio")).toBeChecked();
  await envoyer();
  await envoyer();
  expect(screen.getByText("Ton annulation est peut-être déjà enregistrée.")).toBeVisible();
  expect(screen.queryByText("Pas enregistré")).toBeNull();
});

it("un réglage : la saisie reste, et rien n'annonce qu'elle est enregistrée", async () => {
  const enregistrer = vi.fn<(fd: FormData) => Promise<ResultatReglage>>().mockRejectedValueOnce(coupe()).mockResolvedValueOnce({ perimee: true });
  render(<FormulaireReglage enregistrer={enregistrer} version="v" adresse="/a" fait="Enregistré." className=""><input name="nom" aria-label="Nom" defaultValue="A" /></FormulaireReglage>);
  fireEvent.input(screen.getByLabelText("Nom"), { target: { value: "B" } });
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
  expect(await screen.findByText(RESEAU)).toBeVisible();
  expect(screen.getByLabelText("Nom")).toHaveValue("B");
  expect(screen.getByText("Pas encore enregistré")).toBeVisible();
  expect(screen.queryByText("Enregistré.")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
  await waitFor(() => expect(screen.getByText("Peut-être déjà enregistré")).toBeVisible());
});

it("un bouton touché sans réseau : l'écran d'erreur parle du réseau, pas d'une panne ; un vrai bug garde son message", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { rerender } = render(<Erreur error={coupe()} retry={() => {}} />);
  expect(screen.getByRole("heading")).toHaveTextContent("Le réseau a coupé");
  rerender(<Erreur error={new TypeError("Cannot read properties of undefined")} retry={() => {}} />);
  expect(screen.getByRole("heading")).toHaveTextContent("Cet écran n'a pas pu s'afficher");
});

it("coller un message : le texte reste, le second essai porte la même clé, le message d'après une autre", async () => {
  const coller = vi.fn<(fd: FormData) => Promise<{ dejaLa: string } | void>>()
    .mockRejectedValueOnce(coupe()).mockResolvedValueOnce({ dejaLa: "/cave/cave/demandes/1" }).mockResolvedValue(undefined);
  render(<Coller coller={coller} />);
  const texte = document.querySelector<HTMLTextAreaElement>("textarea[name=texte]")!;
  fireEvent.change(texte, { target: { value: "Guten Tag, Samstag um 15 Uhr?" } });
  const envoyer = () => act(async () => { fireEvent.submit(document.querySelector("form")!); });
  await envoyer();
  expect(screen.getByText(RESEAU)).toBeInTheDocument();
  expect(texte).toHaveValue("Guten Tag, Samstag um 15 Uhr?");
  // Le premier envoi était arrivé, et le texte a changé : l'écran le dit et garde la saisie.
  fireEvent.change(texte, { target: { value: "Guten Tag, Sonntag?" } });
  await envoyer();
  expect(screen.getByText("Ce message est déjà dans tes demandes")).toBeInTheDocument();
  expect(screen.getByText("Ouvrir la demande")).toHaveAttribute("href", "/cave/cave/demandes/1");
  expect(texte).toHaveValue("Guten Tag, Sonntag?");
  await envoyer();
  const cles = coller.mock.calls.map(([fd]) => fd.get("cle"));
  expect(cles[1]).toBe(cles[0]);
  expect(cles[2]).not.toBe(cles[0]);
});

it("la note après la visite et les coordonnées d'un visiteur restent", async () => {
  const { unmount } = render(<NoteApres action={vi.fn().mockRejectedValue(coupe())} note="" mentions={["A acheté du vin"]} max={1000} />);
  const note = screen.getByRole("textbox");
  fireEvent.change(note, { target: { value: "Six bouteilles d'Humagne" } });
  await act(async () => { fireEvent.submit(document.querySelector("form")!); });
  expect(screen.getByText(RESEAU)).toBeVisible();
  expect(note).toHaveValue("Six bouteilles d'Humagne");
  unmount();
  vi.mocked(enregistrerVisiteur).mockRejectedValue(coupe());
  render(<Coordonnees slug="cave" visiteur={{ id: "1", nom: "Anna", email: null, telephone: null, langue: "fr" }} />);
  fireEvent.change(screen.getByLabelText("Téléphone"), { target: { value: "079 000 00 11" } });
  await act(async () => { fireEvent.submit(document.querySelector("form")!); });
  expect(screen.getByText(RESEAU)).toBeVisible();
  expect(screen.getByLabelText("Téléphone")).toHaveValue("079 000 00 11");
});

it("coller le message d'un autre client après une coupure : c'est un nouveau message", async () => {
  const coller = vi.fn<(fd: FormData) => Promise<void>>().mockRejectedValue(coupe());
  render(<Coller coller={coller} />);
  for (const [contact, texte] of [["anna@example.com", "Samedi ?"], ["anna@example.com", "Dimanche ?"], ["marc@example.com", "Un parking ?"]]) {
    fireEvent.change(document.querySelector("input[name=contact]")!, { target: { value: contact } });
    fireEvent.change(document.querySelector("textarea[name=texte]")!, { target: { value: texte } });
    await act(async () => { fireEvent.submit(document.querySelector("form")!); });
  }
  const [anna, corrige, marc] = coller.mock.calls.map(([fd]) => fd.get("cle"));
  expect(corrige).toBe(anna);
  expect(marc).not.toBe(anna);
});
