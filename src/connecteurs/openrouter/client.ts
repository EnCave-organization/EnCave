/**
 * OpenRouter : toute l'IA de l'application passe par lui (D-042), sur les crédits de Sam.
 * Chaque appel refuse les fournisseurs qui gardent ou réutilisent les données
 * (docs/architecture.md, section IA ; https://openrouter.ai/docs/guides/privacy/logging).
 */

const ADRESSE = "https://openrouter.ai/api/v1/chat/completions";

export class ErreurIA extends Error {}

export type Message = { role: "system" | "user"; content: string };

/** Demande une réponse JSON conforme au schéma donné. */
export async function demanderJson<T>({
  modele,
  messages,
  nomSchema,
  schema,
  delaiMs,
  cle = process.env.OPENROUTER_API_KEY,
  appel = fetch,
}: {
  modele: string;
  messages: Message[];
  nomSchema: string;
  schema: object;
  delaiMs: number;
  cle?: string;
  appel?: typeof fetch;
}): Promise<T> {
  if (!cle) throw new ErreurIA("La clé OpenRouter n'est pas configurée.");
  let reponse: Response;
  try {
    reponse = await appel(ADRESSE, {
      method: "POST",
      headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json", "X-Title": "EnCave" },
      body: JSON.stringify({
        model: modele,
        messages,
        response_format: { type: "json_schema", json_schema: { name: nomSchema, strict: true, schema } },
        provider: { data_collection: "deny", zdr: true },
      }),
      signal: AbortSignal.timeout(delaiMs),
    });
  } catch {
    throw new ErreurIA("L'IA n'a pas répondu à temps.");
  }
  if (!reponse.ok) throw new ErreurIA(`L'IA a refusé la demande (${reponse.status}).`);
  const corps = (await reponse.json()) as { choices?: { message?: { content?: string } }[] };
  const contenu = corps.choices?.[0]?.message?.content;
  if (!contenu) throw new ErreurIA("L'IA n'a rien renvoyé.");
  try {
    return JSON.parse(contenu) as T;
  } catch {
    throw new ErreurIA("La réponse de l'IA est illisible.");
  }
}
