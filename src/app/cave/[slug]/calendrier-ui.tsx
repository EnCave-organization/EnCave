/** Morceaux d'écran partagés par les disponibilités d'une offre et l'agenda (E2). */
import { Lock, Plus } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { libellePlage } from "@/domaine/calendrier/format";
import { MESSAGES_CALENDRIER, type CleMessageCalendrier, type Fermeture } from "@/domaine/calendrier/regles";
import { croitFerme, rappelRetrait } from "@/domaine/calendrier/prevenir";
import type { DateLocale } from "@/domaine/calendrier/heure";
import { nouvelleFermeture, supprimerFermeture } from "./calendrier-actions";
import { ChampsPeriode } from "./champs-periode";
import { ReservationsTouchees, type ToucheeAffichee } from "./fermetures-touchees";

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

/** E2.4 — Les fermetures de la cave, pour toutes les offres. */
export function CarteFermetures({
  slug,
  fermetures,
  touchees,
  retour,
  aujourdhui,
  ouverte,
}: {
  slug: string;
  fermetures: Fermeture[];
  /** Une fermeture n'annule rien : la cave voit qui vient quand même. */
  touchees: ToucheeAffichee[];
  retour: string;
  aujourdhui: DateLocale;
  /** La fermeture dont la longue liste reste dépliée : celle où la cave vient d'agir. */
  ouverte?: unknown;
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
          aVenir.map((f) => {
            const siennes = touchees.filter((r) => r.fermetureId === f.id);
            return (
            <div className="line agenda-ligne" key={f.id}>
              <span className="t">
                <b>{f.motif}</b>
                <span>{libellePlage(f.du, f.au)}</span>
              </span>
              <ReservationsTouchees slug={slug} touchees={siennes} retour={retour} aujourdhui={aujourdhui} ouverte={ouverte === f.id} />
              <details className="agenda-retrait">
                <summary className="lnk" aria-label={`Retirer la fermeture ${f.motif}`}>
                  Retirer
                </summary>
                <FormulaireGarde geste action={supprimerFermeture.bind(null, slug, f.id)} className="form">
                  <input type="hidden" name="retour" value={retour} />
                  <p className="muted">Retirer « {f.motif} » ? Tes offres seront de nouveau proposées ces jours-là.{rappelRetrait(siennes.filter((r) => croitFerme(r.etat)).length)}</p>
                  <button type="submit" className="ec-btn">
                    Oui, retirer
                  </button>
                  <AttenteEnvoi />
                </FormulaireGarde>
              </details>
            </div>
            );
          })
        ) : (
          <p className="quiet">Aucune fermeture à venir.</p>
        )}
      </div>
      <FormulaireGarde action={nouvelleFermeture.bind(null, slug)} className="form" style={{ marginTop: "var(--space-4)" }}>
        <input type="hidden" name="retour" value={retour} />
        <label className="ec-field">
          <span className="ec-label">Motif</span>
          <input className="ec-input" name="motif" placeholder="Ex. : vendanges" required />
        </label>
        <ChampsPeriode aujourdhui={aujourdhui} />
        <p>
          <button type="submit" className={touchees.length ? "ec-btn" : "ec-btn ec-btn--primary"}>
            <Icone icone={Plus} />
            Ajouter la fermeture
          </button>
        </p>
        <AttenteEnvoi />
      </FormulaireGarde>
      <p className="quiet" style={{ marginTop: "var(--space-3)" }}>
        Vendanges, vacances, jours fériés. Une fermeture l&apos;emporte sur les créneaux. Les réservations déjà prises ces
        jours-là ne sont pas annulées : elles restent dans l&apos;agenda, à prévenir.
      </p>
    </section>
  );
}
