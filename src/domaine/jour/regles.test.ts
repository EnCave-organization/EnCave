import { describe, expect, it } from "vitest";
import { avisPermis, lienAvisValide, merciDu } from "./regles";

describe("E7 — suivi après la visite", () => {
  it("merci le lendemain, seulement aux visiteurs venus avec une adresse", () => {
    expect(merciDu({ statut: "venue", date: "2026-12-02", email: "a@b.ch" }, "2026-12-02")).toBe(true);
    expect(merciDu({ statut: "absente", date: "2026-12-02", email: "a@b.ch" }, "2026-12-02")).toBe(false);
    expect(merciDu({ statut: "confirmee", date: "2026-12-02", email: "a@b.ch" }, "2026-12-02")).toBe(false);
    expect(merciDu({ statut: "venue", date: "2026-12-01", email: "a@b.ch" }, "2026-12-02")).toBe(false);
    expect(merciDu({ statut: "venue", date: "2026-12-02", email: null }, "2026-12-02")).toBe(false);
  });

  it("une invitation à un avis par visiteur et par année", () => {
    const maintenant = new Date("2026-12-03T10:00:00Z");
    expect(avisPermis(null, maintenant)).toBe(true);
    expect(avisPermis(new Date("2026-06-01T10:00:00Z"), maintenant)).toBe(false);
    expect(avisPermis(new Date("2025-12-03T10:00:00Z"), maintenant)).toBe(true);
  });

  it("le lien d'avis est une adresse https", () => {
    expect(lienAvisValide("https://g.page/r/abc/review")).toBe("https://g.page/r/abc/review");
    expect(lienAvisValide("  ")).toBeNull();
    expect(lienAvisValide("http://exemple.ch")).toBeNull();
    expect(lienAvisValide("javascript:alert(1)")).toBeNull();
  });
});
