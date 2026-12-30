import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { usePathname } from "next/navigation";
import type { CaveAPayer } from "@/connecteurs/paiement/prestataire";
import { NavLien } from "./nav-lien";
import { sectionsDe } from "./sections";

vi.mock("next/navigation", () => ({ usePathname: vi.fn(), useRouter: () => ({}) }));
vi.mock("@/connecteurs/paiement/prestataire", () => ({ paiementVisible: () => true }));

// Retour de Sam (28.12.2026) : « pas assez mis en avant comment intégrer à leur site ».
const bas = (role: "proprietaire" | "accueil") => sectionsDe({} as CaveAPayer, role).bas;

it("« Sur ton site » est dans le menu de qui peut l'ouvrir, pas de l'accueil", () => {
  expect(bas("proprietaire").map((s) => s.libelle)).toEqual(["Assistant", "Sur ton site", "Réglages"]);
  expect(bas("accueil").map((s) => s.libelle)).not.toContain("Sur ton site");
});

it.each([["reglages/site", "Sur ton site"], ["reglages/messages", "Réglages"], ["reglages/paiement", "Réglages"]])("sur %s, seul « %s » est marqué courant", (chemin, attendu) => {
  vi.mocked(usePathname).mockReturnValue(`/cave/c/${chemin}`);
  render(bas("proprietaire").map((s) => <NavLien key={s.chemin} href={`/cave/c/${s.chemin}`} section={`/cave/c/${s.section ?? s.chemin}`} sauf={s.sauf && `/cave/c/${s.sauf}`}>{s.libelle}</NavLien>));
  expect(screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page").map((l) => l.textContent)).toEqual([attendu]);
});
