"use client";
/**
 * E3.1 et E3.6 — Saisir ou modifier une réservation en trente secondes (maquette : « Nouvelle réservation »).
 * Changer d'offre ou de jour recharge les créneaux depuis le serveur sans perdre ce qui est déjà tapé.
 * Le serveur contrôle de nouveau les places à l'enregistrement : ce que l'écran montre n'est qu'une aide.
 */
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { AlertTriangle, Minus, Plus } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { libelleJourRelatif } from "@/domaine/calendrier/format";
import { formaterChf } from "@/domaine/offres/format";
import { LANGUES, LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { CANAUX_SAISIE, heureRetenue, PERSONNES_MAX, LIBELLES_CANAL, montantReservation, placesInsuffisantes, MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { chercherVisiteur, enregistrer, modifier, type EtatFormulaire } from "./actions";
import type { DonneesSaisie } from "./saisie-donnees";
import { texteManques } from "@/domaine/offres/regles";

export type Edition = { id: string; nom: string; heure: string; adultes: number; enfants: number; remarques: string };

/**
 * Un nombre de personnes : « + » et « − » pour deux ou trois, ou le chiffre tapé directement pour un car de 40.
 * Pendant la frappe, le champ peut être vide ; il reprend la dernière valeur valable en sortant du champ.
 */
function Compteur({ nom, libelle, valeur, min, onChange }: { nom: string; libelle: string; valeur: number; min: number; onChange: (n: number) => void }) {
  const [frappe, setFrappe] = useState<string | null>(null);
  const changer = (n: number) => (setFrappe(null), onChange(n));
  return (
    <div className="line">
      <span className="t">
        <b id={`l-${nom}`}>{libelle}</b>
      </span>
      <span className="ec-stepper" role="group" aria-labelledby={`l-${nom}`}>
        <button type="button" onClick={() => changer(Math.max(min, valeur - 1))} disabled={valeur <= min} aria-label={`Un de moins (${libelle.toLowerCase()})`}>
          <Icone icone={Minus} />
        </button>
        <input
          className="num"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          aria-label={`Combien (${libelle.toLowerCase()})`}
          value={frappe ?? String(valeur)}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const chiffres = e.target.value.replace(/\D/g, "").slice(0, String(PERSONNES_MAX).length);
            setFrappe(chiffres);
            if (chiffres && Number(chiffres) >= min) onChange(Number(chiffres));
          }}
          onBlur={() => setFrappe(null)}
        />
        <button type="button" onClick={() => changer(valeur + 1)} aria-label={`Un de plus (${libelle.toLowerCase()})`}>
          <Icone icone={Plus} />
        </button>
      </span>
      <input type="hidden" name={nom} value={valeur} />
    </div>
  );
}

/** Le temps qu'on laisse à la cave pour finir de taper un téléphone ou un e-mail avant de chercher le visiteur. */
const ATTENTE_RECHERCHE_MS = 400;

/** Au-delà, les offres se choisissent dans une liste : des puces prendraient tout l'écran du téléphone. */
const OFFRES_EN_PUCES = 6;

const ETATS_FERMES: Record<string, string> = { bloque: "bloqué", ferme: "fermé", occupe: "occupé", externe: "occupé ailleurs", passe: "passé" };

export function Saisie({
  slug,
  donnees,
  edition,
  visiteur,
  heureVoulue,
  langueCave,
}: {
  slug: string;
  donnees: DonneesSaisie;
  edition?: Edition;
  visiteur?: { id: string; nom: string; langue: Langue };
  heureVoulue?: string;
  langueCave: Langue;
}) {
  const router = useRouter();
  const [charge, recharger] = useTransition();
  const action = edition ? modifier.bind(null, slug, edition.id) : enregistrer.bind(null, slug);
  const [etat, envoyer, envoi] = useActionState<EtatFormulaire, FormData>(action, {});
  const [adultes, setAdultes] = useState(edition?.adultes ?? 2);
  const [enfants, setEnfants] = useState(edition?.enfants ?? 0);
  const [forcer, setForcer] = useState(false);
  const [heureChoisie, setHeure] = useState(edition?.heure ?? heureVoulue ?? "");
  const [quantites, setQuantites] = useState<Record<string, number>>({});
  // E3.1 — La langue : celle du visiteur connu, sinon celle de la cave. Un visiteur retrouvé par son contact la reprend.
  const [langue, setLangue] = useState<Langue>(visiteur?.langue ?? langueCave);
  const [contact, setContact] = useState("");
  const [connu, setConnu] = useState<{ nom: string; langue: Langue } | null>(null);
  useEffect(() => {
    if (visiteur || !contact.trim()) return;
    let actif = true;
    const minuterie = setTimeout(async () => {
      const v = await chercherVisiteur(slug, contact).catch(() => null);
      if (!actif) return;
      setConnu(v);
      if (v) setLangue(v.langue);
    }, ATTENTE_RECHERCHE_MS);
    return () => {
      actif = false;
      clearTimeout(minuterie);
    };
  }, [contact, slug, visiteur]);
  const offre = donnees.offres.find((o) => o.id === donnees.offreId);
  const n = adultes + enfants;
  /** La langue que la cave connaît pour ce visiteur, dite près des boutons de langue (campagne 2 du 3.12.2026). */
  const langueDuVisiteur = visiteur?.langue ?? (connu && contact.trim() ? connu.langue : undefined);
  /** Ce que le message dira en français ou en termes vagues, faute de traduction relue de l'offre. */
  const manques = offre?.manques[langue] ?? [];

  const creneaux = donnees.creneaux;
  const heure = heureRetenue(creneaux, heureChoisie, n);
  /** Changer le nombre de personnes garde l'heure affichée : elle ne saute jamais toute seule (campagne métier du 3.12.2026). */
  const garderHeure = (changer: (v: number) => void) => (v: number) => (changer(v), setHeure(heure), setForcer(false));
  const courant = creneaux.find((c) => c.heure === heure);
  const probleme = courant
    ? ETATS_FERMES[courant.etat] && courant.etat !== "passe"
      ? MESSAGES_RESERVATION[courant.etat as "bloque" | "ferme" | "occupe" | "externe"]
      : n > courant.restantes
        ? placesInsuffisantes(courant.restantes, n)
        : null
    : null;

  const aller = (m: { o?: string; d?: string }) => {
    const p = new URLSearchParams({ o: m.o ?? donnees.offreId, ...(m.d && { d: m.d }) });
    if (visiteur) p.set("v", visiteur.id);
    setForcer(false);
    recharger(() => router.replace(`?${p}`, { scroll: false }));
  };

  if (!offre) {
    return (
      <div className="empty">
        <b>Aucune offre à réserver</b>
        <p>Publie une offre d&apos;abord : elle apparaîtra ici.</p>
      </div>
    );
  }

  const options = offre.options.map((o) => ({ ...o, quantite: quantites[o.id] ?? 0 }));
  const montant = montantReservation(offre, adultes, enfants, edition ? [] : options.map((o) => ({ nom: o.nom, prixCentimes: o.prixCentimes, quantite: o.quantite })));

  return (
    <form action={envoyer} className="ec-card form" aria-label={edition ? "Modifier la réservation" : "Nouvelle réservation"}>
      <input type="hidden" name="offre" value={offre.id} />
      {visiteur && <input type="hidden" name="visiteur" value={visiteur.id} />}

      {!edition &&
        (donnees.offres.length > OFFRES_EN_PUCES ? (
          <label className="ec-field">
            <span className="ec-label">Offre</span>
            <select className="ec-input" value={offre.id} onChange={(e) => aller({ o: e.target.value })}>
              {donnees.offres.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.titre}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <fieldset className="ec-field">
            <legend className="ec-label">Offre</legend>
            <div className="chips">
              {donnees.offres.map((o) => (
                <label key={o.id} className="ec-chip">
                  <input type="radio" name="choix-offre" value={o.id} checked={o.id === offre.id} onChange={() => aller({ o: o.id })} />
                  {o.titre}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

      {offre.surDemande ? (
        <div className="row2 keep">
          <label className="ec-field">
            <span className="ec-label">Date</span>
            <input className="ec-input" type="date" name="date" required min={donnees.aujourdhui} defaultValue={donnees.date} />
          </label>
          <label className="ec-field">
            <span className="ec-label">Heure</span>
            <input className="ec-input" type="time" name="heure" required defaultValue={edition?.heure ?? heureVoulue ?? ""} />
          </label>
        </div>
      ) : (
        <>
          <input type="hidden" name="date" value={donnees.date} />
          <fieldset className="ec-field">
            <legend className="ec-label">Jour</legend>
            <div className="chips">
              {donnees.jours.map((d) => (
                <label key={d} className="ec-chip">
                  <input type="radio" name="choix-jour" value={d} checked={d === donnees.date} onChange={() => aller({ d })} />
                  {libelleJourRelatif(d, donnees.aujourdhui)}
                </label>
              ))}
              <input
                className="ec-input nb-autre"
                type="date"
                aria-label="Autre jour"
                min={donnees.aujourdhui}
                onChange={(e) => e.target.value && aller({ d: e.target.value })}
              />
            </div>
          </fieldset>
          <fieldset className="ec-field">
            <legend className="ec-label">Heure</legend>
            {creneaux.length ? (
              <div className="chips">
                {creneaux.map((c) => {
                  const ferme = ETATS_FERMES[c.etat];
                  return (
                    <label key={c.heure} className={`ec-chip nb-heure${c.restantes < n || ferme ? " is-plein" : ""}`}>
                      <input type="radio" name="heure" value={c.heure} checked={c.heure === heure} onChange={() => (setHeure(c.heure), setForcer(false))} disabled={c.etat === "passe"} />
                      <span className="num">{c.heure}</span>
                      <small>{ferme ?? (c.restantes ? `${c.restantes} libres` : "complet")}</small>
                    </label>
                  );
                })}
              </div>
            ) : (
              <p className="quiet">Aucun créneau ce jour-là.</p>
            )}
          </fieldset>
        </>
      )}

      <div className="row2">
        <Compteur nom="adultes" libelle="Adultes" valeur={adultes} min={1} onChange={garderHeure(setAdultes)} />
        <Compteur nom="enfants" libelle="Enfants" valeur={enfants} min={0} onChange={garderHeure(setEnfants)} />
      </div>

      {probleme && (
        <div className="banner banner--warn" role="alert">
          <Icone icone={AlertTriangle} />
          <span className="t">
            <b>{probleme}</b>
            Tu peux forcer : c&apos;est toi qui connais ton caveau. Les visiteurs en ligne, eux, ne peuvent jamais dépasser.
            <label className="forcer">
              <input type="checkbox" name="forcer" value="oui" checked={forcer} onChange={(e) => setForcer(e.target.checked)} />
              Forcer la saisie
            </label>
          </span>
        </div>
      )}

      {!edition && (
        <>
          <div className="row2">
            <label className="ec-field">
              <span className="ec-label">Nom</span>
              {visiteur ? (
                <input className="ec-input" name="nom" value={visiteur.nom} readOnly />
              ) : (
                <input className="ec-input" name="nom" autoComplete="off" placeholder="Nom du visiteur" required />
              )}
            </label>
            {!visiteur && (
              <label className="ec-field">
                <span className="ec-label">Téléphone ou e-mail</span>
                <input
                  className="ec-input"
                  name="contact"
                  autoComplete="off"
                  placeholder="Pour la confirmation et le rappel"
                  value={contact}
                  onChange={(e) => {
                    setContact(e.target.value);
                    if (!e.target.value.trim()) setConnu(null);
                  }}
                />
              </label>
            )}
          </div>
          {connu && contact.trim() && (
            <p className="quiet" role="status">
              Déjà venu : {connu.nom}.
            </p>
          )}
          <div className="nb-segs">
            <fieldset className="ec-field">
              <legend className="ec-label">Langue</legend>
              <div className="chips">
                {LANGUES.map((l) => (
                  <label key={l} className="ec-chip">
                    <input type="radio" name="langue" value={l} checked={l === langue} onChange={() => setLangue(l)} />
                    <span aria-label={LIBELLES_LANGUE[l]}>{l.toUpperCase()}</span>
                  </label>
                ))}
              </div>
              {langueDuVisiteur === langue && (
                <p className="quiet" role="status">
                  Langue de ce visiteur : {LIBELLES_LANGUE[langue].toLowerCase()}.
                </p>
              )}
              {manques.length > 0 && (
                <p className="quiet">
                  {texteManques(manques, langue)} Relis cette langue dans la fiche de l&apos;offre.
                </p>
              )}
            </fieldset>
            <fieldset className="ec-field">
              <legend className="ec-label">Venue par</legend>
              <div className="chips">
                {CANAUX_SAISIE.map((c, i) => (
                  <label key={c} className="ec-chip">
                    <input type="radio" name="canal" value={c} defaultChecked={i === 0} />
                    {LIBELLES_CANAL[c]}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          {options.length > 0 && (
            <details className="ec-field">
              <summary className="ec-label lnk">Options</summary>
              <div className="nb-options">
                {options.map((o) => (
                  <label key={o.id} className="line">
                    <span className="t">
                      <b>{o.nom}</b>
                      <span>{formaterChf(o.prixCentimes)}</span>
                    </span>
                    <input type="hidden" name="option" value={o.id} />
                    <input
                      className="ec-input num"
                      type="number"
                      min={0}
                      inputMode="numeric"
                      name={`quantite-${o.id}`}
                      value={o.quantite}
                      aria-label={`Quantité : ${o.nom}`}
                      onChange={(e) => setQuantites({ ...quantites, [o.id]: Math.max(0, Number(e.target.value) || 0) })}
                    />
                  </label>
                ))}
              </div>
            </details>
          )}
        </>
      )}

      <label className="ec-field">
        <span className="ec-label">Remarque (facultatif)</span>
        <input className="ec-input" name="remarques" autoComplete="off" defaultValue={edition?.remarques ?? ""} placeholder="Allergie, anniversaire, poussette" />
      </label>

      {etat.erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">
            <b>Pas enregistré</b>
            {etat.erreur}
          </span>
        </div>
      )}

      <div className="sh-foot nb-foot">
        <span className="nb-total">
          {montant === null ? "Sur devis : tu chiffres ensuite" : montant ? <b className="num">{formaterChf(montant)}</b> : "Gratuit"}
        </span>
        <button type="submit" className="ec-btn ec-btn--primary" disabled={envoi || (!!probleme && !forcer) || (!offre.surDemande && !heure)}>
          {edition ? "Enregistrer" : offre.surDemande && offre.modePrix === "sur_devis" ? "Enregistrer la demande" : "Enregistrer et confirmer"}
        </button>
      </div>
      {(charge || envoi) &&
        createPortal(
          <span className="attente-page">
            <Loader />
          </span>,
          document.body,
        )}
    </form>
  );
}
