import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import type { Cave } from "@/db/offres";
import { enregistrerPasCave } from "../actions";
import { PasCave } from "./pas-cave";

// Semaine jouée (V2, S15) : personne ne demandait le numéro à la cave. La vraie action, sans base.
const m = vi.hoisted(() => ({ enregistrerPas1: vi.fn(), redirect: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "c" }) }));
vi.mock("@/db/premiers-pas", () => ({ enregistrerPas1: m.enregistrerPas1, noterLienCopie: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", async (importer) => ({ ...await importer<object>(), redirect: m.redirect, useRouter: () => ({}) }));
vi.mock("@/app/cave/[slug]/reglages/site/logo", () => ({ Logo: () => null }));

const cave = { id: "c", slug: "cave", langues: ["fr"], joursOuverture: null, adresse: "Fully", logoUrl: null, telephone: null } as unknown as Cave;
const tel = () => screen.getByLabelText(/Téléphone/);
const continuer = () => fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
beforeEach(() => vi.clearAllMocks());

it("le téléphone est demandé, facultatif, avec sa raison ; un numéro déjà réglé est repris", () => {
  render(<PasCave cave={{ ...cave, telephone: "027 555 01 20" }} />);
  expect(tel()).toHaveValue("027 555 01 20");
  expect(tel()).not.toBeRequired();
  expect(screen.getByText("Numéro public, pour un client en retard ou perdu.")).toBeVisible();
});

it("un numéro faux : le champ le dit, et le reste de la saisie est gardé", async () => {
  render(<PasCave cave={cave} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Allemand" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Mercredi" }));
  fireEvent.change(screen.getByLabelText(/Adresse de la cave/), { target: { value: "Rue du Caveau 3" } });
  fireEvent.change(tel(), { target: { value: "027 55" } });
  continuer();
  expect(await screen.findByRole("alert")).toHaveTextContent(/numéro.*complet/);
  expect(m.enregistrerPas1).not.toHaveBeenCalled();
  expect(tel()).toHaveValue("027 55");
  expect(tel()).toBeInvalid();
  expect(screen.getByLabelText(/Adresse de la cave/)).toHaveValue("Rue du Caveau 3");
  for (const nom of ["Français", "Allemand", "Mercredi"]) expect(screen.getByRole("checkbox", { name: nom })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Anglais" })).not.toBeChecked();
});

it("un deuxième refus se voit autant que le premier, même si la frappe a retiré l'erreur du champ", async () => {
  render(<PasCave cave={cave} />);
  for (const numero of ["027 55", "027 66"]) {
    fireEvent.change(tel(), { target: { value: numero } });
    // Ce que fait la validation douce pendant la frappe (`validation-douce.tsx`).
    tel().removeAttribute("aria-invalid");
    tel().closest(".ec-field")!.classList.remove("is-error");
    continuer();
    await waitFor(() => expect(tel()).toBeInvalid());
    expect(tel()).toHaveValue(numero);
    expect(tel().closest(".ec-field")).toHaveClass("is-error");
  }
});

it("un numéro juste est écrit avec le reste, puis le pas suivant s'ouvre", async () => {
  m.redirect.mockImplementationOnce((page: string) => { throw new Error(page); });
  const fd = new FormData();
  for (const [cle, valeur] of [["langues", "fr"], ["adresse", ""], ["telephone", " 027 555 01 20 "]]) fd.append(cle, valeur);
  await expect(enregistrerPasCave("cave", {}, fd)).rejects.toThrow("/premiers-pas/cave/offre");
  expect(m.enregistrerPas1).toHaveBeenCalledWith("c", expect.objectContaining({ langues: ["fr"], telephone: "027 555 01 20" }));
});

it("le réseau coupe : la saisie reste, avec la phrase qui le dit", async () => {
  m.enregistrerPas1.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  render(<PasCave cave={cave} />);
  fireEvent.click(screen.getByRole("checkbox", { name: "Allemand" }));
  fireEvent.change(screen.getByLabelText(/Adresse de la cave/), { target: { value: "Rue du Caveau 3" } });
  continuer();
  expect(await screen.findByText(/Le réseau a coupé : ce n'est pas confirmé/)).toBeInTheDocument();
  expect(screen.getByLabelText(/Adresse de la cave/)).toHaveValue("Rue du Caveau 3");
  expect(screen.getByRole("checkbox", { name: "Allemand" })).toBeChecked();
});
