/**
 * Le faux Brevo du terrain « cave ordinaire » (D-146). Chargé par `NODE_OPTIONS=--import` avant l'application,
 * il remplace `fetch` : un e-mail devient un fichier, et tout appel hors de la machine est refusé.
 * Les agendas et Stripe passent par `node:http` : ils ne sont pas filtrés ici.
 */
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const LOCAUX = new Set(["localhost", "127.0.0.1", "[::1]"]);
let numero = 0;

/** Un fichier par e-mail, rangé par date : le testeur le lit comme sa boîte de réception. */
function ecrire(dossier, brut) {
  const e = JSON.parse(brut);
  const date = new Date().toISOString();
  const destinataire = e.to[0].email;
  const nom = `${date.replaceAll(":", "-")}-${String(++numero).padStart(4, "0")}-${destinataire.replace(/[^a-zA-Z0-9@.+_-]/g, "_").slice(0, 100)}.json`;
  const courriel = {
    date,
    de: `${e.sender.name} <${e.sender.email}>`,
    destinataire,
    repondreA: e.replyTo?.email ?? null,
    sujet: e.subject,
    texte: e.textContent,
    pieces: (e.attachment ?? []).map((p) => p.name),
  };
  mkdirSync(dossier, { recursive: true });
  // Écrit à côté puis renommé : un testeur qui surveille le dossier ne lit jamais un fichier à moitié écrit.
  writeFileSync(join(dossier, `.${nom}`), JSON.stringify(courriel, null, 2) + "\n");
  renameSync(join(dossier, `.${nom}`), join(dossier, nom));
  return `<terrain-${numero}@localhost>`;
}

export function fetchDuTerrain(dossier, original) {
  return async (entree, options) => {
    const url = new URL(entree instanceof Request ? entree.url : entree);
    if (!url.protocol.startsWith("http") || LOCAUX.has(url.hostname)) return original(entree, options);
    if (url.origin === "https://api.brevo.com" && url.pathname === "/v3/smtp/email") {
      return Response.json({ messageId: ecrire(dossier, await new Request(entree, options).text()) }, { status: 201 });
    }
    throw new TypeError(`Terrain d'essai : appel à ${url.hostname} refusé, rien ne sort de la machine.`);
  };
}

if (process.env.TERRAIN_COURRIELS) globalThis.fetch = fetchDuTerrain(process.env.TERRAIN_COURRIELS, globalThis.fetch);
