import { describe, expect, it } from "vitest";
import { consignesTraduction } from "./traduction";

describe("E1.7 — consignes de traduction", () => {
  it("allemand : Suisse, sans ß, vouvoiement ; cépages non traduits", () => {
    const c = consignesTraduction("de");
    expect(c).toMatch(/allemand/);
    expect(c).toMatch(/ß/);
    expect(c).toMatch(/Cornalin/);
  });
  it("anglais : pas de consigne allemande", () => {
    expect(consignesTraduction("en")).not.toMatch(/ß/);
  });
});

