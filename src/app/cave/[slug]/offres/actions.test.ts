// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { dicterOffre, enregistrerOffre, OffreIncomplete, OffrePerimee, proposerTraduction } from "@/db/offres";
import { TraductionImpossible } from "@/domaine/offres/traduction";
import { dicter, enregistrerFiche } from "./actions";
import { INTENTION_TRADUIRE } from "./intentions";

// Pilote : la cave tape un titre allemand sur une offre publiée, puis touche « Proposer le texte ».
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: (adresse: string) => { throw new Error(adresse); } }));
vi.mock("@/app/acces", () => ({ exigerAccesAction: async () => ({ id: "cave", langues: ["fr", "de", "en"] }) }));
vi.mock("@/db/offres", async (original) => ({
  ...(await original<typeof import("@/db/offres")>()),
  enregistrerOffre: vi.fn(async () => ["de", "en"]),
  proposerTraduction: vi.fn(async () => undefined),
  dicterOffre: vi.fn(async () => "9"),
}));
vi.mock("@/db/limites", () => ({
  sousLimiteIA: (_cave: string, appel: (...a: unknown[]) => unknown, Erreur: new (m: string) => Error) => async (...a: unknown[]) => {
    if (limite.atteinte) throw new Erreur("Limite atteinte.");
    return appel(...a);
  },
}));
const limite = vi.hoisted(() => ({ atteinte: false }));
const ia = vi.hoisted(() => ({ transcrire: vi.fn(async () => "Dégustation, 25 francs"), traduire: vi.fn(async () => ({})) }));
vi.mock("@/connecteurs/openrouter/dictee", () => ({ transcripteurOpenRouter: ia.transcrire, remplisseurOpenRouter: vi.fn() }));
vi.mock("@/connecteurs/openrouter/traducteur", () => ({ traducteurOpenRouter: ia.traduire }));
beforeEach(() => {
  vi.clearAllMocks();
  limite.atteinte = false;
});

function fiche() {
  const fd = new FormData();
  const champs = { intention: `${INTENTION_TRADUIRE}de`, type: "degustation", titre: "Dégustation", modePrix: "par_personne", prix: "25", duree: "60", personnesMin: "1", personnesMax: "12", languesParlees: "fr", confirmation: "immediate", delaiMinHeures: "24", annulationGratuiteHeures: "48" };
  for (const [cle, valeur] of Object.entries(champs)) fd.set(cle, valeur);
  return fd;
}

it("la langue remplacée par une proposition à relire n'est pas annoncée visible, les autres si", async () => {
  await expect(enregistrerFiche("cave", "1", {}, fiche())).rejects.toThrow(/\?l=de&fait=traduite&plus=en$/);
});

it("proposition refusée : le texte de la cave est resté, il est annoncé", async () => {
  vi.mocked(proposerTraduction).mockRejectedValueOnce(new TraductionImpossible("L'IA ne répond pas."));
  await expect(enregistrerFiche("cave", "1", {}, fiche())).rejects.toThrow(/\?l=de&fait=non-traduite&plus=de,en$/);
});

it("offre modifiée dans un autre onglet : rien n'est traduit ni publié, la fiche propose de recharger", async () => {
  vi.mocked(enregistrerOffre).mockRejectedValueOnce(new OffrePerimee());
  const fd = fiche();
  fd.set("version", "2026-12-25T10:00:00.000Z");
  expect(await enregistrerFiche("cave", "1", {}, fd)).toEqual({ perimee: true });
  expect(vi.mocked(enregistrerOffre).mock.calls[0][4]).toBe("2026-12-25T10:00:00.000Z");
  expect(proposerTraduction).not.toHaveBeenCalled();
});

it("prix effacé sur une offre en ligne : le champ le dit, rien n'est traduit", async () => {
  vi.mocked(enregistrerOffre).mockRejectedValueOnce(new OffreIncomplete({ prix: "Indique le prix." }));
  expect(await enregistrerFiche("cave", "1", {}, fiche())).toMatchObject({ erreurs: { prix: "Indique le prix." }, message: "Cette offre est publiée. Indique le prix." });
  expect(proposerTraduction).not.toHaveBeenCalled();
});

it("proposition refusée sans langue publiée : la fiche rechargée le dit quand même", async () => {
  vi.mocked(enregistrerOffre).mockResolvedValueOnce([]);
  vi.mocked(proposerTraduction).mockRejectedValueOnce(new TraductionImpossible("L'IA ne répond pas."));
  await expect(enregistrerFiche("cave", "1", {}, fiche())).rejects.toThrow(/\?l=de&fait=non-traduite$/);
});

const dictee = () => {
  const fd = new FormData();
  fd.set("audio", new Blob(["voix"], { type: "audio/webm" }));
  return fd;
};

it("une offre dictée est traduite dans les langues de la cave, sans le demander", async () => {
  await expect(dicter("cave", dictee())).rejects.toThrow(/\/9\?fait=dictee-traduite$/);
  expect(dicterOffre).toHaveBeenCalledTimes(1);
  expect(vi.mocked(proposerTraduction).mock.calls.map((c) => c[2])).toEqual(["de", "en"]);
});

it("la traduction échoue : l'offre dictée est gardée, l'autre langue est tentée, et la fiche le dit", async () => {
  vi.mocked(proposerTraduction).mockRejectedValueOnce(new TraductionImpossible("L'IA ne répond pas."));
  await expect(dicter("cave", dictee())).rejects.toThrow(/\/9\?fait=dictee-non-traduite$/);
  expect(proposerTraduction).toHaveBeenCalledTimes(2);
});

it("D-205 — limite de l'heure atteinte : ni la dictée ni la traduction n'appellent l'IA, et l'écran le dit", async () => {
  limite.atteinte = true;
  vi.mocked(dicterOffre).mockImplementationOnce(async (_c, audio, transcrire) => transcrire(audio, "webm"));
  expect(await dicter("cave", dictee())).toEqual({ erreur: "Limite atteinte. Tu peux réessayer ou remplir la fiche toi-même." });
  vi.mocked(proposerTraduction).mockImplementationOnce(async (_c, _o, langue, traduire) => void (await traduire({ titre: "Dégustation", description: "", lieu: "", options: [] }, langue)));
  await expect(enregistrerFiche("cave", "1", {}, fiche())).rejects.toThrow(/fait=non-traduite/);
  expect(ia.transcrire).not.toHaveBeenCalled();
  expect(ia.traduire).not.toHaveBeenCalled();
});

it("D-205 — les traductions qui suivent une dictée comptent aussi", async () => {
  limite.atteinte = true;
  vi.mocked(proposerTraduction).mockImplementation(async (_c, _o, langue, traduire) => void (await traduire({ titre: "Dégustation", description: "", lieu: "", options: [] }, langue)));
  await expect(dicter("cave", dictee())).rejects.toThrow(/\/9\?fait=dictee-non-traduite$/);
  expect(ia.traduire).not.toHaveBeenCalled();
});
