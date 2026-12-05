import { describe, expect, it } from "vitest";
import { attenteDe } from "./attente";

const inconnu = { etat: "envoye" as const, code: "123456", acces: [] };
const connu = (demonstration: boolean) => ({ etat: "envoye" as const, code: "123456", acces: [{ demonstration }] });

describe("l'attente du code : ce que l'écran en sait (D-099, point 7)", () => {
  it("inconnu x@exemple.ch avec ENCAVE_DEMO=oui : pas de code à l'écran", () => {
    expect(attenteDe("x@exemple.ch", inconnu, "retenu", { ENCAVE_DEMO: "oui" }).demo).toBeUndefined();
  });

  it("inconnu x@exemple.example sans ENCAVE_DEMO : pas de code à l'écran", () => {
    expect(attenteDe("x@exemple.example", inconnu, "retenu", {}).demo).toBeUndefined();
  });

  it("inconnu x@exemple.example avec ENCAVE_DEMO=oui : le code s'affiche", () => {
    expect(attenteDe("x@exemple.example", inconnu, "retenu", { ENCAVE_DEMO: "oui" }).demo).toBe("123456");
  });

  it("cave de démonstration : le code s'affiche, comme avant", () => {
    expect(attenteDe("claire@trois-murets.example", connu(true), "retenu", {}).demo).toBe("123456");
  });

  it("adresse connue (vraie cave) et adresse inconnue : le même cookie d'attente, au nom de l'adresse près", () => {
    for (const envoi of ["envoye", "retenu"] as const) {
      const a = attenteDe("marie@vraie.ch", connu(false), envoi, {});
      const b = attenteDe("nouveau@exemple.ch", inconnu, envoi, {});
      expect({ ...a, email: "" }).toEqual({ ...b, email: "" });
    }
  });
});
