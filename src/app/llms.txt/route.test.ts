import { describe, expect, it } from "vitest";
import { GET } from "./route";

describe("présentation publique d'EnCave dans /llms.txt", () => {
  it("distingue les cinq caves fondatrices des caves suivantes", async () => {
    const texte = await GET().text();
    expect(texte).toContain("Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore 5 places fondatrices.");
    expect(texte).toContain("Pour les caves suivantes : 30 jours d'essai, sans carte.");
  });

  it("réserve les e-mails aux visiteurs à la mise en service de la cave", async () => {
    const texte = await GET().text();
    expect(texte).toContain("Les e-mails aux visiteurs sont prêts.");
    expect(texte).toContain("La confirmation et le rappel de la veille partiront à la mise en service de la cave.");
    expect(texte).not.toContain(". ;");
  });

  it("explique le collage et la relecture sans promettre de connexion directe", async () => {
    const texte = await GET().text();
    expect(texte).toContain("La cave colle le message reçu");
    expect(texte).toContain("La liaison directe avec l'e-mail et WhatsApp n'est pas encore ouverte.");
    expect(texte).not.toContain("réponse automatique en option");
  });

  it("distingue les essais du paiement réel et les deux validations", async () => {
    const texte = await GET().text();
    expect(texte).toContain("Le paiement en ligne est encore en mode test.");
    expect(texte).toContain("après validation de votre cave par Stripe");
    expect(texte).toContain("Stripe valide TWINT cave par cave ; Équipe sans limite");
  });

  it("réserve la diffusion sur les portails à la future formule Domaine", async () => {
    const texte = await GET().text();
    const domaine = texte.split("\n").find((ligne) => ligne.startsWith("- Domaine,"));
    expect(domaine).toContain("pas encore disponible");
    expect(domaine).toContain("Plus tard, vous pourrez publier vos offres sur votre fiche Google");
    expect(domaine).toContain("Portails du tourisme (valais.ch…) à venir");
    expect(domaine).toContain("GetYourGuide et Winalist à venir");
  });
});
