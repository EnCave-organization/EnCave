// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Session } from "@/db/connexion";
import { SESSION_FINIE } from "@/domaine/connexion/choix";

/** Audit n° 16 — le contrôle des actions lui-même : une autre cave ou un rôle trop faible n'exécute rien. */
let session: Session | null = null;
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => (session ? { value: "jeton" } : undefined) }) }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/db/client", () => ({ definirAuteur: () => {} }));
vi.mock("@/db/connexion", () => ({ sessionDuJeton: async () => session, identiteDeSession: async () => session && { email: session.email, codeParEmail: false } }));

const { exigerAccesAction } = await import("./acces");

const acces = (slug: string, role: "proprietaire" | "bureau" | "accueil") =>
  ({ caveId: `id-${slug}`, slug, caveNom: slug, demonstration: false, membreId: "m", nom: "Léa", role, cave: { id: `id-${slug}`, slug } }) as unknown as Session["acces"][number];

beforeEach(() => {
  session = null;
});

describe("exigerAccesAction", () => {
  it("sans connexion : retour à la connexion avec la cave de départ", async () => {
    await expect(exigerAccesAction("cave-a", "offres")).rejects.toMatchObject({
      digest: expect.stringContaining("/connexion?suite=%2Fcave%2Fcave-a"),
    });
  });
  it("une personne de la cave A ne peut pas agir sur la cave B en changeant l'adresse", async () => {
    session = { email: "lea@a.ch", acces: [acces("cave-a", "proprietaire")] };
    await expect(exigerAccesAction("cave-b", "offres")).rejects.toThrow(/reconnecte-toi/);
    expect((await exigerAccesAction("cave-a", "offres")).id).toBe("id-cave-a");
  });
  it("l'accueil ne touche ni aux offres ni à l'équipe ; le propriétaire, si", async () => {
    session = { email: "lea@a.ch", acces: [acces("cave-a", "accueil")] };
    await expect(exigerAccesAction("cave-a", "offres")).rejects.toThrow(/rôle/);
    await expect(exigerAccesAction("cave-a", "equipe")).rejects.toThrow(/rôle/);
    session = { email: "claire@a.ch", acces: [acces("cave-a", "proprietaire")] };
    expect((await exigerAccesAction("cave-a", "equipe")).acces.role).toBe("proprietaire");
  });
});

it("pendant une saisie : pas de départ vers la connexion, l'écran reconnaît la session finie", async () => {
  await expect(exigerAccesAction("cave-a", "demandes", null)).rejects.toMatchObject({ digest: SESSION_FINIE });
});

it("revient au formulaire de réservation après le code", async () => {
  const suite = "/cave/cave-a/reservations/1/modifier";
  await expect(exigerAccesAction("cave-a", "gerer_reservations", suite)).rejects.toMatchObject({
    digest: expect.stringContaining("/connexion?suite=" + encodeURIComponent(suite)),
  });
});
