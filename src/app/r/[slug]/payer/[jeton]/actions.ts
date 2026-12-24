/**
 * E8.2 — Le visiteur paie.
 * - Simulation (mode essai, D-079) : le geste confirme le paiement comme le ferait l'avis de Stripe.
 * - Stripe (D-083) : le geste ouvre la page de paiement Stripe de la cave ; seul Stripe confirme ensuite.
 * Tout est revérifié en base (délai, places) au moment même.
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCavePublique } from "@/db/offres";
import { confirmerPaiement, ouvrirPaiementStripe } from "@/db/paiements";
import { adresseApp } from "@/db/notifications";
import { SaisieReservationRefusee } from "@/db/reservations";
import { configPaiement } from "@/connecteurs/paiement/prestataire";
import { MOYENS_PAIEMENT, type MoyenPaiement } from "@/domaine/paiement/choix";

function suiteDe(fd: FormData): string {
  const suite = new URLSearchParams();
  for (const k of ["lang", "cadre"]) {
    const v = String(fd.get(k) ?? "");
    if (v) suite.set(k, v);
  }
  return suite.size ? `?${suite}` : "";
}

export async function payer(slug: string, jeton: string, moyen: MoyenPaiement, fd: FormData) {
  "use server";
  redirect(await destinationPaiement(slug, jeton, moyen, fd));
}

export async function destinationPaiement(slug: string, jeton: string, moyen: MoyenPaiement, fd: FormData) {
  // Ce geste ne vaut paiement qu'en simulation ; jamais quand l'argent est réel.
  if (configPaiement().mode === "reel") return `/r/${slug}/payer/${jeton}`;
  const cave = await trouverCavePublique(slug);
  if (!cave?.demonstration || !(MOYENS_PAIEMENT as readonly string[]).includes(moyen)) return `/r/${slug}`;
  const q = suiteDe(fd);
  let issue: "payee" | "expiree";
  try {
    issue = await confirmerPaiement(cave, jeton, moyen, new Date());
  } catch (e) {
    if (e instanceof SaisieReservationRefusee) return `/r/${slug}/payer/${jeton}${q}`;
    throw e;
  }
  if (issue === "expiree") return `/r/${slug}/payer/${jeton}${q}`;
  // La confirmation (avec le reçu) et l'alerte à la cave partent juste après (mode essai : rien ne part).
  envoyerBientot(cave.id);
  revalidatePath(`/cave/${slug}`, "layout");
  return `/r/${slug}/merci/${jeton}${q}`;
}

/** Stripe : le visiteur part sur la page de paiement de la cave (TWINT ou carte), puis revient par `retour`. */
export async function payerAvecStripe(slug: string, jeton: string, fd: FormData) {
  "use server";
  redirect(await destinationStripe(slug, jeton, fd));
}

export async function destinationStripe(slug: string, jeton: string, fd: FormData) {
  const cave = await trouverCavePublique(slug);
  if (!cave || (!cave.demonstration && configPaiement().mode !== "reel")) return `/r/${slug}`;
  const q = suiteDe(fd);
  const ici = `${adresseApp()}/r/${slug}/payer/${jeton}`;
  const retour = new URLSearchParams(q.slice(1));
  const succes = `${ici}/retour?${retour.size ? `${retour}&` : ""}session={CHECKOUT_SESSION_ID}`;
  const o = await ouvrirPaiementStripe(cave, jeton, { succes, annulation: `${ici}${q}` }, new Date());
  if ("url" in o) return o.url;
  if (o.refus === "payee") return `/r/${slug}/merci/${jeton}${q}`;
  return `/r/${slug}/payer/${jeton}${q}${q ? "&" : "?"}erreur=${o.refus}`;
}
