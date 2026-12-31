"use client";
import { useRef, useState } from "react";
import { Phone, Send } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import type { VisiteurAPrevenir } from "@/db/prevenir-fermeture";
import { avecAnnee, libelleJourRelatif } from "@/domaine/calendrier/format";
import type { DateLocale } from "@/domaine/calendrier/heure";
import { TOUCHEES_MONTREES } from "@/domaine/calendrier/prevenir";
import { rendreMessageVisiteur } from "@/domaine/notifications/regles";
import { TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";
import { LANGUE_DE_SAISIE, LANGUES, LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { formaterChf } from "@/domaine/offres/format";
import { Telephone } from "../../../../telephone";

const nomLangue = (l: Langue) => LIBELLES_LANGUE[l].toLowerCase();

/** À qui est le message affiché, et qui d'autre le reçoit dans cette langue. */
function pourQui(coches: VisiteurAPrevenir[], langue: Langue): string {
  if (!coches.length) return "Personne n'est coché.";
  const [lui, ...autres] = coches.filter((v) => v.langue === langue);
  if (!lui) return `Pour toi, en français. ${coches[0].nom} le recevra en ${nomLangue(coches[0].langue)}.`;
  const suite = autres.length > 1 ? ` ${autres.length} autres le reçoivent en ${nomLangue(langue)}, avec leur réservation.` : autres.length ? ` 1 autre le reçoit en ${nomLangue(langue)}, avec sa réservation.` : "";
  return `Pour ${lui.nom}, en ${nomLangue(langue)}.${suite}`;
}

export function PrevenirFormulaire({ action, visiteurs, aujourdhui }: { action: (fd: FormData) => Promise<void>; visiteurs: VisiteurAPrevenir[]; aujourdhui: DateLocale }) {
  const aPrevenir = visiteurs.filter((v) => v.etat === "a_prevenir");
  const aAppeler = visiteurs.filter((v) => v.etat !== "a_prevenir");
  const [decoches, setDecoches] = useState<string[]>([]);
  const [mot, setMot] = useState("");
  const [choisie, setChoisie] = useState<Langue>(LANGUE_DE_SAISIE);
  const carte = useRef<HTMLElement>(null);

  const coches = aPrevenir.filter((v) => !decoches.includes(v.id));
  // Le français d'abord : la cave comprend ce qui part, même si personne ne le reçoit dans cette langue.
  const langues = LANGUES.filter((l) => l === LANGUE_DE_SAISIE || coches.some((v) => v.langue === l));
  const langue = langues.includes(choisie) ? choisie : LANGUE_DE_SAISIE;
  const montre = coches.find((v) => v.langue === langue) ?? coches[0] ?? aPrevenir[0];
  const message = montre?.messages[langue];
  const rendu = message && rendreMessageVisiteur({ ...message, details: { ...message.details, mot } });

  const infos = (v: VisiteurAPrevenir, fin: string) => (
    <span className="t">
      <b>{v.nom}</b>
      <span className="num">
        {avecAnnee(libelleJourRelatif(v.date, aujourdhui), v.date, aujourdhui)}, {v.heure} · {v.personnes}&nbsp;pers.
      </span>
      <span>{fin}</span>
    </span>
  );
  const offre = ({ messages: { fr } }: VisiteurAPrevenir) => (fr ? (fr.offreTitre ?? TYPE_OFFRE_PAR_LANGUE.fr[fr.typeOffre]) : "");

  return (
    <FormulaireGarde action={action}>
      <div className="pv-grille">
        <div className="pv-col">
          <section className="ec-card" aria-labelledby="t-qui">
            <div className="pv-tete">
              <h2 className="ec-card-title" id="t-qui">
                Qui prévenir
              </h2>
              {aPrevenir.length > TOUCHEES_MONTREES && (
                <button type="button" className="lnk" onClick={() => setDecoches(decoches.length ? [] : aPrevenir.map((v) => v.id))}>
                  {decoches.length ? "Tout cocher" : "Tout décocher"}
                </button>
              )}
            </div>
            <ul className="pv-liste">
              {visiteurs.map((v) =>
                v.etat === "a_prevenir" ? (
                  <li key={v.id}>
                    <label className="pv-ligne">
                      <input type="checkbox" name="qui" value={v.id} checked={!decoches.includes(v.id)} onChange={(e) => setDecoches(e.target.checked ? decoches.filter((d) => d !== v.id) : [...decoches, v.id])} />
                      {infos(v, `${offre(v)} · ${nomLangue(v.langue)}`)}
                    </label>
                    {v.paye > 0 && (
                      <p className="ec-well pv-suite">
                        <b>{formaterChf(v.paye)} payés en ligne</b>
                        Si une autre date lui convient, déplace la réservation : le paiement suit. Sinon, annule-la avec le motif « Imprévu à la cave » : les {formaterChf(v.paye)} sont remboursés automatiquement.
                      </p>
                    )}
                  </li>
                ) : (
                  <li key={v.id}>
                    <div className="pv-ligne">
                      <Icone icone={Phone} />
                      {infos(v, v.etat === "sans_email" ? "Pas d'adresse e-mail" : "E-mail pas possible, à appeler")}
                      <span className="ec-pill ec-pill--attention">À appeler</span>
                    </div>
                    <Telephone numero={v.telephone} suite="pv-suite" />
                  </li>
                ),
              )}
            </ul>
          </section>
          {aPrevenir.length > 0 && (
            <section className="ec-card">
              <label className="ec-field">
                <span className="ec-label">Un mot pour le visiteur (facultatif)</span>
                <textarea className="ec-input" name="mot" rows={3} value={mot} onChange={(e) => setMot(e.target.value)} placeholder="Écris en français : il sera ajouté au message tel quel." />
              </label>
              {aPrevenir.length > 1 && <p className="ec-help pv-aide">Tous les visiteurs cochés reçoivent le même mot.</p>}
            </section>
          )}
        </div>
        {rendu && (
          <section className="ec-card pv-msg" aria-labelledby="t-msg" ref={carte}>
            <div className="pv-tete">
              <h2 className="ec-card-title" id="t-msg">
                Le message
              </h2>
              {langues.length > 1 && (
                <div className="ec-seg" role="group" aria-label="Lire le message en">
                  {langues.map((l) => (
                    <button key={l} type="button" aria-pressed={l === langue} onClick={() => setChoisie(l)}>
                      {LIBELLES_LANGUE[l]}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <p className="pv-pour">{pourQui(coches, langue)}</p>
            <iframe title={`Aperçu : ${rendu.sujet}`} srcDoc={rendu.html} sandbox="" className="apercu-cadre" />
          </section>
        )}
      </div>
      {aPrevenir.length > 0 && (
        <div className="savebar">
          <span className="t">{aAppeler.length > 1 ? `${aAppeler.length} visiteurs restent à appeler.` : aAppeler.length ? `${aAppeler[0].nom} reste à appeler.` : ""}</span>
          <button type="button" className="ec-btn ec-btn--quiet pv-lire" onClick={() => carte.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" })}>
            Lire le message
          </button>
          <button type="submit" className="ec-btn ec-btn--primary" disabled={!coches.length}>
            {coches.length > 0 && <Icone icone={Send} />}
            {coches.length ? `Envoyer à ${coches.length} ${coches.length > 1 ? "visiteurs" : "visiteur"}` : "Coche au moins un visiteur"}
          </button>
        </div>
      )}
      <AttenteEnvoi />
    </FormulaireGarde>
  );
}
