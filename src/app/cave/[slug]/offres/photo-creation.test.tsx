import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REGLES_PHOTOS } from "@/domaine/offres/photos";
import { PhotoCreation } from "./photo-creation";

// Le navigateur de test ne sait ni lire ni réduire une image : on rend le fichier tel quel.
vi.mock("./reduire-photo", () => ({ reduire: async (f: File) => f }));

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => "blob:apercu");
  URL.revokeObjectURL = vi.fn();
});
afterEach(cleanup);

const jpeg = (octets = 1000) => new File([new Uint8Array(octets)], "cave.jpg", { type: "image/jpeg" });
const choisir = (f: File) => fireEvent.change(screen.getByLabelText("Choisir une photo"), { target: { files: [f] } });

describe("3.6 : la photo se choisit pendant la création de l'offre", () => {
  it("choisir une photo la montre et la rend au formulaire ; la retirer la retire", async () => {
    const surChoix = vi.fn();
    render(<PhotoCreation surChoix={surChoix} />);
    await act(async () => choisir(jpeg()));
    await waitFor(() => expect(surChoix).toHaveBeenLastCalledWith(expect.objectContaining({ blob: expect.any(Blob), nom: "cave.jpg" })));
    expect(screen.getByAltText("Photo choisie")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retirer la photo" }));
    expect(surChoix).toHaveBeenLastCalledWith(null);
    expect(screen.queryByAltText("Photo choisie")).toBeNull();
  });

  it("un format refusé ou une photo trop lourde donne la raison des règles de photos, sans rien garder", async () => {
    const surChoix = vi.fn();
    render(<PhotoCreation surChoix={surChoix} />);
    await act(async () => choisir(new File(["x"], "doc.pdf", { type: "application/pdf" })));
    expect(screen.getByRole("alert").textContent).toContain("format");
    await act(async () => choisir(jpeg(REGLES_PHOTOS.poidsMaxOctets + 1)));
    expect(screen.getByRole("alert").textContent).toContain("trop lourde");
    expect(surChoix).not.toHaveBeenCalledWith(expect.objectContaining({ blob: expect.anything() }));
  });

  it("dit que les autres photos s'ajoutent ensuite sur la fiche", () => {
    render(<PhotoCreation surChoix={() => {}} />);
    expect(screen.getByText(/autres photos/i)).toBeTruthy();
  });
});
