/** Morceaux d'écran partagés par les disponibilités d'une offre et l'agenda (E2). */
import { AlertTriangle, ChevronRight, Lock, Plus } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { avecAnnee, libelleJourRelatif, libellePlage } from "@/domaine/calendrier/format";
import { MESSAGES_CALENDRIER, type CleMessageCalendrier, type Fermeture } from "@/domaine/calendrier/regles";
import type { DateLocale } from "@/domaine/calendrier/heure";
import type { ReservationFermee } from "@/db/calendrier";
import { nouvelleFermeture, supprimerFermeture } from "./calendrier-actions";
import { ChampsPeriode } from "./champs-periode";
import { ficheDepuis } from "./retour";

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

/** Au-delà, la liste se déplie : une fermeture de vendanges peut toucher des dizaines de visites. */
const TOUCHEES_MONTREES = 5;

/** E2.4 — Les réservations prises pendant une fermeture, une par une : la cave sait qui prévenir et ouvre sa fiche d'un toucher. */
function ReservationsTouchees({ slug, touchees, retour, aujourdhui }: { slug: string; touchees: ReservationFermee[]; retour: string; aujourdhui: DateLocale }) {
  if (!touchees.length) return null;
  return (
    <details className="ferm-touchees" open={touchees.length <= TOUCHEES_MONTREES}>
      <summary className="lnk ferm-alerte">
        <Icone icone={AlertTriangle} />
        {touchees.length === 1 ? "1 réservation ces jours-là : à prévenir" : `${touchees.length} réservations ces jours-là : à prévenir`}
        <Icone icone={ChevronRight} />
      </summary>
      <ul>
        {touchees.map((r) => (
          <li key={r.id}>
            <Lien href={ficheDepuis(slug, r.id, retour)}>
              <b>{r.nom}</b>
              <span className="num">
                {avecAnnee(libelleJourRelatif(r.date, aujourdhui), r.date, aujourdhui)}, {r.heure} · {r.personnes} pers.
              </span>
            </Lien>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** E2.4 — Les fermetures de la cave, pour toutes les offres. */
export function CarteFermetures({
  slug,
  fermetures,
  touchees,
  retour,
  aujourdhui,
}: {
  slug: string;
  fermetures: Fermeture[];
  /** Une fermeture n'annule rien : la cave voit qui vient quand même. */
  touchees: ReservationFermee[];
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
            <div className="line agenda-ligne" key={f.id}>
              <span className="t">
                <b>{f.motif}</b>
                <span>{libellePlage(f.du, f.au)}</span>
              </span>
              <ReservationsTouchees slug={slug} touchees={touchees.filter((r) => f.du <= r.date && r.date <= f.au)} retour={retour} aujourdhui={aujourdhui} />
              <details className="agenda-retrait">
                <summary className="lnk" aria-label={`Retirer la fermeture ${f.motif}`}>
                  Retirer
                </summary>
                <form action={supprimerFermeture.bind(null, slug, f.id)} className="form">
                  <input type="hidden" name="retour" value={retour} />
                  <p className="muted">Retirer « {f.motif} » ? Tes offres seront de nouveau proposées ces jours-là.</p>
                  <button type="submit" className="ec-btn">
                    Oui, retirer
                  </button>
                  <AttenteEnvoi />
                </form>
              </details>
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
        <ChampsPeriode aujourdhui={aujourdhui} />
        <p>
          <button type="submit" className="ec-btn ec-btn--primary">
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
