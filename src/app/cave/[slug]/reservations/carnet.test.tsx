import { Activity } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { enregistrer } from "./actions";
import { DISPONIBILITES_VIDES } from "@/domaine/calendrier/regles";
import { Saisie } from "./saisie";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";

// PR D de `mvp-suite` : la cave recopie son carnet, les clients sont déjà au courant.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(async () => ({})), chercherVisiteur: vi.fn(async () => null) }));
vi.mock("next/navigation", async (vrai) => ({ ...(await vrai<object>()), useRouter: () => ({}) }));

const offre: OffreSaisie = { id: "a", titre: "Visite", modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 1, personnesMax: 12, surDemande: false, mode: "reguliers", options: [], manques: {} };
const date = "2027-01-09";
const donnees: DonneesSaisie = {
  offres: [offre], offreId: "a", date, aujourdhui: "2026-12-24", horizon: "2027-02-01", jours: [date], ouverts: [date],
  creneaux: [{ heure: "15:00", restantes: 12, capacite: 12, etat: "ouvert" }], envoiEmail: true,
};
const ouvrir = (p: Partial<Parameters<typeof Saisie>[0]> = {}) => render(<Saisie slug="cave" langueCave="fr" donnees={donnees} membre="claire" {...p} />);
const MINUTE = 60_000;
const garder = (le = Date.now()) => localStorage.setItem("carnet:claire", JSON.stringify({ le, coche: true }));
/** La mémoire se lit après l'affichage : sans ce tour, « décochée » lirait l'état de départ. */
const laisserPasser = () => act(async () => { await new Promise((suite) => setTimeout(suite, 20)); });
const caseCarnet = () => screen.getByRole("checkbox", { name: "Ne pas envoyer de confirmation" });
const enregistrerLaSaisie = async () => {
  const avant = vi.mocked(enregistrer).mock.calls.length;
  fireEvent.submit(screen.getByRole("form"));
  await waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(avant + 1));
  return vi.mocked(enregistrer).mock.lastCall![2];
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.useRealTimers());

it("décochée au départ, même sans e-mail ; cochée, elle est postée et le bouton le dit", async () => {
  ouvrir();
  expect(caseCarnet()).not.toBeChecked();
  expect(screen.getByText("Pour recopier ton carnet : le client est déjà au courant.")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Téléphone ou e-mail"), { target: { value: "anna@example.com" } });
  expect(screen.getByRole("button", { name: "Enregistrer et confirmer" })).toBeVisible();
  fireEvent.click(caseCarnet());
  expect(screen.getByRole("button", { name: "Enregistrer sans confirmation" })).toBeVisible();
  expect(screen.getByText(/Aucune confirmation ne part/)).toBeVisible();
  expect((await enregistrerLaSaisie()).get("reprise")).toBe("oui");
});

it("reste cochée à la saisie suivante et le dit ; décochée pour un appel, elle le reste et propose de reprendre le carnet", async () => {
  const premiere = ouvrir();
  fireEvent.click(caseCarnet());
  await enregistrerLaSaisie();
  premiere.unmount();
  const deuxieme = ouvrir();
  expect(await screen.findByText("Toujours coché : tu recopies ton carnet.")).toBeVisible();
  // Le bandeau, tout en haut (test de Sam, 3.2) ; il part avec la coche.
  expect(screen.getByText("Les confirmations sont coupées")).toBeVisible();
  expect(caseCarnet()).toBeChecked();
  fireEvent.click(caseCarnet());
  expect(screen.queryByText("Les confirmations sont coupées")).toBeNull();
  expect((await enregistrerLaSaisie()).get("reprise")).toBeNull();
  deuxieme.unmount();
  const troisieme = ouvrir();
  expect(await screen.findByText(/Tu recopies encore ton carnet \?/)).toBeVisible();
  expect(caseCarnet()).not.toBeChecked();
  // En haut de la saisie, avant l'offre : on la voit avant de taper.
  expect(caseCarnet().compareDocumentPosition(screen.getByLabelText("Visite")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  troisieme.unmount();
});

it("sans carnet, une saisie ordinaire ne laisse aucune trace", async () => {
  ouvrir();
  await enregistrerLaSaisie();
  expect(localStorage).toHaveLength(0);
});

it("s'oublie après 30 minutes, et ne passe pas d'un membre à l'autre", async () => {
  garder(Date.now() - 31 * MINUTE);
  const claire = ouvrir();
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
  claire.unmount();
  garder();
  ouvrir({ membre: "pierre" });
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
});

it("absente quand on modifie une réservation", async () => {
  garder();
  ouvrir({ edition: { id: "1", nom: "Anna", date, heure: "15:00", adultes: 2, enfants: 0, remarques: "", version: "v1", options: [], prixDevisCentimes: null } });
  await laisserPasser();
  expect(screen.queryByRole("checkbox", { name: "Ne pas envoyer de confirmation" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Enregistrer sans confirmation" })).toBeNull();
});

it("une saisie retrouvée après reconnexion garde ce qui était coché, pas la mémoire du carnet", async () => {
  const brouillon = (valeurs: object) => sessionStorage.setItem("reservation:claire:cle", JSON.stringify({ le: Date.now(), valeurs: { nom: "Alice", ...valeurs } }));
  brouillon({ reprise: "oui" });
  const cochee = ouvrir({ reprise: "cle" });
  await screen.findByDisplayValue("Alice");
  expect(caseCarnet()).toBeChecked();
  cochee.unmount();
  garder();
  brouillon({});
  ouvrir({ reprise: "cle" });
  await screen.findByDisplayValue("Alice");
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
});

it("écran resté ouvert, repris pour un vrai appel : la case s'est décochée", async () => {
  garder();
  ouvrir();
  await screen.findByText("Toujours coché : tu recopies ton carnet.");
  await laisserPasser(); // le texte apparaît avant que l'écran écoute « visibilitychange »
  garder(Date.now() - 31 * MINUTE);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(caseCarnet()).not.toBeChecked();
  // Une ligne à moitié tapée : la case ne redescend pas en silence.
  expect(screen.getByText("Décochée après 30 minutes. Tu recopies encore ton carnet ? Coche la case.")).toBeVisible();
  expect(caseCarnet().compareDocumentPosition(screen.getByLabelText("Visite")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

// Next garde l'écran quitté dans un `Activity` : effets nettoyés, état conservé.
it.each([
  ["cochée par la mémoire", false, 31, false, 0],
  ["cochée par la mémoire il y a 25 minutes, absence de 10", false, 10, false, 25],
  ["cochée à la main", true, 31, false, 0],
  ["cochée à la main, absence courte", true, 10, true, 0],
])("écran quitté sans enregistrer puis rouvert, %s", async (_, main, minutes, attendue, age) => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  if (!main) garder(Date.now() - age * MINUTE);
  const ecran = (visible: boolean) => <Activity mode={visible ? "visible" : "hidden"}><Saisie slug="cave" langueCave="fr" donnees={donnees} membre="claire" /></Activity>;
  const { rerender } = render(ecran(true));
  await laisserPasser();
  if (main) fireEvent.click(caseCarnet());
  expect(caseCarnet()).toBeChecked();
  rerender(ecran(false));
  await laisserPasser();
  vi.setSystemTime(Date.now() + minutes * MINUTE);
  rerender(ecran(true));
  await laisserPasser();
  expect((caseCarnet() as HTMLInputElement).checked).toBe(attendue);
  if (attendue) return;
  // Oubliée : elle est en haut et le dit ; recochée puis décochée à la main, elle ne le dit plus.
  expect(screen.getByText(/^Décochée après 30 minutes\./)).toBeVisible();
  expect(caseCarnet().compareDocumentPosition(screen.getByLabelText("Visite")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  fireEvent.click(caseCarnet());
  fireEvent.click(caseCarnet());
  expect(screen.queryByText(/^Décochée après 30 minutes\./)).toBeNull();
});

it("écran laissé allumé : la minuterie décoche aussi ; recochée à la main, la case ne bouge plus", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  garder();
  const seule = ouvrir();
  await laisserPasser();
  expect(caseCarnet()).toBeChecked();
  act(() => void vi.advanceTimersByTime(29 * MINUTE));
  expect(caseCarnet()).toBeChecked();
  act(() => void vi.advanceTimersByTime(2 * MINUTE));
  expect(caseCarnet()).not.toBeChecked();
  seule.unmount();

  // Un appel a interrompu le carnet il y a 28 minutes ; la cave recoche et prend son temps.
  localStorage.setItem("carnet:claire", JSON.stringify({ le: Date.now() - 28 * MINUTE, coche: false }));
  ouvrir();
  await laisserPasser();
  fireEvent.click(caseCarnet());
  act(() => void vi.advanceTimersByTime(10 * MINUTE));
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  expect(caseCarnet()).toBeChecked();
});

it.each([[31, false], [10, true]])("cochée à la main, téléphone verrouillé %i minutes : cochée au retour, %s", async (minutes, attendue) => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  const cache = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  ouvrir();
  fireEvent.click(caseCarnet());
  cache.mockReturnValue(true);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  vi.setSystemTime(Date.now() + minutes * MINUTE);
  cache.mockReturnValue(false);
  await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
  cache.mockRestore();
  expect((caseCarnet() as HTMLInputElement).checked).toBe(attendue);
});

it("recochée après un appel, puis un tour ailleurs : le retour ne la décoche pas", async () => {
  localStorage.setItem("carnet:claire", JSON.stringify({ le: Date.now(), coche: false }));
  const ecran = (visible: boolean) => <Activity mode={visible ? "visible" : "hidden"}><Saisie slug="cave" langueCave="fr" donnees={donnees} membre="claire" /></Activity>;
  const { rerender } = render(ecran(true));
  await laisserPasser();
  fireEvent.click(caseCarnet());
  rerender(ecran(false));
  await laisserPasser();
  rerender(ecran(true));
  await laisserPasser();
  expect(caseCarnet()).toBeChecked();
});

it("la session se perd pendant l'envoi : la saisie gardée retient la case", async () => {
  vi.mocked(enregistrer).mockResolvedValueOnce({ connexion: "#", reprise: "cle2" });
  ouvrir();
  fireEvent.click(caseCarnet());
  await enregistrerLaSaisie();
  await waitFor(() => expect(sessionStorage.getItem("reservation:claire:cle2")).not.toBeNull());
  expect(JSON.parse(sessionStorage.getItem("reservation:claire:cle2")!).valeurs.reprise).toBe("oui");
});

it("du carnet à la demande d'un visiteur sur l'écran gardé : ni la case ni la saisie ne suivent", async () => {
  const props = { slug: "cave", langueCave: "fr" as const, donnees, membre: "claire" };
  const { rerender } = render(<Saisie {...props} />);
  fireEvent.click(caseCarnet());
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Ligne du carnet" } });
  rerender(<Saisie {...props} demande={{ id: "d1", nom: "Hans", contact: "hans@example.com", langue: "de", adultes: 2, enfants: 0 }} />);
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
  expect(screen.getByLabelText("Nom")).toHaveValue("Hans");
});

it("une ligne du carnet retrouvée après reconnexion, puis quittée : la demande d'un visiteur n'en reprend rien", async () => {
  sessionStorage.setItem("reservation:claire:r1", JSON.stringify({ le: Date.now(), valeurs: { nom: "Ligne du carnet", reprise: "oui" } }));
  const props = { slug: "cave", langueCave: "fr" as const, donnees, membre: "claire" };
  const { rerender } = render(<Saisie {...props} reprise="r1" />);
  await screen.findByDisplayValue("Ligne du carnet");
  rerender(<Saisie {...props} demande={{ id: "d1", nom: "Hans", contact: "hans@example.com", langue: "de", adultes: 2, enfants: 0 }} />);
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
  expect(screen.getByLabelText("Nom")).toHaveValue("Hans");
});

it("de la saisie libre à celle d'un client connu : la case ne suit pas", async () => {
  const props = { slug: "cave", langueCave: "fr" as const, donnees, membre: "claire" };
  const { rerender } = render(<Saisie {...props} />);
  fireEvent.click(caseCarnet());
  rerender(<Saisie {...props} visiteur={{ id: "v1", nom: "Alice", langue: "fr" }} />);
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
});

it("case cochée sur la demande d'un visiteur, écran quitté 31 minutes : oubliée aussi", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
  const demande = { id: "d1", nom: "Hans", contact: "hans@example.com", langue: "de" as const, adultes: 2, enfants: 0 };
  const ecran = (visible: boolean) => <Activity mode={visible ? "visible" : "hidden"}><Saisie slug="cave" langueCave="fr" donnees={donnees} membre="claire" demande={demande} /></Activity>;
  const { rerender } = render(ecran(true));
  fireEvent.click(caseCarnet());
  rerender(ecran(false));
  await laisserPasser();
  vi.setSystemTime(Date.now() + 31 * MINUTE);
  rerender(ecran(true));
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
});

it("la demande d'un visiteur n'est jamais prise pour une ligne du carnet, et ne l'interrompt pas", async () => {
  garder();
  ouvrir({ demande: { id: "d1", nom: "Hans", contact: "hans@example.com", langue: "de", adultes: 2, enfants: 0 } });
  await laisserPasser();
  expect(caseCarnet()).not.toBeChecked();
  await enregistrerLaSaisie();
  expect(JSON.parse(localStorage.getItem("carnet:claire")!).coche).toBe(true);
});

it("n'annonce le rappel de la veille que s'il part : à 24 heures ou plus", () => {
  const avec = (maintenant: string) => ({ ...donnees, calendrier: { offres: [], dispo: DISPONIBILITES_VIDES, ctx: { maintenant: new Date(maintenant), dureeParDefautMinutes: 60 } } });
  const { rerender } = ouvrir({ donnees: avec("2027-01-08T13:59:00Z") });
  fireEvent.change(screen.getByLabelText("Téléphone ou e-mail"), { target: { value: "anna@example.com" } });
  fireEvent.click(caseCarnet());
  expect(screen.getByText(/Le rappel de la veille part/)).toBeVisible();
  rerender(<Saisie slug="cave" langueCave="fr" donnees={avec("2027-01-08T14:01:00Z")} membre="claire" />);
  expect(screen.queryByText(/Le rappel de la veille part/)).toBeNull();
  expect(screen.getByText(/Aucune confirmation ne part/)).toBeVisible();
});
