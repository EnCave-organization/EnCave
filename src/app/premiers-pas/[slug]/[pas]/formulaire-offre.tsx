"use client";
/**
 * Pas 2 : titre, prix, durée, places. Un modèle remplit les champs (côté navigateur, sans appel au serveur) ;
 * la durée et les places se règlent avec des boutons, sans clavier. Les valeurs restent quand le serveur refuse.
 */
import { useActionState, useState } from "react";
import { ArrowRight, Minus, Plus, Sparkles } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { DUREE_PREMIERE_OFFRE, PLACES_PREMIERE_OFFRE } from "@/domaine/inscription/choix";
import { libelleDuree } from "@/domaine/offres/format";
import { OffreARecharger } from "@/app/cave/[slug]/offres/offre-a-recharger";
import { enregistrerPremiereOffre, type EtatPremiereOffre } from "../actions";

export type ModeleAffiche = { position: number; titre: string; prixCentimes: number; dureeMinutes: number; places: number; reguliers: boolean };
type Depart = { offreId: string; version: string; titre: string; prix: string; duree: number; places: number };

const chf = (centimes: number) => String(centimes / 100).replace(".", ",");

export function FormulaireOffre({ slug, modeles, depart, dictee, horaires }: { slug: string; modeles: ModeleAffiche[]; depart: Depart; dictee: boolean; horaires: string }) {
  const [etat, envoyer] = useActionState<EtatPremiereOffre, FormData>(enregistrerPremiereOffre.bind(null, slug), {});
  const [titre, setTitre] = useState(depart.titre);
  const [prix, setPrix] = useState(depart.prix);
  const [duree, setDuree] = useState(depart.duree);
  const [places, setPlaces] = useState(depart.places);
  const [modele, setModele] = useState<number | null>(null);
  const e = etat.erreurs ?? {};

  function choisir(m: ModeleAffiche) {
    setModele(m.position);
    setTitre(m.titre);
    setPrix(chf(m.prixCentimes));
    setDuree(m.dureeMinutes);
    setPlaces(m.places);
  }
  const borner = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  return (
    <form action={envoyer} className="form pas-form">
      <input type="hidden" name="offreId" value={depart.offreId} />
      <input type="hidden" name="version" value={depart.version} />
      <input type="hidden" name="modele" value={modele ?? ""} />
      <input type="hidden" name="duree" value={duree} />
      <input type="hidden" name="places" value={places} />
      <div className="pas-ou">ou pars d&apos;un modèle</div>
      <div className="pas-modeles" role="group" aria-label="Modèles d'offre">
        {modeles.map((m) => (
          <button key={m.position} type="button" className="pas-modele" aria-pressed={modele === m.position} onClick={() => choisir(m)}>
            <b>{m.titre}</b>
            <small>
              {chf(m.prixCentimes)} CHF · {libelleDuree(m.dureeMinutes)} · {m.places} places
            </small>
          </button>
        ))}
      </div>
      {dictee && (
        <div className="banner pas-note" role="status">
          <Icone icone={Sparkles} />
          <span className="t">
            <b>L&apos;IA a rempli les champs d&apos;après ta voix.</b> Relis le titre, le prix et la durée avant de continuer.
          </span>
        </div>
      )}
      {e.autre && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{e.autre}</span>
        </div>
      )}
      <div className={`ec-field${e.titre ? " is-error" : ""}`}>
        <label className="ec-label" htmlFor="p-titre">
          Titre
        </label>
        <input className="ec-input" id="p-titre" name="titre" placeholder="Ex. Dégustation de 5 vins" value={titre} onChange={(ev) => setTitre(ev.target.value)} aria-invalid={!!e.titre} aria-describedby={e.titre ? "p-titre-erreur" : undefined} />
        {e.titre && (
          <span className="ec-help" id="p-titre-erreur" role="alert">
            {e.titre}
          </span>
        )}
      </div>
      <div className="pas-2col">
        <div className={`ec-field${e.prix ? " is-error" : ""}`}>
          <label className="ec-label" htmlFor="p-prix">
            Prix par personne
          </label>
          <div className="pas-prix">
            <input className="ec-input" id="p-prix" name="prix" inputMode="decimal" placeholder="25" value={prix} onChange={(ev) => setPrix(ev.target.value)} aria-invalid={!!e.prix} aria-describedby={e.prix ? "p-prix-erreur" : undefined} />
            <span>CHF</span>
          </div>
          {e.prix && (
            <span className="ec-help" id="p-prix-erreur" role="alert">
              {e.prix}
            </span>
          )}
        </div>
        <div className={`ec-field${e.duree ? " is-error" : ""}`}>
          <span className="ec-label">Durée</span>
          <div className="ec-stepper">
            <button type="button" aria-label="Moins long" disabled={duree <= DUREE_PREMIERE_OFFRE.min} onClick={() => setDuree(borner(duree - DUREE_PREMIERE_OFFRE.pas, DUREE_PREMIERE_OFFRE.min, DUREE_PREMIERE_OFFRE.max))}>
              <Icone icone={Minus} />
            </button>
            <output aria-label="Durée" className="pas-valeur">{libelleDuree(duree)}</output>
            <button type="button" aria-label="Plus long" disabled={duree >= DUREE_PREMIERE_OFFRE.max} onClick={() => setDuree(borner(duree + DUREE_PREMIERE_OFFRE.pas, DUREE_PREMIERE_OFFRE.min, DUREE_PREMIERE_OFFRE.max))}>
              <Icone icone={Plus} />
            </button>
          </div>
          {e.duree && (
            <span className="ec-help" role="alert">
              {e.duree}
            </span>
          )}
        </div>
      </div>
      <div className={`ec-field${e.places ? " is-error" : ""}`}>
        <span className="ec-label">Places par créneau</span>
        <div className="ec-stepper">
          <button type="button" aria-label="Moins de places" disabled={places <= PLACES_PREMIERE_OFFRE.min} onClick={() => setPlaces(borner(places - 1, PLACES_PREMIERE_OFFRE.min, PLACES_PREMIERE_OFFRE.max))}>
            <Icone icone={Minus} />
          </button>
          <output aria-label="Places" className="pas-valeur">{places}</output>
          <button type="button" aria-label="Plus de places" disabled={places >= PLACES_PREMIERE_OFFRE.max} onClick={() => setPlaces(borner(places + 1, PLACES_PREMIERE_OFFRE.min, PLACES_PREMIERE_OFFRE.max))}>
            <Icone icone={Plus} />
          </button>
        </div>
        {e.places && (
          <span className="ec-help" role="alert">
            {e.places}
          </span>
        )}
      </div>
      {horaires && (modele === null || modeles.find((m) => m.position === modele)?.reguliers) && (
        <div className="banner pas-note">
          <span className="t">
            <b>Heures proposées aux visiteurs : {horaires}.</b> Elles seront en ligne avec l&apos;offre. Tu peux les changer au pas suivant.
          </span>
        </div>
      )}
      <p className="quiet pas-aide">Elle sera publiée en français. Tu pourras la traduire et la compléter ensuite.</p>
      {etat.aRecharger && <OffreARecharger adresse={etat.aRecharger} />}
      <div className="pas-pied">
        <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
          Continuer
          <Icone icone={ArrowRight} />
        </button>
      </div>
      <AttenteEnvoi />
    </form>
  );
}
