/**
 * OpenRouter : toute l'IA de l'application passe par lui (D-042), sur les crédits de Sam.
 * Chaque appel refuse les fournisseurs qui gardent ou réutilisent les données
 * (docs/technique/architecture.md, section IA ; https://openrouter.ai/docs/guides/privacy/logging).
 * Adresse européenne d'OpenRouter (D-129) : la demande est traitée dans l'UE, l'EEE, le Royaume-Uni ou la Suisse
 * (https://openrouter.ai/docs/guides/features/in-region-routing).
 */

const ADRESSE = "https://eu.openrouter.ai/api/v1/chat/completions";
const ADRESSE_TRANSCRIPTION = "https://eu.openrouter.ai/api/v1/audio/transcriptions";
/** Aucun fournisseur qui garde ou réutilise les données (docs/technique/architecture.md, section IA). */
const CONFIDENTIALITE = { data_collection: "deny", zdr: true } as const;
/**
 * Mistral 5 Flash raisonne toujours, et « high » par défaut : plus lent et plus cher en sortie (D-129).
 * Nos tâches sont courtes (traduire, extraire) : effort « low ».
 */
const RAISONNEMENT = { effort: "low" } as const;

export class ErreurIA extends Error {}

/** Les pauses entre deux essais quand le fournisseur est saturé : trois essais au plus. */
const PAUSES_MS = [1_500, 4_000];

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
  attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
}: {
  modele: string;
  messages: Message[];
  nomSchema: string;
  schema: object;
  delaiMs: number;
  cle?: string;
  appel?: typeof fetch;
  attendre?: (ms: number) => Promise<void>;
}): Promise<T> {
  if (!cle) throw new ErreurIA("La clé OpenRouter n'est pas configurée.");
  // Un fournisseur saturé (429) ou en panne passagère (5xx) : on réessaie, dans le délai donné (journal de production, 3.12.2026).
  const fin = Date.now() + delaiMs;
  let reponse: Response | null = null;
  for (let essai = 0; ; essai++) {
    const reste = fin - Date.now();
    try {
      reponse = await appel(ADRESSE, {
        method: "POST",
        headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json", "X-Title": "EnCave" },
        body: JSON.stringify({
          model: modele,
          messages,
          response_format: { type: "json_schema", json_schema: { name: nomSchema, strict: true, schema } },
          provider: CONFIDENTIALITE,
          reasoning: RAISONNEMENT,
        }),
        signal: AbortSignal.timeout(Math.max(1, reste)),
      });
    } catch (e) {
      console.error(`OpenRouter injoignable (${modele}, ${nomSchema}) : ${e instanceof Error ? e.name : "erreur"}`);
      throw new ErreurIA("L'IA n'a pas répondu à temps.");
    }
    if (reponse.ok) break;
    // La raison d'OpenRouter (modèle inconnu, schéma refusé, crédit épuisé…) va au journal de Vercel, jamais à l'écran.
    const raison = (await reponse.text().catch(() => "")).slice(0, 500);
    console.error(`OpenRouter ${reponse.status} (${modele}, ${nomSchema}, essai ${essai + 1}) : ${raison}`);
    const pause = PAUSES_MS[essai];
    const passager = reponse.status === 429 || reponse.status >= 500;
    if (!passager || pause === undefined || Date.now() + pause > fin - 1000) throw new ErreurIA(`L'IA a refusé la demande (${reponse.status}).`);
    await attendre(pause);
  }
  const corps = (await reponse.json()) as { choices?: { message?: { content?: string } }[] };
  const contenu = corps.choices?.[0]?.message?.content;
  if (!contenu) throw new ErreurIA("L'IA n'a rien renvoyé.");
  try {
    return JSON.parse(contenu) as T;
  } catch {
    throw new ErreurIA("La réponse de l'IA est illisible.");
  }
}

/** Transcrit un message vocal (https://openrouter.ai/docs/guides/overview/multimodal/stt). */
export async function transcrire({
  modele,
  audio,
  format,
  langue,
  motsCles,
  delaiMs,
  cle = process.env.OPENROUTER_API_KEY,
  appel = fetch,
}: {
  modele: string;
  audio: Blob;
  format: string;
  langue: string;
  motsCles: readonly string[];
  delaiMs: number;
  cle?: string;
  appel?: typeof fetch;
}): Promise<string> {
  if (!cle) throw new ErreurIA("La clé OpenRouter n'est pas configurée.");
  const donnees = Buffer.from(await audio.arrayBuffer()).toString("base64");
  let reponse: Response;
  try {
    reponse = await appel(ADRESSE_TRANSCRIPTION, {
      method: "POST",
      headers: { Authorization: `Bearer ${cle}`, "Content-Type": "application/json", "X-Title": "EnCave" },
      body: JSON.stringify({
        model: modele,
        input_audio: { data: donnees, format },
        // Sans langue (message vocal d'un visiteur) : le service la reconnaît seul.
        ...(langue ? { language: langue } : {}),
        keyterms: motsCles,
        provider: CONFIDENTIALITE,
      }),
      signal: AbortSignal.timeout(delaiMs),
    });
  } catch {
    throw new ErreurIA("L'IA n'a pas répondu à temps.");
  }
  if (!reponse.ok) throw new ErreurIA(`L'IA a refusé la demande (${reponse.status}).`);
  const corps = (await reponse.json()) as { text?: string };
  const texte = corps.text?.trim();
  if (!texte) throw new ErreurIA("L'IA n'a rien entendu dans le message.");
  return texte;
}
