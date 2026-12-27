// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@/db/connexion";
import { lireExportOffres, lireExportReservations, lireExportVisiteurs } from "@/db/export-donnees";

let session: Session | null = null;
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (session ? { value: "jeton" } : undefined) }) }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/db/client", () => ({ definirAuteur: () => {} }));
vi.mock("@/db/connexion", () => ({ sessionDuJeton: async () => session, identiteDeSession: async () => null }));
// La lecture écrit aussi la ligne de journal : ne pas l'appeler, c'est ne rien noter.
vi.mock("@/db/export-donnees", () => ({ lireExportOffres: vi.fn(async () => []), lireExportReservations: vi.fn(async () => []), lireExportVisiteurs: vi.fn(async () => []) }));

const { GET } = await import("./route");

const connecter = (role: "proprietaire" | "bureau" | "accueil", slug = "cave-a") => {
  session = { email: "claire@a.example", acces: [{ caveId: `id-${slug}`, slug, nom: "Claire", role, cave: { id: `id-${slug}`, slug } }] } as unknown as Session;
};
const telecharger = (fichier: string) =>
  GET(new Request(`https://encave.test/cave/cave-a/compte/export?fichier=${fichier}`), { params: Promise.resolve({ slug: "cave-a" }) });
const rienLu = () => {
  expect(lireExportOffres).not.toHaveBeenCalled();
  expect(lireExportReservations).not.toHaveBeenCalled();
  expect(lireExportVisiteurs).not.toHaveBeenCalled();
};

beforeEach(() => {
  session = null;
  vi.clearAllMocks();
});

describe("télécharger les données de la cave", () => {
  it.each([
    ["offres", lireExportOffres, "Offre;"],
    ["reservations", lireExportReservations, "N°;"],
    ["visiteurs", lireExportVisiteurs, "Nom;"],
  ])("le propriétaire reçoit %s, daté, avec BOM et jamais en cache", async (fichier, lire, debut) => {
    connecter("proprietaire");
    const r = await telecharger(fichier);
    expect(r.status).toBe(200);
    expect(lire).toHaveBeenCalledExactlyOnceWith("id-cave-a");
    const octets = new Uint8Array(await r.arrayBuffer());
    expect([...octets.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    expect(new TextDecoder().decode(octets).startsWith(debut)).toBe(true);
    expect(r.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(r.headers.get("content-disposition")).toMatch(new RegExp(`^attachment; filename="encave-cave-a-${fichier}-\\d{4}-\\d{2}-\\d{2}\\.csv"$`));
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it.each(["bureau", "accueil"] as const)("le rôle %s est refusé", async (role) => {
    connecter(role);
    expect((await telecharger("visiteurs")).status).toBe(403);
    rienLu();
  });

  it("le propriétaire d'une autre cave est refusé, une personne sans connexion aussi", async () => {
    connecter("proprietaire", "cave-b");
    expect((await telecharger("reservations")).status).toBe(403);
    session = null;
    expect((await telecharger("reservations")).status).toBe(403);
    rienLu();
  });

  it("un fichier inconnu est refusé, rien n'est lu ni noté", async () => {
    connecter("proprietaire");
    for (const f of ["", "membres", "constructor"]) expect((await telecharger(f)).status).toBe(400);
    rienLu();
  });
});
