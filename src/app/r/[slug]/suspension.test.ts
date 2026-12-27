import { expect, it, vi } from "vitest";
import PageLien from "@/app/v/[slug]/[jeton]/page";
import { GET as agenda } from "@/app/v/[slug]/[jeton]/agenda.ics/route";
import { accepterPrix, annulerVisite, changerHeure } from "@/app/v/[slug]/[jeton]/actions";
import { renderToStaticMarkup } from "react-dom/server";
import PageModule, { generateMetadata } from "./page";
import PageConditions from "./conditions/page";
import PageConfidentialite from "./confidentialite/page";
import { GET as bouton } from "./module.json/route";
import { GET as assistants } from "./llms.txt/route";

const publique = vi.hoisted(() => vi.fn());
vi.mock("@/db/offres", () => ({ trouverCavePublique: publique }));
vi.mock("@/db/en-ligne", () => ({ lireModule: () => ({ offres: [] }) }));
vi.mock("@/domaine/visibilite-ia/regles", () => ({ llmsTxtCave: () => "Cave" }));
vi.mock("./actions", () => ({ reserver: vi.fn() }));
const mutation = vi.hoisted(() => vi.fn());
const langue = vi.hoisted(() => vi.fn());
vi.mock("@/db/lien-personnel", () => ({ langueDuLien: langue, lireParJeton: mutation, accepterPrixParVisiteur: mutation, annulerParVisiteur: mutation, changerHeureParVisiteur: mutation }));
vi.mock("@/app/envois", () => ({ envoyerBientot: mutation }));
vi.mock("next/navigation", () => ({ redirect: () => { throw new Error("retour"); }, notFound: () => { throw new Error("404"); } }));

it("la suspension ferme la page, le cadre, les conditions, la confidentialité, Google, le bouton et les assistants", async () => {
  const params = Promise.resolve({ slug: "clos" });
  const props = { params, searchParams: Promise.resolve({}) };
  const req = new Request("https://encave.example/r/clos");
  publique.mockResolvedValue({ nom: "Clos", langues: ["fr"], couleur: "#800000" });
  for (const lire of [bouton, assistants]) {
    const rep = await lire(req, { params });
    expect(rep.status).toBe(200);
    expect(rep.headers.get("cache-control")).toContain(lire === bouton ? "max-age=300" : "no-store");
  }
  publique.mockResolvedValue(null);
  await expect(PageModule(props)).rejects.toThrow("404");
  await expect(PageModule({ params, searchParams: Promise.resolve({ cadre: "1" }) })).rejects.toThrow("404");
  await expect(PageConditions(props)).rejects.toThrow("404");
  await expect(PageConfidentialite(props)).rejects.toThrow("404");
  expect(await generateMetadata(props)).toMatchObject({ robots: { index: false, follow: false } });
  for (const lire of [bouton, assistants]) expect((await lire(req, { params })).status).toBe(404);
});

it("le lien privé n’affiche que l’indisponibilité et bloque agenda et modifications", async () => {
  publique.mockResolvedValue(null);
  const params = Promise.resolve({ slug: "clos", jeton: "secret" });
  for (const [l, mot] of [["fr", "Contactez"], ["de", "Kontaktieren"], ["en", "Contact"]]) {
    langue.mockResolvedValue(l);
    const html = renderToStaticMarkup(await PageLien({ params, searchParams: Promise.resolve({}) }));
    expect(html).toContain(mot);
    expect(html).not.toMatch(/<form|secret|clos/);
  }
  expect((await agenda(new Request("https://encave.example"), { params })).status).toBe(404);
  for (const action of [annulerVisite, accepterPrix, changerHeure]) {
    await expect(action("clos", "secret", new FormData())).rejects.toThrow("retour");
  }
  expect(mutation).not.toHaveBeenCalled();
});
