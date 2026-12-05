import { defineConfig, devices } from "@playwright/test";

// Parcours testés au téléphone d'abord : 390 px de large (D-040).
// D-075 : le back-office demande une connexion. Le projet « connexion » se connecte une fois
// avec le compte propriétaire de la cave de démonstration, et les parcours reprennent sa session.
const SESSION_PROPRIETAIRE = "tests/e2e/.session-proprietaire.json";

export default defineConfig({
  testDir: "./tests/e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "off",
  },
  projects: [
    { name: "connexion", testMatch: /connexion\.setup\.ts/, use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 } } },
    {
      name: "telephone",
      dependencies: ["connexion"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, storageState: SESSION_PROPRIETAIRE },
    },
  ],
  webServer: {
    command: "pnpm build && pnpm start",
    url: "http://localhost:3000",
    // E2.6 : le parcours des agendas reliés lit un petit agenda servi par l'essai, sur la machine (jamais sur Vercel).
    env: { E2E_AGENDAS_LOCAL: "1" },
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
