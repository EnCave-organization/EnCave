import { describe, expect, it } from "vitest";
import { lienEtape, type Etat } from "./commun";

const etat: Etat = { lang: "de", offre: "o1", mois: "2026-12", date: "2026-12-08", heure: "10:00", a: "3", e: "1", etape: "coord", options: { p1: "2" } };

describe("lienEtape : revenir à une étape déjà faite de la barre de progression", () => {
  it("l'offre : la liste s'ouvre (etape=offre), tous les choix restent dans l'adresse", () => {
    const q = new URL(lienEtape("trois-murets", etat, 0), "http://x").searchParams;
    expect(q.get("etape")).toBe("offre");
    expect([q.get("offre"), q.get("date"), q.get("heure"), q.get("a"), q.get("e"), q.get("o_p1"), q.get("lang")]).toEqual(["o1", "2026-12-08", "10:00", "3", "1", "2", "de"]);
  });

  it("la date : le calendrier s'ouvre (etape=date), la date, l'heure et les personnes restent", () => {
    const q = new URL(lienEtape("trois-murets", etat, 1), "http://x").searchParams;
    expect(q.get("etape")).toBe("date");
    expect([q.get("date"), q.get("heure"), q.get("a")]).toEqual(["2026-12-08", "10:00", "3"]);
  });

  it("les personnes : on quitte les coordonnées, le nombre choisi reste", () => {
    const q = new URL(lienEtape("trois-murets", etat, 2), "http://x").searchParams;
    expect(q.get("etape")).toBeNull();
    expect(q.get("a")).toBe("3");
  });
});
