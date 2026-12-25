import { describe, expect, it } from "vitest";
import { rendreCourrielReponse } from "./courriel-reponse";

const cave = { nom: "Cave des Trois Murets", adresse: "Rue du Village 3, 1926 Fully", telephone: "+41 27 555 01 02", email: "bonjour@trois-murets.example", siteWeb: "https://trois-murets.example", signature: "Pierre et Claire" };
const base = { cave, sujet: "Re: Besuch", texte: "Guten Tag Hans,\n\nja, am Dienstag um 13 Uhr haben wir Platz.\n\nAuf Wiedersehen" };

describe("8.5 — le courriel de réponse à une demande", () => {
  it("met le nom de la cave en en-tête et ses coordonnées en pied, tirés de la cave", () => {
    const r = rendreCourrielReponse({ ...base, langue: "de" });
    expect(r.html).toContain("Cave des Trois Murets");
    expect(r.html).toContain("Rue du Village 3, 1926 Fully");
    expect(r.html).toContain("+41 27 555 01 02");
    expect(r.html).toContain("bonjour@trois-murets.example");
    expect(r.html).toContain("trois-murets.example");
    expect(r.html).toContain('lang="de"');
    expect(r.html).toContain("Telefon");
  });

  it("le numéro se touche pour appeler, sans le (0) en trop ; deux numéros restent écrits, sans lien", () => {
    const html = (telephone: string) => rendreCourrielReponse({ ...base, langue: "fr", cave: { ...cave, telephone } }).html;
    expect(html("+41 (0)79 555 01 20")).toContain('href="tel:+41795550120"');
    expect(html("027 555 01 02 / 079 111 22 33")).not.toContain("tel:");
    expect(html("027 555 01 02 / 079 111 22 33")).toContain("027 555 01 02 / 079 111 22 33");
  });

  it("garde chaque paragraphe du message et la signature", () => {
    const r = rendreCourrielReponse({ ...base, langue: "de" });
    expect(r.html).toContain("Guten Tag Hans,");
    expect(r.html).toContain("ja, am Dienstag um 13 Uhr haben wir Platz.");
    expect(r.html).toContain("Pierre et Claire");
    expect(r.texte).toContain("Pierre et Claire");
    expect(r.texte).toContain("+41 27 555 01 02");
  });

  it("parle la langue du visiteur dans les libellés", () => {
    expect(rendreCourrielReponse({ ...base, langue: "fr" }).html).toContain("Téléphone");
    expect(rendreCourrielReponse({ ...base, langue: "en" }).html).toContain("Phone");
  });

  it("échappe le HTML et saute les coordonnées vides", () => {
    const r = rendreCourrielReponse({ ...base, langue: "fr", texte: "<b>Bonjour</b> & merci", cave: { ...cave, telephone: null, siteWeb: null, email: null, signature: "" } });
    expect(r.html).toContain("&lt;b&gt;Bonjour&lt;/b&gt; &amp; merci");
    expect(r.html).not.toContain("Téléphone");
    expect(r.sujet).toBe("Re: Besuch");
  });
});
