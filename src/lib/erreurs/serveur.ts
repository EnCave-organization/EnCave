/** Chargé à la première erreur seulement (`src/instrumentation.ts`). Le client nu : il n'observe ni les requêtes, ni la base. */
import { defaultStackParser, makeNodeTransport, NodeClient, Scope } from "@sentry/nextjs";
import { codeDe, REGLAGES, sansValeurs } from "./evenement";

const client = new NodeClient({ ...REGLAGES, transport: makeNodeTransport, stackParser: defaultStackParser });
client.init();

export async function envoyer(erreur: unknown, ecran: string, origine: string) {
  const portee = new Scope();
  portee.setTags({ ecran, origine, code: codeDe(erreur) });
  client.captureException(sansValeurs(erreur), undefined, portee);
  await client.flush(2000);
}
