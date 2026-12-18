import { describe, expect, it } from "vitest";
import { adresseComplete, lireMentions, manquesTwint } from "./mentions";

describe("TWINT — les mentions légales de la cave", () => {
  const complet = { raisonSociale: "Claire Dubuis", formeJuridique: "raison_individuelle", adresse: "Chemin des Murets 3, 1926 Fully", email: "cave@example.ch", telephone: null };
  it("tout y est : rien ne manque", () => {
    expect(manquesTwint(complet)).toEqual([]);
  });
  it("une adresse suisse complète : rue, numéro, NPA et localité", () => {
    expect(adresseComplete("Chemin des Murets 3, 1926 Fully")).toBe(true);
    expect(adresseComplete("Rue du Village 12 1955 Chamoson")).toBe(true);
    expect(adresseComplete("Au caveau")).toBe(false);
    expect(adresseComplete("1926 Fully")).toBe(false);
    expect(adresseComplete("Chemin des Murets 3")).toBe(false);
  });
  it("chaque manque est nommé", () => {
    expect(manquesTwint({ raisonSociale: " ", formeJuridique: "", adresse: "Fully", email: "", telephone: " " })).toEqual(["raison_sociale", "forme", "adresse", "contact"]);
    expect(manquesTwint({ ...complet, email: null, telephone: "027 746 00 00" })).toEqual([]);
    expect(manquesTwint({ ...complet, formeJuridique: "gmbh" })).toEqual(["forme"]);
  });
});

describe("TWINT — la saisie des mentions", () => {
  const base = { raisonSociale: " Claire Dubuis ", formeJuridique: "raison_individuelle", adresse: "Chemin des Murets 3, 1926 Fully", conditions: "" };
  it("acceptée, nettoyée", () => {
    expect(lireMentions(base)).toEqual({ ok: true, valeurs: { ...base, raisonSociale: "Claire Dubuis" } });
    expect(lireMentions({ ...base, formeJuridique: "" }).ok).toBe(true);
  });
  it("refusée : forme inconnue, adresse vide, texte trop long", () => {
    expect(lireMentions({ ...base, formeJuridique: "gmbh" }).ok).toBe(false);
    expect(lireMentions({ ...base, adresse: " " }).ok).toBe(false);
    expect(lireMentions({ ...base, conditions: "x".repeat(4001) }).ok).toBe(false);
  });
});
