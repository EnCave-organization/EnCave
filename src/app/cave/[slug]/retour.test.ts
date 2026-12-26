import { describe, expect, it } from "vitest";
import { ficheDepuis, libelleRetour, retourValide } from "./retour";

describe("retour à l'écran de départ", () => {
  it("n'accepte qu'un écran de la même cave", () => {
    expect(retourValide("a", "/cave/a/aujourdhui")).toBe("/cave/a/aujourdhui");
    expect(retourValide("a", "/cave/b/aujourdhui")).toBeNull();
    expect(retourValide("a", "https://exemple.ch/cave/a/")).toBeNull();
    expect(retourValide("a", "/cave/a//exemple.ch")).toBeNull();
    expect(retourValide("a", "/cave/a/../b")).toBeNull();
    expect(retourValide("a", ["/cave/a/agenda"])).toBeNull();
  });
  it("nomme l'écran de retour", () => {
    expect(libelleRetour("/cave/a/aujourdhui")).toBe("Aujourd'hui");
    expect(libelleRetour("/cave/a/agenda?v=semaine")).toBe("Agenda");
    expect(libelleRetour("/cave/a/agenda/fermetures")).toBe("Fermetures");
    expect(libelleRetour("/cave/a/offres/1/disponibilites")).toBe("Disponibilités");
    expect(libelleRetour("/cave/a/reservations?f=x")).toBe("Réservations");
  });
  it("ajoute l'écran de départ à la fiche", () => {
    expect(ficheDepuis("a", "1", "/cave/a/aujourdhui")).toBe("/cave/a/reservations/1?de=%2Fcave%2Fa%2Faujourdhui");
  });
});
