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
