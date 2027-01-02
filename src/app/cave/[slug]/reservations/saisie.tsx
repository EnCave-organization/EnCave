"use client";
/**
 * E3.1 et E3.6 — Saisir ou modifier une réservation en trente secondes (maquette : docs/maquettes/nouvelle-reservation).
 * On choisit un événement, puis une de ses dates ; tout se calcule sur place, sans perdre ce qui est déjà tapé.
 * Le serveur contrôle de nouveau les places à l'enregistrement : ce que l'écran montre n'est qu'une aide.
 */
import { useActionState, useEffect, useRef, useState, useMemo, type FormEvent } from "react";
import { ajouterJours, estHeureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { creneauAHeure, creneauxDuJour, creneauxOuvertsPendant, heuresDuJour, visitesPendant } from "@/domaine/calendrier/regles";
import { quantiteOption } from "@/domaine/offres/quantite-option";
import { autreNom, normaliserContact, optionsEdition, refusContact, type OptionReservee } from "@/domaine/reservations/regles";
import { DUREE_BROUILLON, DUREE_CARNET, cleBrouillon, carnetEnCours, noterCarnet } from "./brouillons";
import { Prevenir } from "./prevenir";
import { createPortal } from "react-dom";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { AlertTriangle, Calendar, Clock, Minus, Plus } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import { FeuilleCalendrier, SelecteurDate } from "@/composants/selecteur-date";
import { FeuilleHeure, SelecteurHeure } from "@/composants/selecteur-heure";
import { heureParlee, libelleJour, libelleJourRelatif, majuscule, premierDuMois, quandParle } from "@/domaine/calendrier/format";
import { formaterChf } from "@/domaine/offres/format";
import { LANGUES, LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { CANAUX_SAISIE, heureRetenue, HORIZON_SAISIE_CAVE_JOURS, PERSONNES_MAX, LIBELLES_CANAL, montantReservation, placesInsuffisantes, separerOffres, MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { phraseInscription } from "@/domaine/reservations/phrase";
import { adultesProposes, DATES_MONTREES, rendezVousDe, rendezVousDuJour, rendezVousPour, suivantAvecPlaces, type Choix, type RendezVous } from "@/domaine/reservations/rendez-vous";
import { ETATS_FERMES, leJour, ListeDates, ListeEvenements, Phrase } from "./rendez-vous";
import { chercherVisiteur, enregistrer, modifier, type EtatFormulaire } from "./actions";
import type { DonneesSaisie, OffreSaisie } from "./saisie-donnees";
import { RAPPEL_DELAI_MIN_HEURES } from "@/domaine/notifications/choix";
import { texteManques } from "@/domaine/offres/regles";

export type Edition = {
  id: string;
  version: string;
  date?: string;
  heure: string;
  adultes: number;
  enfants: number;
  remarques: string;
  nom: string;
  telephone?: string | null;
  envoi?: boolean;
  options: OptionReservee[];
  prixDevisCentimes: number | null;
  montantCentimes?: number | null;
  /** Payé en ligne, remboursements déduits. */
  paye?: number;
  rembourse?: number;
};

/**
 * Un nombre de personnes : « + » et « − » pour deux ou trois, ou le chiffre tapé directement pour un car de 40.
 * Pendant la frappe, le champ peut être vide ; il reprend la dernière valeur valable en sortant du champ.
 */
function Compteur({ nom, libelle, valeur, min, onChange }: { nom: string; libelle: string; valeur: number; min: number; onChange: (n: number) => void }) {
  const [frappe, setFrappe] = useState<string | null>(null);
  const changer = (n: number) => (setFrappe(null), onChange(n));
  /** Aussi sur `onInput` : React tait un nombre retapé à l'identique, alors que la cave vient de le dire. */
  const lire = (e: FormEvent<HTMLInputElement>) => {
    const chiffres = e.currentTarget.value.replace(/\D/g, "").slice(0, String(PERSONNES_MAX).length);
    setFrappe(chiffres);
    if (chiffres && Number(chiffres) >= min) onChange(Number(chiffres));
  };
  return (
    <div className="line compteur">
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
          onInput={lire}
          onChange={lire}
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

/**
 * 5.9 — Ce visiteur a déjà une réservation ce jour-là : un bandeau bien visible, avant d'enregistrer.
 * Sur le même créneau, le message le dit plus fort : c'est presque sûrement une erreur de saisie.
 */
function AlerteDoublon({ slug, nom, date, aujourdhui, doublons, offreId, heure }: { slug: string; nom: string; date: string; aujourdhui: string; doublons: NonNullable<Awaited<ReturnType<typeof chercherVisiteur>>>["doublons"]; offreId: string; heure: string }) {
  const meme = doublons.some((d) => d.offreId === offreId && d.heure === heure);
  return (
    <div className={`banner banner--attention doublon${meme ? " doublon--meme" : ""}`} role="alert">
      <Icone icone={AlertTriangle} />
      <span className="t">
        <b>{meme ? "Doublon probable : même heure" : "Déjà une réservation ce jour-là"}</b>
        {nom} a déjà réservé {premierDuMois(libelleJourRelatif(date, aujourdhui)).toLowerCase()} :{" "}
        {doublons.map((d, i) => (
          <span key={d.id}>
            {i > 0 && ", "}
            <a className="lnk" href={`/cave/${slug}/reservations/${d.id}`} target="_blank" rel="noreferrer">
              {d.titreOffre}, {heureParlee(d.heure)}, {d.personnes} {d.personnes > 1 ? "personnes" : "personne"}
            </a>
          </span>
        ))}
        . {meme ? "Si c'est une erreur, ne l'enregistre pas une deuxième fois." : "Vérifie que ce n'est pas un doublon avant d'enregistrer."}
      </span>
    </div>
  );
}

/** Le temps qu'on laisse à la cave pour finir de taper un téléphone ou un e-mail avant de chercher le visiteur. */
const ATTENTE_RECHERCHE_MS = 400;

/** Pendant la recopie, l'écran vérifie que le carnet n'est pas oublié. */
const RELIRE_CARNET_MS = 60_000;

/** « Prendre plutôt » ne cherche pas plus loin que ces jours où l'événement a lieu. */
const JOURS_CHERCHES = 60;

type Brouillon = Record<string, string>;
/** Au téléphone, une étape faite se replie dans la phrase : après l'événement, ses dates ; après la date, le nom. À l'ordinateur, tout reste visible. */
export type Etape = "tout" | "quand" | "fait";
type Props = {
  demande?: { id: string; nom: string; contact: string; langue: Langue; adultes: number | null; enfants: number | null };
  membre?: string;
  reprise?: string;
  slug: string;
  cleSoumission?: string;
  donnees: DonneesSaisie;
  edition?: Edition;
  visiteur?: { telephone?: string | null; envoi?: boolean; id: string; nom: string; langue: Langue };
  /** Ce que l'adresse demande (agenda, demande) : une autre demande ouvre une saisie neuve, et son jour est un choix de la cave. */
  offreVoulue?: string;
  jourVoulu?: string;
  heureVoulue?: string;
  langueCave: Langue;
  /** Où l'écran s'ouvre, selon ce que l'adresse donne déjà. */
  etape?: Etape;
};

/** `optionsDites` : les options choisies puis disparues, déjà signalées. `coupure` : un envoi est resté sans réponse. `recharger` : l'adresse qui reprend la saisie sur la nouvelle version. */
type EtatSaisie = EtatFormulaire & { titre?: string; coupure?: boolean; recharger?: string; optionsDites?: string[] };

export function Saisie(props: Props) {
  const { membre, reprise, edition, demande, visiteur, offreVoulue, jourVoulu, heureVoulue, cleSoumission } = props;
  const [retrouve, restaurer] = useState<{ reprise: string; valeurs: Brouillon }>();
  // Après un essai sans réponse, la clé reste celle de cet envoi, même en passant par un autre créneau : une clé neuve ferait un doublon. Se reconnecter la garde aussi, par le brouillon.
  // Jamais gardée après un succès : la réservation suivante serait prise pour la précédente.
  const [cleGardee, garderCle] = useState<string>();
  // Le brouillon ne vaut que pour l'adresse qui l'a rendu : l'écran gardé peut servir ensuite à une autre saisie.
  const brouillon = reprise && retrouve?.reprise === reprise ? retrouve.valeurs : undefined;
  useEffect(() => {
    if (!membre || !reprise) return;
    const cle = cleBrouillon(membre, reprise);
    try {
      const texte = sessionStorage.getItem(cle);
      if (!texte) return;
      sessionStorage.removeItem(cle);
      const { le, valeurs } = JSON.parse(texte);
      // Jamais de réapplication sur une réservation qui a changé pendant la connexion.
      if (Date.now() - le < DUREE_BROUILLON && valeurs.version === edition?.version) {
        queueMicrotask(() => (garderCle(valeurs.soumission || undefined), restaurer({ reprise, valeurs })));
      }
    } catch { /* Le navigateur peut refuser le stockage. */ }
  }, [membre, reprise, edition?.version]);
  // Next garde l'écran quitté : la demande d'un visiteur, ou un autre créneau de l'agenda, ne reprend ni la saisie ni la case du carnet laissées là.
  const pour = [demande?.id ?? visiteur?.id, offreVoulue, jourVoulu, heureVoulue].join("|");
  return <Formulaire key={`${brouillon ? reprise : "initial"}:${pour}`} {...props} brouillon={brouillon} cle={cleGardee ?? cleSoumission} garderCle={garderCle} />;
}

function Formulaire({
  demande,
  membre,
  brouillon,
  cle,
  garderCle,
  slug,
  donnees: initial,
  edition,
  visiteur,
  jourVoulu,
  heureVoulue,
  langueCave,
  etape: etapeDepart = "tout",
}: Props & { brouillon?: Brouillon; cle?: string; garderCle: (cle: string) => void }) {
  const [choix, setChoix] = useState<{ offreId: string; date: string } | undefined>(
    brouillon?.date ? { offreId: initial.offreId, date: brouillon.date } : undefined,
  );
  const [accepte, setAccepte] = useState(false);
  const offreId = choix?.offreId ?? initial.offreId;
  const date = choix?.date ?? initial.date;
  /** Le jour que la cave a choisi elle-même : il reste d'un événement à l'autre. Un jour proposé d'office ne se garde pas. */
  const [jourChoisi, choisirJour] = useState(brouillon?.date || jourVoulu || "");
  const calendrier = initial.calendrier;
  const grille = calendrier?.offres.find(o => o.id === offreId);
  // Jusqu'au dernier jour que la cave peut noter, pas seulement jusqu'à l'horizon des visiteurs.
  const dernierJour = ajouterJours(initial.aujourdhui, HORIZON_SAISIE_CAVE_JOURS);
  /** Les prochaines dates de chaque événement ; en modification, l'événement ne change pas. */
  const seuleOffre = edition ? offreId : undefined;
  const prochaines = useMemo(() => new Map((calendrier?.offres ?? []).filter((o) => !seuleOffre || o.id === seuleOffre).map((o) =>
    [o.id, rendezVousDe(o, calendrier!.offres, calendrier!.dispo, calendrier!.ctx, initial.aujourdhui, dernierJour, DATES_MONTREES)])), [calendrier, seuleOffre, initial.aujourdhui, dernierJour]);
  const creneaux = useMemo(() => {
    if (!choix || !grille || !calendrier) return initial.creneaux;
    if (!date) return [];
    return creneauxDuJour(grille, date, calendrier.offres, calendrier.dispo, calendrier.ctx).filter(c => !c.horsGrille);
  }, [choix, grille, calendrier, date, initial]);
  const donnees = { ...initial, date, offreId };
  const depart = brouillon?.heure ?? edition?.heure ?? heureVoulue ?? "";
  const [heureChoisie, setHeure] = useState(estHeureLocale(depart) ? depart : "");
  /** La cave a dit cette heure elle-même ; sinon c'est la première proposée, qui ne se reporte jamais sur un jour sans créneau. */
  const [voulue, setVoulue] = useState(!!heureChoisie);
  const action = edition ? modifier.bind(null, slug, edition.id) : enregistrer.bind(null, slug);
  const envoyerSaisie = async (avant: EtatSaisie, fd: FormData): Promise<EtatSaisie> => {
    let resultat: EtatFormulaire;
    const garderBrouillon = (reprise: string) => {
      if (!membre) return false;
      try {
        const valeurs = Object.fromEntries([...fd.entries()].filter(([k]) =>
          ["version", "soumission", "offre", "date", "heure", "libre", "nom", "contact", "langue", "canal", "adultes", "enfants", "remarques", "reprise"].includes(k) || k.startsWith("quantite-")));
        sessionStorage.setItem(cleBrouillon(membre, reprise), JSON.stringify({ le: Date.now(), valeurs }));
        return true;
      } catch {
        return false; // Le navigateur peut refuser le stockage.
      }
    };
    if (!edition && !demande && membre) noterCarnet(membre, fd.get("reprise") === "oui");
    try {
      resultat = await action(avant, fd);
    } catch (e) {
      // Un enregistrement réussi redirige, et la redirection arrive ici comme une erreur : elle passe d'abord.
      unstable_rethrow(e);
      if (!edition) {
        garderCle(String(fd.get("soumission")));
        // L'envoi est peut-être arrivé pour ce rendez-vous : même proposé d'office, il ne saute plus à un autre si la place se remplit.
        const [jour, h] = [String(fd.get("date") ?? ""), String(fd.get("heure") ?? "")];
        if (jour && h) {
          setChoix({ offreId, date: jour });
          choisirJour(jour);
          setHeure(h);
          setVoulue(true);
        }
      }
      // EnCave a été mis à jour pendant la saisie : cette page ne peut plus enregistrer, réessayer ne servirait à rien.
      if (unstable_isUnrecognizedActionError(e)) {
        const reprise = crypto.randomUUID();
        const gardee = garderBrouillon(reprise);
        const suite = new URLSearchParams(edition ? {} : { o: offreId, d: String(fd.get("date") ?? ""), h: String(fd.get("heure") ?? ""), ...(visiteur && { v: visiteur.id }), ...(demande && { demande: demande.id }) });
        if (gardee) suite.set("reprise", reprise);
        return {
          titre: "EnCave vient d'être mis à jour.",
          erreur: gardee ? "Recharge la page : ta saisie est gardée." : "Recharge la page pour enregistrer. Note d'abord ce que tu as écrit.",
          recharger: `/cave/${slug}/reservations/${edition ? `${edition.id}/modifier` : "nouvelle"}?${suite}`,
        };
      }
      // Sans réponse, l'envoi est peut-être arrivé : on dit « pas confirmée ». La clé de la saisie évite le doublon.
      if (e instanceof TypeError) return edition
        ? { titre: "Le réseau a coupé : la modification n'est pas confirmée.", erreur: "Ta saisie reste ici. Réessaie quand le réseau revient.", coupure: true }
        : { titre: "Le réseau a coupé : la réservation n'est pas confirmée.", erreur: "Ta saisie reste ici. Réessaie quand le réseau revient : elle ne sera jamais enregistrée deux fois." };
      return { titre: "Un problème est survenu de notre côté.", erreur: "Ta saisie reste ici, réessaie.", coupure: true };
    }
    // Le premier envoi a pu passer sans réponse : la réservation a peut-être changé à cause de lui.
    if (edition && avant.coupure && resultat?.erreur === MESSAGES_RESERVATION.perimee) return { ...resultat, titre: "Ta modification est peut-être déjà enregistrée." };
    // La saisie est une autre visite que celle du premier envoi : le prochain envoi porte une clé neuve.
    if (resultat?.premierEnvoi) garderCle(crypto.randomUUID());
    if (resultat?.connexion && resultat.reprise && membre) {
      garderBrouillon(resultat.reprise); // La connexion reste accessible même sans stockage.
      window.location.assign(resultat.connexion);
    }
    return resultat;
  };
  const [etat, envoyer, envoiEnCours] = useActionState<EtatSaisie, FormData>(async (avant, fd) => {
    // Une option choisie n'existe plus : on le dit une fois avant d'envoyer, jamais de réservation amputée en silence.
    const perdues = fd.getAll("option-perdue").map(String);
    const optionsDites = [...(avant.optionsDites ?? []), ...perdues];
    // Après une coupure, l'envoi est peut-être arrivé : le titre continue de le dire.
    if (perdues.length) return { titre: avant.titre, erreur: MESSAGES_RESERVATION.options, optionsDites, coupure: avant.coupure };
    return { ...(await envoyerSaisie(avant, fd)), optionsDites };
  }, {});
  /** Next garde l'écran quitté : un refus de saisie n'attend pas la réservation suivante. Restent un envoi sans réponse (il porte un titre) et un premier envoi arrivé : les oublier ferait un doublon. */
  const [quitte, quitter] = useState<EtatSaisie>();
  useEffect(() => () => quitter(etat), [etat]);
  const refusMontre = !!etat.erreur && (etat !== quitte || !!etat.titre || !!etat.premierEnvoi);
  /** Au téléphone, le bandeau naît sous la barre du bas : on l'amène à l'écran, sinon rien ne semble s'être passé. */
  const bandeau = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Avec accolades : Chrome rend une promesse, que React prendrait pour un nettoyage.
    bandeau.current?.scrollIntoView?.({ block: "center" });
  }, [etat]);
  const [adultesSaisis, setAdultes] = useState(brouillon?.adultes ? Number(brouillon.adultes) : edition?.adultes ?? demande?.adultes ?? undefined);
  const [enfants, setEnfants] = useState(brouillon?.enfants ? Number(brouillon.enfants) : edition?.enfants ?? demande?.enfants ?? 0);
  const [forcer, setForcer] = useState(false);
  const [etapeTouchee, setEtape] = useState<Etape>();
  const etape = etapeTouchee ?? (brouillon?.date && brouillon.heure ? "fait" : etapeDepart);
  const formulaire = useRef<HTMLFormElement>(null);
  const phrase = useRef<HTMLParagraphElement>(null);
  const suite = useRef<HTMLDivElement>(null);
  const etapeChange = useRef(false);
  const passerA = (e: Etape) => {
    if (edition) return;
    etapeChange.current = true;
    setEtape(e);
  };
  // Ce qu'on vient de toucher a disparu : la phrase revient sous les yeux et prend le focus.
  useEffect(() => {
    if (!etapeChange.current) return;
    etapeChange.current = false;
    const replie = etape === "tout" || getComputedStyle(suite.current!).display !== "none";
    if (replie) formulaire.current?.scrollIntoView?.({ block: "start" });
    if (replie || document.activeElement === document.body) phrase.current?.focus({ preventScroll: true });
  });
  const [feuille, setFeuille] = useState<"date" | { heurePour: string }>();
  /** « Autre heure » : l'heure tapée reste, quel que soit le jour ou l'offre, même si elle est dans l'horaire du jour (E3). */
  const [libre, setLibre] = useState(brouillon?.heure ? brouillon.libre === "oui" : !!heureChoisie && !initial.creneaux.some((c) => c.heure === heureChoisie));
  /** Les quantités touchées, avec leur offre : passer à un autre événement n'est pas perdre une option. */
  const [quantites, setQuantites] = useState<Record<string, { offreId: string; quantite: number }>>({});
  // E3.1 — La langue : celle du visiteur connu, sinon celle de la cave. Un visiteur retrouvé par son contact la reprend.
  const [langue, setLangue] = useState<Langue>((brouillon?.langue as Langue) ?? demande?.langue ?? visiteur?.langue ?? langueCave);
  const [nom, setNom] = useState(brouillon?.nom ?? demande?.nom ?? "");
  const [remarques, setRemarques] = useState(brouillon?.remarques ?? edition?.remarques ?? "");
  const [canal, setCanal] = useState(brouillon?.canal ?? CANAUX_SAISIE[0]);
  /** Le carnet recopié : aucune confirmation. Un brouillon retrouvé dit ce qui était coché ; sinon, la dernière saisie de ce membre. */
  const [carnet, setCarnet] = useState(brouillon?.reprise === "oui");
  /** Pendant la recopie, la case passe en haut : un appel pris entre deux lignes ne doit pas la suivre sans qu'on le voie. */
  const [recopie, setRecopie] = useState(false);
  /** Touchée sur cet écran : la case appartient à la personne, elle ne change plus toute seule. */
  const [aLaMain, setALaMain] = useState(false);
  /** Décochée toute seule : la case reste en haut et le dit, une ligne à moitié tapée ne part pas avec une confirmation sans qu'on le voie. */
  const [oubliee, setOubliee] = useState(false);
  const quitteLe = useRef<number | null>(null);
  const carnetDe = edition || demande ? undefined : membre;
  useEffect(() => {
    const encours = carnetDe ? carnetEnCours(carnetDe) : null;
    if (encours === null) return;
    queueMicrotask(() => {
      if (!brouillon && !aLaMain) setCarnet(encours);
      setRecopie(true);
    });
  }, [carnetDe, brouillon, aLaMain]);
  // Un téléphone reposé sur cet écran et repris pour un vrai appel : après 30 minutes, la case s'est décochée toute seule.
  useEffect(() => {
    if (!carnet || !recopie || !carnetDe || aLaMain) return;
    const relire = () => {
      if (carnetEnCours(carnetDe) !== null) return;
      setCarnet(false);
      setOubliee(true);
    };
    queueMicrotask(relire);
    const minuterie = setInterval(relire, RELIRE_CARNET_MS);
    document.addEventListener("visibilitychange", relire);
    window.addEventListener("pageshow", relire);
    return () => {
      clearInterval(minuterie);
      document.removeEventListener("visibilitychange", relire);
      window.removeEventListener("pageshow", relire);
    };
  }, [carnet, recopie, carnetDe, aLaMain]);
  // Écran quitté (Next le garde tel quel), téléphone verrouillé ou autre application : après 30 minutes ailleurs, même une case touchée à la main est oubliée.
  useEffect(() => {
    const partir = () => {
      quitteLe.current ??= Date.now();
    };
    const revenir = () => {
      const absence = quitteLe.current === null ? 0 : Date.now() - quitteLe.current;
      quitteLe.current = null;
      if (!carnet || absence < DUREE_CARNET || (carnetDe && carnetEnCours(carnetDe) !== null)) return;
      queueMicrotask(() => {
        setCarnet(false);
        setALaMain(false);
        setOubliee(true);
        setRecopie(true);
      });
    };
    const changer = () => (document.hidden ? partir() : revenir());
    changer();
    document.addEventListener("visibilitychange", changer);
    return () => {
      document.removeEventListener("visibilitychange", changer);
      partir();
    };
  }, [carnet, carnetDe]);
  const [contact, setContact] = useState(brouillon?.contact ?? demande?.contact ?? "");
  const [connu, setConnu] = useState<Awaited<ReturnType<typeof chercherVisiteur>>>(null);
  useEffect(() => {
    if (visiteur || !contact.trim()) return;
    let actif = true;
    const minuterie = setTimeout(async () => {
      // Sans jour choisi, on cherche quand même le nom et la langue de la fiche.
      const v = await chercherVisiteur(slug, contact, date || initial.aujourdhui).catch(() => null);
      if (!actif) return;
      setConnu(v);
      if (v?.nom && !demande && !brouillon) setLangue(v.langue);
    }, ATTENTE_RECHERCHE_MS);
    return () => {
      actif = false;
      clearTimeout(minuterie);
    };
  }, [contact, slug, visiteur, date, initial.aujourdhui, demande, brouillon]);
  const offre = donnees.offres.find((o) => o.id === donnees.offreId);
  const adultes = adultesSaisis ?? (offre ? adultesProposes(offre) : 2);
  const n = adultes + enfants;
  /** La langue que la cave connaît pour ce visiteur, dite près des boutons de langue (campagne 2 du 3.12.2026). */
  const langueDuVisiteur = visiteur?.langue ?? (connu?.nom && contact.trim() ? connu.langue : undefined);
  /** Ce que le message dira en français ou en termes vagues, faute de traduction relue de l'offre. */
  const manques = offre?.manques[langue] ?? [];

  // Un jour sans horaire : l'heure que la cave a choisie elle-même la suit, jamais celle qui était proposée.
  const heure = offre?.surDemande || libre || (voulue && !creneaux.length) ? heureChoisie : heureRetenue(creneaux, heureChoisie, n) || creneaux[0]?.heure || "";
  /** Une heure hors de la grille : le serveur l'accepte de la cave seule (E3). */
  const horsHoraire = !offre?.surDemande && !!heure && !creneaux.some((c) => c.heure === heure);
  const instant = date && heure && instantDepuis(date, heure);
  const passe = creneaux.some(c => c.heure === heure && c.etat === "passe") || !!(instant && calendrier && instant <= calendrier.ctx.maintenant);
  /** Le nombre saisi ne suit plus l'événement, et l'heure affichée reste : elle ne saute jamais toute seule (campagne métier du 3.12.2026). */
  const saisirNombre = (changer: (v: number) => void) => (v: number) => (setAdultes(adultes), changer(v), setHeure(heure), setForcer(false));
  const courant = offre?.surDemande || !date || !heure ? undefined : creneaux.find((c) => c.heure === heure) ??
    (grille && calendrier ? creneauAHeure(grille, date, heure, calendrier.offres, calendrier.dispo, calendrier.ctx) : undefined);
  /** Une heure libre ne ferme pas le créneau voisin aux visiteurs : la cave doit le savoir. */
  const enLigne = horsHoraire && grille && calendrier && date <= initial.horizon ? creneauxOuvertsPendant(creneaux, grille, date, heure, calendrier.ctx) : [];
  /** Une autre visite de la même offre au même moment : un avertissement, jamais un refus. */
  const pendant = grille && calendrier && date && heure ? visitesPendant(grille, date, heure, calendrier.dispo, calendrier.ctx) : [];
  const ligneChevauche = pendant.length > 0 && (
    <p className="ec-help" role="status">
      {pendant.length > 1
        ? `Tu as déjà des visites à ${pendant.slice(0, -1).map(heureParlee).join(", ")} et ${heureParlee(pendant.at(-1)!)} ce jour-là : elles chevauchent celle-ci.`
        : `Tu as déjà une visite à ${heureParlee(pendant[0])} ce jour-là : les deux se chevauchent.`}
    </p>
  );
  const probleme = courant
    ? ETATS_FERMES[courant.etat] && courant.etat !== "passe"
      ? MESSAGES_RESERVATION[courant.etat as "bloque" | "ferme" | "occupe" | "externe"]
      : n > courant.restantes
        ? placesInsuffisantes(courant.restantes, n)
        : null
    : null;

  /** « Prendre plutôt » : la prochaine date de cet événement qui a assez de places. */
  const suivant = probleme && grille && calendrier
    ? suivantAvecPlaces(rendezVousDe(grille, calendrier.offres, calendrier.dispo, calendrier.ctx, date, dernierJour, JOURS_CHERCHES), { date, heure }, n) : undefined;
  /** Ce que montre le calendrier : les jours où l'événement a lieu. Il s'ouvre après les dates déjà affichées. */
  const jours = useMemo(() => {
    if (feuille !== "date" || !grille || !calendrier) return undefined;
    const ouverts = [];
    for (let d = initial.aujourdhui; d <= dernierJour; d = ajouterJours(d, 1)) {
      if (heuresDuJour(grille, d, calendrier.dispo).length) ouverts.push(d);
    }
    const montrees = prochaines.get(offreId) ?? [];
    const depart = montrees.some((r) => r.date === date)
      ? rendezVousDe(grille, calendrier.offres, calendrier.dispo, calendrier.ctx, ajouterJours(montrees.at(-1)!.date, 1), dernierJour, 1)[0]?.date : undefined;
    return { ouverts, depart };
  }, [feuille, grille, calendrier, prochaines, offreId, date, initial.aujourdhui, dernierJour]);

  /** Une heure que la cave a tapée elle-même : elle suit d'un événement à l'autre. */
  const tapee = libre || (!!offre?.surDemande && voulue && !!heureChoisie);
  /** Le rendez-vous que prend un toucher sur cet événement ; sa ligne annonce le même. */
  const rendezVousDuToucher = (o: OffreSaisie): Choix | undefined => {
    const sienne = calendrier?.offres.find((x) => x.id === o.id);
    if (!sienne || !calendrier) return undefined;
    const liste = prochaines.get(o.id) ?? [];
    // Le jour choisi peut être plus loin que les dates montrées, ou fermé pour cet événement : il reste, et l'alerte le dit.
    const ceJour = jourChoisi && !liste.some((r) => r.date === jourChoisi) && rendezVousDuJour(sienne, jourChoisi, calendrier.offres, calendrier.dispo, calendrier.ctx);
    return rendezVousPour(ceJour ? [...liste, ceJour] : liste, { jour: jourChoisi, heure: heure || heureChoisie, libre: tapee }, adultesSaisis === undefined ? adultesProposes(o) : n);
  };

  const changer = (offreId: string, date: string, heure: string) => {
    setChoix({ offreId, date });
    setHeure(heure);
    setForcer(false);
    setAccepte(false);
  };
  const prendreEvenement = (o: OffreSaisie) => {
    const r = o.surDemande ? undefined : rendezVousDuToucher(o);
    changer(o.id, r?.date ?? "", r?.heure ?? "");
    setVoulue(!!r && voulue && r.heure === heure);
    setLibre(!!r && tapee);
  };
  const prendreJour = (d: string) => {
    changer(offreId, d, heure || heureChoisie);
    choisirJour(d);
    const duJour = grille && calendrier && !offre?.surDemande ? creneauxDuJour(grille, d, calendrier.offres, calendrier.dispo, calendrier.ctx).filter((c) => !c.horsGrille) : [];
    // Plusieurs heures ce jour-là : elles restent à l'écran.
    passerA(duJour.length === 1 || ((tapee || (voulue && !duJour.length)) && heureChoisie) ? "fait" : "quand");
  };
  const prendre = (c: Choix) => {
    changer(offreId, c.date, c.heure);
    if (c.date) choisirJour(c.date);
    setVoulue(true);
    setLibre(false);
  };
  /** Une date déjà cochée se touche aussi : c'est un choix, et une heure tapée reste. */
  const confirmer = (c: Choix) => {
    choisirJour(c.date);
    setVoulue(true);
    passerA("fait");
  };
  const taperHeure = (h: string, jour = date) => {
    prendre({ date: jour, heure: h });
    setLibre(!offre?.surDemande);
    passerA(jour ? "fait" : "quand");
  };

  if (!offre) {
    return (
      <div className="empty">
        <b>{edition ? "Cette offre n’est plus disponible." : "Aucune offre à réserver"}</b>
        {!edition && <p>Publie une offre d&apos;abord : elle apparaîtra ici.</p>}
      </div>
    );
  }

  const { courantes, ponctuelles } = separerOffres(donnees.offres);
  const annonce = (o: OffreSaisie) => {
    const r = o.id === offre.id ? { date, heure } : o.surDemande ? undefined : rendezVousDuToucher(o);
    if (r?.date && r.heure) return majuscule(quandParle(r.date, r.heure, donnees.aujourdhui, { court: true }));
    return o.surDemande ? "Sur demande" : r?.date ? "Heure à choisir" : "Aucune date";
  };
  const montrees = prochaines.get(offre.id) ?? [];
  /** En haut : la date de la réservation qu'on modifie, puis un jour choisi plus loin que les dates montrées. */
  const enHaut = [...new Set([edition?.date, montrees.some((r) => r.date === date) ? "" : date])].filter((d) => !!d) as string[];
  const lignes: RendezVous[] = [...enHaut, ...montrees.map((r) => r.date).filter((d) => !enHaut.includes(d))].map((d) => ({
    date: d,
    creneaux: d === date ? creneaux : montrees.find((r) => r.date === d)?.creneaux ??
      (grille && calendrier ? creneauxDuJour(grille, d, calendrier.offres, calendrier.dispo, calendrier.ctx).filter((c) => !c.horsGrille) : []),
  }));
  /** Le nom qui sera enregistré : un contact déjà connu garde celui de sa fiche. */
  const nomRetenu = visiteur?.nom ?? ((contact.trim() && connu?.nom) || nom);
  const choixOptions = optionsEdition(offre.options, edition?.options ?? []);
  const options = choixOptions.map(o => ({
    ...o, quantite: quantiteOption(quantites[o.id]?.quantite ?? Number(brouillon?.[`quantite-${o.id}`] ?? o.quantite), n),
  }));
  // L'offre a changé depuis le choix (écran quitté puis repris, brouillon retrouvé) : sa quantité n'a plus de ligne où s'afficher.
  const choisies = [
    ...Object.entries(brouillon?.offre === offre.id ? brouillon : {}).filter(([k]) => k.startsWith("quantite-")).map(([k, q]) => ({ id: k.slice("quantite-".length), quantite: Number(q) })),
    ...Object.entries(quantites).filter(([, q]) => q.offreId === offre.id).map(([id, q]) => ({ id, quantite: q.quantite })),
  ];
  const refusOptions = etat.erreur === MESSAGES_RESERVATION.options;
  const perdues = refusOptions && refusMontre ? [] : [...new Set(choisies
    .filter((c) => (edition || c.quantite > 0) && !choixOptions.some((o) => o.id === c.id) && !etat.optionsDites?.includes(c.id)).map((c) => c.id))];
  const tarifChange = !edition || edition.adultes !== adultes ||
    edition.enfants !== enfants || options.some((o, i) => o.quantite !== choixOptions[i].quantite);
  const montant = tarifChange || edition.montantCentimes === undefined
    ? montantReservation(offre, adultes, enfants, options, edition?.prixDevisCentimes) : edition.montantCentimes;
  const prixManquant = edition?.montantCentimes != null && montant === null;
  const { email, telephone } = normaliserContact(contact);
  const changement = edition && (edition.date !== date || edition.heure !== heure || edition.adultes + edition.enfants !== n);
  const envoi = !passe && !refusContact(contact) && (edition ? edition.envoi && changement :
    offre.modePrix !== "sur_devis" && (visiteur ? visiteur.envoi : connu?.envoi ?? (email && initial.envoiEmail)));

  /** Même règle que `rappelDu` : rien ne part pour une visite saisie moins de 24 heures avant. */
  const rappel = envoi && instant && calendrier && instant.getTime() - calendrier.ctx.maintenant.getTime() >= RAPPEL_DELAI_MIN_HEURES * 3_600_000;

  const manque = !date && !heure ? "le jour et l'heure" : !date ? "le jour" : !heure ? "l'heure" : "";

  const libelle = !edition && offre.modePrix === "sur_devis" ? "Enregistrer la demande"
    : carnet ? "Enregistrer sans confirmation"
    : !edition && envoi ? "Enregistrer et confirmer" : "Enregistrer";

  /** Déjà coché à l'ouverture : un bandeau en haut le dit, avant que la cave note un vrai appel. */
  const carnetEnHaut = recopie || brouillon?.reprise === "oui";
  const caseCarnet = !edition && (
    <div className={carnetEnHaut && carnet ? "banner banner--attention carnet-coche" : "ec-field"}>
      {carnetEnHaut && carnet && <b>Les confirmations sont coupées</b>}
      <label className="forcer">
        <input type="checkbox" name="reprise" value="oui" checked={carnet} onChange={(e) => (setCarnet(e.target.checked), setALaMain(true), setOubliee(false))} aria-describedby="aide-carnet" />
        Ne pas envoyer de confirmation
      </label>
      <p className="ec-help" id="aide-carnet" role="status">
        {!recopie ? "Pour recopier ton carnet : le client est déjà au courant."
          : carnet ? "Toujours coché : tu recopies ton carnet." : `${oubliee ? "Décochée après 30 minutes. " : ""}Tu recopies encore ton carnet ? Coche la case.`}
      </p>
    </div>
  );

  return (
    <form ref={formulaire} data-etape={edition ? undefined : etape} action={envoyer} onReset={e => e.preventDefault()} className="ec-card form saisie-reservation" aria-label={edition ? "Modifier la réservation" : "Nouvelle réservation"}>
      {carnetEnHaut && caseCarnet}
      {brouillon && <p role="status">Saisie retrouvée. Vérifie-la avant d’enregistrer.</p>}
      {edition && <input type="hidden" name="version" value={edition.version} />}
      {!edition && <input type="hidden" name="soumission" value={cle} />}
      <input type="hidden" name="offre" value={offre.id} />
      {perdues.map((id) => <input key={id} type="hidden" name="option-perdue" value={id} />)}
      {visiteur && <input type="hidden" name="visiteur" value={visiteur.id} />}
      {demande && <input type="hidden" name="demande" value={demande.id} />}
      {/* La réservation que l'avertissement montre, tant qu'il est à l'écran : c'est lui que le second toucher accepte. */}
      {refusMontre && (etat.dejaInscrite ?? etat.premierEnvoi) && <input type="hidden" name="dejaInscrite" value={etat.dejaInscrite ?? etat.premierEnvoi} />}

      {!edition && (
        <div className="nr-phrase">
          <Phrase reference={phrase} segments={phraseInscription({ nom: nomRetenu, titre: offre.titre, date, heure, adultes, enfants }, donnees.aujourdhui)} />
          <div className="nr-suite" ref={suite}>
            <button type="button" className="ec-btn" onClick={() => passerA("tout")}>Changer</button>
            <button type="button" className="ec-btn nr-suite-heure" aria-haspopup="dialog" onClick={() => setFeuille({ heurePour: date })}>Autre heure</button>
          </div>
          {/* Le seul rendez-vous : la phrase entière serait relue à chaque lettre du nom. */}
          <span className="sr-only" role="status">{offre.titre}, {date && heure ? quandParle(date, heure, donnees.aujourdhui) : "date et heure à choisir"}</span>
        </div>
      )}

      <div className="nr-grille">
        <div className="nr-choix">
          {!edition && <ListeEvenements evenements={[...courantes, ...ponctuelles]} choisi={offre.id} annonce={annonce} surChoix={prendreEvenement} surDoigt={() => passerA("quand")} />}
          {offre.surDemande ? (
            <fieldset className="ec-field nr-quand">
              <legend className="ec-label">Date et heure</legend>
              <div className="row2 keep">
                <SelecteurDate nom="date" libelle="Date" vide="Choisir" valeur={date} surChangement={prendreJour} aujourdhui={donnees.aujourdhui} min={donnees.aujourdhui} max={dernierJour} requis />
                <SelecteurHeure nom="heure" libelle="Heure" valeur={heure} affiche={heure ? heureParlee(heure) : "Choisir"} surChangement={(h) => taperHeure(h)} requis />
              </div>
              <p className="ec-help">Pas d&apos;horaire fixe : tu choisis le jour et l&apos;heure avec le client.</p>
            </fieldset>
          ) : (
            <>
              <input type="hidden" name="date" value={date} />
              <input type="hidden" name="heure" value={heure} />
              {horsHoraire && <input type="hidden" name="libre" value="oui" />}
              <fieldset className="ec-field nr-quand">
                <legend className="ec-label">Prochaines dates</legend>
                <ListeDates rendezVous={lignes} choix={{ date, heure }} aujourdhui={donnees.aujourdhui} personnes={n} sansPasse={!!edition} surChoix={prendre} surDoigt={confirmer} surAutreHeure={(d) => setFeuille({ heurePour: d })} />
              </fieldset>
              <div className="nr-autres">
                <button type="button" className="ec-btn ec-btn--quiet" aria-haspopup="dialog" onClick={() => setFeuille("date")}>
                  <Icone icone={Calendar} />
                  Autre date
                </button>
                {date && (
                  <button type="button" className="ec-btn ec-btn--quiet" aria-haspopup="dialog" onClick={() => setFeuille({ heurePour: date })}>
                    <Icone icone={Clock} />
                    Autre heure {leJour(date, donnees.aujourdhui)}
                  </button>
                )}
              </div>
            </>
          )}
          {feuille === "date" && (
            <FeuilleCalendrier
              titre="Choisir le jour"
              aujourdhui={donnees.aujourdhui}
              min={donnees.aujourdhui}
              max={dernierJour}
              ouverts={jours?.ouverts}
              depart={jours?.depart}
              sansCreneau
              choisi={date}
              surChoix={prendreJour}
              surFermeture={() => setFeuille(undefined)}
            />
          )}
          {typeof feuille === "object" && (
            <FeuilleHeure titre={feuille.heurePour ? `Heure du ${premierDuMois(libelleJour(feuille.heurePour, { debutDePhrase: false }))}` : "Heure de la visite"} depart={heure} surChoix={(h) => taperHeure(h, feuille.heurePour)} surFermeture={() => setFeuille(undefined)} />
          )}
        </div>

        <div className="nr-qui">
          {probleme && (
            <div className="banner banner--warn" role="alert">
              <Icone icone={AlertTriangle} />
              <span className="t">
                <b>{probleme}</b>
                {courant?.etat === "ferme" && n > courant.restantes && <b>{placesInsuffisantes(courant.restantes, n)}</b>}
                Tu peux inscrire quand même : c&apos;est toi qui connais ta cave. En ligne, les visiteurs ne peuvent jamais dépasser.
                <label className="forcer">
                  <input type="checkbox" name="forcer" value="oui" checked={forcer} onChange={(e) => setForcer(e.target.checked)} />
                  Inscrire quand même
                </label>
                {suivant && (
                  <button type="button" className="ec-btn" onClick={() => (prendre(suivant), passerA("fait"))}>
                    Prendre plutôt {suivant.date <= ajouterJours(donnees.aujourdhui, 1) ? "" : "le "}{quandParle(suivant.date, suivant.heure, donnees.aujourdhui)}
                  </button>
                )}
              </span>
            </div>
          )}
          {ligneChevauche}
          {enLigne.length > 0 && (
            <p className="ec-help" role="status">
              {enLigne.length > 1
                ? `Les heures de ${enLigne.map(heureParlee).join(" et ")} restent ouvertes en ligne. Bloque-les dans l'agenda si tu n'as pas la place pour tous.`
                : `L'heure de ${heureParlee(enLigne[0])} reste ouverte en ligne. Bloque-la dans l'agenda si tu n'as pas la place pour les deux.`}
            </p>
          )}

          {!edition && (
            <>
              <div className="row2">
                <label className="ec-field">
                  <span className="ec-label">Nom</span>
                  {visiteur ? (
                    <input className="ec-input" name="nom" value={visiteur.nom} readOnly />
                  ) : (
                    <input className="ec-input" name="nom" value={nom} onChange={e => setNom(e.target.value)} autoComplete="off" placeholder="Nom du visiteur" required />
                  )}
                </label>
                {!visiteur && (
                  <label className="ec-field">
                    <span className="ec-label">Téléphone, e-mail ou les deux</span>
                    <input
                      className="ec-input"
                      name="contact"
                      autoComplete="off"
                      value={contact}
                      onChange={(e) => {
                        setContact(e.target.value);
                        setConnu(null);
                      }}
                    />
                  </label>
                )}
              </div>
              {connu?.nom && contact.trim() && (autreNom(nom, connu.nom) ? (
                <div className="banner banner--attention" role="status">
                  <Icone icone={AlertTriangle} />
                  <span className="t">
                    <b>Ce contact est déjà celui de {connu.nom}</b>
                    La réservation sera à son nom. Si quelqu&apos;un d&apos;autre vient, écris son nom dans les remarques.
                  </span>
                </div>
              ) : (
                <p className="quiet" role="status">
                  Déjà venu : {connu.nom}.
                </p>
              ))}
              {connu && date && contact.trim() && connu.doublons.length > 0 && <AlerteDoublon slug={slug} nom={connu.nom} date={date} aujourdhui={donnees.aujourdhui} doublons={connu.doublons} offreId={offre.id} heure={heure} />}
            </>
          )}
          <div className="ec-field">
            <div className="row2">
              <Compteur nom="adultes" libelle="Adultes" valeur={adultes} min={1} onChange={saisirNombre(setAdultes)} />
              <Compteur nom="enfants" libelle="Enfants" valeur={enfants} min={0} onChange={saisirNombre(setEnfants)} />
            </div>
            {!edition && (
              <p className="ec-help" role="status">
                {n < offre.personnesMin ? `Habituellement dès ${offre.personnesMin} personnes. Tu peux faire une exception.` :
                  offre.personnesMax === 1 ? "1 personne" : `De ${offre.personnesMin} à ${offre.personnesMax} personnes.`}
              </p>
            )}
          </div>

          {!edition && (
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
                  {CANAUX_SAISIE.map((c) => (
                    <label key={c} className="ec-chip">
                      <input type="radio" name="canal" value={c} checked={canal === c} onChange={() => setCanal(c)} />
                      {LIBELLES_CANAL[c]}
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {options.length > 0 && (
            <details className="ec-field" open={!!edition || refusOptions}>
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
                      max={n}
                      inputMode="numeric"
                      name={`quantite-${o.id}`}
                      value={o.quantite}
                      aria-label={`Quantité : ${o.nom}`}
                      onChange={(e) => setQuantites({ ...quantites, [o.id]: { offreId: offre.id, quantite: quantiteOption(Number(e.target.value), n) } })}
                    />
                  </label>
                ))}
              </div>
            </details>
          )}

          <label className="ec-field">
            <span className="ec-label">Remarque (facultatif)</span>
            <input className="ec-input" name="remarques" autoComplete="off" value={remarques} onChange={e => setRemarques(e.target.value)} placeholder="Allergie, anniversaire, poussette" />
          </label>

          {passe && !edition && (
            <label className="forcer">
              <input type="checkbox" name="passe" value="oui" checked={accepte} onChange={e => setAccepte(e.target.checked)} />
              Cette visite est dans le passé. Enregistrer quand même ?
            </label>
          )}
          {!carnetEnHaut && caseCarnet}
          <p className="quiet" role="status">
            {carnet && !passe ? `Aucune confirmation ne part.${rappel ? " Le rappel de la veille part comme d'habitude." : ""}` : passe ? "Aucun message ne sera envoyé." : envoi ? (connu?.adresseFiche ? `La confirmation part à l'adresse de sa fiche : ${connu.adresseFiche}.` : "Le visiteur reçoit une confirmation par e-mail.") :
              <Prevenir telephone={edition?.telephone ?? visiteur?.telephone ?? telephone} />}
          </p>

          {refusMontre && (
            <div ref={bandeau} className="banner banner--attention" role="alert">
              <span className="t">
                <b>{etat.titre ?? "Pas enregistré"}</b>{" "}
                {etat.erreur}
                {etat.premierEnvoi && (
                  <a className="ec-btn" href={`/cave/${slug}/reservations/${etat.premierEnvoi}`} target="_blank" rel="noreferrer">Voir la première réservation</a>
                )}
                {etat.dejaInscrite && (
                  <a className="ec-btn" href={`/cave/${slug}/reservations/${etat.dejaInscrite}`} target="_blank" rel="noreferrer">Voir la réservation</a>
                )}
                {etat.recharger && <a className="ec-btn" href={etat.recharger}>Recharger la page</a>}
                {etat.erreur === MESSAGES_RESERVATION.perimee && edition && (
                  <a className="ec-btn" href={`/cave/${slug}/reservations/${edition.id}/modifier`}>Recharger la réservation</a>
                )}
              </span>
            </div>
          )}

          <input type="hidden" name="montantAffiche" value={montant ?? ""} />
          {edition?.montantCentimes != null && montant !== null && montant !== edition.montantCentimes && (
            <div role="status">
              <p>Le total passe de {formaterChf(edition.montantCentimes)} à {formaterChf(montant)}.</p>
              {!!(edition.paye || edition.rembourse) && <p>{formaterChf(edition.paye ?? 0)} déjà payés en ligne{edition.rembourse ? `, ${formaterChf(edition.rembourse)} remboursés déduits` : ""}. {(edition.paye ?? 0) < montant
                ? edition.rembourse ? "Solde à vérifier." : "Le reste se règle sur place." : (edition.paye ?? 0) > montant ? "Vérifie le trop-perçu. Aucun remboursement automatique." : "Tout est réglé."}</p>}
            </div>
          )}
          {prixManquant && <p role="alert">{MESSAGES_RESERVATION.surDevis}</p>}
          <div className="sh-foot nb-foot">
            <span className="nb-total">
              {prixManquant ? "Prix à convenir" : montant === null ? "Sur devis : tu chiffres ensuite" : montant ? <b className="num">{formaterChf(montant)}</b> : "Gratuit"}
              {manque && <span className="ec-help nr-manque" id="manque-quand">Il manque {manque}.</span>}
            </span>
            <button type="submit" className="ec-btn ec-btn--primary" aria-describedby={manque ? "manque-quand" : undefined} disabled={prixManquant || !!etat.connexion || !!etat.recharger || envoiEnCours || (passe && (!!edition || !accepte)) || (!!probleme && !forcer) || !date || !heure}>
              {etat.connexion ? "Reconnexion…" : envoiEnCours ? "Enregistrement…" : libelle}
            </button>
          </div>
        </div>
      </div>
      {envoiEnCours &&
        createPortal(
          <span className="attente-page">
            <Loader />
          </span>,
          document.body,
        )}
    </form>
  );
}
