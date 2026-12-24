/** La démonstration seule peut utiliser le bac à sable Stripe. */
export function stripeAutorise(demonstration: boolean, mode: "simulation" | "test" | "reel", cle: string | null): boolean {
  if (!cle) return false;
  if (mode === "reel") return /^(sk|rk)_live_.+/.test(cle);
  return demonstration && mode === "test" && /^(sk|rk)_test_.+/.test(cle);
}
