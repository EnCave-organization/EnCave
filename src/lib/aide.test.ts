// @vitest-environment node
import { describe, expect, it } from "vitest";
import { lireAide } from "./aide";

const CAVE = { demonstration: false };

describe("Pilote, point 5 — le contact d'aide vient de la configuration", () => {
  it("rien de configuré, ou un délai seul : aucun contact", () => {
    expect(lireAide(CAVE, {})).toBeNull();
    expect(lireAide(CAVE, { ENCAVE_AIDE_TELEPHONE: "  ", ENCAVE_AIDE_WHATSAPP: "", NEXT_PUBLIC_CONTACT_EMAIL: "" })).toBeNull();
    expect(lireAide(CAVE, { ENCAVE_AIDE_DELAI: "le jour même" })).toBeNull();
  });

  it("téléphone, WhatsApp et e-mail : des liens tel:, wa.me et mailto:, et le numéro tel qu'il est écrit", () => {
    expect(
      lireAide(CAVE, { ENCAVE_AIDE_TELEPHONE: " 027 555 01 20 ", ENCAVE_AIDE_WHATSAPP: "+41 (0)79 555 66 77", NEXT_PUBLIC_CONTACT_EMAIL: "aide@example.com", ENCAVE_AIDE_DELAI: "le jour même" }),
    ).toEqual({
      telephone: { texte: "027 555 01 20", lien: "tel:+41275550120" },
      whatsapp: { texte: "+41 (0)79 555 66 77", lien: "https://wa.me/41795556677" },
      email: { texte: "aide@example.com", lien: "mailto:aide@example.com" },
      delai: "le jour même",
    });
  });

  it.each(["à venir", "027 55", "appelle Sam au 027 555 01 20", "javascript:alert(1)", "https://wa.me/41795556677", "+41 27 555 01 20 27 555 01 20"])("numéro mal formé « %s » : ignoré", (v) => {
    expect(lireAide(CAVE, { ENCAVE_AIDE_TELEPHONE: v, ENCAVE_AIDE_WHATSAPP: v })).toBeNull();
    expect(lireAide(CAVE, { ENCAVE_AIDE_TELEPHONE: v, NEXT_PUBLIC_CONTACT_EMAIL: "aide@example.com" })).toMatchObject({ telephone: null, email: { texte: "aide@example.com" } });
  });

  it("e-mail mal formé : ignoré", () => {
    expect(lireAide(CAVE, { NEXT_PUBLIC_CONTACT_EMAIL: "aide@example" })).toBeNull();
  });

  it("cave de démonstration, ouverte à tous : l'e-mail seulement, jamais un numéro", () => {
    const numeros = { ENCAVE_AIDE_TELEPHONE: "027 555 01 20", ENCAVE_AIDE_WHATSAPP: "079 555 66 77" };
    expect(lireAide({ demonstration: true }, numeros)).toBeNull();
    expect(lireAide({ demonstration: true }, { ...numeros, NEXT_PUBLIC_CONTACT_EMAIL: "aide@example.com" })).toMatchObject({ telephone: null, whatsapp: null, email: { texte: "aide@example.com" } });
  });
});
