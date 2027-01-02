import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { SESSION_FINIE } from "@/domaine/connexion/choix";
import { sansReservationDuJour } from "./actions";
import { Passage } from "./passage";

// E7.6 : le réseau coupe ou la connexion expire pendant qu'on ajoute un groupe, la saisie reste et le groupe n'est compté qu'une fois.
vi.mock("./actions", () => ({ sansReservationDuJour: vi.fn(async () => undefined) }));
beforeEach(() => vi.clearAllMocks());

const ouvrir = () => render(<Passage slug="cave" offreId="a" heure="10:00" places={null} cleSoumission="cle-1" />);
const remplir = () => {
  fireEvent.change(screen.getByLabelText("Combien de personnes"), { target: { value: "5" } });
  fireEvent.change(screen.getByLabelText("Nom (facultatif)"), { target: { value: "Couple de Berne" } });
  fireEvent.click(screen.getByLabelText("Allemand"));
};
const envoyer = () => fireEvent.click(screen.getByRole("button", { name: "Ajouter et cocher l'arrivée" }));
const saisie = () => [screen.getByLabelText("Combien de personnes"), screen.getByLabelText("Nom (facultatif)")].map((c) => (c as HTMLInputElement).value);
const cles = () => vi.mocked(sansReservationDuJour).mock.calls.map((c) => c[3].get("soumission"));

it.each([
  ["réseau coupé", new TypeError("Failed to fetch"), "Le réseau a coupé : ce n'est pas confirmé."],
  ["connexion expirée", Object.assign(new Error("x"), { digest: SESSION_FINIE }), "Ta connexion a expiré : cet envoi n'est pas passé."],
])("%s : la saisie reste, le second essai porte la même clé", async (_, erreur, titre) => {
  vi.mocked(sansReservationDuJour).mockRejectedValueOnce(erreur);
  ouvrir();
  remplir();
  envoyer();
  expect(await screen.findByText(titre)).toBeVisible();
  expect(saisie()).toEqual(["5", "Couple de Berne"]);
  expect(screen.getByLabelText("Allemand")).toBeChecked();
  envoyer();
  await vi.waitFor(() => expect(cles()).toEqual(["cle-1", "cle-1"]));
});

it("premier envoi arrivé avec un autre groupe : l'écran le montre, garde la saisie, et l'envoi suivant porte une clé neuve", async () => {
  vi.mocked(sansReservationDuJour).mockResolvedValueOnce({ message: "Ton premier envoi était arrivé : Visiteurs de passage.", reservationId: "r1" });
  ouvrir();
  remplir();
  envoyer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Ton premier envoi était arrivé");
  expect(screen.getByRole("link", { name: "Voir le premier groupe" })).toHaveAttribute("href", "/cave/cave/reservations/r1");
  expect(saisie()).toEqual(["5", "Couple de Berne"]);
  envoyer();
  await vi.waitFor(() => expect(cles()).toHaveLength(2));
  expect(cles()[0]).toBe("cle-1");
  expect(cles()[1]).toMatch(/^[0-9a-f-]{36}$/);
});
