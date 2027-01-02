"use client";
/** E7.6 — Ajouter des visiteurs sans réservation. Sans réponse (réseau, connexion expirée), la saisie reste ; réessayer ne compte jamais le groupe deux fois. */
import { useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde, lireCoupure } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { REGLES_SUIVI } from "@/domaine/jour/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { sansReservationDuJour } from "./actions";
import { Combien } from "./combien";

type Props = { slug: string; offreId: string; heure: string; places: { prises: number; capacite: number } | null; cleSoumission: string };

export function Passage({ slug, offreId, heure, places, cleSoumission }: Props) {
  // La clé reste celle de l'envoi sans réponse, même si la page se recharge derrière ; une neuve dès que le groupe est ajouté.
  const [cle, setCle] = useState(cleSoumission);
  const [ajouts, setAjouts] = useState(0);
  const [premier, setPremier] = useState<{ message: string; reservationId: string } | null>(null);
  /** Au téléphone, l'avertissement naît au-dessus de l'écran : sans l'y amener, rien ne semble s'être passé, et un second toucher ajouterait le groupe. */
  const avertissement = useRef<HTMLDivElement>(null);
  useEffect(() => {
    avertissement.current?.scrollIntoView?.({ block: "center" });
  }, [premier]);

  async function envoyer(fd: FormData) {
    setPremier(null);
    try {
      const r = await sansReservationDuJour(slug, offreId, heure, fd);
      if (!r) return;
      setPremier(r);
      setCle(crypto.randomUUID());
      return true;
    } catch (e) {
      try {
        lireCoupure(e);
      } catch (redirection) {
        setCle(crypto.randomUUID());
        setAjouts((n) => n + 1);
        throw redirection;
      }
      throw e;
    }
  }

  return (
    <FormulaireGarde dedans action={envoyer} className="form stack-sm">
      {premier && (
        <div className="banner banner--attention" role="alert" ref={avertissement}>
          <Icone icone={AlertTriangle} />
          <span className="t">{premier.message}</span>
          <span className="acts">
            <a className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations/${premier.reservationId}`} target="_blank" rel="noreferrer">Voir le premier groupe</a>
          </span>
        </div>
      )}
      <input type="hidden" name="soumission" value={cle} />
      {/* Le nombre repart de deux après un ajout : l'ancien ferait croire que l'ajout n'est pas passé. */}
      <Combien key={ajouts} places={places} depart={2} />
      <label className="ec-field">
        <span className="ec-label">Nom (facultatif)</span>
        <input className="ec-input" name="nom" autoComplete="off" maxLength={REGLES_SUIVI.nomMax} placeholder="Ex. : couple de Berne" />
      </label>
      <fieldset className="ec-field">
        <legend className="ec-label">Langue</legend>
        <div className="chips">
          {LANGUES.map((l) => (
            <label key={l} className="ec-chip">
              <input type="radio" name="langue" value={l} defaultChecked={l === LANGUES[0]} />
              {LIBELLES_LANGUE[l]}
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <button type="submit" className="ec-btn ec-btn--primary">
          <AttenteEnvoi />
          Ajouter et cocher l&apos;arrivée
        </button>
      </div>
    </FormulaireGarde>
  );
}
