import { describe, expect, it } from "vitest";
import { tempsParMois } from "./soirs";

describe("compte tes soirs de bureau", () => {
  it("compte les réponses et le reste, en demi-heures par mois", () => {
    // (6 × 10 + 60) minutes × 52 semaines / 12 mois = 520 minutes, soit 8 h 40.
    expect(tempsParMois(6, 10, 60)).toBe("8\u00a0h\u00a030");
    expect(tempsParMois(0, 10, 0)).toBe("0\u00a0h");
    // 120 minutes de plus par semaine : 1040 minutes, soit 17 h 20.
    expect(tempsParMois(6, 10, 180)).toBe("17\u00a0h\u00a030");
  });
});
