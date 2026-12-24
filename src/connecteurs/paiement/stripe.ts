/**
 * E8 — Stripe Connect (D-083). Paiements directs : chaque appel porte le compte de la cave (`stripeAccount`),
 * l'encaissement et le remboursement se font chez elle. Les frais Stripe sont à sa charge (`fees.payer = account`),
 * les pertes chez Stripe, et elle a son propre tableau de bord Stripe complet.
 *
 * Tous ces appels sont lents (réseau) : on les fait hors transaction (D-057).
 * Aucune clé ici : elle vient de `STRIPE_SECRET_KEY` (Vercel), lue par `configPaiement`.
 */
import Stripe from "stripe";
import { configPaiement } from "./prestataire";
import type { MoyenPaiement } from "@/domaine/paiement/choix";
import type { Langue } from "@/domaine/offres/choix";

let client: Stripe | null = null;
let cleClient: string | null = null;

/** Le client Stripe, créé à la demande (jamais au chargement : le build n'a pas toujours la clé). */
export function stripe(): Stripe {
  const { cle } = configPaiement();
  if (!cle) throw new Error("Stripe n'est pas configuré (STRIPE_SECRET_KEY).");
  if (!client || cleClient !== cle) {
    client = new Stripe(cle, { maxNetworkRetries: 2, timeout: 20_000, appInfo: { name: "EnCave" } });
    cleClient = cle;
  }
  return client;
}

/* ---------- Le compte de la cave ---------- */

export type EtatCompte = { pret: boolean; twint: boolean; inscriptionFaite: boolean };

export function etatDepuisCompte(a: Pick<Stripe.Account, "charges_enabled" | "details_submitted" | "capabilities">): EtatCompte {
  return { pret: !!a.charges_enabled, twint: a.capabilities?.twint_payments === "active", inscriptionFaite: !!a.details_submitted };
}

/**
 * Le compte connecté de la cave, en Suisse. TWINT est demandé dès la création ; Stripe le valide cave par cave
 * (mentions légales, conditions générales, prix en CHF sur la page de réservation).
 */
export async function creerCompte(cave: { id: string; nom: string; email: string | null; site?: string }, essai = 0): Promise<string> {
  const a = await stripe().accounts.create(
    {
      country: "CH",
      default_currency: "chf",
      ...(cave.email ? { email: cave.email } : {}),
      // Le site que Stripe relit pour valider TWINT : la page de réservation EnCave de la cave, qui porte ses mentions et conditions.
      business_profile: { name: cave.nom, mcc: "5921", ...(cave.site ? { url: cave.site } : {}) },
      controller: { fees: { payer: "account" }, losses: { payments: "stripe" }, requirement_collection: "stripe", stripe_dashboard: { type: "full" } },
      // Stripe exige « transfers » avec « card_payments » (vu en test le 4.12.2026) ; EnCave ne fait aucun transfert.
      capabilities: { card_payments: { requested: true }, transfers: { requested: true }, twint_payments: { requested: true } },
      metadata: { encave_cave: cave.id },
    },
    // Un nouvel essai (compte précédent abandonné) prend une nouvelle clé, sinon Stripe rendrait l'ancien compte.
    { idempotencyKey: `encave-compte-2-${cave.id}${essai ? `-${essai}` : ""}` },
  );
  return a.id;
}

/** Le lien d'inscription hébergée chez Stripe (valable quelques minutes, à usage unique). */
export async function lienInscription(compte: string, retour: string, rafraichir: string): Promise<string> {
  const l = await stripe().accountLinks.create({ account: compte, type: "account_onboarding", return_url: retour, refresh_url: rafraichir });
  return l.url;
}

export async function lireCompte(compte: string): Promise<EtatCompte> {
  return etatDepuisCompte(await stripe().accounts.retrieve(compte));
}

/* ---------- Le paiement du visiteur (Checkout) ---------- */

export type SessionLue = {
  id: string;
  etat: "payee" | "ouverte" | "expiree" | "attente";
  url: string | null;
  paymentIntent: string | null;
  moyen: MoyenPaiement | null;
  paiementId: string | null;
};

export function lireSessionObjet(s: Stripe.Checkout.Session): SessionLue {
  const pi = s.payment_intent;
  const piId = typeof pi === "string" ? pi : (pi?.id ?? null);
  const pm = typeof pi === "object" && pi ? pi.payment_method : null;
  const type = typeof pm === "object" && pm ? pm.type : null;
  const etat = s.status === "complete" ? (s.payment_status === "paid" ? "payee" : "attente") : s.status === "open" ? "ouverte" : "expiree";
  return { id: s.id, etat, url: s.url, paymentIntent: piId, moyen: type === "twint" ? "twint" : type ? "carte" : null, paiementId: s.metadata?.encave_paiement ?? null };
}

export type DemandeSession = {
  compte: string;
  montantCentimes: number;
  description: string;
  langue: Langue;
  succes: string;
  annulation: string;
  expireLe: Date;
  paiementId: string;
  reservationId: string;
};

/** Une page de paiement Stripe, en CHF, au nom de la cave : TWINT (une fois validé pour elle) et carte. */
export async function creerSession(d: DemandeSession): Promise<SessionLue> {
  const s = await stripe().checkout.sessions.create(
    {
      mode: "payment",
      currency: "chf",
      // Un filtre sur ce que Stripe propose pour ce compte : TWINT n'apparaît qu'une fois validé pour la cave.
      allowed_payment_method_types: ["twint", "card"],
      line_items: [{ quantity: 1, price_data: { currency: "chf", unit_amount: d.montantCentimes, product_data: { name: d.description } } }],
      locale: d.langue,
      success_url: d.succes,
      cancel_url: d.annulation,
      expires_at: Math.floor(d.expireLe.getTime() / 1000),
      client_reference_id: d.paiementId,
      metadata: { encave_paiement: d.paiementId, encave_reservation: d.reservationId },
      payment_intent_data: { description: d.description, metadata: { encave_paiement: d.paiementId, encave_reservation: d.reservationId } },
    },
    { stripeAccount: d.compte },
  );
  return lireSessionObjet(s);
}

export async function lireSession(compte: string, id: string): Promise<SessionLue> {
  return lireSessionObjet(await stripe().checkout.sessions.retrieve(id, { expand: ["payment_intent.payment_method"] }, { stripeAccount: compte }));
}

/* ---------- Le remboursement ---------- */

export type RemboursementFait = { id: string; etat: "reussi" | "echoue"; differe?: boolean };

/** Un remboursement sur le compte de la cave. La clé d'idempotence (la ligne EnCave) empêche tout double remboursement. */
export async function rembourser(compte: string, paymentIntent: string, montantCentimes: number, cle: string): Promise<RemboursementFait> {
  const r = await stripe().refunds.create({ payment_intent: paymentIntent, amount: montantCentimes }, { stripeAccount: compte, idempotencyKey: `encave-remboursement-${cle}` });
  // L'état comptable reste inchangé. Pour le visiteur, seul « succeeded » vaut confirmation.
  const echec = r.status === "failed" || r.status === "canceled";
  return { id: r.id, etat: echec ? "echoue" : "reussi", differe: !echec && r.status !== "succeeded" };
}

/* ---------- Les avis de Stripe (webhook) ---------- */

export const EVENEMENTS = ["checkout.session.completed", "checkout.session.async_payment_succeeded", "account.updated"] as const;

/**
 * Un avis de Stripe digne de confiance. Avec `STRIPE_WEBHOOK_SECRET`, on vérifie la signature ;
 * sans lui, on relit l'événement chez Stripe par son identifiant : seul Stripe peut le rendre (D-083).
 */
export async function avisVerifie(corps: string, signature: string | null, env: Record<string, string | undefined> = process.env): Promise<Stripe.Event> {
  const secret = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (secret) return stripe().webhooks.constructEvent(corps, signature ?? "", secret);
  const brut = JSON.parse(corps) as { id?: unknown; account?: unknown };
  if (typeof brut.id !== "string" || !brut.id.startsWith("evt_")) throw new Error("Avis Stripe illisible.");
  const compte = typeof brut.account === "string" ? brut.account : undefined;
  return stripe().events.retrieve(brut.id, {}, compte ? { stripeAccount: compte } : undefined);
}

/** Crée, ou remet à jour, l'adresse où Stripe envoie les avis des comptes des caves. Idempotent. */
export async function installerWebhook(url: string): Promise<"cree" | "a_jour" | "mis_a_jour"> {
  const s = stripe();
  const existants = await s.webhookEndpoints.list({ limit: 100 });
  const trouve = existants.data.find((w) => w.url === url && w.status !== "disabled");
  const voulus = [...EVENEMENTS];
  if (!trouve) {
    await s.webhookEndpoints.create({ url, connect: true, enabled_events: voulus, description: "EnCave : paiements des caves (Connect)" });
    return "cree";
  }
  const manque = voulus.some((e) => !trouve.enabled_events.includes(e));
  if (!manque) return "a_jour";
  await s.webhookEndpoints.update(trouve.id, { enabled_events: voulus });
  return "mis_a_jour";
}
