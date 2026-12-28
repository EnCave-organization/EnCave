import { fireEvent, render, screen } from "@testing-library/react";
import { redirect } from "next/navigation";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { Component, type ReactNode } from "react";
import { expect, it, vi } from "vitest";
import { ReponseProposee, SaisieReponse } from "./saisie-reponse";

/** Ce que Next.js pose autour de l'écran : la redirection y arrive comme une erreur. */
class Autour extends Component<{ children: ReactNode }, { digest?: string }> {
  state: { digest?: string } = {};
  static getDerivedStateFromError = (e: { digest?: string }) => ({ digest: e.digest });
  render() {
    return this.state.digest ? <p>{this.state.digest}</p> : this.props.children;
  }
}

const demande = "/cave/c/demandes/1";
const ecrire = (action: Parameters<typeof SaisieReponse>[0]["ecrire"]) => {
  render(<Autour><SaisieReponse ecrire={action} classer={vi.fn()} version="v1" texte="" traduireEn={null} demande={demande} /></Autour>);
  fireEvent.change(screen.getByLabelText("Ta réponse"), { target: { value: "Oui, un parking." } });
  fireEvent.click(screen.getByRole("button", { name: "Envoyer la réponse" }));
};

it("le réseau coupe : le texte reste, l'écran ne dit pas que rien n'est parti, et le second essai porte la même version", async () => {
  const action = vi.fn().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue(null);
  ecrire(action);
  const alerte = await screen.findByRole("alert");
  expect(alerte).toHaveTextContent("Le réseau a coupé");
  expect(alerte).not.toHaveTextContent("Rien n'est parti");
  expect(screen.getByLabelText("Ta réponse")).toHaveValue("Oui, un parking.");
  fireEvent.click(screen.getByRole("button", { name: "Envoyer la réponse" }));
  await vi.waitFor(() => expect(action).toHaveBeenCalledTimes(2));
  expect(action.mock.calls.map((c) => [c[1].get("version"), c[1].get("reponse")])).toEqual([["v1", "Oui, un parking."], ["v1", "Oui, un parking."]]);
});

it("un collègue est passé avant : le texte reste, à copier, et la demande se rouvre à jour", async () => {
  ecrire(async (_, fd) => ({ reponse: String(fd.get("reponse")), refus: "changee" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Cette demande a changé entre-temps");
  expect(screen.getByLabelText("Ta réponse")).toHaveValue("Oui, un parking.");
  expect(screen.getByRole("button", { name: "Copier mon texte" })).toBeVisible();
  expect(screen.getByRole("link", { name: "Rouvrir la demande" })).toHaveAttribute("href", demande);
});

it("le texte corrigé après le refus : c'est lui qui se copie", async () => {
  const writeText = vi.fn(async () => {});
  vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
  ecrire(async (_, fd) => ({ reponse: String(fd.get("reponse")), refus: "changee" }));
  await screen.findByRole("alert");
  fireEvent.change(screen.getByLabelText("Ta réponse"), { target: { value: "Oui, deux parkings." } });
  fireEvent.click(screen.getByRole("button", { name: "Copier mon texte" }));
  await vi.waitFor(() => expect(writeText).toHaveBeenCalledWith("Oui, deux parkings."));
  vi.unstubAllGlobals();
});

it("« Classer sans répondre » sans réseau : le texte reste, et rien n'est envoyé au visiteur", async () => {
  const action = vi.fn();
  const classer = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
  render(<SaisieReponse ecrire={action} classer={classer} version="v1" texte="" traduireEn={null} demande={demande} />);
  fireEvent.change(screen.getByLabelText("Ta réponse"), { target: { value: "Oui, un parking." } });
  fireEvent.click(screen.getByRole("button", { name: "Classer sans répondre" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("le classement n'est pas confirmé");
  expect(screen.getByLabelText("Ta réponse")).toHaveValue("Oui, un parking.");
  expect(classer.mock.calls[0][0].get("version")).toBe("v1");
  expect(action).not.toHaveBeenCalled();
});

it("« Classer sans répondre » quand un collègue est passé avant : le texte reste, à copier", async () => {
  render(<SaisieReponse ecrire={vi.fn()} classer={async (fd) => ({ reponse: String(fd.get("reponse")), refus: "changee" })} version="v1" texte="" traduireEn={null} demande={demande} />);
  fireEvent.change(screen.getByLabelText("Ta réponse"), { target: { value: "Oui, un parking." } });
  fireEvent.click(screen.getByRole("button", { name: "Classer sans répondre" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Cette demande a changé entre-temps");
  expect(screen.getByLabelText("Ta réponse")).toHaveValue("Oui, un parking.");
  expect(screen.getByRole("button", { name: "Copier mon texte" })).toBeVisible();
});

it("EnCave mis à jour pendant la saisie : l'écran le dit au lieu de proposer un essai inutile", async () => {
  ecrire(async () => { throw new UnrecognizedActionError("absente"); });
  expect(await screen.findByRole("alert")).toHaveTextContent("EnCave vient d'être mis à jour");
  expect(screen.getByLabelText("Ta réponse")).toHaveValue("Oui, un parking.");
});

it("la réponse partie : la redirection passe, sans fausse alerte", async () => {
  ecrire(async () => redirect("/cave/c/demandes?fait=envoyee"));
  expect(await screen.findByText(/NEXT_REDIRECT/)).toBeVisible();
});

it("le brouillon corrigé reste aussi quand le réseau coupe", async () => {
  render(<ReponseProposee envoyer={vi.fn().mockRejectedValue(new TypeError("Failed to fetch"))} version="v1" texte="Ja." figee={false} demande={demande}><button type="submit">Envoyer</button></ReponseProposee>);
  fireEvent.change(screen.getByLabelText("Réponse au visiteur"), { target: { value: "Ja, gerne." } });
  fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Le réseau a coupé");
  expect(screen.getByLabelText("Réponse au visiteur")).toHaveValue("Ja, gerne.");
});

const allemande = (corriger: Parameters<typeof SaisieReponse>[0]["ecrire"], envoyer = vi.fn(async () => null)) => {
  render(<Autour><ReponseProposee envoyer={envoyer} version="v1" texte="Ja, um 10 Uhr." figee={false} demande={demande} traduction={{ langue: "allemand", francais: "Oui, à 10 h.", corriger }}>{null}</ReponseProposee></Autour>);
  return envoyer;
};

it("corriger le français : l'assistant retraduit, et l'ancienne traduction ne part pas", async () => {
  const corriger = vi.fn<Parameters<typeof SaisieReponse>[0]["ecrire"]>(async () => null);
  const envoyer = allemande(corriger);
  fireEvent.change(screen.getByLabelText("En français"), { target: { value: "Oui, à 11 h." } });
  expect(screen.getByLabelText("Réponse au visiteur")).toHaveAttribute("readonly");
  expect(screen.queryByRole("button", { name: "Envoyer la réponse" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Traduire et relire" }));
  await vi.waitFor(() => expect(corriger).toHaveBeenCalledTimes(1));
  expect([corriger.mock.calls[0][1].get("francais"), corriger.mock.calls[0][1].get("version")]).toEqual(["Oui, à 11 h.", "v1"]);
  expect(envoyer).not.toHaveBeenCalled();
});

it("français inchangé, ou remis comme avant : la réponse part telle qu'elle est lue", async () => {
  const corriger = vi.fn();
  const envoyer = allemande(corriger);
  fireEvent.change(screen.getByLabelText("En français"), { target: { value: "Non." } });
  fireEvent.change(screen.getByLabelText("En français"), { target: { value: "Oui, à 10 h." } });
  fireEvent.click(screen.getByRole("button", { name: "Envoyer la réponse" }));
  await vi.waitFor(() => expect(envoyer).toHaveBeenCalledTimes(1));
  expect(corriger).not.toHaveBeenCalled();
});

it("l'IA ne traduit pas : le français corrigé et l'ancienne traduction restent chacun à leur place", async () => {
  allemande(async (_, fd) => ({ reponse: String(fd.get("reponse")), refus: "traduction" }));
  fireEvent.change(screen.getByLabelText("En français"), { target: { value: "Oui, à 11 h." } });
  fireEvent.click(screen.getByRole("button", { name: "Traduire et relire" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("L'IA n'a pas pu traduire");
  expect(screen.getByLabelText("En français")).toHaveValue("Oui, à 11 h.");
  expect(screen.getByLabelText("Réponse au visiteur")).toHaveValue("Ja, um 10 Uhr.");
});
