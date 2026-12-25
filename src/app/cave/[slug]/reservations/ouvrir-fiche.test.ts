// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import type { Session } from "@/db/connexion";

/** E4.7 — L'action qui retire « Nouvelle », avec le vrai contrôle d'accès : l'écran avale ses erreurs, seul ce test les montre. */
let session: Session | null = null;
const marquerVue = vi.fn(async () => true);
const revalidatePath = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (session ? { value: "jeton" } : undefined) }) }));
vi.mock("next/server", () => ({ connection: async () => {}, after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("@/db/client", () => ({ definirAuteur: () => {} }));
vi.mock("@/db/connexion", () => ({ sessionDuJeton: async () => session, identiteDeSession: async () => session && { email: session.email, codeParEmail: false } }));
vi.mock("@/db/reservations", async (importer) => ({ ...(await importer<object>()), marquerVue }));

const { ouvrirFiche } = await import("./actions");

beforeEach(() => {
  vi.clearAllMocks();
  session = { email: "lea@a.example", acces: [{ caveId: "id-a", slug: "cave-a", caveNom: "A", membreId: "m", nom: "Léa", role: "accueil", cave: { id: "id-a", slug: "cave-a" } }] } as unknown as Session;
});

it("l'accueil compte : la fiche est marquée et les listes se rafraîchissent", async () => {
  await ouvrirFiche("cave-a", "r1");
  expect(marquerVue).toHaveBeenCalledWith("id-a", "r1");
  expect(revalidatePath).toHaveBeenCalled();
});

it("déjà ouverte par un collègue : rien à rafraîchir", async () => {
  marquerVue.mockResolvedValueOnce(false);
  await ouvrirFiche("cave-a", "r1");
  expect(revalidatePath).not.toHaveBeenCalled();
});

it("une autre cave, ou personne de connecté : rien d'écrit", async () => {
  await expect(ouvrirFiche("cave-b", "r1")).rejects.toThrow(/reconnecte-toi/);
  session = null;
  await expect(ouvrirFiche("cave-a", "r1")).rejects.toMatchObject({ digest: expect.stringContaining("/connexion") });
  expect(marquerVue).not.toHaveBeenCalled();
});
