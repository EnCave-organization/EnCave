import { afterEach, describe, expect, it, vi } from "vitest";
import { reduire } from "./reduire-photo";

/**
 * Retour de Sam (4.12.2026) et audit n° 11 : une photo d'iPhone de 48 Mpx décodée en entier fait fermer Safari.
 * La photo, comme le logo, est décodée directement à la taille réduite.
 */
function navigateurFactice(largeur: number, hauteur: number) {
  const decodages: (ImageBitmapOptions | undefined)[] = [];
  const types: string[] = [];
  vi.stubGlobal("createImageBitmap", async (_f: Blob, o?: ImageBitmapOptions) => (decodages.push(o), { close: () => {} }));
  vi.stubGlobal(
    "Image",
    class {
      naturalWidth = largeur;
      naturalHeight = hauteur;
      onload: (() => void) | null = null;
      set src(_v: string) {
        setTimeout(() => this.onload?.());
      }
    },
  );
  URL.createObjectURL = () => "blob:x";
  URL.revokeObjectURL = () => {};
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({ drawImage: () => {} } as unknown as CanvasRenderingContext2D);
  vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation((ok, type) => (types.push(type ?? ""), ok(new Blob(["x"], { type }))));
  return { decodages, types };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("réduire une image avant l'envoi", () => {
  const photo = new File(["x"], "IMG.HEIC", { type: "image/jpeg" });

  it("une photo de 8000 × 6000 est décodée directement en petit, en JPEG", async () => {
    const n = navigateurFactice(8000, 6000);
    await reduire(photo);
    expect(n.decodages[0]?.resizeWidth).toBe(1600);
    expect(n.types).toEqual(["image/jpeg"]);
  });

  it("le logo : 400 px au plus, en PNG, décodé en petit lui aussi", async () => {
    const n = navigateurFactice(8000, 6000);
    await reduire(photo, { cote: 400, type: "image/png" });
    expect(n.decodages[0]).toMatchObject({ resizeWidth: 400, resizeHeight: 300 });
    expect(n.types).toEqual(["image/png"]);
  });
});
