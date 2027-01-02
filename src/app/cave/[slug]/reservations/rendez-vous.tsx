"use client";
/**
 * E3.1 — Choisir un événement, puis une de ses dates (maquette : docs/maquettes/nouvelle-reservation).
 * Une ligne se touche en entier ; un toucher prend le jour et l'heure. La phrase redit le choix, à relire au client.
 */
import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { Clock } from "lucide-react";
import { Icone } from "@/composants/icones";
import { heureParlee, jourParle, libelleJour, majuscule, quandParle } from "@/domaine/calendrier/format";
import type { Segment } from "@/domaine/reservations/phrase";
import type { Choix, RendezVous } from "@/domaine/reservations/rendez-vous";

/** Au-delà, la liste montre un événement de moins et « Voir les autres » : elle ne prend pas tout l'écran du téléphone. */
const EVENEMENTS_MONTRES = 6;

export const ETATS_FERMES: Record<string, string> = { bloque: "bloqué", ferme: "fermé", occupe: "occupé", externe: "occupé ailleurs", passe: "passé" };

export function Phrase({ segments, reference }: { segments: Segment[]; reference?: Ref<HTMLParagraphElement> }) {
  return (
    <p ref={reference} tabIndex={-1}>
      {segments.map((s, i) => (s.fort ? <b key={i}>{s.texte}</b> : s.trou ? <span key={i} className="nr-trou">{s.texte}</span> : s.texte))}
    </p>
  );
}

/**
 * Une ligne ou une pastille à toucher ; le bouton radio reste là pour le clavier et le lecteur d'écran.
 * Le doigt touche la ligne, puis le navigateur clique le bouton radio ; une flèche du clavier clique le bouton radio seul.
 */
function Ligne({ className, nom, valeur, coche, desactivee, libelle, titre, detail, surChoix, surDoigt, children }: {
  className: string;
  nom: string;
  valeur: string;
  coche: boolean;
  desactivee?: boolean;
  /** Ce que dit un lecteur d'écran : une phrase entière, ou l'élément qui porte le titre et celui qui le précise. */
  libelle?: string;
  titre?: string;
  detail?: string;
  surChoix: () => void;
  /** Touchée au doigt ou à la souris, même si elle était déjà choisie. */
  surDoigt: () => void;
  children: ReactNode;
}) {
  const doigt = useRef(false);
  return (
    <label className={className} onClick={(e) => { if (!(e.target instanceof HTMLInputElement)) doigt.current = true; }}>
      <input type="radio" onClick={() => { if (doigt.current) surDoigt(); doigt.current = false; }} name={nom} value={valeur} checked={coche} disabled={desactivee} aria-label={libelle} aria-labelledby={titre} aria-describedby={detail} onChange={surChoix} />
      {children}
    </label>
  );
}

export function ListeEvenements<T extends { id: string; titre: string }>({ evenements, choisi, annonce, surChoix, surDoigt }: {
  evenements: T[];
  choisi: string;
  /** Le rendez-vous que prendra un toucher sur cet événement, en mots. */
  annonce: (evenement: T) => string;
  surChoix: (evenement: T) => void;
  surDoigt: () => void;
}) {
  const [tous, setTous] = useState(false);
  const id = useId();
  const montres = tous || evenements.length <= EVENEMENTS_MONTRES ? evenements : evenements.filter((e, i) => i < EVENEMENTS_MONTRES - 1 || e.id === choisi);
  const reste = evenements.length - montres.length;
  return (
    <fieldset className="ec-field nr-ev">
      <legend className="ec-label">Événement</legend>
      <div className="nr-liste">
        {montres.map((e) => (
          <Ligne key={e.id} className="nr-ligne est-ev" nom="choix-evenement" valeur={e.id} coche={e.id === choisi} titre={`${id}t${e.id}`} detail={`${id}d${e.id}`} surChoix={() => surChoix(e)} surDoigt={surDoigt}>
            <b id={`${id}t${e.id}`}>{e.titre}</b>
            <small id={`${id}d${e.id}`}>{annonce(e)}</small>
          </Ligne>
        ))}
      </div>
      {reste > 0 && (
        <button type="button" className="lnk nr-tous" onClick={() => setTous(true)}>
          {reste > 1 ? `Voir les ${reste} autres événements` : "Voir l'autre événement"}
        </button>
      )}
    </fieldset>
  );
}

/** « Demain » et « 30 décembre » ; « Samedi » et « 9 janvier » : le jour en gros, le reste dessous. */
function jourEnDeux(date: string, aujourdhui: string): { nom: string; reste: string } {
  const [nom, reste] = jourParle(date, aujourdhui).split(/ (?=\d)/);
  return { nom: majuscule(nom.split(",")[0]), reste };
}

/** « le 9 janvier », « demain » */
export function leJour(date: string, aujourdhui: string): string {
  const { nom, reste } = jourEnDeux(date, aujourdhui);
  return libelleJour(date).startsWith(nom) ? `le ${reste}` : nom.toLowerCase();
}

export function ListeDates({ rendezVous, choix, aujourdhui, personnes, sansPasse, surChoix, surDoigt, surAutreHeure }: {
  rendezVous: RendezVous[];
  choix: Choix;
  aujourdhui: string;
  personnes: number;
  /** En modification, une heure passée ne se choisit pas. */
  sansPasse: boolean;
  surChoix: (choix: Choix) => void;
  /** La date touchée, même déjà cochée : la cave vient de la choisir. */
  surDoigt: (choix: Choix) => void;
  /** Ce jour n'a pas d'horaire : la cave indique l'heure. */
  surAutreHeure: (date: string) => void;
}) {
  const lignes = rendezVous.map(({ date, creneaux }) => {
    const rdv = creneaux.map((c) => {
      const ferme = ETATS_FERMES[c.etat];
      return { heure: c.heure, etat: ferme ?? (c.restantes > 0 ? undefined : "complet"), restantes: c.restantes, plein: !!ferme || c.restantes < personnes, passe: c.etat === "passe" };
    });
    if (date === choix.date && choix.heure && !rdv.some((r) => r.heure === choix.heure)) {
      rdv.push({ heure: choix.heure, etat: "hors horaire", restantes: 0, plein: false, passe: false });
      rdv.sort((a, b) => a.heure.localeCompare(b.heure));
    }
    return { date, rdv };
  });
  const radio = (date: string, r: (typeof lignes)[number]["rdv"][number], libres: string, className: string, contenu: ReactNode) => (
    <Ligne
      key={`${date}|${r.heure}`}
      className={`${className}${r.plein ? " is-plein" : ""}`}
      nom="choix-rdv"
      valeur={`${date}|${r.heure}`}
      coche={date === choix.date && r.heure === choix.heure}
      desactivee={sansPasse && r.passe}
      libelle={`${majuscule(quandParle(date, r.heure, aujourdhui))}, ${r.etat ?? libres}`}
      surChoix={() => surChoix({ date, heure: r.heure })}
      surDoigt={() => surDoigt({ date, heure: r.heure })}
    >
      {contenu}
    </Ligne>
  );
  const choisirHeure = (date: string) => (
    <button type="button" className="ec-btn" aria-haspopup="dialog" onClick={() => surAutreHeure(date)}>
      <Icone icone={Clock} />
      Choisir l&apos;heure
    </button>
  );
  const plusieurs = lignes.some((l) => l.rdv.length > 1);
  return (
    <div className="nr-liste">
      {!lignes.length && <p className="nr-vide">Aucune date</p>}
      {lignes.map(({ date, rdv }) => {
        if (plusieurs) {
          const { nom, reste } = jourEnDeux(date, aujourdhui);
          return (
            <div key={date} className="nr-jour">
              <span>
                <b>{nom}</b>
                <small>{reste}</small>
              </span>
              <div className="chips nr-heures">
                {rdv.length
                  ? rdv.map((r) => {
                      const places = `${r.restantes}\u00a0${r.restantes > 1 ? "places" : "place"}`;
                      return radio(date, r, `${places} ${r.restantes > 1 ? "libres" : "libre"}`, "ec-chip nr-h", (
                        <>
                          <span>{heureParlee(r.heure)}</span>
                          <small>{r.etat ?? places}</small>
                        </>
                      ));
                    })
                  : choisirHeure(date)}
              </div>
            </div>
          );
        }
        if (!rdv.length) {
          return (
            <p key={date} className="nr-vide">
              <b>{majuscule(jourParle(date, aujourdhui))}</b> {choisirHeure(date)}
            </p>
          );
        }
        const [r] = rdv;
        const libres = `${r.restantes}\u00a0${r.restantes > 1 ? "places libres" : "place libre"}`;
        return radio(date, r, libres, "nr-ligne", (
          <>
            <b>{majuscule(quandParle(date, r.heure, aujourdhui))}</b>
            <small>{majuscule(r.etat ?? libres)}</small>
          </>
        ));
      })}
    </div>
  );
}
