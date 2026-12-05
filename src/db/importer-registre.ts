/**
 * Importe `caves/registre.csv` dans la table `registre_caves` (D-099).
 * Lancé au build (`pnpm build`, après les migrations) et à la main : `pnpm registre:importer`.
 * Sans base configurée, ne fait rien. Idempotent.
 */
import { connecter } from "./client";
import { importerRegistreDuDepot } from "./registre";

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) {
  console.log("Registre : aucune base configurée, rien à faire.");
} else {
  const b = connecter(url);
  importerRegistreDuDepot(b)
    .then((n) => console.log(`Registre : ${n} caves à jour.`))
    .catch((e) => {
      console.error("Registre : échec.", e);
      process.exit(1);
    })
    .finally(() => b.$client.end());
}
