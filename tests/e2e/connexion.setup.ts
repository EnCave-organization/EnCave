import { test as setup } from "@playwright/test";
import { SESSION_PROPRIETAIRE, seConnecter } from "./aide-connexion";

setup("se connecter comme propriétaire de la cave de démonstration", async ({ page }) => {
  await seConnecter(page, "claire@trois-murets.example");
  await page.context().storageState({ path: SESSION_PROPRIETAIRE });
});
