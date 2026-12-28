/** Chargé à la première erreur seulement (`src/instrumentation.ts`). Le client nu : il n'observe ni les requêtes, ni la base. */
import { defaultStackParser, makeNodeTransport, NodeClient, Scope } from "@sentry/nextjs";
import { codeDe, REGLAGES } from "./evenement";

const client = new NodeClient({ ...REGLAGES, transport: makeNodeTransport, stackParser: defaultStackParser });
client.init();

export async function envoyer(erreur: unknown, ecran: string, origine: string) {
  const portee = new Scope();
  portee.setTags({ ecran, origine, code: codeDe(erreur) });
  client.captureException(erreur, undefined, portee);
  // Vercel peut geler la fonction dès la réponse partie : on attend l'envoi, deux secondes au plus.
  await client.flush(2000);
}
