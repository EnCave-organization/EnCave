// @vitest-environment node
import { expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { classerDemande, DemandeRefusee, recevoirDemande, rouvrirDemande } from "@/db/demandes";
import { classerSansRepondre, collerMessage, rouvrir } from "./actions";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "c", acces: { nom: "Claire" } }) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ analyseurOpenRouter: vi.fn(), traducteurReponseOpenRouter: vi.fn() }));
vi.mock("@/db/demandes", () => ({ DemandeRefusee: class extends Error {}, classerDemande: vi.fn(), rouvrirDemande: vi.fn(), recevoirDemande: vi.fn(async () => ({ ignoree: false, id: "d", etat: "brouillon", envoiAuto: false })) }));
vi.mock("@/db/reservations", () => ({ SaisieReservationRefusee: class extends Error {} }));

it("D-152 — un message collé par la cave est compté comme collé : son heure est celle du collage", async () => {
  const fd = new FormData();
  for (const [cle, valeur] of Object.entries({ canal: "email", nom: "Anna", contact: "a@b.ch", texte: "Bonjour" })) fd.set(cle, valeur);
  await collerMessage("trois-murets", fd);
  expect(recevoirDemande).toHaveBeenCalledWith(expect.anything(), expect.anything(), expect.objectContaining({ source: "collee" }));
});

it("classer refusé sous une réponse en cours : le texte tapé revient à l'écran, avec la raison", async () => {
  const fd = new FormData();
  fd.set("reponse", "Oui, un parking.");
  fd.set("version", "v1");
  vi.mocked(classerDemande).mockRejectedValueOnce(new DemandeRefusee("Cette demande a changé entre-temps."));
  expect(await classerSansRepondre("c", "d", fd)).toEqual({ reponse: "Oui, un parking.", refus: "changee" });
  expect(classerDemande).toHaveBeenCalledWith("c", "d", undefined, "v1");
});

it("rouvrir une demande déjà rouverte par un collègue : l'écran ne dit pas qu'elle est traitée", async () => {
  vi.mocked(rouvrirDemande).mockRejectedValueOnce(new DemandeRefusee("Cette demande est déjà ouverte."));
  // La vraie redirection interrompt l'action.
  vi.mocked(redirect).mockImplementationOnce(() => { throw new Error("redirection"); });
  await expect(rouvrir("c", "d")).rejects.toThrow("redirection");
  expect(redirect).toHaveBeenCalledWith("/cave/c/demandes/d?erreur=ouverte");
});
