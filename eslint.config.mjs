import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
    // Maquettes et design system : du HTML et du JS de démonstration, pas le code du produit.
    "docs/**",
    // Montage du film de la démo : copies générées (gsap.min.js), hors du dépôt.
    "scripts/demo-video/.montage/**",
  ]),
]);

export default eslintConfig;
