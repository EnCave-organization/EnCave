import { expect, it } from "vitest";
import { stripeAutorise } from "./disponibilite";

it("seule la démo peut relier Stripe en test, une clé live exige le mode réel", () => {
  expect(stripeAutorise(false, "test", "sk_test_faux")).toBe(false);
  expect(stripeAutorise(true, "test", "sk_test_faux")).toBe(true);
  expect(stripeAutorise(false, "simulation", "sk_live_faux")).toBe(false);
  expect(stripeAutorise(false, "reel", "sk_test_faux")).toBe(false);
  expect(stripeAutorise(false, "reel", "sk_live_faux")).toBe(true);
});
