"use client";
/**
 * La fiche d'une offre (E1.2 à E1.10), reprise de la maquette (docs/maquettes/app/e-offres.js).
 * Toutes les valeurs de départ viennent du serveur : offre en base, ou réglages de la cave.
 */
import { AIDES_MODE_PAIEMENT, LIBELLES_MODE_PAIEMENT, MODES_PAIEMENT } from "@/domaine/paiement/choix";
import { REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { useActionState, useState, startTransition, type FormEvent } from "react";
import { AlertTriangle, Sparkles, Trash2 } from "lucide-react";
import { Icone } from "@/composants/icones";
import {
  ANNULATIONS_PROPOSEES,
  CONFIRMATIONS,
  DELAIS_PROPOSES,
  DUREES_PROPOSEES,
  LANGUES,
  LANGUE_DE_SAISIE,
  LIBELLES_CONFIRMATION,
  LIBELLES_LANGUE,
  LIBELLES_MODE_PRIX,
  LIBELLES_TYPE,
  MODES_AVEC_PRIX,
  MODES_PRIX,
  TYPES_OFFRE,
  type EtatTexte,
  type Langue,
  type ModePrix,
} from "@/domaine/offres/choix";
import { libelleAnnulation, libelleDelai, libelleDuree } from "@/domaine/offres/format";
import { bandeauLangues, type Offre } from "@/domaine/offres/regles";
import { enregistrerFiche, type EtatFiche } from "./actions";
import { INTENTION_TRADUIRE } from "./intentions";
import { PhotosOffre } from "./photos-offre";
import type { PhotoOffre } from "@/domaine/offres/photos";

type Props = {
  slug: string;
  offreId: string | null;
  offre: Offre;
  ageMaxEnfant: number;
  /** Ce que la fiche affiche en arrivant, par exemple les langues à relire après « Publier ». */
  etatInitial?: EtatFiche;
  /** L'onglet de langue ouvert en arrivant (après une proposition de l'IA, par exemple). */
  langueInitiale?: Langue;
  /** Les photos en base ; absentes pour une offre pas encore enregistrée. */
  photos?: PhotoOffre[];
};

const enFrancs = (centimes: number | null) => (centimes === null ? "" : String(centimes / 100));

const PARTIES = [
  ["essentiel", "L'essentiel"],
  ["textes", "Textes"],
  ["prix", "Prix"],
  ["paiement", "Paiement"],
  ["deroulement", "Déroulement"],
  ["lieu", "Lieu et photos"],
  ["reservation", "Réservation"],
] as const;

function Champ({ label, erreur, aide, children }: { label: string; erreur?: string; aide?: string; children: React.ReactNode }) {
  return (
    <label className={`ec-field${erreur ? " is-error" : ""}`}>
      <span className="ec-label">{label}</span>
      {children}
      {erreur ? <span className="ec-help">{erreur}</span> : aide ? <span className="ec-help">{aide}</span> : null}
    </label>
  );
}

/** E1.7 — Enregistre la fiche, puis demande à l'IA le texte de cette langue. */
function BoutonProposer({ langue, enCours, occupe, libelle }: { langue: Langue; enCours: boolean; occupe: boolean; libelle: string }) {
  return (
    <button
      type="submit"
      className={occupe ? "ec-btn ec-btn--sm is-busy" : "ec-btn ec-btn--sm"}
      name="intention"
      value={`${INTENTION_TRADUIRE}${langue}`}
      disabled={enCours}
      aria-busy={occupe}
    >
      <Icone icone={Sparkles} />
      {occupe ? "L'IA écrit" : libelle}
    </button>
  );
}

function Carte({ id, titre, children }: { id: string; titre: string; children: React.ReactNode }) {
  return (
    <section className="ec-card" id={`s-${id}`} aria-labelledby={`t-${id}`}>
      <h2 className="ec-card-title" id={`t-${id}`}>
        {titre}
      </h2>
      <div className="form">{children}</div>
    </section>
  );
}

export function FicheOffre({ slug, offreId, offre, ageMaxEnfant, etatInitial = {}, langueInitiale = LANGUE_DE_SAISIE, photos }: Props) {
  const [etat, envoyer, enCours] = useActionState<EtatFiche, FormData>(enregistrerFiche.bind(null, slug, offreId), etatInitial);
  const e = etat.erreurs ?? {};
  const [langue, setLangue] = useState<Langue>(langueInitiale);
  const [modePrix, setModePrix] = useState<ModePrix>(offre.modePrix);
  const [options, setOptions] = useState(
    offre.options.map((o, i) => ({ cle: i, nom: o.nom, prix: enFrancs(o.prixCentimes) })),
  );
  const initiaux = Object.fromEntries(offre.textes.map((t) => [t.langue, t]));
  const [etats, setEtats] = useState<Record<string, EtatTexte>>(
    Object.fromEntries(LANGUES.map((l) => [l, initiaux[l]?.etat ?? "relu"])),
  );

  /** Le bouton touché : lui seul montre qu'il travaille (`is-busy`, design system). */
  const [intention, setIntention] = useState<string | null>(null);
  const occupe = (valeur: string) => enCours && intention === valeur;
  const classeBouton = (classe: string, valeur: string) => (occupe(valeur) ? `${classe} is-busy` : classe);

  function soumettre(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const submitter = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    setIntention(submitter?.value ?? null);
    const fd = new FormData(ev.currentTarget, submitter);
    startTransition(() => envoyer(fd));
  }

  const avecPrix = MODES_AVEC_PRIX.includes(modePrix);
  const brouillon = offre.statut === "brouillon";

  return (
    <>
      <nav className="anchors" aria-label="Parties de la fiche">
        {PARTIES.map(([id, nom]) => (
          <a key={id} href={`#s-${id}`}>
            {nom}
          </a>
        ))}
      </nav>
      <form className="offer-form stack" onSubmit={soumettre} noValidate>
        {etat.message && !etat.languesARelire?.length && (
          <div className="banner banner--attention" role="alert">
            <Icone icone={AlertTriangle} />
            <span className="t">
              <b>Rien n&apos;est publié</b>
              {etat.message}
            </span>
          </div>
        )}
        {!!etat.languesARelire?.length && (
          <div className="banner banner--attention" role="alert">
            <Icone icone={AlertTriangle} />
            <span className="t">
              <b>{bandeauLangues(offre, etat.languesARelire).titre}</b>
              {bandeauLangues(offre, etat.languesARelire).texte}
            </span>
            <span className="acts">
              {etat.languesARelire.map((l) => (
                <input key={l} type="hidden" name="sansLangue" value={l} />
              ))}
              <button type="button" className="ec-btn ec-btn--sm" onClick={() => setLangue(etat.languesARelire![0])}>
                Relire maintenant
              </button>
              <button type="submit" className={classeBouton("ec-btn ec-btn--sm", "publier-sans")} name="intention" value="publier-sans" disabled={enCours} aria-busy={occupe("publier-sans")}>
                Publier sans {etat.languesARelire.length > 1 ? "ces langues" : "cette langue"}
              </button>
            </span>
          </div>
        )}

        <Carte id="essentiel" titre="L'essentiel">
          <fieldset className="ec-field">
            <legend className="ec-label">Type d&apos;offre</legend>
            <div className="chips">
              {TYPES_OFFRE.map((t) => (
                <label key={t} className="ec-chip">
                  <input type="radio" name="type" value={t} defaultChecked={offre.type === t} />
                  {LIBELLES_TYPE[t]}
                </label>
              ))}
            </div>
            <span className="ec-help">
              Une dégustation ou une visite a des créneaux réguliers. Un événement a des dates. Un groupe sur mesure se
              chiffre à la demande.
            </span>
          </fieldset>
        </Carte>

        <Carte id="textes" titre="Textes">
          <div className="langbar">
            <div className="ec-seg" role="tablist" aria-label="Langue du texte">
              {LANGUES.map((l) => {
                const vide = l !== LANGUE_DE_SAISIE && !initiaux[l];
                const suffixe = l === LANGUE_DE_SAISIE ? "" : etats[l] === "a_relire" ? " · à relire" : vide ? " · vide" : "";
                return (
                  <button
                    key={l}
                    type="button"
                    role="tab"
                    aria-selected={langue === l}
                    onClick={() => setLangue(l)}
                  >
                    {LIBELLES_LANGUE[l]}
                    {suffixe}
                  </button>
                );
              })}
            </div>
          </div>
          {LANGUES.map((l) => {
            const t = initiaux[l];
            const fr = l === LANGUE_DE_SAISIE;
            const nomTitre = fr ? "titre" : `titre_${l}`;
            const nomDesc = fr ? "description" : `description_${l}`;
            const marquerEcrit = () => {
              if (!fr && !t) setEtats((x) => ({ ...x, [l]: "relu" }));
            };
            return (
              <div key={l} className="form" hidden={langue !== l} role="tabpanel">
                {!fr && <input type="hidden" name={`etat_${l}`} value={etats[l]} />}
                {!fr && t && etats[l] === "a_relire" && (
                  <div className="banner banner--ai">
                    <Icone icone={Sparkles} />
                    <span className="t">
                      <b>Proposé par l&apos;IA ou à revoir</b>
                      Relis le texte, corrige-le si besoin, puis valide. Rien n&apos;est publié en{" "}
                      {LIBELLES_LANGUE[l].toLowerCase()} avant.
                    </span>
                    <button type="button" className="ec-btn ec-btn--sm" onClick={() => setEtats((x) => ({ ...x, [l]: "relu" }))}>
                      J&apos;ai relu, c&apos;est bon
                    </button>
                    <BoutonProposer langue={l} enCours={enCours} occupe={occupe(`${INTENTION_TRADUIRE}${l}`)} libelle="Proposer à nouveau" />
                  </div>
                )}
                {!fr && !t && (
                  <div className="banner">
                    <span className="t">
                      <b>Pas de texte en {LIBELLES_LANGUE[l].toLowerCase()}</b>
                      L&apos;IA peut le proposer à partir du français. Tu relis avant de publier. Sans texte, l&apos;offre ne
                      sera pas montrée aux visiteurs dans cette langue.
                    </span>
                    <BoutonProposer langue={l} enCours={enCours} occupe={occupe(`${INTENTION_TRADUIRE}${l}`)} libelle="Proposer le texte" />
                  </div>
                )}
                <Champ label={fr ? "Titre" : `Titre en ${LIBELLES_LANGUE[l].toLowerCase()}`} erreur={fr ? e.titre : e[`traductions.${l}.titre`]}>
                  <input
                    className="ec-input"
                    name={nomTitre}
                    defaultValue={t?.titre ?? ""}
                    onChange={marquerEcrit}
                    required={fr}
                  />
                </Champ>
                <Champ
                  label={fr ? "Description" : `Description en ${LIBELLES_LANGUE[l].toLowerCase()}`}
                  erreur={fr ? e.description : undefined}
                  aide={fr ? "Deux ou trois phrases. C'est ce que lit le visiteur avant de réserver." : undefined}
                >
                  <textarea className="ec-input" name={nomDesc} rows={4} defaultValue={t?.description ?? ""} onChange={marquerEcrit} />
                </Champ>
                {!fr && t?.titre.trim() && etats[l] === "relu" && offre.lieu.trim() && !t.lieu?.trim() && (
                  <p className="quiet" role="note">
                    <b>Lieu pas encore traduit.</b> Les messages en {LIBELLES_LANGUE[l].toLowerCase()} donnent pour
                    l&apos;instant « {offre.lieu} » en français.
                  </p>
                )}
                {!fr && (
                  <Champ
                    label={`Lieu de rendez-vous en ${LIBELLES_LANGUE[l].toLowerCase()}`}
                    erreur={e[`traductions.${l}.lieu`]}
                    aide={`Vide : le visiteur lit le lieu en français (« ${offre.lieu} »).`}
                  >
                    <input className="ec-input" name={`lieu_${l}`} defaultValue={t?.lieu ?? ""} onChange={marquerEcrit} />
                  </Champ>
                )}
              </div>
            );
          })}
          {langue === LANGUE_DE_SAISIE && (
            <p className="quiet">
              Tu écris en français. L&apos;IA propose l&apos;allemand et l&apos;anglais, tu relis. Avant de publier,
              chaque langue est relue ou retirée.
            </p>
          )}
        </Carte>

        <Carte id="prix" titre="Prix">
          <fieldset className="ec-field">
            <legend className="ec-label">Comment se calcule le prix</legend>
            <div className="ec-seg">
              {MODES_PRIX.map((m) => (
                <label key={m}>
                  <input type="radio" name="modePrix" value={m} checked={modePrix === m} onChange={() => setModePrix(m)} />
                  {LIBELLES_MODE_PRIX[m]}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="row3">
            {avecPrix ? (
              <Champ label="Prix en CHF, TVA incluse" erreur={e.prix}>
                <input className="ec-input" name="prix" inputMode="decimal" defaultValue={enFrancs(offre.prixCentimes)} />
              </Champ>
            ) : (
              <input type="hidden" name="prix" value="" />
            )}
            <Champ label="Tarif enfant (facultatif)" erreur={e.prixEnfant} aide={`Jusqu'à ${ageMaxEnfant} ans. 0 pour gratuit.`}>
              <input className="ec-input" name="prixEnfant" inputMode="decimal" defaultValue={enFrancs(offre.prixEnfantCentimes)} />
            </Champ>
            <span />
          </div>
          <div className="ec-field">
            <span className="ec-label">Options payantes</span>
            <div className="optlist">
              {options.length === 0 && <p className="quiet">Aucune option. Exemples : planchette, raclette, bouteille offerte.</p>}
              {options.map((op, i) => (
                <div className="line" key={op.cle}>
                  <span className="t optadd">
                    <input
                      className="ec-input"
                      name="optionNom"
                      aria-label="Nom de l'option"
                      placeholder="Nom de l'option"
                      value={op.nom}
                      onChange={(ev) => setOptions((xs) => xs.map((x) => (x.cle === op.cle ? { ...x, nom: ev.target.value } : x)))}
                    />
                    <input
                      className="ec-input"
                      name="optionPrix"
                      aria-label="Prix de l'option en CHF"
                      placeholder="Prix"
                      inputMode="decimal"
                      value={op.prix}
                      onChange={(ev) => setOptions((xs) => xs.map((x) => (x.cle === op.cle ? { ...x, prix: ev.target.value } : x)))}
                    />
                  </span>
                  <button
                    type="button"
                    className="ec-btn ec-btn--icon"
                    aria-label={`Retirer ${op.nom || "cette option"}`}
                    onClick={() => setOptions((xs) => xs.filter((x) => x.cle !== op.cle))}
                  >
                    <Icone icone={Trash2} />
                  </button>
                  {(e[`options.${i}.prix`] || e[`options.${i}.nom`]) && (
                    <span className="erreur">{e[`options.${i}.nom`] ?? e[`options.${i}.prix`]}</span>
                  )}
                </div>
              ))}
            </div>
            <div>
              <button
                type="button"
                className="ec-btn ec-btn--sm"
                onClick={() => setOptions((xs) => [...xs, { cle: Date.now(), nom: "", prix: "" }])}
              >
                Ajouter une option
              </button>
            </div>
          </div>
        </Carte>

        <Carte id="paiement" titre="Paiement">
          <fieldset className={`ec-field${e.modePaiement ? " is-error" : ""}`}>
            <legend className="ec-label">Comment le visiteur paie</legend>
            <div className="pay-modes">
              {MODES_PAIEMENT.map((m) => (
                <label key={m} className="line">
                  <input type="radio" name="modePaiement" value={m} defaultChecked={offre.modePaiement === m} />
                  <span className="t">
                    <b>{LIBELLES_MODE_PAIEMENT[m]}</b>
                    <span>{AIDES_MODE_PAIEMENT[m]}</span>
                  </span>
                </label>
              ))}
            </div>
            {e.modePaiement && <span className="ec-help">{e.modePaiement}</span>}
          </fieldset>
          <div className="pay-acompte">
            <Champ label="Acompte (%)" erreur={e.acomptePourcent} aide={`De ${REGLES_PAIEMENT.acompteMinPourcent} à ${REGLES_PAIEMENT.acompteMaxPourcent} %, arrondi au franc. Le reste se paie sur place.`}>
              <input className="ec-input num" name="acomptePourcent" type="number" inputMode="numeric" min={REGLES_PAIEMENT.acompteMinPourcent} max={REGLES_PAIEMENT.acompteMaxPourcent} defaultValue={offre.acomptePourcent ?? REGLES_PAIEMENT.acompteDefautPourcent} />
            </Champ>
          </div>
          <p className="quiet">
            En ligne, le visiteur paie par TWINT ou par carte ; les places sont tenues {REGLES_PAIEMENT.tenueMinutes} minutes pendant le paiement. L&apos;argent va sur le compte de la cave, EnCave ne le touche jamais.
          </p>
        </Carte>
        <Carte id="deroulement" titre="Déroulement">
          <div className="row3">
            <Champ label="Durée" erreur={e.duree}>
              <select className="ec-input" name="duree" defaultValue={offre.dureeMinutes ?? ""}>
                {DUREES_PROPOSEES.map((d) => (
                  <option key={d ?? "variable"} value={d ?? ""}>
                    {d === null ? "Variable" : libelleDuree(d)}
                  </option>
                ))}
                {offre.dureeMinutes !== null && !DUREES_PROPOSEES.includes(offre.dureeMinutes) && (
                  <option value={offre.dureeMinutes}>{libelleDuree(offre.dureeMinutes)}</option>
                )}
              </select>
            </Champ>
            <Champ label="Personnes au minimum" erreur={e.personnesMin}>
              <input className="ec-input" name="personnesMin" inputMode="numeric" defaultValue={offre.personnesMin} />
            </Champ>
            <Champ label="Personnes au maximum" erreur={e.personnesMax} aide="C'est la capacité de chaque créneau.">
              <input className="ec-input" name="personnesMax" inputMode="numeric" defaultValue={offre.personnesMax} />
            </Champ>
          </div>
          <fieldset className={`ec-field${e.languesParlees ? " is-error" : ""}`}>
            <legend className="ec-label">Langues parlées pendant la visite</legend>
            <div className="chips">
              {LANGUES.map((l) => (
                <label key={l} className="ec-chip">
                  <input type="checkbox" name="languesParlees" value={l} defaultChecked={offre.languesParlees.includes(l)} />
                  {LIBELLES_LANGUE[l]}
                </label>
              ))}
            </div>
            {e.languesParlees && <span className="ec-help">{e.languesParlees}</span>}
          </fieldset>
        </Carte>

        <Carte id="lieu" titre="Lieu et photos">
          <Champ label="Lieu de rendez-vous" erreur={e.lieu}>
            <input className="ec-input" name="lieu" defaultValue={offre.lieu} />
          </Champ>
          <Champ label="Informations pratiques" erreur={e.infosPratiques} aide="Accès, parking, accessibilité.">
            <textarea className="ec-input" name="infosPratiques" rows={3} defaultValue={offre.infosPratiques} />
          </Champ>
          {offreId && photos ? (
            <PhotosOffre slug={slug} offreId={offreId} photos={photos} />
          ) : (
            <p className="quiet">Enregistre l&apos;offre pour lui ajouter des photos.</p>
          )}
        </Carte>

        <Carte id="reservation" titre="Réservation">
          <fieldset className="ec-field">
            <legend className="ec-label">Confirmation</legend>
            <div className="ec-seg">
              {CONFIRMATIONS.map((c) => (
                <label key={c}>
                  <input type="radio" name="confirmation" value={c} defaultChecked={offre.confirmation === c} />
                  {LIBELLES_CONFIRMATION[c]}
                </label>
              ))}
            </div>
            <span className="ec-help">
              Immédiate : le visiteur est confirmé tout de suite si des places sont libres. Sinon, tu valides chaque
              demande.
            </span>
          </fieldset>
          <div className="row2">
            <Champ label="Délai minimum avant la visite" erreur={e.delaiMinHeures}>
              <select className="ec-input" name="delaiMinHeures" defaultValue={offre.delaiMinHeures}>
                {[...new Set([...DELAIS_PROPOSES, offre.delaiMinHeures])].sort((a, b) => a - b).map((h) => (
                  <option key={h} value={h}>
                    {libelleDelai(h)}
                  </option>
                ))}
              </select>
            </Champ>
            <Champ
              label="Annulation gratuite jusqu'à"
              erreur={e.annulationGratuiteHeures}
              aide="Passé ce délai, le visiteur ne peut plus annuler seul."
            >
              <select className="ec-input" name="annulationGratuiteHeures" defaultValue={offre.annulationGratuiteHeures}>
                {[...new Set([...ANNULATIONS_PROPOSEES, offre.annulationGratuiteHeures])].sort((a, b) => a - b).map((h) => (
                  <option key={h} value={h}>
                    {libelleAnnulation(h)}
                  </option>
                ))}
              </select>
            </Champ>
          </div>
        </Carte>


        <div className="savebar">
          <span className="t">
            {brouillon ? "Un brouillon n'est visible que par la cave." : "Les changements s'appliquent aux prochaines réservations."}
          </span>
          {brouillon ? (
            <>
              <button type="submit" className={classeBouton("ec-btn", "enregistrer")} name="intention" value="enregistrer" disabled={enCours} aria-busy={occupe("enregistrer")}>
                Enregistrer le brouillon
              </button>
              <button type="submit" className={classeBouton("ec-btn ec-btn--primary", "publier")} name="intention" value="publier" disabled={enCours} aria-busy={occupe("publier")}>
                Publier
              </button>
            </>
          ) : (
            <button type="submit" className={classeBouton("ec-btn ec-btn--primary", "enregistrer")} name="intention" value="enregistrer" disabled={enCours} aria-busy={occupe("enregistrer")}>
              Enregistrer
            </button>
          )}
        </div>
      </form>
    </>
  );
}
