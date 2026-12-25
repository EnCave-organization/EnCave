/**
 * E6.1 — WhatsApp relié (D-113) : règles pures. La cave garde son application WhatsApp Business ;
 * son numéro est aussi relié à EnCave par l'API Cloud de Meta (« coexistence »). Les messages des visiteurs
 * arrivent dans Demandes, et la réponse validée part de son propre numéro.
 * Rien n'envoie ici : l'envoi passe par `src/connecteurs/whatsapp/client.ts`, derrière le garde-fou ci-dessous.
 */
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { MODE_ENVOI_PAR_DEFAUT, MODES_ENVOI, type ModeEnvoi } from "@/domaine/notifications/choix";

export const REGLAGES_WHATSAPP = {
  /** Version de l'API Graph de Meta, changeable sans code (`WHATSAPP_VERSION_API`). */
  versionApi: "v24.0",
  /** Meta n'accepte une réponse libre que dans les 24 heures qui suivent le dernier message du visiteur. */
  fenetreHeures: 24,
  delaiMs: 10_000,
  /** Un message vocal plus long n'est pas transcrit (coût, délai) : la cave l'écoute sur son téléphone. */
  audioMaxOctets: 5_000_000,
} as const;

/* ---------- Réglage (garde-fou D-064, appliqué à WhatsApp) ---------- */

export type ConfigWhatsApp = {
  mode: ModeEnvoi;
  numerosTest: string[];
  appId: string | null;
  configId: string | null;
  secretApp: string | null;
  jetonVerification: string | null;
  cle: Buffer | null;
  versionApi: string;
};

/**
 * Lit le réglage. Mode `essai` par défaut : la réponse est préparée, rien ne part. `test` : ne part que vers
 * les numéros de `WHATSAPP_NUMEROS_TEST`. `reel` : vers tous, seulement sur décision de Sam.
 * Un réglage incomplet retombe en essai.
 */
export function configWhatsApp(env: Record<string, string | undefined>): ConfigWhatsApp {
  const t = (k: string) => env[k]?.trim() || null;
  const cleBrute = t("WHATSAPP_CLE");
  const cle = cleBrute ? Buffer.from(cleBrute, "base64") : null;
  const numerosTest = (env.WHATSAPP_NUMEROS_TEST ?? "").split(",").map(normaliserNumero).filter(Boolean);
  const voulu = (env.WHATSAPP_MODE ?? "").trim() as ModeEnvoi;
  const appId = t("WHATSAPP_APP_ID");
  const secretApp = t("WHATSAPP_APP_SECRET");
  const complet = !!appId && !!secretApp && cle?.length === 32 && (voulu !== "test" || numerosTest.length > 0);
  const mode = MODES_ENVOI.includes(voulu) && (voulu === MODE_ENVOI_PAR_DEFAUT || complet) ? voulu : MODE_ENVOI_PAR_DEFAUT;
  return {
    mode,
    numerosTest,
    appId,
    configId: t("WHATSAPP_CONFIG_ID"),
    secretApp,
    jetonVerification: t("WHATSAPP_JETON_VERIFICATION"),
    cle: cle?.length === 32 ? cle : null,
    versionApi: t("WHATSAPP_VERSION_API") ?? REGLAGES_WHATSAPP.versionApi,
  };
}

/** Une cave de démonstration n'écrit jamais à un vrai numéro, même en réel (comme `configPourCave` pour les e-mails). */
export function configWhatsAppPourCave(c: ConfigWhatsApp, demonstration: boolean): ConfigWhatsApp {
  if (!demonstration || c.mode !== "reel") return c;
  return { ...c, mode: c.numerosTest.length ? "test" : "essai" };
}

/** La cave peut relier son WhatsApp seulement quand l'application Meta d'EnCave est branchée. */
export const reliable = (c: ConfigWhatsApp) => !!(c.appId && c.configId && c.secretApp && c.cle);

/** « +41 79 123 45 67 », « 0041791234567 », « 41791234567 », « 079 123 45 67 » (Suisse) → « +41791234567 ». */
export function normaliserNumero(n: string): string {
  const chiffres = n
    .replace(/[^\d+]/g, "")
    .replace(/^00/, "+")
    .replace(/^0/, "+41");
  if (!chiffres) return "";
  return chiffres.startsWith("+") ? chiffres : `+${chiffres}`;
}

export type DecisionWhatsApp = "envoyer" | "simuler" | "retenir" | "fenetre_fermee";

/** Ce qu'on fait d'une réponse WhatsApp vers ce numéro, reçue à `recueLe`. */
export function decisionWhatsApp(c: ConfigWhatsApp, numero: string, recueLe: Date, maintenant: Date): DecisionWhatsApp {
  if (!fenetreOuverte(recueLe, maintenant)) return "fenetre_fermee";
  if (c.mode === "essai") return "simuler";
  if (c.mode === "test" && !c.numerosTest.includes(normaliserNumero(numero))) return "retenir";
  return "envoyer";
}

export const fenetreOuverte = (recueLe: Date, maintenant: Date) => maintenant.getTime() - recueLe.getTime() < REGLAGES_WHATSAPP.fenetreHeures * 3_600_000;

/** Ce que la fiche de la demande dit d'une réponse qui n'est pas partie. */
export const RAISON_WHATSAPP: Record<Exclude<DecisionWhatsApp, "envoyer">, string> = {
  simuler: "Mode essai : rien n'est parti sur WhatsApp.",
  retenir: "Mode test : ce numéro n'est pas un numéro de test, rien n'est parti.",
  fenetre_fermee: "Plus de 24 heures depuis son message : WhatsApp refuse une réponse libre. Copie-la dans WhatsApp.",
};

/* ---------- Webhook de Meta ---------- */

/** Meta signe chaque appel (en-tête `X-Hub-Signature-256`) avec le secret de l'application. */
export function signatureValide(corps: string, entete: string | null, secret: string): boolean {
  if (!entete?.startsWith("sha256=")) return false;
  const attendu = createHmac("sha256", secret).update(corps, "utf8").digest();
  const recu = Buffer.from(entete.slice(7), "hex");
  return recu.length === attendu.length && timingSafeEqual(recu, attendu);
}

/** Un message d'un visiteur à la cave. `audio` : l'identifiant du message vocal à télécharger. */
export type MessageEntrant = { numeroId: string; id: string; de: string; nom: string; texte: string; audio: string | null; recuLe: Date };
/** La cave a écrit elle-même depuis son téléphone (coexistence : `smb_message_echoes`). */
export type EchoCave = { numeroId: string; a: string };

type Valeur = {
  metadata?: { phone_number_id?: string };
  contacts?: { wa_id?: string; profile?: { name?: string } }[];
  messages?: Message[];
  message_echoes?: { to?: string }[];
};
type Message = {
  id?: string;
  from?: string;
  timestamp?: string;
  type?: string;
  text?: { body?: string };
  button?: { text?: string };
  interactive?: { button_reply?: { title?: string }; list_reply?: { title?: string } };
  audio?: { id?: string };
  image?: { caption?: string };
  document?: { caption?: string };
  video?: { caption?: string };
};

/** Le texte lisible d'un message, ou `null` s'il n'y a rien à lire (réaction, autocollant, position…). */
function texteDe(m: Message): string | null {
  const t = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? m.image?.caption ?? m.document?.caption ?? m.video?.caption;
  return t?.trim() || null;
}

/** Lit un appel du webhook : les messages des visiteurs et les échos de la cave. Tout le reste est ignoré. */
export function lireWebhook(corps: unknown): { messages: MessageEntrant[]; echos: EchoCave[] } {
  const messages: MessageEntrant[] = [];
  const echos: EchoCave[] = [];
  const entrees = (corps as { entry?: { changes?: { field?: string; value?: Valeur }[] }[] })?.entry;
  for (const entree of Array.isArray(entrees) ? entrees : []) {
    for (const ch of Array.isArray(entree?.changes) ? entree.changes : []) {
      const v = ch?.value;
      const numeroId = v?.metadata?.phone_number_id;
      if (!numeroId) continue;
      if (ch.field === "smb_message_echoes") {
        for (const e of v.message_echoes ?? []) if (e.to) echos.push({ numeroId, a: normaliserNumero(e.to) });
        continue;
      }
      if (ch.field !== "messages") continue;
      for (const m of v.messages ?? []) {
        if (!m.id || !m.from) continue;
        const audio = m.type === "audio" ? (m.audio?.id ?? null) : null;
        const texte = texteDe(m);
        if (!texte && !audio) continue;
        const nom = v.contacts?.find((c) => c.wa_id === m.from)?.profile?.name ?? "";
        const secondes = Number(m.timestamp);
        messages.push({ numeroId, id: m.id, de: normaliserNumero(m.from), nom, texte: texte ?? "", audio, recuLe: Number.isFinite(secondes) && secondes > 0 ? new Date(secondes * 1000) : new Date() });
      }
    }
  }
  return { messages, echos };
}

/* ---------- Le jeton de la cave, chiffré en base ---------- */

/** AES-256-GCM. Le jeton d'accès au WhatsApp de la cave ne s'écrit jamais en clair dans la base. */
export function chiffrer(texte: string, cle: Buffer): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cle, iv);
  const donnees = Buffer.concat([c.update(texte, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), donnees].map((b) => b.toString("base64")).join(".");
}

export function dechiffrer(chiffre: string, cle: Buffer): string {
  const [iv, tag, donnees] = chiffre.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", cle, iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(donnees), d.final()]).toString("utf8");
}
