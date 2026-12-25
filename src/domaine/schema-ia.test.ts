import { describe, expect, it } from "vitest";
import { SCHEMA_JSON_ANALYSE } from "./demandes/analyse";
import { OUTILS } from "./assistant/conversation";
import { SCHEMA_JSON_DICTEE } from "./offres/dictee";
import { SCHEMA_JSON_TRADUCTION_REPONSE } from "./demandes/traduction";

/** Tous les nœuds d'un schéma JSON. */
function noeuds(x: unknown): Record<string, unknown>[] {
  if (!x || typeof x !== "object") return [];
  const n = x as Record<string, unknown>;
  return [n, ...Object.values(n).flatMap((v) => (Array.isArray(v) ? v.flatMap(noeuds) : noeuds(v)))];
}

describe("D-080 — schémas envoyés à l'IA en sortie structurée stricte", () => {
  it("aucun type en tableau ni enum avec null : une valeur facultative passe par anyOf", () => {
    for (const s of [SCHEMA_JSON_ANALYSE, ...Object.values(OUTILS).map((o) => o.parametres), SCHEMA_JSON_DICTEE, SCHEMA_JSON_TRADUCTION_REPONSE]) {
      for (const n of noeuds(s)) {
        expect(Array.isArray(n.type)).toBe(false);
        if (Array.isArray(n.enum)) expect(n.enum).not.toContain(null);
      }
    }
  });
});
