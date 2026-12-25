// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";
import { envoyerEmail } from "@/connecteurs/brevo/client";
import { reprendreReponses } from "@/db/demandes";
import { libererPourToutes, executerRemboursementsPourToutes } from "@/db/paiements";
import { soirPourToutes } from "@/db/notifications";

vi.mock("@/db/demandes", () => ({ reprendreReponses: vi.fn() }));
vi.mock("@/db/paiements", () => ({ libererPourToutes: vi.fn(), executerRemboursementsPourToutes: vi.fn() }));
vi.mock("@/db/notifications", () => ({ soirPourToutes: vi.fn() }));
vi.mock("@/connecteurs/brevo/client", () => ({ envoyerEmail: vi.fn() }));

const soir = () => GET(new Request("https://encave.test", { headers: { authorization: "Bearer test" } }));
beforeEach(() => {
  vi.stubEnv("CRON_SECRET", "test").stubEnv("EMAILS_MODE", "reel").stubEnv("BREVO_API_KEY", "test")
    .stubEnv("EMAILS_EXPEDITEUR", "de@example.test").stubEnv("ENCAVE_EMAIL_ALERTES", "alerte@example.test");
  for (const fn of [libererPourToutes, executerRemboursementsPourToutes, reprendreReponses, soirPourToutes])
    vi.mocked(fn).mockResolvedValue({ fait: 2, echec: 0, alertes: [] });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

it("sans incident, pas de courriel", async () => {
  expect((await soir()).status).toBe(200);
  expect(envoyerEmail).not.toHaveBeenCalled();
});

it("compte chaque échec et poursuit après une exception sans transmettre son contenu", async () => {
  vi.mocked(libererPourToutes).mockRejectedValueOnce(new Error("visiteur@example.test"));
  vi.mocked(executerRemboursementsPourToutes).mockResolvedValueOnce({ fait: 1, echec: 1, alertes: [] });
  vi.mocked(soirPourToutes).mockResolvedValueOnce({ fait: 3, echec: 2, alertes: [] });
  vi.mocked(reprendreReponses).mockResolvedValueOnce({ fait: 0, echec: 1, alertes: [] });
  vi.mocked(envoyerEmail).mockRejectedValueOnce(new Error("indisponible"));
  const r = await soir();
  expect(r.status).toBe(500);
  expect(await r.json()).toMatchObject({ erreurs: 5, paiements: { fait: 0, echec: 1 }, remboursements: { fait: 1, echec: 1 },
    envois: { fait: 3, echec: 2 }, reponses: { fait: 0, echec: 1 } });
  expect(envoyerEmail).toHaveBeenCalledTimes(1);
  expect(vi.mocked(envoyerEmail).mock.calls[0][0].texte).not.toContain("visiteur");
});

it("signale aussi les incidents antérieurs sans changer le statut du passage réussi", async () => {
  vi.mocked(reprendreReponses).mockResolvedValueOnce({ fait: 0, echec: 0, alertes: ["Les Vignes — 1 remboursement en attente"] });
  expect((await soir()).status).toBe(200);
  expect(envoyerEmail).toHaveBeenCalledWith(expect.objectContaining({ a: expect.objectContaining({ email: "alerte@example.test" }),
    texte: expect.stringContaining("Les Vignes"), html: "" }), expect.anything());
});

it("laisse au journal une trace du passage, avec les compteurs seulement", async () => {
  const journal = vi.spyOn(console, "log").mockImplementation(() => {});
  vi.mocked(reprendreReponses).mockResolvedValueOnce({ fait: 0, echec: 1, alertes: ["Les Vignes — 1 réponse en échec"] });
  await soir();
  const trace = journal.mock.calls.flat().join(" ");
  journal.mockRestore();
  expect(trace).toContain("Tâche du soir terminée.");
  expect(trace).toContain('"erreurs":1');
  expect(trace).not.toContain("Les Vignes");
});

it("refuse une tâche non authentifiée avant toute lecture", async () => {
  expect((await GET(new Request("https://encave.test"))).status).toBe(401);
  expect(libererPourToutes).not.toHaveBeenCalled();
});

it.each(["essai", "sans adresse"])("aucune alerte en mode %s", async (cas) => {
  if (cas === "essai") vi.stubEnv("EMAILS_MODE", "essai");
  else vi.stubEnv("ENCAVE_EMAIL_ALERTES", "");
  vi.mocked(soirPourToutes).mockResolvedValueOnce({ fait: 1, echec: 1, alertes: [] });
  expect((await soir()).status).toBe(500);
  expect(envoyerEmail).not.toHaveBeenCalled();
});

it("un échec de l’alerte seule ne change pas le bilan", async () => {
  vi.mocked(reprendreReponses).mockResolvedValueOnce({ fait: 0, echec: 0, alertes: ["Les Vignes — remboursements échoués : 1"] });
  vi.mocked(envoyerEmail).mockRejectedValueOnce(new Error("indisponible"));
  expect((await soir()).status).toBe(200);
  expect(envoyerEmail).toHaveBeenCalledTimes(1);
});
