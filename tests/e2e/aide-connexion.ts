import { mkdirSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page } from "@playwright/test";

/** La session du propriétaire de démonstration, reprise par tous les parcours (playwright.config.ts). */
export const SESSION_PROPRIETAIRE = "tests/e2e/.session-proprietaire.json";

/**
 * Du code demandé au code tapé, un compte de démonstration ne sert qu'à un parcours à la fois. Deux fichiers tournent
 * en même temps et seul le dernier code demandé pour une adresse est bon : sans cette attente, l'un périme celui de l'autre.
 */
export async function seulSurLeCompte<T>(email: string, faire: () => Promise<T>): Promise<T> {
  const verrou = join(tmpdir(), `encave-e2e-${email}`);
  for (;;) {
    try {
      mkdirSync(verrou);
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      // Un parcours tué en route ne rend pas la main : passé la durée d'un parcours, on la reprend.
      const pris = statSync(verrou, { throwIfNoEntry: false });
      if (pris && Date.now() - pris.mtimeMs > 30_000) rmSync(verrou, { recursive: true, force: true });
      else await new Promise((r) => setTimeout(r, 50));
    }
  }
  try {
    return await faire();
  } finally {
    rmSync(verrou, { recursive: true, force: true });
  }
}

/** Se connecter à la cave de démonstration : son code s'affiche à l'écran (D-075). */
export async function seConnecter(page: Page, email: string, suite?: string) {
  await page.goto(suite ? `/connexion?suite=${encodeURIComponent(suite)}` : "/connexion");
  await seulSurLeCompte(email, async () => {
    await page.getByLabel("Adresse e-mail").fill(email);
    await page.getByRole("button", { name: "Recevoir mon code" }).click();
    const bandeau = page.getByText(/Cave de démonstration : ton code est \d{3} \d{3}/);
    await expect(bandeau).toBeVisible();
    const code = (await bandeau.textContent())!.match(/(\d{3}) (\d{3})/)!.slice(1).join("");
    // Le code s'envoie tout seul au 6e chiffre (D-099) : on ne touche pas « Entrer ».
    await page.getByLabel("Chiffre 1 sur 6").fill(code);
    await page.waitForURL(/\/cave\//);
  });
}
