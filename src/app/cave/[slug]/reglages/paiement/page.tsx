import { ExternalLink } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { compteDuMode, configPaiement, peutRelierStripe } from "@/connecteurs/paiement/prestataire";
import { lireCompte, type EtatCompte } from "@/connecteurs/paiement/stripe";
import { noterEtatCompte } from "@/db/compte-paiement";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { mentionsAction, recommencerStripeAction, relierStripeAction } from "./actions";
import { FORMES_JURIDIQUES, LIBELLES_FORME, LIBELLES_MANQUE, MENTIONS_MAX, manquesTwint } from "@/domaine/caves/mentions";
import { Toast } from "@/composants/toast";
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
  const disponible = peutRelierStripe(cave, config);
  const compte = compteDuMode(cave, config);
  const relie = !!compte;
  let etat: EtatCompte = { pret: relie && cave.paiementPret, twint: relie && cave.paiementTwint, inscriptionFaite: relie && cave.paiementPret };
  // Pas encore prêt (ou retour de l'inscription) : on demande à Stripe où en est le compte. Sinon, la base suffit (avis de Stripe).
  if (compte && (!cave.paiementPret || q.retour === "1")) {
    try {
      etat = await lireCompte(compte);
      await noterEtatCompte(cave.id, etat);
    } catch (e) {
      console.error("Stripe : état du compte illisible.", e instanceof Error ? e.message : e);
    }
  }
  const erreur = messageDe(ERREURS, q.erreur);
  const manques = manquesTwint(cave);
  const test = cave.demonstration && config.mode !== "reel";
  const pret = etat.pret && etat.twint;
  // En démonstration, sans compte prêt, le visiteur essaie TWINT en simulation.
  const essaiTwint = test && (!etat.pret || etat.twint);
  const erreurMentions = typeof q.mentions === "string" ? q.mentions : undefined;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Paiement en ligne</h1>
          <p className="sum">L&apos;argent des visiteurs arrive directement sur le compte Stripe de la cave. EnCave ne le détient jamais et ne prend aucune commission.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="paiement" role={cave.acces.role} />
      {cave.demonstration && config.mode === "simulation" && (
        <div className="banner banner--info">
          <span className="t">
            <b>Mode essai</b>
            Les paiements sont simulés : aucun argent ne bouge.
          </span>
        </div>
      )}
      {cave.demonstration && config.mode === "test" && (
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
                  {!disponible && !cave.demonstration
                    ? "Le paiement en ligne est indisponible. Tes visiteurs paieront sur place."
                    : etat.pret
                    ? test ? "Le compte est relié pour les essais. Aucun argent réel ne bouge." : "Les visiteurs paient en ligne sur ton compte. Stripe te verse l'argent sur ton compte bancaire."
                    : relie
                      ? "Ton inscription chez Stripe n'est pas terminée : il manque encore des informations sur la cave ou ton compte bancaire."
                      : "Relie ton compte pour encaisser à la réservation. L'inscription se fait chez Stripe, en quelques minutes : la cave, ton identité et ton compte bancaire (IBAN)."}
                </span>
              </span>
              {etat.pret ? <span className="ec-pill ec-pill--ok">Relié</span> : relie ? <span className="ec-pill ec-pill--attention">Inscription à terminer</span> : <span className="ec-pill ec-pill--neutral">Pas relié</span>}
            </div>
            {!etat.pret && disponible && (
              <form action={relierStripeAction.bind(null, slug)} className="sh-foot" style={{ marginTop: "var(--space-3)" }}>
                <button type="submit" className="ec-btn ec-btn--primary">
                  {relie ? "Terminer l'inscription chez Stripe" : "Relier mon compte Stripe"}
                </button>
                <AttenteEnvoi />
              </form>
            )}
            {!etat.pret && relie && disponible && (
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
              <span className={`ec-pill ${test ? "ec-pill--info" : etat.pret ? "ec-pill--ok" : "ec-pill--neutral"}`}>{test ? "Actif en test" : etat.pret ? "Actif" : "Après l'inscription"}</span>
            </div>
            <div className="line etat-twint">
              <span className="t">
                <b>TWINT</b>
                <span>Stripe vérifie ta page de réservation avant d’autoriser les paiements réels.</span>
              </span>
              {essaiTwint && <span className="ec-pill ec-pill--info">Actif en test</span>}
              {manques.length > 0 ? (
                <div className="stack-sm">
                  <span className="ec-pill ec-pill--attention">Informations à compléter</span>
                  {manques.some(m => m !== "contact") && <a className="ec-btn" href="#mentions">Compléter les mentions</a>}
                  {manques.includes("contact") && <Lien className="ec-btn" href={`/cave/${slug}/reglages/messages`}>Ajouter un contact</Lien>}
                </div>
              ) : !test && pret ? (
                <span className="ec-pill ec-pill--ok">Prêt pour les paiements réels</span>
              ) : !pret && !essaiTwint && (
                <span className="ec-pill ec-pill--neutral">{relie ? "En attente de Stripe" : "Après l’inscription"}</span>
              )}
            </div>
          </section>
          {/* TWINT (Stripe) : nom légal, forme, adresse complète, contact et conditions, publiés sur la page de réservation. */}
          <section className="ec-card" id="mentions">
            <h2 className="ec-card-title">Mentions légales et conditions</h2>
            <p className="muted">
              Elles s&apos;affichent sur ta page de réservation, dans la langue du visiteur. TWINT les exige avant de s&apos;ouvrir pour ta cave.{" "}
              <a className="lnk" href={`/r/${slug}/conditions`} target="_blank" rel="noopener noreferrer">
                Voir la page
              </a>
            </p>
            {manques.length > 0 ? (
              <div className="banner banner--attention" style={{ marginTop: "var(--space-3)" }}>
                <span className="t">
                  <b>Pour TWINT, il manque encore :</b>
                  {manques.map((m) => (
                    <span key={m} style={{ display: "block" }}>
                      · {LIBELLES_MANQUE[m]}
                    </span>
                  ))}
                </span>
              </div>
            ) : (
              <p className="quiet" style={{ marginTop: "var(--space-3)" }}>
                Toutes les mentions demandées sont sur ta page.
              </p>
            )}
            {erreurMentions && (
              <p role="alert" className="banner banner--warn" style={{ marginTop: "var(--space-3)" }}>
                {erreurMentions}
              </p>
            )}
            <form action={mentionsAction.bind(null, slug)} className="form stack-sm" style={{ marginTop: "var(--space-3)" }}>
              <label className="ec-field">
                <span className="ec-label">Nom légal</span>
                <input className="ec-input" name="raisonSociale" defaultValue={cave.raisonSociale} maxLength={MENTIONS_MAX.raisonSociale} placeholder="Ex. : Claire Dubuis, ou Cave Dubuis SA" />
              </label>
              <label className="ec-field">
                <span className="ec-label">Forme juridique</span>
                <select className="ec-input" name="formeJuridique" defaultValue={cave.formeJuridique}>
                  <option value="">À choisir</option>
                  {FORMES_JURIDIQUES.map((f) => (
                    <option key={f} value={f}>
                      {LIBELLES_FORME[f]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ec-field">
                <span className="ec-label">Adresse de la cave</span>
                <input className="ec-input" name="adresse" defaultValue={cave.adresse} maxLength={MENTIONS_MAX.adresse} required placeholder="Rue et numéro, NPA et localité" />
              </label>
              <label className="ec-field">
                <span className="ec-label">Tes conditions (facultatif)</span>
                <textarea className="ec-input" name="conditions" rows={3} defaultValue={cave.conditionsParticulieres} maxLength={MENTIONS_MAX.conditions} placeholder="Ex. : chiens bienvenus, parking derrière la cave." />
                <span className="quiet">EnCave écrit déjà les règles de réservation, d&apos;annulation et de remboursement de tes offres. Ajoute seulement ce qui t&apos;est propre.</span>
              </label>
              <div>
                <button type="submit" className="ec-btn ec-btn--primary">
                  Enregistrer
                </button>
                <AttenteEnvoi />
              </div>
            </form>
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
      {q.fait === "mentions" && <Toast texte="Mentions enregistrées. Elles sont sur ta page de réservation." />}
    </>
  );
}
