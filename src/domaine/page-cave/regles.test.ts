import { describe, expect, it } from "vitest";
import { accesDetaille, accesEnLangue, histoireEn, languesEnLangue, lireCepages, lireEntier, lireHistoire, lireLien, lireLiens, nomDuLien, pagesDeLaCave, PresentationRefusee, presentationVide, type PresentationCave } from "./regles";

const vide: PresentationCave = { histoire: {}, cepages: [], gare: "", gareMinutes: null, parkingPlaces: null, accueilCars: false, liens: [], photos: [], siteWeb: null, langues: ["fr"] };

describe("lireCepages (D-114)", () => {
  it("sépare par virgules ou lignes, retire les doublons sans tenir compte des majuscules", () => {
    expect(lireCepages("Petite Arvine, cornalin\nCornalin ; Humagne  rouge,,")).toEqual(["Petite Arvine", "cornalin", "Humagne rouge"]);
  });
  it("refuse un cépage trop long et plus de 15 cépages", () => {
    expect(() => lireCepages("x".repeat(41))).toThrow(PresentationRefusee);
    expect(() => lireCepages(Array.from({ length: 16 }, (_, i) => `C${i}`).join(","))).toThrow(PresentationRefusee);
  });
});

describe("lireLien et lireLiens", () => {
  it("ajoute https, passe http en https, refuse ce qui n'est pas une adresse web", () => {
    expect(lireLien("instagram.com/troismurets")).toBe("https://instagram.com/troismurets");
    expect(lireLien("http://www.cave.ch")).toBe("https://www.cave.ch/");
    expect(() => lireLien("javascript:alert(1)")).toThrow(PresentationRefusee);
    expect(() => lireLien("bonjour")).toThrow(PresentationRefusee);
    expect(() => lireLien("https://moi:secret@cave.ch")).toThrow(PresentationRefusee);
  });
  it("un lien par ligne, sans doublon, 5 au plus", () => {
    expect(lireLiens("cave.ch\n\n https://cave.ch/ \nfacebook.com/cave")).toEqual(["https://cave.ch/", "https://facebook.com/cave"]);
    expect(() => lireLiens(Array.from({ length: 6 }, (_, i) => `site${i}.ch`).join("\n"))).toThrow(PresentationRefusee);
  });
});

describe("lireEntier et lireHistoire", () => {
  it("vide : rien ; un nombre dans les bornes ; refusé sinon", () => {
    expect(lireEntier(" ", 180, "Minutes")).toBeNull();
    expect(lireEntier("0", 999, "Places")).toBe(0);
    expect(() => lireEntier("-3", 180, "Minutes")).toThrow(PresentationRefusee);
    expect(() => lireEntier("200", 180, "Minutes")).toThrow(PresentationRefusee);
  });
  it("garde les paragraphes, resserre les lignes vides, refuse au-delà de 2000 caractères", () => {
    expect(lireHistoire("  Depuis 1890.  \r\n\r\n\r\n\r\nTrois murets.  ")).toBe("Depuis 1890.\n\nTrois murets.");
    expect(() => lireHistoire("a".repeat(2001))).toThrow(PresentationRefusee);
  });
});

describe("histoireEn", () => {
  it("la langue du visiteur d'abord, sinon le français signalé, sinon rien", () => {
    expect(histoireEn({ fr: "Depuis 1890.", de: "Seit 1890." }, "de")).toEqual({ texte: "Seit 1890.", enFrancais: false });
    expect(histoireEn({ fr: "Depuis 1890." }, "en")).toEqual({ texte: "Depuis 1890.", enFrancais: true });
    expect(histoireEn({ de: "Seit 1890." }, "en")).toBeNull();
  });
});

describe("accès et langues dans la langue du visiteur", () => {
  const p = { gare: "Fully", gareMinutes: 10, parkingPlaces: 0, accueilCars: true };
  it("dit seulement ce que la cave a rempli", () => {
    expect(accesEnLangue(vide, "fr")).toEqual([]);
    expect(accesEnLangue(p, "fr")).toEqual(["En train : gare de Fully, à 10 min à pied.", "Pas de parking à la cave.", "Accès possible en car pour les groupes."]);
    expect(accesEnLangue({ ...p, gareMinutes: null, parkingPlaces: 6 }, "de")).toEqual(["Mit dem Zug: Bahnhof Fully.", "Parkplätze: 6 bei der Kellerei.", "Für Gruppen mit dem Reisebus erreichbar."]);
    expect(accesEnLangue({ ...p, parkingPlaces: 1, accueilCars: false }, "en")).toEqual(["By train: Fully station, 10 min walk.", "Parking: 1 space at the winery."]);
  });
  it("« pas de parking » dit non", () => {
    expect(accesDetaille(p, "fr").map((a) => a.oui)).toEqual([true, false, true]);
  });
  it("les langues de l'accueil, dans l'ordre fr, de, en", () => {
    expect(languesEnLangue(["en", "fr"], "fr")).toBe("On vous accueille en français et anglais.");
    expect(languesEnLangue(["fr", "de", "en"], "de")).toBe("Wir empfangen Sie auf Französisch, Deutsch und Englisch.");
    expect(languesEnLangue([], "en")).toBeNull();
  });
});

describe("pages de la cave", () => {
  it("le site d'abord, sans doublon ; nom lisible", () => {
    expect(pagesDeLaCave({ siteWeb: "https://cave.ch/", liens: ["https://cave.ch/", "https://instagram.com/cave"] })).toEqual(["https://cave.ch/", "https://instagram.com/cave"]);
    expect(nomDuLien("https://www.cave.ch/fr")).toBe("cave.ch");
  });
  it("une page sans rien à montrer reste vide, une seule ligne suffit à l'afficher", () => {
    expect(presentationVide(vide)).toBe(true);
    expect(presentationVide({ ...vide, histoire: { de: "Seit 1890." } })).toBe(false);
    expect(presentationVide({ ...vide, parkingPlaces: 0 })).toBe(false);
    expect(presentationVide({ ...vide, siteWeb: "https://cave.ch/" })).toBe(false);
  });
});
