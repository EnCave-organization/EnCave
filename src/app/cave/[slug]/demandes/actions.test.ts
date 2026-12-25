// @vitest-environment node
import { expect, it, vi } from "vitest";
import { recevoirDemande } from "@/db/demandes";
import { collerMessage } from "./actions";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "c", acces: { nom: "Claire" } }) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ analyseurOpenRouter: vi.fn(), traducteurReponseOpenRouter: vi.fn() }));
vi.mock("@/db/demandes", () => ({ DemandeRefusee: class extends Error {}, recevoirDemande: vi.fn(async () => ({ ignoree: false, id: "d", etat: "brouillon", envoiAuto: false })) }));
vi.mock("@/db/reservations", () => ({ SaisieReservationRefusee: class extends Error {} }));

it("D-152 — un message collé par la cave est compté comme collé : son heure est celle du collage", async () => {
  const fd = new FormData();
  for (const [cle, valeur] of Object.entries({ canal: "email", nom: "Anna", contact: "a@b.ch", texte: "Bonjour" })) fd.set(cle, valeur);
  await collerMessage("trois-murets", fd);
  expect(recevoirDemande).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.objectContaining({ source: "collee" }));
});
