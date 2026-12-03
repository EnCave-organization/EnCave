/** Morceaux d'écran partagés par les disponibilités d'une offre et l'agenda (E2). */
import { AlertTriangle, Lock, Plus, Trash2 } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { libellePlage } from "@/domaine/calendrier/format";
import { MESSAGES_CALENDRIER, personnesPendant, type CleMessageCalendrier, type Fermeture, type ReservationPlaces } from "@/domaine/calendrier/regles";
import type { DateLocale } from "@/domaine/calendrier/heure";
import { nouvelleFermeture, supprimerFermeture } from "./calendrier-actions";

/** Seuil à partir duquel la jauge passe en couleur (maquette : 75 %). */
const PART_HAUTE = 0.75;

/** « 3 / 12 » avec sa jauge (design system : Meter). */
export function Jauge({ prises, capacite }: { prises: number; capacite: number }) {
  const part = capacite ? prises / capacite : 0;
  return (
    <span className="ec-fill">
      <span className={`ec-meter${part >= PART_HAUTE ? " is-high" : ""}`}>
        <span style={{ width: `${Math.round(part * 100)}%` }} />
      </span>
      {prises} / {capacite}
    </span>
  );
}

/** Le refus d'une saisie, en haut de l'écran. */
export function ErreurCalendrier({ erreur }: { erreur?: string | string[] }) {
  if (typeof erreur !== "string") return null;
  const texte = MESSAGES_CALENDRIER[erreur as CleMessageCalendrier] ?? "Ça n'a pas marché. Réessaie.";
  return (
    <div className="banner banner--attention" role="alert">
      <span className="t">
        <b>Pas enregistré</b>
        {texte}
      </span>
    </div>
  );
}

const premierJourReserve = (f: Fermeture, reservations: ReservationPlaces[]) =>
  reservations.filter((r) => f.du <= r.date && r.date <= f.au).map((r) => r.date).sort()[0] ?? f.du;

/** E2.4 — Les fermetures de la cave, pour toutes les offres. */
export function CarteFermetures({
  slug,
  fermetures,
  reservations,
  retour,
  aujourdhui,
}: {
  slug: string;
  fermetures: Fermeture[];
  /** Les places prises : une fermeture n'annule rien, la cave voit qui vient quand même. */
  reservations: ReservationPlaces[];
  retour: string;
  aujourdhui: DateLocale;
}) {
  const aVenir = fermetures.filter((f) => f.au >= aujourdhui);
  return (
    <section className="ec-card" id="fermetures" aria-labelledby="t-fermetures">
      <h2 className="ec-card-title" id="t-fermetures">
        <Icone icone={Lock} />
        Fermetures <span className="end quiet">Pour toutes les offres</span>
      </h2>
      <div>
        {aVenir.length ? (
          aVenir.map((f) => (
            <div className="line" key={f.id}>
              <span className="t">
                <b>{f.motif}</b>
                <span>{libellePlage(f.du, f.au)}</span>
                {personnesPendant(f, reservations) > 0 && (
                  <Lien className="lnk ferm-alerte" href={`/cave/${slug}/agenda?v=jour&d=${premierJourReserve(f, reservations)}`}>
                    <Icone icone={AlertTriangle} />
                    {personnesPendant(f, reservations)} pers. réservées quand même : à prévenir
                  </Lien>
                )}
              </span>
              <form action={supprimerFermeture.bind(null, slug, f.id)}>
                <input type="hidden" name="retour" value={retour} />
                <button type="submit" className="ec-btn ec-btn--icon" aria-label={`Retirer la fermeture ${f.motif}`}>
                  <Icone icone={Trash2} />
                </button>
                <AttenteEnvoi />
              </form>
            </div>
          ))
        ) : (
          <p className="quiet">Aucune fermeture à venir.</p>
        )}
      </div>
      <form action={nouvelleFermeture.bind(null, slug)} className="form" style={{ marginTop: "var(--space-4)" }}>
        <input type="hidden" name="retour" value={retour} />
        <label className="ec-field">
          <span className="ec-label">Motif</span>
          <input className="ec-input" name="motif" placeholder="Ex. : vendanges" required />
        </label>
        <div className="row2 keep">
          <label className="ec-field">
            <span className="ec-label">Du</span>
            <input className="ec-input" type="date" name="du" min={aujourdhui} required />
          </label>
          <label className="ec-field">
            <span className="ec-label">Au</span>
            <input className="ec-input" type="date" name="au" min={aujourdhui} required />
          </label>
        </div>
        <p>
          <button type="submit" className="ec-btn">
            <Icone icone={Plus} />
            Ajouter la fermeture
          </button>
        </p>
        <AttenteEnvoi />
      </form>
      <p className="quiet" style={{ marginTop: "var(--space-3)" }}>
        Vendanges, vacances, jours fériés. Une fermeture l&apos;emporte sur les créneaux. Les réservations déjà prises ces
        jours-là ne sont pas annulées : elles restent dans l&apos;agenda, à prévenir.
      </p>
    </section>
  );
}
