/** Chargé à la première erreur seulement (`navigateur.ts`). Le client nu : ni traces, ni clics, ni enregistrement d'écran. */
import { BrowserClient, defaultStackParser, makeFetchTransport, Scope } from "@sentry/nextjs";
import { REGLAGES } from "./evenement";

export const client = new BrowserClient({ ...REGLAGES, transport: makeFetchTransport, stackParser: defaultStackParser });
client.init();

export function portee(etiquettes: Record<string, string | undefined>) {
  const s = new Scope();
  s.setTags(etiquettes);
  return s;
}
