import { expect, it, vi } from "vitest";
import PageModule, { generateMetadata } from "./page";
import PageConditions from "./conditions/page";
import { GET as bouton } from "./module.json/route";
import { GET as assistants } from "./llms.txt/route";

const publique = vi.hoisted(() => vi.fn());
vi.mock("@/db/offres", () => ({ trouverCavePublique: publique }));
vi.mock("@/db/en-ligne", () => ({ lireModule: () => ({ offres: [] }) }));
vi.mock("@/domaine/visibilite-ia/regles", () => ({ llmsTxtCave: () => "Cave" }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
vi.mock("next/navigation", () => ({ notFound: () => { throw new Error("404"); } }));

it("la suspension ferme la page, le cadre, les conditions, Google, le bouton et les assistants", async () => {
  const params = Promise.resolve({ slug: "clos" });
  const props = { params, searchParams: Promise.resolve({}) };
  const req = new Request("https://encave.example/r/clos");
  publique.mockResolvedValue({ nom: "Clos", langues: ["fr"], couleur: "#800000" });
  for (const lire of [bouton, assistants]) {
    const rep = await lire(req, { params });
    expect(rep.status).toBe(200);
    expect(rep.headers.get("cache-control")).toContain("no-store");
  }
  publique.mockResolvedValue(null);
  await expect(PageModule(props)).rejects.toThrow("404");
  await expect(PageModule({ params, searchParams: Promise.resolve({ cadre: "1" }) })).rejects.toThrow("404");
  await expect(PageConditions(props)).rejects.toThrow("404");
  expect(await generateMetadata(props)).toMatchObject({ robots: { index: false, follow: false } });
  for (const lire of [bouton, assistants]) expect((await lire(req, { params })).status).toBe(404);
});
