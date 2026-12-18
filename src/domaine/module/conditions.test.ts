import { describe, expect, it } from "vitest";
import { sectionsConditions, type CaveConditions } from "./conditions";

const cave: CaveConditions = {
  nom: "Cave des Trois Murets", raisonSociale: "Claire Dubuis", formeJuridique: "raison_individuelle", adresse: "Chemin des Murets 3, 1926 Fully",
  email: "cave@example.ch", telephone: null, ageMinimum: 18, conditionsParticulieres: "",
};
const texte = (s: ReturnType<typeof sectionsConditions>) => s.flatMap((x) => [x.titre, ...x.lignes]).join("\n");

describe("TWINT — les mentions et conditions de la page de la cave", () => {
  it("en français : nom légal, forme, adresse, contact, CHF, délai de chaque offre", () => {
    const t = texte(sectionsConditions(cave, [{ titre: "Dégustation", annulationGratuiteHeures: 48, modePaiement: "sur_place" }], "fr"));
    expect(t).toContain("Claire Dubuis (raison individuelle)");
    expect(t).toContain("Adresse : Chemin des Murets 3, 1926 Fully");
    expect(t).toContain("E-mail : cave@example.ch");
    // Avec un téléphone, l'e-mail n'est plus publié.
    const avecTel = texte(sectionsConditions({ ...cave, telephone: "027 746 00 00" }, [], "fr"));
    expect(avecTel).toContain("Téléphone : 027 746 00 00");
    expect(avecTel).not.toContain("cave@example.ch");
    expect(t).toContain("francs suisses (CHF)");
    expect(t).toContain("Dégustation : annulation gratuite jusqu'à 2 jours avant.");
    expect(t).toContain("18 ans");
    // Rien en ligne : pas de phrase sur Stripe ni sur les remboursements.
    expect(t).not.toContain("Stripe");
  });
  it("en allemand : aucun mot de français sauf les noms ; le paiement en ligne et ses remboursements sont dits", () => {
    const t = texte(sectionsConditions({ ...cave, formeJuridique: "sarl" }, [{ titre: "Degustation", annulationGratuiteHeures: 24, modePaiement: "complet" }], "de"));
    expect(t).toContain("Claire Dubuis (GmbH)");
    expect(t).toContain("Adresse: Chemin des Murets 3, 1926 Fully");
    expect(t).toContain("TWINT");
    expect(t).toContain("vollen Betrag zurück");
    expect(t).not.toMatch(/annulation|Paiement|réservation/);
  });
  it("sans nom légal : le nom de la cave ; les conditions propres à la cave s'ajoutent, signalées en français", () => {
    const s = sectionsConditions({ ...cave, raisonSociale: "", formeJuridique: "", conditionsParticulieres: "Chiens bienvenus.\n\nParking derrière la cave." }, [], "en");
    expect(s[0].lignes[0]).toBe("Cave des Trois Murets");
    expect(s.at(-1)).toEqual({ titre: "The cellar's own terms", lignes: ["(written by the cellar in French)", "Chiens bienvenus.", "Parking derrière la cave."] });
  });
});
