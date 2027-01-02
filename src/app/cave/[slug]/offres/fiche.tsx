"use client";
/**
 * La fiche d'une offre (E1.2 à E1.10), reprise de la maquette (docs/maquettes/app/e-offres.js).
 * Toutes les valeurs de départ viennent du serveur : offre en base, ou réglages de la cave.
 */
import { AIDES_MODE_PAIEMENT, estEnLigne, LIBELLES_MODE_PAIEMENT, MODES_PAIEMENT } from "@/domaine/paiement/choix";
import { REGLES_PAIEMENT } from "@/domaine/paiement/regles";
import { effacerReprise, lireReprise, useReprise, type Reprise } from "./reprise";
import { useLayoutEffect, useSyncExternalStore, useActionState, useEffect, useRef, useState, startTransition, type FormEvent } from "react";
import { AlertTriangle, ArrowRight, Check, Sparkles, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Lien } from "@/composants/attente";
import { ARecharger } from "@/composants/a-recharger";
import { BandeauCoupure, lireCoupure, peutEtreArrive, type Coupure } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import {
  AIDES_TYPE,
  confirmationSansChoix,
  ANNULATIONS_PROPOSEES,
  CONFIRMATIONS,
  DELAIS_PROPOSES,
  LANGUES,
  LANGUE_DE_SAISIE,
  EFFETS_CONFIRMATION,
  LIBELLES_CONFIRMATION,
  LIBELLES_LANGUE,
  LIBELLES_MODE_PRIX,
  LIBELLES_TYPE,
  MODES_AVEC_PRIX,
  MODES_PRIX,
  MODE_PRIX_PAR_TYPE,
  TYPES_OFFRE,
  type Confirmation,
  type EtatTexte,
  type Langue,
  type ModePrix,
  type TypeOffre,
} from "@/domaine/offres/choix";
import { LIBELLES_MODE_DISPONIBILITE, modeDisponibiliteParDefaut, type ModeDisponibilite } from "@/domaine/calendrier/choix";
import { ChampDuree } from "./champ-duree";
import { phraseRendezVous } from "@/domaine/calendrier/phrase-rendez-vous";
import { CreneauxSaisie } from "./creneaux-saisie";
import { libelleAnnulation, libelleDelai, libelleDuree } from "@/domaine/offres/format";
import { bandeauLangues, lieuRedige, type Offre } from "@/domaine/offres/regles";
import { enregistrerFiche, type EtatFiche } from "./actions";
import { INTENTION_TRADUIRE } from "./intentions";
import { OffreARecharger } from "./offre-a-recharger";
import { PhotosOffre } from "./photos-offre";
import { PhotoCreation, type PhotoChoisie } from "./photo-creation";
import type { PhotoOffre } from "@/domaine/offres/photos";

type Props = {
  slug: string;
  offreId: string | null;
  offre: Offre;
  /** Offre existante : sa date de modification à l'affichage. Le serveur refuse d'écraser une version plus récente. */
  version?: string;
  paiementDisponible: boolean;
  /** Faux : la cave ne peut pas encaisser en ligne ni relier Stripe. Une offre déjà réglée ainsi garde son choix. */
  paiementVisible: boolean;
  cave: { adresse: string; langues: readonly Langue[]; joursOuverture?: readonly number[] | null };
  ageMaxEnfant: number;
  /** Ce que la fiche affiche en arrivant, par exemple les langues à relire après « Publier ». */
  etatInitial?: EtatFiche;
  /** L'onglet de langue ouvert en arrivant (après une proposition de l'IA, par exemple). */
  langueInitiale?: Langue;
  /** Les photos en base ; absentes pour une offre pas encore enregistrée. */
  photos?: PhotoOffre[];
  /** Nouvelle offre : les autres offres de la cave, pour « ne peut pas avoir lieu en même temps que ». */
  autres?: { id: string; titre: string }[];
  /** Nouvelle offre : aujourd'hui en heure suisse, pour les dates précises. */
  aujourdhui?: string;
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

/** Refonte (D-088) — Une nouvelle offre se saisit en six étapes, créneaux compris. */
const ETAPES = [
  ["offre", "L'offre"],
  ["deroulement", "Le déroulement"],
  ["prix", "Le prix"],
  ["creneaux", "Les créneaux"],
  ["regles", "Les règles"],
  ["relire", "Relire et publier"],
] as const;

/** À quelle étape appartient un champ en erreur (clés du schéma de saisie). */
const CHAMPS_PAR_ETAPE: readonly (readonly string[])[] = [
  ["type", "titre", "description"],
  ["duree", "personnesMin", "personnesMax", "languesParlees", "lieu", "infosPratiques"],
  ["modePrix", "prix", "prixEnfant", "options", "modePaiement", "acomptePourcent"],
  ["creneaux"],
  ["confirmation", "delaiMinHeures", "annulationGratuiteHeures"],
  ["traductions"],
];

function etapeDuChamp(cle: string): number {
  const i = CHAMPS_PAR_ETAPE.findIndex((champs) => champs.some((c) => cle === c || cle.startsWith(`${c}.`)));
  return i < 0 ? 0 : i;
}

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

const sansAbonnement = () => () => {};

export function FicheOffre(props: Props) {
  const navigateur = useSyncExternalStore(sansAbonnement, () => true, () => false);
  const [visite, nouvelleVisite] = useState(0);
  // Next garde la page masquée. À sa réouverture, relire la copie de cet onglet.
  useLayoutEffect(() => {
    if (props.offreId || !navigateur) return;
    return () => nouvelleVisite(n => n + 1);
  }, [props.offreId, navigateur]);
  return <Edition key={props.offreId ?? props.slug + visite} {...props} navigateur={navigateur} />;
}

function Edition(props: Props & { navigateur: boolean }) {
  const [reprise, reprendre] = useState<Reprise | null>(null);
  const [proposer, afficher] = useState(true);
  const masquer = () => afficher(false);
  return (
    <>
      {props.navigateur && !props.offreId && proposer && !reprise && (
        <ProposerReprise slug={props.slug} reprendre={reprendre} masquer={masquer} />
      )}
      <Fiche key={reprise ? "reprise" : "saisie"} {...props} reprise={reprise} surFrappe={masquer} />
    </>
  );
}

function ProposerReprise({ slug, reprendre, masquer }: { slug: string; reprendre: (r: Reprise) => void; masquer: () => void }) {
  const [copie] = useState(() => lireReprise(slug));
  if (!copie) return null;
  return (
    <div className="banner banner--info">
      <span className="t">Tu avais commencé une offre.</span>
      <div className="acts">
        <button type="button" className="ec-btn" onClick={() => reprendre(copie)}>Reprendre</button>
        <button type="button" className="ec-btn" onClick={() => { effacerReprise(slug); masquer(); }}>Recommencer</button>
      </div>
    </div>
  );
}

function Fiche({ navigateur, reprise, surFrappe, paiementDisponible, paiementVisible, cave, slug, offreId, offre, version, ageMaxEnfant, etatInitial = {}, langueInitiale = LANGUE_DE_SAISIE, photos, autres = [], aujourdhui = "" }: Props & { navigateur: boolean; reprise: Reprise | null; surFrappe: () => void }) {
  const champs = new URLSearchParams(reprise?.champs);

  const formulaire = useRef<HTMLFormElement>(null);
  const { garderChamp, garderClic, garderPhoto, abandonner, effacer, photoPerdue } = useReprise(slug, formulaire, reprise, surFrappe);
  const router = useRouter();
  const [etat, envoyer, enCours] = useActionState<EtatFiche & { coupure?: Coupure; apresCoupure?: boolean }, FormData>(async (avant, fd) => {
    let resultat: EtatFiche;
    // La marque tient d'un envoi à l'autre, jusqu'à une réponse claire.
    const apresCoupure = peutEtreArrive(avant);
    if (apresCoupure) fd.set("reessai", "1");
    try {
      resultat = await enregistrerFiche(slug, offreId, avant, fd);
    } catch (e) {
      return { coupure: lireCoupure(e), apresCoupure };
    }
    if (resultat.destination) {
      effacer();
      router.replace(resultat.destination);
    }
    return apresCoupure ? { ...resultat, apresCoupure } : resultat;
  }, etatInitial);
  /** Nouvelle offre : la même clé à chaque envoi de cette saisie. Réessayer après une coupure ne crée pas une deuxième offre. */
  const [cle] = useState(() => champs.get("cle") ?? crypto.randomUUID());
  const e = etat.erreurs ?? {};
  const enEtapes = offreId === null;
  const [langue, setLangue] = useState<Langue>(langueInitiale);
  const [type, setType] = useState<TypeOffre>(reprise?.type ?? offre.type);
  const [paiement, setPaiement] = useState(reprise?.paiement ?? offre.modePaiement);
  const [modePrix, setModePrix] = useState<ModePrix>(reprise?.modePrix ?? offre.modePrix);
  const [modeDispo, setModeDispo] = useState<ModeDisponibilite>(reprise?.modeDispo ?? offre.modeDisponibilite);
  /** Un événement se confirme rarement tout seul : à la création, la cave choisit elle-même (test de Sam, 28.12.2026). */
  const [confirmation, setConfirmation] = useState<Confirmation | "">(
    reprise ? (CONFIRMATIONS.find((c) => c === champs.get("confirmation")) ?? "") : confirmationDeDepart(offre.type),
  );
  const [confirmationChoisie, setConfirmationChoisie] = useState(!!reprise?.confirmationChoisie);
  function confirmationDeDepart(t: TypeOffre) {
    return offreId === null && t === "evenement" ? "" : offre.confirmation;
  }
  const [capacite, setCapacite] = useState(champs.get("personnesMax") ?? String(offre.personnesMax));
  const [options, setOptions] = useState(
    reprise ? champs.getAll("optionNom").map((nom, cle) => ({ cle, nom, prix: champs.getAll("optionPrix")[cle] ?? "" })) : offre.options.map((o, i) => ({ cle: i, nom: o.nom, prix: enFrancs(o.prixCentimes) })),
  );
  const initiaux = Object.fromEntries(offre.textes.map((t) => [t.langue, t]));
  const [etats, setEtats] = useState<Record<string, EtatTexte>>(
    Object.fromEntries(LANGUES.map((l) => [l, initiaux[l]?.etat ?? "relu"])),
  );
  const etrangeres = LANGUES.filter((l) => l !== LANGUE_DE_SAISIE);
  const [traductions, setTraductions] = useState<Record<string, string>>(reprise?.traductions ?? {});
  const [lieuFrancais, setLieuFrancais] = useState(champs.get("lieu") ?? offre.lieu);
  const indication = lieuRedige(lieuFrancais, cave.adresse);
  const avertissements = etrangeres.filter((l) => cave.langues.includes(l)).map((l) => {
    const t = initiaux[l];
    const aRelire = etats[l] === "a_relire";
    const lieu = indication && (aRelire || !(traductions[l] ?? t?.lieu)?.trim());
    const noms = options.filter((op) => op.nom.trim() && (aRelire || !(traductions[`${l}-${op.cle}`] ?? t?.options?.[op.cle])?.trim())).length;
    if (!lieu && !noms) return null;
    const sujet = [lieu && "le lieu", noms && (noms === 1 ? "une option" : `${noms} options`)].filter(Boolean).join(" et ");
    return (
      <p key={l} className="quiet" role="note">
        En {LIBELLES_LANGUE[l].toLowerCase()}, {sujet} {noms + Number(lieu) > 1 ? "restent" : "reste"} en français.{" "}
        {aRelire ? "Relis la traduction" : "Tu peux compléter la traduction"} dans l&apos;onglet {LIBELLES_LANGUE[l]}.
      </p>
    );
  });
  const [langueRelue, setLangueRelue] = useState<Langue>(etrangeres[0]);

  /** Nouvelle offre : l'étape montrée, et ce que l'étape 6 récapitule (relu dans le formulaire en y arrivant). */
  const [etape, setEtape] = useState(reprise?.etape ?? 0);
  const [recap, setRecap] = useState<FormData | URLSearchParams | null>(reprise ? champs : null);
  /** 3.6 — La photo choisie pendant la création : elle part avec le formulaire. */
  const [photo, setPhoto] = useState<PhotoChoisie | null>(reprise?.photo ?? null);

  useEffect(() => {
    const form = formulaire.current;
    if (!form || !reprise) return;
    const valeurs = new URLSearchParams(reprise.champs);
    const indices = new Map<string, number>();
    for (const champ of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("[name]")) {
      if (champ.type === "checkbox" || champ.type === "radio") {
        (champ as HTMLInputElement).checked = valeurs.getAll(champ.name).includes(champ.value);
      } else if (!["hidden", "file", "submit"].includes(champ.type)) {
        const i = indices.get(champ.name) ?? 0;
        const valeur = valeurs.getAll(champ.name)[i];
        if (valeur !== undefined) champ.value = valeur;
        indices.set(champ.name, i + 1);
      }
    }
  }, [reprise]);
  const titreEtape = useRef<HTMLHeadingElement>(null);
  const premierAffichage = useRef(true);

  /** Le bouton touché : lui seul montre qu'il travaille (`is-busy`, design system). */
  const [intention, setIntention] = useState<string | null>(null);
  const occupe = (valeur: string) => enCours && intention === valeur;
  const classeBouton = (classe: string, valeur: string) => (occupe(valeur) ? `${classe} is-busy` : classe);

  // Une erreur rendue par le serveur ramène à la première étape fautive (calculé au rendu, sans effet).
  const [erreursVues, setErreursVues] = useState(etat.erreurs);
  if (etat.erreurs !== erreursVues) {
    setErreursVues(etat.erreurs);
    const cles = Object.keys(etat.erreurs ?? {});
    if (enEtapes && cles.length) setEtape(Math.min(...cles.map(etapeDuChamp)));
  }

  // La fiche existante est longue : sans ça, un « Enregistrer » refusé semblerait ne rien faire.
  const bandeauRefus = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (etat.erreurs) bandeauRefus.current?.scrollIntoView?.({ block: "center" });
  }, [etat]);

  // À chaque étape, le curseur et l'écran repartent de son titre.
  useEffect(() => {
    if (!enEtapes) return;
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    titreEtape.current?.focus({ preventScroll: true });
    formulaire.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [enEtapes, etape]);

  function allerA(n: number) {
    if (n === ETAPES.length - 1 && formulaire.current) setRecap(new FormData(formulaire.current));
    setEtape(n);
  }

  /** « Continuer » vérifie l'étape montrée : messages sous les champs, curseur sur le premier (ValidationDouce). */
  function continuer() {
    const section = formulaire.current?.querySelector<HTMLElement>(`[data-etape="${etape}"]`);
    if (!section) return;
    const min = section.querySelector<HTMLInputElement>('input[name="personnesMin"]');
    const max = section.querySelector<HTMLInputElement>('input[name="personnesMax"]');
    if (min && max) {
      const [a, b] = [Number(min.value), Number(max.value)];
      max.setCustomValidity(min.value && max.value && a > b ? "Le maximum doit être au moins égal au minimum." : "");
    }
    const champs = [...section.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea")];
    const valides = champs.map((c) => c.checkValidity()).every(Boolean);
    const heureSansJour = section.querySelector<HTMLElement>("[data-creneau-invalide] button");
    // 3.2 : une heure sans aucun jour coché bloque l'étape (message sous l'heure).
    if (heureSansJour) heureSansJour.focus();
    if (valides && !heureSansJour) allerA(etape + 1);
  }

  function soumettre(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const submitter = (ev.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const fd = new FormData(ev.currentTarget, submitter);
    // Nouvelle offre : une langue laissée vide n'est pas publiée, l'étape 6 le dit avant le bouton.
    if (enEtapes && fd.get("intention") === "publier") {
      fd.set("intention", "publier-sans");
      for (const l of etrangeres) if (!String(fd.get(`titre_${l}`) ?? "").trim()) fd.append("sansLangue", l);
    }
    // Un brouillon peut attendre ce choix ; d'ici là, rien ne se confirme sans la cave. Payé en ligne, le choix reste à faire : les deux ne vont pas ensemble.
    if (enEtapes && !confirmation && !estEnLigne(paiement) && !String(fd.get("intention")).startsWith("publier")) fd.set("confirmation", confirmationSansChoix(type, offre.confirmation));
    if (enEtapes && photo) fd.set("photo", photo.blob, photo.nom);
    setIntention(submitter?.value ?? null);
    startTransition(() => envoyer(fd));
  }

  function changerType(t: TypeOffre) {
    setType(t);
    if (!enEtapes) return;
    if (!confirmationChoisie) setConfirmation(confirmationDeDepart(t));
    setModePrix(MODE_PRIX_PAR_TYPE[t]);
    setModeDispo(modeDisponibiliteParDefaut(t));
  }

  const avecPrix = MODES_AVEC_PRIX.includes(modePrix);
  const brouillon = offre.statut === "brouillon";
  const nbErreurs = Object.keys(e).length;

  /* ---------- Les blocs de la fiche, rangés en cartes (offre existante) ou en étapes (nouvelle offre) ---------- */

  const blocType = (
    <fieldset className="ec-field ec-choices-champ">
      <legend className="ec-label">Type d&apos;offre</legend>
      <div className="ec-choices">
        {TYPES_OFFRE.map((t) => (
          <label key={t} className="ec-choice">
            <input type="radio" name="type" value={t} checked={type === t} onChange={() => changerType(t)} />
            <b>{LIBELLES_TYPE[t]}</b>
            <span>{AIDES_TYPE[t]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );

  const panneau = (l: Langue) => {
    const t = initiaux[l];
    const fr = l === LANGUE_DE_SAISIE;
    const nomTitre = fr ? "titre" : `titre_${l}`;
    const nomDesc = fr ? "description" : `description_${l}`;
    const marquerEcrit = () => {
      if (!fr && !t) setEtats((x) => ({ ...x, [l]: "relu" }));
    };
    const traduireChamp = (cle: string, valeur: string) => {
      marquerEcrit();
      setTraductions((x) => ({ ...x, [cle]: valeur }));
    };
    const visible = fr ? !enEtapes ? langue === l : true : enEtapes ? langueRelue === l : langue === l;
    return (
      <div key={l} className="form" hidden={!visible} role={enEtapes && fr ? undefined : "tabpanel"}>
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
              {enEtapes
                ? `L'IA peut le proposer à partir du français : l'offre est alors enregistrée en brouillon et tu relis sur sa fiche. Sans texte, elle n'est pas montrée aux visiteurs en ${LIBELLES_LANGUE[l].toLowerCase()}.`
                : `L'IA peut le proposer à partir du français. Tu relis avant de publier. Sans texte, l'offre ne sera pas montrée aux visiteurs dans cette langue.`}
            </span>
            <BoutonProposer langue={l} enCours={enCours} occupe={occupe(`${INTENTION_TRADUIRE}${l}`)} libelle="Proposer le texte" />
          </div>
        )}
        {!cave.langues.includes(l) && !fr && (
          <p className="quiet" role="note">
            Tes visiteurs ne verront pas de texte en {LIBELLES_LANGUE[l].toLowerCase()} : cette langue n&apos;est pas cochée pour ta cave. Le
            propriétaire l&apos;ajoute dans Réglages, Page de la cave.
          </p>
        )}
        <Champ label={fr ? "Titre" : `Titre en ${LIBELLES_LANGUE[l].toLowerCase()}`} erreur={fr ? e.titre : e[`traductions.${l}.titre`]}>
          <input className="ec-input" name={nomTitre} defaultValue={t?.titre ?? ""} onChange={marquerEcrit} required={fr} />
        </Champ>
        <Champ
          label={fr ? "Description" : `Description en ${LIBELLES_LANGUE[l].toLowerCase()}`}
          erreur={fr ? e.description : undefined}
          aide={fr ? "Deux ou trois phrases. C'est ce que lit le visiteur avant de réserver." : undefined}
        >
          <textarea className="ec-input" name={nomDesc} rows={4} defaultValue={t?.description ?? ""} onChange={marquerEcrit} />
        </Champ>
        {!fr && (
          <Champ
            label={`Lieu de rendez-vous en ${LIBELLES_LANGUE[l].toLowerCase()}`}
            erreur={e[`traductions.${l}.lieu`]}
            aide={indication ? `Vide : le visiteur lit le lieu en français (« ${lieuFrancais} »).` : undefined}
          >
            <input className="ec-input" name={`lieu_${l}`} defaultValue={t?.lieu ?? ""} onChange={(ev) => traduireChamp(l, ev.target.value)} />
          </Champ>
        )}
        {/* Retour des testeurs (D-091) : les options se lisent aussi dans la langue du visiteur. Vide : le nom français. */}
        {!fr &&
          options.filter((op) => op.nom.trim() || op.prix.trim()).map((op, i) => (
            <Champ key={`${l}-${op.cle}`} label={`Option « ${op.nom} » en ${LIBELLES_LANGUE[l].toLowerCase()}`} erreur={e[`traductions.${l}.options.${i}`]} aide={i === 0 ? "Vide : le visiteur lit le nom en français." : undefined}>
              <input className="ec-input" name={`option_${l}`} defaultValue={t?.options?.[op.cle] ?? ""} onChange={(ev) => traduireChamp(`${l}-${op.cle}`, ev.target.value)} />
            </Champ>
          ))}
      </div>
    );
  };

  const ongletsLangue = (langues: readonly Langue[], courante: Langue, choisir: (l: Langue) => void) => (
    <div className="langbar">
      <div className="ec-seg" role="tablist" aria-label="Langue du texte">
        {langues.map((l) => {
          const vide = l !== LANGUE_DE_SAISIE && !initiaux[l];
          const suffixe = l === LANGUE_DE_SAISIE ? "" : etats[l] === "a_relire" ? " · à relire" : vide ? " · vide" : "";
          return (
            <button key={l} type="button" role="tab" aria-selected={courante === l} onClick={() => choisir(l)}>
              {LIBELLES_LANGUE[l]}
              {suffixe}
            </button>
          );
        })}
      </div>
    </div>
  );

  const blocPrix = (
    <>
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
            <input className="ec-input" name="prix" inputMode="decimal" defaultValue={enFrancs(offre.prixCentimes)} required={enEtapes} />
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
              {(e[`options.${i}.prix`] || e[`options.${i}.nom`]) && <span className="erreur">{e[`options.${i}.nom`] ?? e[`options.${i}.prix`]}</span>}
            </div>
          ))}
        </div>
        <div>
          <button type="button" className="ec-btn ec-btn--sm" data-modifie-offre="" onClick={() => setOptions((xs) => [...xs, { cle: Date.now(), nom: "", prix: "" }])}>
            Ajouter une option
          </button>
        </div>
      </div>
    </>
  );

  const blocPaiement = (
    <>
      <fieldset className={`ec-field${e.modePaiement ? " is-error" : ""}`}>
        <legend className="ec-label">Comment le visiteur paie</legend>
        <div className="pay-modes">
          {MODES_PAIEMENT.filter((m) => paiementVisible || !estEnLigne(m) || m === offre.modePaiement || m === reprise?.paiement).map((m) => (
            <label key={m} className="line">
              <input type="radio" name="modePaiement" value={m} checked={paiement === m} onChange={() => setPaiement(m)} />
              <span className="t">
                <b>{LIBELLES_MODE_PAIEMENT[m]}</b>
                <span>{AIDES_MODE_PAIEMENT[m]}</span>
              </span>
            </label>
          ))}
        </div>
        {!paiementDisponible && estEnLigne(paiement) && (
          <p role="status" className="banner banner--warn">Tes visiteurs paieront sur place tant que ton compte Stripe ne pourra pas encaisser de vrais paiements.</p>
        )}
        {e.modePaiement && <span className="ec-help">{e.modePaiement}</span>}
      </fieldset>
      <div className="pay-acompte">
        <Champ
          label="Acompte (%)"
          erreur={e.acomptePourcent}
          aide={`De ${REGLES_PAIEMENT.acompteMinPourcent} à ${REGLES_PAIEMENT.acompteMaxPourcent} %, arrondi au franc. Le reste se paie sur place.`}
        >
          <input
            className="ec-input num"
            name="acomptePourcent"
            type="number"
            inputMode="numeric"
            min={REGLES_PAIEMENT.acompteMinPourcent}
            max={REGLES_PAIEMENT.acompteMaxPourcent}
            defaultValue={offre.acomptePourcent ?? REGLES_PAIEMENT.acompteDefautPourcent}
          />
        </Champ>
      </div>
      {(paiementVisible || estEnLigne(paiement)) && (
        <p className="quiet">
          En ligne, le visiteur paie par TWINT ou par carte ; les places sont tenues {REGLES_PAIEMENT.tenueMinutes} minutes pendant le paiement.
          L&apos;argent va sur le compte de la cave, EnCave ne le touche jamais.
        </p>
      )}
    </>
  );

  const blocDeroulement = (
    <>
      <div className="row3">
        <ChampDuree defaut={champs.has("duree") ? Number(champs.get("duree")) || null : offre.dureeMinutes} erreur={e.duree} />
        <Champ label="Personnes au minimum" erreur={e.personnesMin}>
          <input
            className="ec-input"
            name="personnesMin"
            type="number"
            min={1}
            inputMode="numeric"
            defaultValue={offre.personnesMin}
            required
            onInput={(ev) => (ev.currentTarget.form?.elements.namedItem("personnesMax") as HTMLInputElement | null)?.setCustomValidity("")}
          />
        </Champ>
        <Champ label="Personnes au maximum" erreur={e.personnesMax} aide="C'est la capacité de chaque créneau.">
          <input
            className="ec-input"
            name="personnesMax"
            type="number"
            min={1}
            inputMode="numeric"
            defaultValue={offre.personnesMax}
            required
            onInput={(ev) => {
              ev.currentTarget.setCustomValidity("");
              setCapacite(ev.currentTarget.value);
            }}
          />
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
    </>
  );

  const blocLieu = (
    <>
      <Champ label="Lieu de rendez-vous" erreur={e.lieu}>
        <input className="ec-input" name="lieu" value={lieuFrancais} onChange={(ev) => setLieuFrancais(ev.target.value)} />
      </Champ>
      <Champ label="Informations pratiques" erreur={e.infosPratiques} aide="Accès, parking, accessibilité. Tes visiteurs le lisent sur ta page et dans leurs messages, en français.">
        <textarea className="ec-input" name="infosPratiques" rows={3} defaultValue={offre.infosPratiques} />
      </Champ>
    </>
  );

  const blocReservation = (
    <>
      <fieldset className={`ec-field ec-choices-champ${e.confirmation ? " is-error" : ""}`}>
        <legend className="ec-label">Confirmation</legend>
        <div className="ec-choices">
          {CONFIRMATIONS.map((c) => (
            <label key={c} className="ec-choice">
              <input
                type="radio"
                name="confirmation"
                value={c}
                required
                checked={confirmation === c}
                onChange={() => {
                  setConfirmation(c);
                  setConfirmationChoisie(true);
                }}
              />
              <b>{LIBELLES_CONFIRMATION[c]}</b>
              <span>{EFFETS_CONFIRMATION[c]}</span>
            </label>
          ))}
        </div>
        {e.confirmation && <span className="ec-help">{e.confirmation}</span>}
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
        <Champ label="Annulation gratuite jusqu'à" erreur={e.annulationGratuiteHeures} aide="Passé ce délai, le visiteur ne peut plus annuler seul.">
          <select className="ec-input" name="annulationGratuiteHeures" defaultValue={offre.annulationGratuiteHeures}>
            {[...new Set([...ANNULATIONS_PROPOSEES, offre.annulationGratuiteHeures])].sort((a, b) => a - b).map((h) => (
              <option key={h} value={h}>
                {libelleAnnulation(h)}
              </option>
            ))}
          </select>
        </Champ>
      </div>
    </>
  );

  const bandeauLanguesARelire = !!etat.languesARelire?.length && (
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
        <button
          type="submit"
          className={classeBouton("ec-btn ec-btn--sm", "publier-sans")}
          name="intention"
          value="publier-sans"
          disabled={enCours}
          aria-busy={occupe("publier-sans")}
        >
          Publier sans {etat.languesARelire.length > 1 ? "ces langues" : "cette langue"}
        </button>
      </span>
    </div>
  );

  /* ---------- Nouvelle offre : six étapes ---------- */

  if (enEtapes) {
    const derniere = etape === ETAPES.length - 1;
    const valeur = (cle: string) => String(recap?.get(cle) ?? "").trim();
    // « jour|heure » et « date|heure », comme CreneauxSaisie les poste. Sans capacité : « Le déroulement » la dit déjà.
    const saisis = (cle: string) => (recap?.getAll(cle) ?? []).map((v) => String(v).split("|"));
    const phraseRecap = phraseRendezVous(
      { mode: modeDispo, horaires: saisis("horaire").map(([jour, heure]) => ({ jour: Number(jour), heure })), dates: saisis("dateCreneau").map(([date, heure]) => ({ date, heure })), capacite: null },
      aujourdhui,
    );
    const prixRecap = avecPrix ? `${valeur("prix") || "…"} CHF, ${LIBELLES_MODE_PRIX[modePrix].toLowerCase()}` : LIBELLES_MODE_PRIX[modePrix];
    const creneauxRecap =
      modeDispo === "sur_demande"
        ? "Sur demande : pas de créneau fixe."
        : (phraseRecap ?? (modeDispo === "reguliers" ? "Aucun créneau : il en faut au moins un pour publier." : "Aucune date : il en faut au moins une pour publier."));
    const lignesRecap: [number, string, string][] = [
      [0, "L'offre", `${LIBELLES_TYPE[type]} · ${valeur("titre") || "Sans titre"}`],
      [1, "Le déroulement", `${valeur("duree") ? libelleDuree(Number(valeur("duree"))) : "Durée variable"} · de ${valeur("personnesMin") || "…"} à ${valeur("personnesMax") || "…"} personnes`],
      [2, "Le prix", prixRecap],
      [3, "Les créneaux", `${LIBELLES_MODE_DISPONIBILITE[modeDispo]} · ${creneauxRecap}`],
      [4, "Les règles", confirmation ? `${LIBELLES_CONFIRMATION[confirmation]}. ${EFFETS_CONFIRMATION[confirmation]}` : "À choisir : confirmer tout de suite, ou valider chaque demande."],
    ];

    return (
      <form
        ref={formulaire}
        data-prete={navigateur ? "oui" : undefined}
        data-choix={JSON.stringify({ type, modePrix, paiement, modeDispo, etape, traductions, confirmationChoisie })}
        onInput={garderChamp}
        onChange={garderChamp}
        onClick={garderClic}
        className="offer-form offre-etapes"
        onSubmit={soumettre}
        noValidate
        onKeyDown={(ev) => {
          // Entrée dans un champ passe à l'étape suivante, au lieu d'envoyer par le premier bouton du formulaire.
          const cible = ev.target as HTMLElement;
          if (!ev.defaultPrevented && ev.key === "Enter" && cible instanceof HTMLInputElement && !["button", "submit", "checkbox", "radio"].includes(cible.type)) {
            ev.preventDefault();
            if (etape < ETAPES.length - 1) continuer();
          }
        }}
      >
        {/* Dans le navigateur seulement : le serveur tirerait une autre clé. */}
        {navigateur && <input type="hidden" name="cle" value={cle} />}
        {photoPerdue && <p role="alert" className="banner banner--attention">La photo n’a pas pu être gardée, remets-la avant de publier.</p>}
        <Lien href={`/cave/${slug}/offres`} className="ec-btn ec-btn--quiet" onClick={abandonner}>Abandonner la saisie</Lien>
        <ol className="etapes" aria-label="Étapes de la nouvelle offre">
          {ETAPES.map(([id, nom], i) => {
            const enErreur = Object.keys(e).some((cle) => etapeDuChamp(cle) === i);
            return (
              <li key={id}>
                <button
                  type="button"
                  className="etape-pastille"
                  aria-current={etape === i ? "step" : undefined}
                  data-faite={i < etape ? "" : undefined}
                  data-erreur={enErreur ? "" : undefined}
                  onClick={() => allerA(i)}
                >
                  <span className="etape-num" aria-hidden="true">
                    {i < etape && !enErreur ? <Icone icone={Check} /> : i + 1}
                  </span>
                  {nom}
                </button>
              </li>
            );
          })}
        </ol>
        <p className="etapes-tel" aria-live="polite">
          Étape {etape + 1} sur {ETAPES.length} · {ETAPES[etape][1]}
          <span className="etapes-barre">
            {ETAPES.map(([id], i) => (
              <span key={id} data-faite={i <= etape ? "" : undefined} />
            ))}
          </span>
        </p>

        {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
        {etat.dejaCreee && (
          <ARecharger key={String(enCours)} titre="Cette offre est déjà créée" adresse={etat.dejaCreee} bouton="Ouvrir l'offre" surClic={effacer}>
            Ton envoi d&apos;avant était arrivé. Ce que tu as changé ici depuis n&apos;y est pas : note-le, puis ouvre l&apos;offre pour l&apos;ajouter.
          </ARecharger>
        )}
        {nbErreurs > 0 && (
          <div className="banner banner--attention" role="alert">
            <Icone icone={AlertTriangle} />
            <span className="t">
              <b>{nbErreurs > 1 ? `${nbErreurs} choses à corriger` : "Une chose à corriger"}</b>
              {e.creneaux && etape !== 3 ? e.creneaux : "Le champ concerné est marqué en rouge."}
            </span>
          </div>
        )}

        {ETAPES.map(([id, nom], i) => (
          <section key={id} className="ec-card etape" data-etape={i} hidden={etape !== i} aria-labelledby={`t-etape-${id}`}>
            <h2 className="ec-card-title" id={`t-etape-${id}`} ref={etape === i ? titreEtape : undefined} tabIndex={-1}>
              {nom}
            </h2>
            <div className="form">
              {i === 0 && (
                <>
                  {blocType}
                  {panneau(LANGUE_DE_SAISIE)}
                  <PhotoCreation initiale={reprise?.photo?.url} surChoix={choix => { setPhoto(choix); garderPhoto(choix?.url); }} />
                </>
              )}
              {i === 1 && (
                <>
                  {blocDeroulement}
                  {blocLieu}
                </>
              )}
              {i === 2 && (
                <>
                  {blocPrix}
                  {blocPaiement}
                </>
              )}
              {i === 3 && <CreneauxSaisie reprise={reprise?.plages} mode={modeDispo} surMode={setModeDispo} capacite={capacite} autres={autres} joursOuverture={cave.joursOuverture ?? undefined} erreur={e.creneaux} aujourdhui={aujourdhui} />}
              {i === 4 && blocReservation}
              {i === 5 && (
                <>
                  <ul className="recap">
                    {lignesRecap.map(([n, titre, texte]) => (
                      <li key={n} className="line">
                        <span className="t">
                          <b>{titre}</b>
                          <span>{texte}</span>
                        </span>
                        <button type="button" className="ec-btn ec-btn--sm" onClick={() => allerA(n)}>
                          Modifier
                        </button>
                      </li>
                    ))}
                  </ul>
                  <h3 className="ec-label">Textes en {etrangeres.map((l) => LIBELLES_LANGUE[l].toLowerCase()).join(" et en ")}</h3>
                  {avertissements}
                  {ongletsLangue(etrangeres, langueRelue, setLangueRelue)}
                  {etrangeres.map((l) => panneau(l))}
                </>
              )}
            </div>
          </section>
        ))}

        <div className="savebar">
          {etape > 0 ? (
            <button type="button" className="ec-btn" onClick={() => allerA(etape - 1)}>
              Retour
            </button>
          ) : (
            <span className="t">Un brouillon n&apos;est visible que par la cave.</span>
          )}
          <button
            type="submit"
            className={classeBouton("ec-btn ec-btn--quiet", "enregistrer")}
            name="intention"
            value="enregistrer"
            disabled={enCours}
            aria-busy={occupe("enregistrer")}
          >
            Enregistrer le brouillon
          </button>
          {derniere ? (
            <button
              key="publier"
              type="submit"
              className={classeBouton("ec-btn ec-btn--primary", "publier")}
              name="intention"
              value="publier"
              disabled={enCours}
              aria-busy={occupe("publier")}
            >
              <Icone icone={Check} />
              Publier
            </button>
          ) : (
            // Une autre clé que « Publier » : le clic qui amène à l'étape 6 ne doit pas publier sur le bouton remplacé.
            <button key="continuer" type="button" className="ec-btn ec-btn--primary" onClick={continuer}>
              <Icone icone={ArrowRight} />
              Continuer
            </button>
          )}
        </div>
      </form>
    );
  }

  /* ---------- Offre existante : la fiche en cartes ---------- */

  return (
    <>
      <nav className="anchors" aria-label="Parties de la fiche">
        {PARTIES.map(([id, nom]) => (
          <a key={id} href={`#s-${id}`}>
            {nom}
          </a>
        ))}
      </nav>
      <form className="offer-form stack" data-prete={navigateur ? "oui" : undefined} onSubmit={soumettre} noValidate>
        <input type="hidden" name="version" value={version} />
        {etat.perimee && <OffreARecharger key={String(enCours)} apresCoupure={etat.apresCoupure} adresse={`/cave/${slug}/offres/${offreId}`} />}
        {etat.coupure && <BandeauCoupure coupure={etat.coupure} />}
        {etat.message && !etat.languesARelire?.length && (
          <div className="banner banner--attention" role="alert" ref={bandeauRefus}>
            <Icone icone={AlertTriangle} />
            <span className="t">
              {/* Un « Publier » refusé a quand même enregistré la fiche. */}
              <b>{etat.erreurs ? "Pas enregistré" : "Rien n'est publié"}</b>
              {etat.message}
            </span>
          </div>
        )}
        {bandeauLanguesARelire}

        <Carte id="essentiel" titre="L'essentiel">
          {blocType}
        </Carte>

        <Carte id="textes" titre="Textes">
          {ongletsLangue(LANGUES, langue, setLangue)}
          {LANGUES.map((l) => panneau(l))}
          {langue === LANGUE_DE_SAISIE && (
            <p className="quiet">
              Tu écris en français. L&apos;IA propose l&apos;allemand et l&apos;anglais, tu relis. Avant de publier,
              chaque langue est relue ou retirée.
            </p>
          )}
        </Carte>

        <Carte id="prix" titre="Prix">
          {blocPrix}
        </Carte>

        <Carte id="paiement" titre="Paiement">
          {blocPaiement}
        </Carte>

        <Carte id="deroulement" titre="Déroulement">
          {blocDeroulement}
        </Carte>

        <Carte id="lieu" titre="Lieu et photos">
          {blocLieu}
          {offreId && photos ? (
            <PhotosOffre slug={slug} offreId={offreId} version={version ?? ""} photos={photos} />
          ) : (
            <p className="quiet">Enregistre l&apos;offre pour lui ajouter des photos.</p>
          )}
        </Carte>

        <Carte id="reservation" titre="Réservation">
          {blocReservation}
        </Carte>

        {avertissements}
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
