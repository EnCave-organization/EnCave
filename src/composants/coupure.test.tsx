import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { redirect } from "next/navigation";
import { Component, type ReactNode } from "react";
import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { expect, it, vi } from "vitest";
import { FormulaireGarde } from "./coupure";

/** Ce que Next.js pose autour de l'écran : la redirection y arrive comme une erreur. */
class Autour extends Component<{ children: ReactNode }, { digest?: string }> {
  state: { digest?: string } = {};
  static getDerivedStateFromError = (e: { digest?: string }) => ({ digest: e.digest });
  render() {
    return this.state.digest ? <p>{this.state.digest}</p> : this.props.children;
  }
}
const ouvrir = (action: (fd: FormData) => Promise<void>, geste = false) => {
  render(<Autour><FormulaireGarde action={action} geste={geste} aria-label="F"><input name="motif" aria-label="Motif" /></FormulaireGarde></Autour>);
  fireEvent.change(screen.getByLabelText("Motif"), { target: { value: "Vendanges" } });
};
const envoyer = () => fireEvent.submit(screen.getByRole("form"));

it("sans réponse : la saisie reste, le bandeau ne dit pas « pas enregistré », et le second essai renvoie le même texte", async () => {
  const action = vi.fn<(fd: FormData) => Promise<void>>().mockRejectedValueOnce(new TypeError("Failed to fetch")).mockResolvedValue();
  ouvrir(action);
  envoyer();
  const bandeau = await screen.findByRole("alert");
  expect(bandeau).toHaveTextContent("Le réseau a coupé : ce n'est pas confirmé. Ce que tu as écrit reste ici. Réessaie quand le réseau revient : rien ne sera enregistré deux fois.");
  expect(screen.getByLabelText("Motif")).toHaveValue("Vendanges");
  envoyer();
  await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  expect(action.mock.calls.map(([fd]) => fd.get("motif"))).toEqual(["Vendanges", "Vendanges"]);
  // Confirmé : le formulaire se vide, comme avant.
  await waitFor(() => expect(screen.getByLabelText("Motif")).toHaveValue(""));
});

it("erreur du serveur : le problème vient de nous", async () => {
  ouvrir(async () => { throw Object.assign(new Error("x"), { digest: "123" }); });
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Un problème est survenu de notre côté. Ce que tu as écrit reste ici.");
  expect(screen.getByLabelText("Motif")).toHaveValue("Vendanges");
});

it("EnCave mis à jour : réessayer ne sert à rien, l'écran propose de recharger", async () => {
  ouvrir(async () => { throw new UnrecognizedActionError("x"); });
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("EnCave vient d'être mis à jour. Note ce que tu as écrit");
  expect(screen.getByRole("button", { name: "Recharger la page" })).toBeVisible();
});

it("un simple bouton : on regarde où il en est avant de le refaire", async () => {
  ouvrir(async () => { throw new TypeError("Load failed"); }, true);
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Recharge la page pour voir si c'est passé.");
  expect(screen.getByRole("alert")).not.toHaveTextContent("Réessaie");
});

it("enregistré : la redirection passe, jamais un message de coupure", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  ouvrir(async () => redirect("/cave/x?fait=fermeture"));
  envoyer();
  expect(await screen.findByText(/NEXT_REDIRECT.*fait=fermeture/)).toBeVisible();
});
