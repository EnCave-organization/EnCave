import { act, fireEvent, render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { Component, type ReactNode } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import { Saisie, type Edition } from "./saisie";
import { chercherVisiteur, enregistrer, modifier } from "./actions";
import type { DonneesSaisie } from "./saisie-donnees";
import { cleBrouillon } from "./brouillons";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";

// Référence, E3.1 : le réseau coupe au moment d'enregistrer, la saisie reste et l'écran dit vrai.
vi.mock("./actions", () => ({ enregistrer: vi.fn(async () => ({})), modifier: vi.fn(async () => ({})), chercherVisiteur: vi.fn(async () => null) }));
beforeEach(() => vi.clearAllMocks());

const date = "2027-01-16";
const donnees: DonneesSaisie = {
  offres: [{ id: "a", titre: "Dégustation", modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, personnesMin: 1, personnesMax: 12, surDemande: false, mode: "reguliers", options: [], manques: {} }],
  offreId: "a", date, aujourdhui: "2026-12-25", horizon: "2027-06-23",
  creneaux: [{ heure: "10:00", restantes: 12, capacite: 12, etat: "ouvert" }],
};
const edition: Edition = { id: "1", version: "v", date, heure: "10:00", adultes: 2, enfants: 0, remarques: "", nom: "Jean Rey", options: [], prixDevisCentimes: null };
const RESEAU = "Le réseau a coupé : la réservation n'est pas confirmée.";

/** Ce que Next.js pose autour de l'écran : la redirection y arrive comme une erreur. */
class Autour extends Component<{ children: ReactNode }, { digest?: string }> {
  state: { digest?: string } = {};
  static getDerivedStateFromError = (e: { digest?: string }) => ({ digest: e.digest });
  render() {
    return this.state.digest ? <p>{this.state.digest}</p> : this.props.children;
  }
}
const ouvrir = (m: Partial<Parameters<typeof Saisie>[0]> = {}) =>
  render(<Autour><Saisie slug="cave" langueCave="fr" donnees={donnees} cleSoumission="cle-1" {...m} /></Autour>);
const envoyer = () => fireEvent.submit(screen.getByRole("form"));
const remplir = () => {
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Jean Rey" } });
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 13" } });
};

it("sans réponse : le réseau a coupé, la saisie reste, et le second essai porte la même clé", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  ouvrir();
  remplir();
  envoyer();
  const bandeau = await screen.findByRole("alert");
  expect(bandeau).toHaveTextContent(`${RESEAU} Ta saisie reste ici. Réessaie quand le réseau revient : elle ne sera jamais enregistrée deux fois.`);
  // On ne sait pas si l'envoi est arrivé : l'écran ne dit pas « Pas enregistré ».
  expect(bandeau).not.toHaveTextContent("Pas enregistré");
  expect(screen.getByLabelText("Nom")).toHaveValue("Jean Rey");
  expect(screen.getByLabelText("Téléphone, e-mail ou les deux")).toHaveValue("079 000 00 13");
  envoyer();
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(2));
  expect(vi.mocked(enregistrer).mock.calls.map((c) => c[2].get("soumission"))).toEqual(["cle-1", "cle-1"]);
  await vi.waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
});

it("sans réponse, puis l'heure proposée d'office se remplit : elle reste, et le second essai part pour la même heure", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const offre = { id: "a", dureeMinutes: 60, personnesMin: 1, personnesMax: 12, delaiMinHeures: 0, maxParCreneau: null, tampon: 0, statut: "publiee", archiveeLe: null, partagee: false, mode: "reguliers" };
  const vue = (restantes: number) => {
    const creneaux: DonneesSaisie["creneaux"] = [
      { heure: "10:00", restantes, capacite: 12, etat: restantes ? "ouvert" : "complet" },
      { heure: "15:00", restantes: 12, capacite: 12, etat: "ouvert" },
    ];
    return <Saisie slug="cave" langueCave="fr" donnees={{ ...donnees, creneaux, offres: [{ ...donnees.offres[0], ...offre } as never] }} cleSoumission="cle-1" />;
  };
  const { rerender } = render(vue(12));
  remplir();
  envoyer();
  await screen.findByText(RESEAU);
  // Un collègue a pris les places pendant la coupure.
  rerender(vue(0));
  expect(document.querySelector("[name=heure]")).toHaveValue("10:00");
  // L'écran dit que c'est plein ; la cave inscrit quand même, par le vrai bouton.
  const bouton = screen.getByRole("button", { name: "Enregistrer" });
  expect(bouton).toBeDisabled();
  fireEvent.click(screen.getByLabelText("Inscrire quand même"));
  fireEvent.click(bouton);
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(2));
  expect(vi.mocked(enregistrer).mock.calls.map((c) => [c[2].get("date"), c[2].get("heure")])).toEqual([[date, "10:00"], [date, "10:00"]]);
});

it("sans réponse, puis un autre créneau et retour au même : la saisie est neuve, la clé du premier envoi reste", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(new TypeError("Failed to fetch"));
  const vue = (heureVoulue: string, cleSoumission: string) => <Saisie slug="cave" langueCave="fr" donnees={donnees} offreVoulue="a" jourVoulu={date} heureVoulue={heureVoulue} cleSoumission={cleSoumission} />;
  const { rerender } = render(vue("10:00", "cle-1"));
  remplir();
  envoyer();
  await screen.findByText(RESEAU);
  rerender(vue("15:00", "cle-2"));
  expect(screen.getByLabelText("Nom")).toHaveValue("");
  rerender(vue("10:00", "cle-3"));
  remplir();
  envoyer();
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(2));
  expect(vi.mocked(enregistrer).mock.calls.map((c) => c[2].get("soumission"))).toEqual(["cle-1", "cle-1"]);
});

it("parti vers un autre créneau avant que l'envoi échoue : la clé de cet envoi reste aussi", async () => {
  let couper!: () => void;
  vi.mocked(enregistrer).mockImplementationOnce(() => new Promise((_, refuser) => { couper = () => refuser(new TypeError("Failed to fetch")); }));
  const vue = (heureVoulue: string, cleSoumission: string) => <Saisie slug="cave" langueCave="fr" donnees={donnees} heureVoulue={heureVoulue} cleSoumission={cleSoumission} />;
  const { rerender } = render(vue("10:00", "cle-1"));
  remplir();
  envoyer();
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(1));
  rerender(vue("15:00", "cle-2"));
  await act(async () => couper());
  rerender(vue("10:00", "cle-3"));
  expect(document.querySelector("[name=soumission]")).toHaveValue("cle-1");
});

it("premier envoi arrivé, autre client saisi : l'écran le dit, montre la première, et l'envoi suivant porte une clé neuve", async () => {
  vi.mocked(enregistrer).mockResolvedValueOnce({ erreur: "Ton premier envoi était arrivé : Jean Rey.", premierEnvoi: "r1" });
  ouvrir();
  remplir();
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Ton premier envoi était arrivé : Jean Rey.");
  expect(screen.getByRole("link", { name: "Voir la première réservation" })).toHaveAttribute("href", "/cave/cave/reservations/r1");
  expect(screen.getByLabelText("Nom")).toHaveValue("Jean Rey");
  envoyer();
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(2));
  const [premiere, seconde] = vi.mocked(enregistrer).mock.calls.map((c) => c[2].get("soumission"));
  expect(premiere).toBe("cle-1");
  // Depuis une demande, la première est aussi celle de la demande : un seul avertissement suffit.
  expect(vi.mocked(enregistrer).mock.calls[1][2].get("dejaInscrite")).toBe("r1");
  expect(seconde).toMatch(/^[0-9a-f-]{36}$/);
});

it("demande déjà inscrite par un collègue : l'écran montre sa réservation, et seul un second toucher en note une deuxième", async () => {
  vi.mocked(enregistrer).mockResolvedValueOnce({ erreur: "Cette demande a déjà sa réservation : Groupe Rey.", dejaInscrite: "r1" });
  ouvrir({ demande: { id: "d1", nom: "Groupe Rey", contact: "", langue: "fr", adultes: 2, enfants: 0 } });
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Cette demande a déjà sa réservation : Groupe Rey.");
  expect(screen.getByRole("link", { name: "Voir la réservation" })).toHaveAttribute("href", "/cave/cave/reservations/r1");
  envoyer();
  await vi.waitFor(() => expect(enregistrer).toHaveBeenCalledTimes(2));
  expect(vi.mocked(enregistrer).mock.calls.map((c) => c[2].get("dejaInscrite"))).toEqual([null, "r1"]);
});

it("erreur du serveur : le problème vient de nous, la saisie reste", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(Object.assign(new Error("An error occurred"), { digest: "123" }));
  ouvrir();
  remplir();
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Un problème est survenu de notre côté. Ta saisie reste ici, réessaie.");
  expect(screen.getByLabelText("Nom")).toHaveValue("Jean Rey");
});

it("enregistré : la redirection passe, jamais un message de coupure", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(enregistrer).mockImplementationOnce(async () => redirect("/cave/cave/reservations/1?fait=creee"));
  ouvrir();
  remplir();
  envoyer();
  expect(await screen.findByText(/NEXT_REDIRECT.*fait=creee/)).toBeVisible();
  expect(screen.queryByText(/réseau a coupé/)).toBeNull();
});

it("en modification : la coupure parle de la modification", async () => {
  vi.mocked(modifier).mockRejectedValueOnce(new TypeError("Load failed"));
  ouvrir({ edition });
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Le réseau a coupé : la modification n'est pas confirmée. Ta saisie reste ici. Réessaie quand le réseau revient.");
});

it("en modification : le premier envoi est peut-être passé, l'écran ne dit pas « Pas enregistré »", async () => {
  vi.mocked(modifier).mockRejectedValueOnce(new TypeError("Load failed")).mockResolvedValueOnce({ erreur: MESSAGES_RESERVATION.perimee });
  ouvrir({ edition });
  envoyer();
  await screen.findByText(/réseau a coupé/);
  envoyer();
  expect(await screen.findByText("Ta modification est peut-être déjà enregistrée.")).toBeVisible();
  expect(screen.queryByText("Pas enregistré")).toBeNull();
  expect(screen.getByRole("link", { name: "Recharger la réservation" })).toBeVisible();
});

it("EnCave mis à jour pendant la saisie : l'écran propose de recharger, la saisie et sa clé sont gardées", async () => {
  vi.mocked(enregistrer).mockRejectedValueOnce(new UnrecognizedActionError("Server Action not found"));
  ouvrir({ membre: "m" });
  remplir();
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("EnCave vient d'être mis à jour. Recharge la page : ta saisie est gardée.");
  const adresse = new URL(screen.getByRole("link", { name: "Recharger la page" }).getAttribute("href")!, "http://x");
  expect(Object.fromEntries(adresse.searchParams)).toMatchObject({ o: "a", d: date, h: "10:00" });
  const brouillon = JSON.parse(sessionStorage.getItem(cleBrouillon("m", adresse.searchParams.get("reprise")!))!);
  expect(brouillon.valeurs).toMatchObject({ nom: "Jean Rey", soumission: "cle-1" });
});

it("visiteur connu avec une autre adresse : l'écran dit où part la confirmation", async () => {
  vi.mocked(chercherVisiteur).mockResolvedValue({ envoi: true, adresseFiche: "marie@example.com", nom: "Marie", langue: "fr", doublons: [] });
  ouvrir();
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 14 jean@example.com" } });
  expect(await screen.findByText("La confirmation part à l'adresse de sa fiche : marie@example.com.")).toBeVisible();
});

it("contact déjà connu sous un autre nom : l'écran le dit avant d'enregistrer, pas quand le nom concorde", async () => {
  vi.mocked(chercherVisiteur).mockResolvedValue({ envoi: false, nom: "Jean Rey", langue: "fr", doublons: [] });
  ouvrir();
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Marie Rey" } });
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "079 000 00 14" } });
  expect(await screen.findByText("Ce contact est déjà celui de Jean Rey")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "Rey" } });
  expect(screen.queryByText("Ce contact est déjà celui de Jean Rey")).toBeNull();
  expect(screen.getByText("Déjà venu : Jean Rey.")).toBeVisible();
});

it("un e-mail incomplet n'annonce aucune confirmation", async () => {
  vi.mocked(chercherVisiteur).mockResolvedValue({ envoi: true, nom: "", langue: "fr", doublons: [] });
  ouvrir();
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "luc@example.com" } });
  expect(await screen.findByText("Le visiteur reçoit une confirmation par e-mail.")).toBeVisible();
  fireEvent.change(screen.getByLabelText("Téléphone, e-mail ou les deux"), { target: { value: "jean.rey@gmial" } });
  await vi.waitFor(() => expect(chercherVisiteur).toHaveBeenCalledTimes(2));
  expect(screen.queryByText("Le visiteur reçoit une confirmation par e-mail.")).toBeNull();
});
