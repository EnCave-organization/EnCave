import { after } from "next/server";
import { avisVerifie, etatDepuisCompte } from "@/connecteurs/paiement/stripe";
import { configPaiement } from "@/connecteurs/paiement/prestataire";
import { caveDuCompte, noterEtatCompte } from "@/db/compte-paiement";
import { confirmerPaiementStripe, executerRemboursements } from "@/db/paiements";
import { envoyerPourCaveId } from "@/db/notifications";

/**
 * E8 — Les avis de Stripe (webhook Connect, D-083), pour les comptes des caves :
 * - une page de paiement payée : la réservation est confirmée (même si le visiteur a fermé son téléphone) ;
 * - un compte modifié : EnCave sait s'il accepte les paiements, et si TWINT est actif.
 * Un avis n'est cru que vérifié (signature, ou relu chez Stripe). Réponse 200 vite ; une erreur fait réessayer Stripe.
 */
export const maxDuration = 30;

export async function POST(req: Request) {
  if (configPaiement().mode === "simulation") return new Response("Paiements simulés.", { status: 200 });
  const corps = await req.text();
  let evt;
  try {
    evt = await avisVerifie(corps, req.headers.get("stripe-signature"));
  } catch (e) {
    console.error("Avis Stripe refusé.", e instanceof Error ? e.message : e);
    return new Response("Avis refusé.", { status: 400 });
  }
  const compte = evt.account;
  if (!compte) return new Response("Avis sans compte de cave : ignoré.", { status: 200 });

  if (evt.type === "account.updated") {
    const caveId = await caveDuCompte(compte);
    if (caveId) await noterEtatCompte(caveId, etatDepuisCompte(evt.data.object));
    return new Response("ok");
  }
  if (evt.type === "checkout.session.completed" || evt.type === "checkout.session.async_payment_succeeded") {
    const { issue, caveId } = await confirmerPaiementStripe(compte, evt.data.object.id, new Date());
    if (caveId && (issue === "payee" || issue === "rembourse")) {
      after(async () => {
        await executerRemboursements(caveId, new Date()).catch((e) => console.error("Remboursements : échec, la tâche du soir reprendra.", e));
        await envoyerPourCaveId(caveId, { maintenant: new Date() }).catch((e) => console.error("Envoi des messages : échec, la tâche du soir reprendra.", e));
      });
    }
    return new Response(issue);
  }
  return new Response("Avis ignoré.", { status: 200 });
}
