// @vitest-environment node
import { expect, it, vi } from "vitest";
import { redirect } from "next/navigation";
import { AnalyseImpossible } from "@/domaine/demandes/analyse";
import { TraductionReponseImpossible } from "@/domaine/demandes/traduction";
import { classerDemande, DemandeRefusee, lireDemande, preparerReponse, recevoirDemande, rouvrirDemande } from "@/db/demandes";
import { classerSansRepondre, collerMessage, corrigerEnFrancais, ecrireReponse, rouvrir } from "./actions";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "c", acces: { nom: "Claire" } }) }));
vi.mock("@/app/envois", () => ({ envoyerBientot: vi.fn() }));
vi.mock("@/connecteurs/openrouter/assistant", () => ({ analyseurOpenRouter: vi.fn(), traducteurReponseOpenRouter: vi.fn() }));
vi.mock("@/db/demandes", () => ({ DemandeRefusee: class extends Error {}, classerDemande: vi.fn(), lireDemande: vi.fn(async () => ({ langue: "de" })), preparerReponse: vi.fn(), rouvrirDemande: vi.fn(), recevoirDemande: vi.fn(async () => ({ ignoree: false, id: "d", etat: "brouillon", envoiAuto: false })) }));
vi.mock("@/db/reservations", () => ({ SaisieReservationRefusee: class extends Error {} }));
vi.mock("@/db/limites", () => ({
  sousLimiteIA: (_cave: string, appel: (...a: unknown[]) => unknown, Erreur: new (m: string) => Error) => async (...a: unknown[]) => {
    if (limite.atteinte) throw new Erreur("Limite atteinte.");
    return appel(...a);
  },
}));
const limite = vi.hoisted(() => ({ atteinte: false }));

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

it("D-205 — limite de l'heure atteinte : le message collé et les réponses à traduire n'appellent pas l'IA", async () => {
  limite.atteinte = true;
  await collerMessage("c", Object.entries({ canal: "email", contact: "a@example.com", texte: "Bonjour" }).reduce((fd, [k, v]) => (fd.set(k, v), fd), new FormData()));
  const analyse = vi.mocked(recevoirDemande).mock.lastCall![2].analyseur({} as never, {} as never);
  await expect(analyse).rejects.toThrow("Limite atteinte.");
  await expect(analyse).rejects.toBeInstanceOf(AnalyseImpossible);
  for (const action of [ecrireReponse, corrigerEnFrancais]) {
    vi.mocked(preparerReponse).mockClear();
    await action("c", "d", null, new FormData());
    const traduction = vi.mocked(preparerReponse).mock.lastCall![3]("Bonjour", "de");
    await expect(traduction).rejects.toThrow("Limite atteinte.");
    await expect(traduction).rejects.toBeInstanceOf(TraductionReponseImpossible);
  }
  expect(vi.mocked(lireDemande)).toHaveBeenCalled();
  limite.atteinte = false;
});
