import { renderToStaticMarkup } from "react-dom/server";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { nouvelleOffre, type Offre } from "@/domaine/offres/regles";
import { Coquille } from "./coquille";
import { caveOu404 } from "./donnees";
import { FicheOffre } from "./offres/fiche";
import Plus from "./plus/page";

const props = { params: Promise.resolve({ slug: "cave" }), searchParams: Promise.resolve({}) };
vi.mock("./donnees", () => ({ initiales: () => "CV", caveOu404: vi.fn() }));
vi.mock("@/db/demandes", () => ({ compterDemandes: () => 0 }));
vi.mock("./offres/actions", () => ({ enregistrerFiche: vi.fn() }));
vi.mock("next/navigation", () => ({ usePathname: () => "/cave/cave/plus", useRouter: () => ({ replace: vi.fn() }) }));

const ordinaire = { demonstration: false, paiementCompteReel: false, paiementCompte: null as string | null, paiementPret: false };

beforeEach(() => {
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_faux");
  vi.stubEnv("PAIEMENTS_MODE", "");
});
afterEach(() => vi.unstubAllEnvs());

describe("« Paiements » dans le menu et dans « Plus » (PR E de mvp-suite)", () => {
  it.each([
    ["une cave ordinaire, avant l'argent réel", ordinaire, "proprietaire", false],
    ["la démonstration", { ...ordinaire, demonstration: true }, "proprietaire", true],
    ["une cave qui a relié son compte", { ...ordinaire, paiementCompte: "acct_1" }, "bureau", true],
    ["l'accueil, qui n'y a jamais accès", { ...ordinaire, demonstration: true }, "accueil", false],
  ])("%s", async (_, cave, role, present) => {
    vi.mocked(caveOu404).mockResolvedValue({ slug: "cave", nom: "Cave", acces: { role, nom: "Claire" }, ...cave } as never);
    const menu = renderToStaticMarkup(await Coquille({ ...props, children: null }));
    expect(menu.includes("/cave/cave/paiements")).toBe(present);
    expect(menu).toContain("/cave/cave/reservations");
    render(await Plus(props));
    expect(!!screen.queryByText("Paiements")).toBe(present);
    expect(screen.getByText("Mon compte")).toBeVisible();
  });
});

describe("Comment le visiteur paie, sur la fiche d'une offre", () => {
  const modes = (modePaiement: Offre["modePaiement"], paiementVisible: boolean) => {
    const offre = nouvelleOffre({
      adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation", offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 2,
      offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 24, offreAnnulationHeuresDefaut: 24,
    });
    const { container } = render(
      <FicheOffre paiementDisponible={paiementVisible} paiementVisible={paiementVisible} cave={{ adresse: "Ici", langues: ["fr"] }} slug="cave" offreId={null} offre={{ ...offre, modePaiement }} ageMaxEnfant={15} aujourdhui="2026-12-26" />,
    );
    const radios = [...container.querySelectorAll<HTMLInputElement>("input[name=modePaiement]")];
    return { proposes: radios.map((x) => x.value), choisi: radios.find((x) => x.checked)?.value };
  };
  it("rien en ligne : seulement les choix qui marchent, sans parler de TWINT", () => {
    expect(modes("sur_place", false)).toEqual({ proposes: ["aucun", "sur_place"], choisi: "sur_place" });
    expect(screen.queryByText(/par TWINT ou par carte/)).toBeNull();
  });
  it("une offre déjà réglée sur un acompte garde son choix et son bandeau", () => {
    expect(modes("acompte", false)).toEqual({ proposes: ["aucun", "sur_place", "acompte"], choisi: "acompte" });
    expect(screen.getByText(/Tes visiteurs paieront sur place/)).toBeInTheDocument();
  });
  it("un brouillon retrouvé garde l'acompte choisi avant, même si la cave ne peut plus encaisser", () => {
    const cle = "encave:creation:v1:cave";
    const plages = { heures: [], dates: [], nouvelleHeure: "", nouvelleDate: { date: "", heure: "" } };
    sessionStorage.setItem(cle, JSON.stringify({ champs: [["titre", "Soirée"], ["modePaiement", "acompte"]], etape: 2, type: "degustation", modePrix: "par_personne", paiement: "acompte", modeDispo: "creneaux_fixes", plages, traductions: {} }));
    modes("sur_place", false);
    fireEvent.click(screen.getByText("Reprendre"));
    const choisi = document.querySelector<HTMLInputElement>("input[name=modePaiement]:checked");
    expect(choisi?.value).toBe("acompte");
    sessionStorage.removeItem(cle);
  });
  it("une cave qui encaisse voit tout", () => {
    expect(modes("sur_place", true).proposes).toEqual(["aucun", "sur_place", "acompte", "complet"]);
  });
});
