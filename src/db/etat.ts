/** La question que pose `/api/etat` : la base répond-elle ? (`docs/technique/alerte-panne.md`) */
import { Socket } from "node:net";
import { Client } from "pg";

export const DELAI_BASE_MS = 8_000;

let enCours: Promise<void> | undefined;

/**
 * Une connexion à part, jamais une des cinq que partagent les réservations : base figée, une requête sans réponse la garderait.
 * Une seule question à la fois : l'adresse est publique, et chaque passage redemande tant que la base est en panne.
 */
export function interrogerBase(url = process.env.DATABASE_URL, delaiMs = DELAI_BASE_MS): Promise<void> {
  enCours ??= interroger(url, delaiMs).finally(() => {
    enCours = undefined;
  });
  return enCours;
}

async function interroger(url: string | undefined, delaiMs: number) {
  if (!url) throw new Error("DATABASE_URL manque : la base n'est pas configurée.");
  // On tient la prise nous-mêmes : `client.end()` attendrait une réponse que la base figée n'enverra pas.
  const prise = new Socket();
  const client = new Client({ connectionString: url, stream: () => prise });
  // Sans cette écoute, une coupure après la réponse arrêterait le serveur.
  client.on("error", () => {});
  let minuteur: ReturnType<typeof setTimeout> | undefined;
  const tropLong = new Promise<never>((_, refuser) => {
    minuteur = setTimeout(() => refuser(new Error("La base n'a pas répondu à temps.")), delaiMs);
  });
  const question = async () => {
    await client.connect();
    // Le rôle de l'application, le temps de cette requête (comme `sansCave`).
    await client.query("select set_config('role', 'encave_app', true)");
    await client.end();
  };
  try {
    await Promise.race([question(), tropLong]);
  } finally {
    clearTimeout(minuteur);
    prise.destroy();
  }
}
