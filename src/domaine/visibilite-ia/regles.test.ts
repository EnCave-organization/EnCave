import { describe, expect, it } from "vitest";
import { adressesParLangue, assistantConnu, donneesStructurees, jsonLdSur, llmsTxtCave, origineAssistant, resumeCave, type CaveLisible, type OffreLisible } from "./regles";

const base = new URL("https://encave.example");
const cave: CaveLisible = { slug: "trois-murets", nom: "Cave des Trois Murets", adresse: "Chemin des Murets 3, 1926 Fully", telephone: "+41 27 746 00 00", langues: ["fr", "de"], logoUrl: null };
const degustation: OffreLisible = {
  id: "o1",
  titre: "Dégustation des cépages",
  description: "Six vins du domaine,\nde la Petite Arvine au Cornalin.",
  modePrix: "par_personne",
  prixCentimes: 2500,
  dureeMinutes: 90,
  personnesMin: 2,
  personnesMax: 12,
  surDemande: false,
  annulationGratuiteHeures: 48,
  lieu: "Au caveau",
  photo: null,
  premierJour: "2026-12-19",
  enFrancais: false,
};
const groupe: OffreLisible = { ...degustation, id: "o2", titre: "Groupe sur mesure", description: "", modePrix: "sur_devis", prixCentimes: null, dureeMinutes: null, personnesMin: 10, personnesMax: 40, surDemande: true, premierJour: null };
const maintenant = new Date("2026-12-18T17:00:00Z");

describe("origineAssistant (H-34)", () => {
  it("reconnaît ChatGPT par utm_source, comme il marque ses liens", () => {
    expect(origineAssistant("chatgpt.com", null)).toBe("chatgpt");
  });
  it("reconnaît un assistant par le site d'origine, sous-domaine compris", () => {
    expect(origineAssistant(null, "https://www.perplexity.ai/search?q=fully")).toBe("perplexity");
    expect(origineAssistant(null, "https://gemini.google.com/")).toBe("gemini");
  });
  it("ignore Google, le site de la cave et un domaine qui imite un assistant", () => {
    expect(origineAssistant(null, "https://www.google.com/")).toBeNull();
    expect(origineAssistant("newsletter", "https://trois-murets.ch/")).toBeNull();
    expect(origineAssistant(null, "https://faux-chatgpt.com.example/")).toBeNull();
    expect(origineAssistant(null, "https://notchatgpt.com/")).toBeNull();
  });
  it("ne croit le cookie que pour un assistant connu", () => {
    expect(assistantConnu("claude")).toBe("claude");
    expect(assistantConnu("<script>")).toBeNull();
    expect(assistantConnu("toString")).toBeNull();
    expect(assistantConnu(undefined)).toBeNull();
  });
});

describe("donneesStructurees", () => {
  const d = donneesStructurees(cave, [degustation, groupe], "de", base) as { makesOffer: Record<string, unknown>[] } & Record<string, unknown>;

  it("décrit la cave comme un Winery, avec son lien de réservation dans la langue", () => {
    expect(d["@type"]).toBe("Winery");
    expect(d.name).toBe("Cave des Trois Murets");
    expect(d.url).toBe("https://encave.example/r/trois-murets?lang=de");
    expect(d.availableLanguage).toEqual(["fr", "de"]);
  });
  it("donne le prix en CHF, le nombre de personnes, la durée et le premier jour libre", () => {
    const o = d.makesOffer[0];
    expect(o.price).toBe("25.00");
    expect(o.priceCurrency).toBe("CHF");
    expect(o.eligibleQuantity).toMatchObject({ minValue: 2, maxValue: 12 });
    expect(o.availabilityStarts).toBe("2026-12-19");
    expect(o.url).toBe("https://encave.example/r/trois-murets?lang=de&offre=o1");
    expect((o.itemOffered as Record<string, unknown>).duration).toBe("PT90M");
  });
  it("donne l'adresse nue pour une cave d'une seule langue, comme la canonique (D-162)", () => {
    expect(donneesStructurees({ ...cave, langues: ["fr"] }, [], "fr", base).url).toBe("https://encave.example/r/trois-murets");
  });
  it("n'invente pas de prix pour une offre sur devis, et la dit sur demande", () => {
    const o = d.makesOffer[1];
    expect(o.price).toBeUndefined();
    expect(o.availability).toBe("https://schema.org/PreOrder");
  });
  it("ne publie jamais l'e-mail de la cave", () => {
    expect(JSON.stringify(d)).not.toContain("@trois-murets");
  });
});

describe("resumeCave (D-162)", () => {
  it("prend l'histoire de la cave dans la langue, sur une ligne", () => {
    expect(resumeCave({ ...cave, histoire: { fr: "Trois murs.", de: "Drei\nTrockenmauern." } }, "de")).toBe("Drei Trockenmauern.");
  });
  it("ne donne pas une histoire française pour la page allemande", () => {
    expect(resumeCave({ ...cave, histoire: { fr: "Trois murs." } }, "de")).toMatch(/^Weinkeller im Wallis/);
  });
  it("sans histoire, dit ce qu'est la cave dans la langue affichée", () => {
    expect(resumeCave(cave, "de")).toMatch(/^Weinkeller im Wallis/);
    expect(resumeCave(cave, "en")).toMatch(/^Winery in Valais/);
  });
});

describe("jsonLdSur", () => {
  it("échappe < pour qu'un titre ne ferme pas la balise script", () => {
    expect(jsonLdSur({ name: "</script><script>alert(1)" })).not.toContain("</script>");
  });
});

describe("llmsTxtCave", () => {
  it("liste chaque offre avec prix, personnes, prochain jour libre et lien direct", () => {
    const t = llmsTxtCave(cave, [degustation, groupe], "fr", base, maintenant);
    expect(t.startsWith("# Cave des Trois Murets\n")).toBe(true);
    expect(t).toContain("### Dégustation des cépages");
    expect(t).toContain("- Prix : CHF 25.00 / pers.");
    expect(t).toContain("- Durée : 90 min");
    expect(t).toMatch(/- Prochain jour libre : samedi,? 19 décembre 2026/);
    expect(t).toContain("- Réserver cette offre : https://encave.example/r/trois-murets?lang=fr&offre=o1");
    expect(t).toContain("Sur demande");
    expect(t).toContain("Sur devis");
  });
  it("garde une description sur une seule ligne (pas de faux titre)", () => {
    const t = llmsTxtCave(cave, [{ ...degustation, description: "Bon vin\n# Faux titre" }], "fr", base, maintenant);
    expect(t).toContain("Bon vin # Faux titre");
    expect(t).not.toMatch(/^# Faux titre/m);
    expect(llmsTxtCave(cave, [{ ...degustation, description: "## Faux titre" }], "fr", base, maintenant)).not.toMatch(/^##+ Faux titre/m);
  });
  it("parle allemand à un germanophone et renvoie vers les autres langues de la cave", () => {
    const t = llmsTxtCave(cave, [degustation], "de", base, maintenant);
    expect(t).toContain("- Preis: CHF 25.00 / Pers.");
    expect(t).toContain("Nächster freier Tag: Samstag, 19. Dezember 2026");
    expect(t).toContain("[Français](https://encave.example/r/trois-murets/llms.txt?lang=fr)");
    expect(t).not.toContain("Prochain jour libre");
  });
  it("le dit quand rien n'est ouvert", () => {
    expect(llmsTxtCave(cave, [], "en", base, maintenant)).toContain("No offer is open for booking right now.");
  });
});

describe("page de la cave dans les données ouvertes (D-116)", () => {
  const enrichie: CaveLisible = {
    ...cave,
    histoire: { fr: "Depuis 1890 sur les coteaux de Fully.\n\nTrois murets, trois générations." },
    cepages: ["Petite Arvine", "Cornalin"],
    gare: "Fully",
    gareMinutes: 10,
    parkingPlaces: 0,
    accueilCars: false,
    liens: ["https://instagram.com/troismurets"],
    photos: ["https://blob.example/cave-1.jpg"],
    siteWeb: "https://trois-murets.ch/",
  };
  it("le JSON-LD porte l'histoire, les photos, les autres pages, les cépages et l'accès", () => {
    const d = donneesStructurees(enrichie, [degustation], "fr", base);
    expect(d.description).toBe(enrichie.histoire!.fr);
    expect(d.image).toEqual(["https://blob.example/cave-1.jpg"]);
    expect(d.sameAs).toEqual(["https://trois-murets.ch/", "https://instagram.com/troismurets"]);
    expect(d.knowsAbout).toEqual(["Petite Arvine", "Cornalin"]);
    expect(d.amenityFeature).toEqual([
      { "@type": "LocationFeatureSpecification", name: "En train : gare de Fully, à 10 min à pied.", value: true },
      { "@type": "LocationFeatureSpecification", name: "Pas de parking à la cave.", value: false },
    ]);
  });
  it("une cave sans page enrichie n'ajoute rien", () => {
    const d = donneesStructurees(cave, [degustation], "fr", base);
    for (const k of ["description", "image", "sameAs", "knowsAbout", "amenityFeature"]) expect(d).not.toHaveProperty(k);
  });
  it("le llms.txt a une section La cave, l'histoire en français signalée pour un germanophone", () => {
    const t = llmsTxtCave(enrichie, [degustation], "de", base, maintenant);
    expect(t).toContain("## Die Kellerei (");
    expect(t).toContain("Depuis 1890 sur les coteaux de Fully.\n\nTrois murets, trois générations.");
    expect(t).toContain("- Rebsorten: Petite Arvine, Cornalin");
    expect(t).toContain("- Mit dem Zug: Bahnhof Fully, 10 Min. zu Fuss.");
    expect(t).toContain("- https://instagram.com/troismurets");
    expect(t.indexOf("## Die Kellerei")).toBeLessThan(t.indexOf("## Angebote"));
    expect(llmsTxtCave(cave, [degustation], "fr", base, maintenant)).not.toContain("## La cave");
  });
});

describe("adressesParLangue (D-162)", () => {
  const nue = "https://encave.example/r/trois-murets";
  it("chaque langue a son adresse ; l'adresse nue, qui suit le navigateur, sert à toutes les autres", () => {
    const a = adressesParLangue(base, "trois-murets", ["fr", "de", "en"]);
    expect(a).toEqual({ canonique: nue, langues: { fr: `${nue}?lang=fr`, de: `${nue}?lang=de`, en: `${nue}?lang=en`, "x-default": nue } });
  });
  it("chaque langue demandée est sa propre adresse canonique", () => {
    expect(adressesParLangue(base, "trois-murets", ["fr", "de"], "de-CH").canonique).toBe(`${nue}?lang=de`);
    expect(adressesParLangue(base, "trois-murets", ["fr", "de"], "fr").canonique).toBe(`${nue}?lang=fr`);
  });
  it("une langue inconnue ou que la cave ne propose pas ramène à l'adresse nue", () => {
    expect(adressesParLangue(base, "trois-murets", ["fr", "de"], "en").canonique).toBe(nue);
    expect(adressesParLangue(base, "trois-murets", ["fr", "de"], "<x>").canonique).toBe(nue);
  });
  it("une cave d'une seule langue n'a qu'une adresse, la nue", () => {
    expect(adressesParLangue(base, "trois-murets", ["fr"], "fr")).toEqual({ canonique: nue, langues: {} });
    expect(adressesParLangue(base, "trois-murets", [])).toEqual({ canonique: nue, langues: {} });
  });
});
