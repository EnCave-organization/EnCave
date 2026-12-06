import { ExternalLink } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { configPaiement } from "@/connecteurs/paiement/prestataire";
import { lireCompte, type EtatCompte } from "@/connecteurs/paiement/stripe";
import { noterEtatCompte } from "@/db/compte-paiement";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { recommencerStripeAction, relierStripeAction } from "./actions";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Paiement · Réglages · EnCave" };

const ERREURS: Record<string, string> = {
  config: "Le paiement en ligne n'est pas encore branché chez EnCave. Rien à faire de ton côté.",
  stripe: "Stripe n'a pas répondu. Réessaie dans un instant.",
};

/**
 * E8.6 — Réglages, Paiement en ligne (maquette : reglages/paiement). Le propriétaire relie le compte Stripe
 * de la cave par l'inscription hébergée chez Stripe (D-083). L'argent arrive chez la cave ; EnCave ne le touche jamais.
 */
export default async function PageReglagesPaiement({ params, searchParams }: PageProps<"/cave/[slug]/reglages/paiement">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "reglages_paiement");
  const config = configPaiement();
  let etat: EtatCompte = { pret: cave.paiementPret, twint: cave.paiementTwint, inscriptionFaite: cave.paiementPret };
  // Pas encore prêt (ou retour de l'inscription) : on demande à Stripe où en est le compte. Sinon, la base suffit (avis de Stripe).
  if (config.mode !== "simulation" && cave.paiementCompte && (!cave.paiementPret || q.retour === "1")) {
    try {
      etat = await lireCompte(cave.paiementCompte);
      await noterEtatCompte(cave.id, etat);
    } catch (e) {
      console.error("Stripe : état du compte illisible.", e instanceof Error ? e.message : e);
    }
  }
  const erreur = messageDe(ERREURS, q.erreur);
  const relie = !!cave.paiementCompte;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Paiement en ligne</h1>
          <p className="sum">L&apos;argent des visiteurs arrive directement sur le compte Stripe de la cave. EnCave ne le détient jamais et ne prend aucune commission.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="paiement" role={cave.acces.role} />
      {config.mode === "simulation" && (
        <div className="banner banner--info">
          <span className="t">
            <b>Mode essai</b>
            Les paiements sont simulés : aucun argent ne bouge.
          </span>
        </div>
      )}
      {config.mode === "test" && (
        <div className="banner banner--info">
          <span className="t">
            <b>Mode test</b>
            Stripe est branché en test : les visiteurs voient la vraie page de paiement, mais aucun argent réel ne bouge.
          </span>
        </div>
      )}
      {erreur && (
        <p role="alert" className="banner banner--warn">
          {erreur}
        </p>
      )}
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Compte de paiement</h2>
            <div className="line">
              <span className="t">
                <b>Stripe</b>
                <span>
                  {etat.pret
                    ? "Les visiteurs paient en ligne sur ton compte. Stripe te verse l'argent sur ton compte bancaire."
                    : relie
                      ? "Ton inscription chez Stripe n'est pas terminée : il manque encore des informations sur la cave ou ton compte bancaire."
                      : "Relie ton compte pour encaisser à la réservation. L'inscription se fait chez Stripe, en quelques minutes : la cave, ton identité et ton compte bancaire (IBAN)."}
                </span>
              </span>
              {etat.pret ? <span className="ec-pill ec-pill--ok">Relié</span> : relie ? <span className="ec-pill ec-pill--attention">Inscription à terminer</span> : <span className="ec-pill ec-pill--neutral">Pas relié</span>}
            </div>
            {!etat.pret && config.mode !== "simulation" && (
              <form action={relierStripeAction.bind(null, slug)} className="sh-foot" style={{ marginTop: "var(--space-3)" }}>
                <button type="submit" className="ec-btn ec-btn--primary">
                  {relie ? "Terminer l'inscription chez Stripe" : "Relier mon compte Stripe"}
                </button>
                <AttenteEnvoi />
              </form>
            )}
            {!etat.pret && relie && config.mode !== "simulation" && (
              <form action={recommencerStripeAction.bind(null, slug)} style={{ marginTop: "var(--space-3)" }}>
                <p className="muted">Bloqué chez Stripe (mot de passe oublié, mauvaise adresse e-mail) ? Recommence avec un nouveau compte : chez Stripe, mets ton adresse e-mail à toi.</p>
                <button type="submit" className="ec-btn" style={{ marginTop: "var(--space-2)" }}>
                  Recommencer avec un autre compte Stripe
                </button>
              </form>
            )}
            {etat.pret && (
              <p style={{ marginTop: "var(--space-3)" }}>
                <a className="ec-btn" href="https://dashboard.stripe.com/" target="_blank" rel="noopener noreferrer">
                  <Icone icone={ExternalLink} />
                  Ouvrir mon tableau de bord Stripe
                </a>
              </p>
            )}
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Moyens de paiement</h2>
            <div className="line">
              <span className="t">
                <b>Cartes</b>
                <span>Visa, Mastercard, cartes de débit.</span>
              </span>
              <span className={`ec-pill ${etat.pret ? "ec-pill--ok" : "ec-pill--neutral"}`}>{etat.pret ? "Actif" : "Après l'inscription"}</span>
            </div>
            <div className="line">
              <span className="t">
                <b>TWINT</b>
                <span>Stripe valide TWINT cave par cave : il lui faut tes mentions légales, tes conditions générales de vente et des prix en CHF sur ta page de réservation.</span>
              </span>
              <span className={`ec-pill ${etat.twint ? "ec-pill--ok" : "ec-pill--attention"}`}>{etat.twint ? "Actif" : "En attente de Stripe"}</span>
            </div>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card" id="sans-stripe">
            <h2 className="ec-card-title">Tu peux t&apos;en passer</h2>
            <p className="muted">
              Stripe est facultatif. Si tu préfères encaisser au caveau, ne relie rien : garde le paiement sur place pour tes offres (c&apos;est le réglage de départ) et les visiteurs réservent sans payer en ligne.
            </p>
            <p className="muted" style={{ marginTop: "var(--space-2)" }}>
              {etat.pret
                ? "Une offre peut toujours rester « sur place » : tu choisis offre par offre, dans sa fiche, à la rubrique Paiement."
                : "En attendant, une offre réglée en ligne se réserve quand même : le visiteur paie sur place. Aucune réservation n'est refusée faute de Stripe."}
            </p>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Les frais</h2>
            <p className="muted">
              Stripe prend ses frais sur chaque paiement, directement sur ton compte : TWINT 1,9 % + 0,30 CHF, les cartes selon le tarif Stripe. EnCave ne prend rien sur tes ventes.
            </p>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Remboursements</h2>
            <p className="muted">Ils partent de ton compte Stripe, tout seuls à l&apos;annulation selon les conditions de l&apos;offre, ou depuis la fiche d&apos;une réservation.</p>
          </section>
        </aside>
      </div>
    </>
  );
}
