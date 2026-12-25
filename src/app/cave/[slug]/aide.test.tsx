import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Aide from "./aide/page";
import Plus from "./plus/page";
import { Coquille } from "./coquille";
import { caveOu404 } from "./donnees";

const props = { params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({}) };
const cave = { slug: "cave", nom: "Cave", validation: "validee", demonstration: false, acces: { role: "proprietaire", nom: "Claire" } };
vi.mock("./donnees", () => ({ initiales: () => "CV", caveOu404: vi.fn(() => cave) }));
vi.mock("@/db/demandes", () => ({ compterDemandes: () => 0 }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/cave/cave/plus",
  notFound: () => {
    throw new Error("404");
  },
}));

const configurer = (v: Record<string, string>) => {
  for (const cle of ["ENCAVE_AIDE_TELEPHONE", "ENCAVE_AIDE_WHATSAPP", "NEXT_PUBLIC_CONTACT_EMAIL", "ENCAVE_AIDE_DELAI"]) vi.stubEnv(cle, v[cle] ?? "");
};
const menu = async () => renderToStaticMarkup(await Coquille({ ...props, children: null }));

beforeEach(() => {
  configurer({});
  vi.mocked(caveOu404).mockResolvedValue(cave as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("Pilote, point 5 — « Un souci ? »", () => {
  it("rien de configuré : aucun lien dans « Plus » ni dans le menu, page introuvable", async () => {
    render(await Plus(props));
    expect(screen.queryByText("Un souci ?")).toBeNull();
    expect(await menu()).not.toContain("Un souci ?");
    await expect(Aide(props)).rejects.toThrow("404");
  });

  it.each(["proprietaire", "bureau", "accueil"])("configuré : le rôle %s trouve le lien dans « Plus » et en bas du menu", async (role) => {
    configurer({ ENCAVE_AIDE_TELEPHONE: "027 555 01 20" });
    vi.mocked(caveOu404).mockResolvedValue({ ...cave, acces: { ...cave.acces, role } } as never);
    render(await Plus(props));
    expect(screen.getByRole("link", { name: "Un souci ?" })).toHaveAttribute("href", "/cave/cave/aide");
    expect((await menu()).split('class="low"')[1]).toContain('href="/cave/cave/aide"');
  });

  it("la page montre ce qui est configuré, et rien d'autre", async () => {
    configurer({ ENCAVE_AIDE_TELEPHONE: "027 555 01 20", ENCAVE_AIDE_DELAI: "le jour même, samedi compris" });
    render(await Aide(props));
    expect(screen.getByRole("heading", { level: 1, name: "Un souci ?" })).toBeVisible();
    expect(screen.getByText(/On te répond le jour même, samedi compris\./)).toBeVisible();
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["tel:+41275550120"]);
  });

  it("cave de démonstration : le numéro n'apparaît nulle part, et le lien disparaît s'il n'y a pas d'e-mail", async () => {
    configurer({ ENCAVE_AIDE_TELEPHONE: "027 555 01 20", ENCAVE_AIDE_WHATSAPP: "079 555 66 77" });
    vi.mocked(caveOu404).mockResolvedValue({ ...cave, demonstration: true } as never);
    expect(await menu()).not.toContain("Un souci ?");
    const plus = render(await Plus(props));
    expect(screen.queryByText("Un souci ?")).toBeNull();
    plus.unmount();
    await expect(Aide(props)).rejects.toThrow("404");
    vi.stubEnv("NEXT_PUBLIC_CONTACT_EMAIL", "aide@example.com");
    render(await Aide(props));
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["mailto:aide@example.com"]);
  });

  it("aucun numéro ni adresse écrit dans le code", () => {
    for (const f of ["src/lib/aide.ts", "src/app/cave/[slug]/aide/page.tsx"]) expect(readFileSync(f, "utf8")).not.toMatch(/\d{2,} ?\d{2} ?\d{2}|\w@\w/);
  });
});
