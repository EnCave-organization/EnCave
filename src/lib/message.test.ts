import { describe, expect, it } from "vitest";
import { messageDe } from "./message";

describe("audit n° 10 — une clé piégée dans l'adresse ne fait pas planter la page", () => {
  const MESSAGES = { enregistree: "Offre enregistrée." };
  it("une clé connue donne son message ; une clé inconnue, vide ou d'un autre type ne donne rien", () => {
    expect(messageDe(MESSAGES, "enregistree")).toBe("Offre enregistrée.");
    expect(messageDe(MESSAGES, "inconnue")).toBeUndefined();
    expect(messageDe(MESSAGES, undefined)).toBeUndefined();
    expect(messageDe(MESSAGES, ["enregistree"])).toBeUndefined();
  });
  it("les clés de tout objet JavaScript ne donnent rien", () => {
    for (const cle of ["__proto__", "constructor", "toString", "hasOwnProperty", "valueOf"]) expect(messageDe(MESSAGES, cle)).toBeUndefined();
  });
});
