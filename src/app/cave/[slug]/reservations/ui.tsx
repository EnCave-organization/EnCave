/** Morceaux d'écran des réservations (E3), partagés par la liste, la fiche, l'agenda et les visiteurs. */
import { formaterChf } from "@/domaine/offres/format";
import { estNouvelle, libelleStatut, MESSAGES_RESERVATION, type EtatDevis, type StatutReservation } from "@/domaine/reservations/regles";
import { messageDe } from "@/lib/message";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { confirmer } from "./actions";

const TONS: Record<StatutReservation, string> = {
  demandee: "ec-pill--attention",
  confirmee: "ec-pill--ok",
  annulee_visiteur: "ec-pill--cancel",
  annulee_cave: "ec-pill--cancel",
  venue: "ec-pill--info",
  absente: "ec-pill--neutral",
  a_payer: "ec-pill--attention",
};

/** L'état d'une réservation (design system : Pill). Une demande sur devis dit où elle en est. */
export function Statut({ statut, devis, tenueJusquAu }: { statut: StatutReservation; devis?: EtatDevis | null; tenueJusquAu?: Date | null }) {
  const libelle = statut === "demandee" && devis === "a_chiffrer" ? "À chiffrer" : statut === "demandee" && devis === "envoye" ? "Prix envoyé" : libelleStatut({ statut, tenueJusquAu }, new Date());
  return <span className={`ec-pill ${TONS[statut]}`}>{libelle}</span>;
}

/** E4.7 — « Nouvelle » : arrivée du site, pas encore ouverte par la cave. */
export function Nouvelle({ r }: { r: Parameters<typeof estNouvelle>[0] }) {
  return estNouvelle(r) ? <span className="ec-pill ec-pill--draft">Nouvelle</span> : null;
}

export function Montant({ centimes }: { centimes: number | null }) {
  if (centimes === null) return <span className="muted">à fixer</span>;
  if (centimes === 0) return <span className="muted">gratuit</span>;
  return <>{formaterChf(centimes)}</>;
}

export const libellePersonnesResa = (r: { adultes: number; enfants: number }) => `${r.adultes + r.enfants} pers.`;

/** Un refus revenu dans l'adresse (clé seulement), en haut de l'écran. */
export function ErreurReservation({ erreur }: { erreur?: string | string[] }) {
  // Les clés arrivent préfixées (« r-places ») pour ne pas se confondre avec celles du calendrier.
  const cle = typeof erreur === "string" ? erreur.replace(/^r-/, "") : "";
  const message = messageDe<string>(MESSAGES_RESERVATION, cle);
  if (!message) return null;
  return (
    <div className="banner banner--attention" role="alert">
      <span className="t">
        <b>Pas enregistré</b>
        {message}
      </span>
    </div>
  );
}

/**
 * Retour des testeurs (D-091) — Confirmer ou refuser une demande depuis une liste (Réservations, Aujourd'hui), sans ouvrir la fiche.
 * « Confirmer » agit tout de suite et revient à la liste ; « Refuser » ouvre l'écran du motif (le visiteur est prévenu).
 */
export function ActionsDemande({ slug, id, de, version }: { version: string; slug: string; id: string; de: string }) {
  return (
    <div className="b-acts lift">
      <form action={confirmer.bind(null, slug, id)}>
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="de" value={de} />
        <button type="submit" className="ec-btn ec-btn--sm ec-btn--primary">
          <AttenteEnvoi />
          Confirmer
        </button>
      </form>
      <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations/${id}/annuler?${new URLSearchParams({ refus: "1", de })}`}>
        Refuser
      </Lien>
    </div>
  );
}
