"use client";
/**
 * LE composant de date du back-office (retour 5.1 de Sam, 5.12.2026 : le champ natif du navigateur est « le truc de base »).
 * Une feuille avec un calendrier : en bas de l'écran sur téléphone, en carte sur ordinateur.
 * Les jours sans créneau sont grisés et désactivés, un point discret marque ceux qui en ont, aujourd'hui est cerclé.
 * Motif WAI-ARIA « date picker dialog » : dialogue modal, grille de jours aux flèches du clavier, Échap ferme, le focus revient au bouton.
 * La logique d'un mois (semaines, bornes, mois voisins) vit dans `domaine/calendrier/grille.ts`.
 *
 * Deux façons de s'en servir :
 *  - `SelecteurDate` : un champ (bouton + valeur), qui poste la date dans un champ caché `nom` ;
 *  - `FeuilleCalendrier` : la feuille seule, quand l'écran a son propre bouton (« Autre date » dans la saisie).
 */
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { ChampRequis } from "./champ-requis";
import { Feuille } from "./feuille";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";
import { Icone } from "@/composants/icones";
import { avecAnnee, libelleJour, libelleJourRelatif, libelleMois, majuscule, premierDuMois } from "@/domaine/calendrier/format";
import type { TextesChoix } from "./textes-choix";
import { grilleDuMois, moisAccessibles, moisDe } from "@/domaine/calendrier/grille";
import { ajouterJours, ajouterMois, estDateLocale, lundiDe, type DateLocale } from "@/domaine/calendrier/heure";
import { JOURS_SEMAINE } from "@/domaine/calendrier/regles";

export type BornesDate = {
  /** Aujourd'hui en heure suisse, donné par le serveur : il est marqué dans la grille. */
  aujourdhui: DateLocale;
  min?: DateLocale;
  max?: DateLocale;
  /** Les jours où l'on peut choisir (et qui portent le point) ; sans liste, tout jour entre `min` et `max`. */
  ouverts?: readonly DateLocale[];
  /** Un jour sans créneau se choisit aussi, sans point : la cave y note une heure libre (E3). */
  sansCreneau?: boolean;
};

const JOUR_COMPLET = { weekday: "long", day: "numeric", month: "long", year: "numeric" } as const;

/** Le jour écrit dans la langue du visiteur ; sans `textes`, l'écran est celui de la cave, en français. */
const ecrire = (d: DateLocale, locale: string, format: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...format, timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));

const dans = (d: DateLocale, { min, max }: BornesDate) => (min && d < min ? min : max && d > max ? max : d);

/** Le jour où le calendrier s'ouvre : le jour déjà choisi, sinon le premier jour qu'on peut choisir, sinon aujourd'hui. */
function departDe(choisi: DateLocale | undefined, b: BornesDate): DateLocale {
  if (choisi && estDateLocale(choisi)) return choisi;
  const premier = b.ouverts?.find((d) => (!b.min || d >= b.min) && (!b.max || d <= b.max));
  return dans(premier ?? b.aujourdhui, b);
}

export function FeuilleCalendrier({
  titre,
  choisi,
  depart,
  surChoix,
  surFermeture,
  textes,
  pose,
  ...bornes
}: BornesDate & {
  titre: string;
  /** Le jour où le calendrier s'ouvre, quand ce n'est pas le jour choisi. */
  depart?: DateLocale;
  textes?: TextesChoix;
  /** Voir `Feuille`, `dans`. */
  pose?: Element | null;
  choisi?: DateLocale;
  surChoix: (date: DateLocale) => void;
  surFermeture: () => void;
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const [focus, setFocus] = useState<DateLocale>(() => departDe(depart ?? choisi, bornes));
  /** Vrai quand le focus doit suivre `focus` (clavier) ; faux quand on feuillette avec les flèches du mois. */
  const [auClavier, setAuClavier] = useState(true);
  const mois = moisDe(focus);
  const voisins = moisAccessibles(mois, bornes);
  const jours = grilleDuMois(mois, { ...bornes, choisi });
  const avecPoints = bornes.ouverts !== undefined;
  const idMois = "sd-mois";

  useEffect(() => {
    if (auClavier) dialogue.current?.querySelector<HTMLElement>(`[data-date="${focus}"]`)?.focus();
  }, [focus, auClavier]);

  const aller = (d: DateLocale, clavier: boolean) => {
    setAuClavier(clavier);
    setFocus(dans(d, bornes));
  };
  const versMois = (m: string) => aller(dans(`${m}-01`, bornes), false);

  const touche = (e: KeyboardEvent) => {
    const pas: Record<string, DateLocale | undefined> = {
      ArrowLeft: ajouterJours(focus, -1),
      ArrowRight: ajouterJours(focus, 1),
      ArrowUp: ajouterJours(focus, -7),
      ArrowDown: ajouterJours(focus, 7),
      Home: lundiDe(focus),
      End: ajouterJours(lundiDe(focus), 6),
      PageUp: e.shiftKey ? ajouterJours(focus, -365) : ajouterJoursDuMois(focus, -1),
      PageDown: e.shiftKey ? ajouterJours(focus, 365) : ajouterJoursDuMois(focus, 1),
    };
    const cible = pas[e.key];
    if (!cible) return;
    e.preventDefault();
    aller(cible, true);
  };

  return (
    <Feuille titre={titre} boutonFermer={textes?.fermer ?? "Fermer le calendrier"} dans={pose} reference={dialogue} surFermeture={surFermeture}>
        <div className="sd-nav">
          <button type="button" className="ec-btn ec-btn--icon" aria-label={textes?.moisPrecedent ?? "Mois précédent"} disabled={!voisins.precedent} onClick={() => voisins.precedent && versMois(voisins.precedent)}>
            <Icone icone={ChevronLeft} />
          </button>
          <b id={idMois} className="sd-mois" aria-live="polite">
            {textes ? majuscule(ecrire(`${mois}-01`, textes.locale, { month: "long", year: "numeric" })) : libelleMois(`${mois}-01`)}
          </b>
          <button type="button" className="ec-btn ec-btn--icon" aria-label={textes?.moisSuivant ?? "Mois suivant"} disabled={!voisins.suivant} onClick={() => voisins.suivant && versMois(voisins.suivant)}>
            <Icone icone={ChevronRight} />
          </button>
        </div>
        <div className="sd-grille" role="grid" aria-labelledby={idMois} onKeyDown={touche}>
          <div className="sd-semaine" role="row">
            {JOURS_SEMAINE.map((j, i) => (
              <span key={j.jour} role="columnheader" aria-label={textes ? ecrire(jours[i].date, textes.locale, { weekday: "long" }) : j.nom} className="sd-entete">
                {(textes ? ecrire(jours[i].date, textes.locale, { weekday: "short" }) : j.court).slice(0, 2)}
              </span>
            ))}
          </div>
          {Array.from({ length: jours.length / 7 }, (_, s) => (
            <div key={s} className="sd-semaine" role="row">
              {jours.slice(s * 7, s * 7 + 7).map((j) =>
                j.dansMois ? (
                  <span key={j.date} role="gridcell" aria-selected={j.choisi} className="sd-case">
                    <button
                      type="button"
                      className="sd-jour"
                      data-date={j.date}
                      data-we={j.weekend || undefined}
                      data-aujourdhui={j.aujourdhui || undefined}
                      data-point={j.point || undefined}
                      aria-pressed={j.choisi}
                      aria-disabled={!j.actif}
                      aria-current={j.aujourdhui ? "date" : undefined}
                      aria-label={`${textes ? ecrire(j.date, textes.locale, JOUR_COMPLET) : `${premierDuMois(libelleJour(j.date, { debutDePhrase: false }))} ${j.date.slice(0, 4)}`}${j.aujourdhui ? `, ${textes?.aujourdhui ?? "aujourd'hui"}` : ""}${j.point ? ", des créneaux" : ""}${j.actif ? "" : `, ${textes?.indisponible ?? "indisponible"}`}`}
                      tabIndex={j.date === focus ? 0 : -1}
                      onClick={() => {
                        if (!j.actif) return;
                        surChoix(j.date);
                        if (dialogue.current?.close) dialogue.current.close();
                        else surFermeture();
                      }}
                    >
                      <span className="num">{j.numero}</span>
                    </button>
                  </span>
                ) : (
                  <span key={j.date} role="gridcell" className="sd-case" aria-hidden="true" />
                ),
              )}
            </div>
          ))}
        </div>
        {avecPoints && (
          <p className="sd-legende">
            <span className="sd-point" aria-hidden="true" />
            {bornes.sansCreneau ? "Des créneaux ce jour-là. Les autres jours, tu indiques l'heure." : "Des créneaux ce jour-là. Les jours grisés sont fermés ou sans créneau."}
          </p>
        )}
    </Feuille>
  );
}

/** Un mois plus tôt ou plus tard, au même jour du mois (ramené au dernier jour si le mois est plus court). */
function ajouterJoursDuMois(date: DateLocale, n: number): DateLocale {
  const premier = ajouterMois(`${date.slice(0, 7)}-01`, n);
  const dernier = ajouterJours(ajouterMois(premier, 1), -1);
  const voulu = `${premier.slice(0, 7)}-${date.slice(8, 10)}`;
  return voulu > dernier ? dernier : voulu;
}

/**
 * Un champ de date : un bouton qui dit la date choisie et ouvre le calendrier.
 * Poste `nom` comme un champ ordinaire ; `requis` fait refuser l'envoi tant qu'aucune date n'est choisie.
 */
export function SelecteurDate({
  nom,
  libelle,
  valeur,
  surChangement,
  requis,
  effacable,
  textes,
  vide = textes?.choisirDate ?? "Choisir une date",
  ...bornes
}: BornesDate & {
  nom?: string;
  /** Ce que le champ dit à un lecteur d'écran, et le titre du calendrier : « Date à ajouter », « Du »… */
  libelle: string;
  valeur: string;
  surChangement: (date: DateLocale) => void;
  requis?: boolean;
  vide?: string;
  /** Un filtre : une croix revient à « aucune date » et relance le formulaire, la liste suit tout de suite. */
  effacable?: boolean;
  textes?: TextesChoix;
}) {
  const [ouvert, setOuvert] = useState(false);
  const boite = useRef<HTMLSpanElement>(null);
  const [pose, setPose] = useState<Element | null>(null);
  const choisie = valeur && estDateLocale(valeur) ? valeur : undefined;
  const effacer = () => {
    // Le champ caché doit être vide avant l'envoi.
    flushSync(() => surChangement(""));
    boite.current?.closest("form")?.requestSubmit();
  };
  const complet = choisie ? (textes ? ecrire(choisie, textes.locale, JOUR_COMPLET) : premierDuMois(libelleJour(choisie))) : vide;
  /** À l'écran, court (deux champs se partagent une ligne de téléphone) ; l'année seulement quand ce n'est pas la nôtre. */
  const court = choisie && textes ? ecrire(choisie, textes.locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : choisie ? avecAnnee(premierDuMois(libelleJourRelatif(choisie, bornes.aujourdhui)), choisie, bornes.aujourdhui) : vide;
  return (
    <span className="sd-champ-boite" ref={boite}>
      <button type="button" className="ec-input sd-champ" aria-haspopup="dialog" aria-label={`${libelle} : ${complet}`} data-vide={choisie ? undefined : ""} onClick={() => (setPose(boite.current?.closest(".hpage") ?? null), setOuvert(true))}>
        <Icone icone={Calendar} />
        <span className="sd-champ-texte">{court}</span>
      </button>
      {effacable && choisie && (
        <button type="button" className="ec-btn ec-btn--icon sd-effacer" aria-label={`Effacer : ${libelle}`} onClick={effacer}>
          <Icone icone={X} />
        </button>
      )}
      {nom && <input type="hidden" name={nom} value={valeur} />}
      {requis && <ChampRequis valeur={valeur} />}
      {ouvert && <FeuilleCalendrier {...bornes} textes={textes} pose={pose} titre={libelle} choisi={choisie} surChoix={surChangement} surFermeture={() => setOuvert(false)} />}
    </span>
  );
}

/** Le même champ sans état à tenir côté écran : pour un formulaire serveur qui veut juste une date (poste `nom`). */
export function ChampDate({ valeurInitiale = "", ...reste }: Omit<Parameters<typeof SelecteurDate>[0], "valeur" | "surChangement"> & { valeurInitiale?: string }) {
  const [valeur, setValeur] = useState(valeurInitiale);
  return <SelecteurDate {...reste} valeur={valeur} surChangement={setValeur} />;
}
