"use client";
/**
 * LE choix d'une heure, frère de `selecteur-date.tsx` : la même feuille, à la place du champ du navigateur.
 * Au doigt : l'heure, les minutes si besoin, puis « Choisir 14:30 ». Au clavier : « 1430 » et Entrée.
 *
 *  - `SelecteurHeure` : un champ (bouton + valeur), qui poste l'heure dans un champ caché `nom` ;
 *  - `FeuilleHeure` : la feuille seule, quand l'écran a son propre bouton (« Ajouter une heure »).
 */
import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";
import { Icone } from "@/composants/icones";
import { lireHeureTapee, type HeureLocale } from "@/domaine/calendrier/heure";
import { ChampRequis } from "./champ-requis";
import { Feuille } from "./feuille";
import type { TextesChoix } from "./textes-choix";

const deux = (n: number) => String(n).padStart(2, "0");
const HEURES = Array.from({ length: 24 }, (_, h) => deux(h));
/** De cinq en cinq au doigt ; une autre minute se tape. */
const PAS_MINUTES = 5;

export function FeuilleHeure({
  titre,
  depart = "",
  pas,
  surChoix,
  surFermeture,
  textes,
  pose,
}: {
  titre: string;
  /** L'heure proposée à l'ouverture. */
  depart?: string;
  /** Seules ces minutes sont permises (15 : 0, 15, 30, 45) ; une autre, tapée, est ramenée à la précédente. */
  pas?: number;
  surChoix: (heure: HeureLocale) => void;
  surFermeture: () => void;
  textes?: TextesChoix;
  pose?: Element | null;
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const [saisie, setSaisie] = useState(depart);
  const lue = lireHeureTapee(saisie);
  // « 14:10 » avec un quart d'heure pour pas : on propose 14:00, et le bouton le dit avant de choisir.
  const heure = lue && pas ? `${lue.slice(0, 3)}${deux(Math.floor(Number(lue.slice(3)) / pas) * pas)}` : lue;
  const minutes = Array.from({ length: 60 / (pas ?? PAS_MINUTES) }, (_, i) => deux(i * (pas ?? PAS_MINUTES)));

  // Avec une souris, on tape tout de suite. Au doigt, le clavier du téléphone cacherait les heures.
  useEffect(() => {
    if (window.matchMedia?.("(pointer: fine)").matches) champ.current?.select();
    else {
      const choisie = dialogue.current?.querySelector<HTMLElement>('.sh-case[aria-pressed="true"]');
      (choisie ?? dialogue.current?.querySelector<HTMLElement>(".sh-case"))?.focus();
    }
  }, []);

  const valider = () => {
    if (!heure) return;
    surChoix(heure);
    if (dialogue.current?.close) dialogue.current.close();
    else surFermeture();
  };

  return (
    <Feuille titre={titre} boutonFermer={textes?.fermer ?? "Fermer le choix de l'heure"} dans={pose} reference={dialogue} surFermeture={surFermeture}>
      <input
        ref={champ}
        className="ec-input sh-champ num"
        inputMode="numeric"
        autoComplete="off"
        maxLength={5}
        placeholder="14:30"
        aria-label={textes?.taper ?? "Taper l'heure, par exemple 14:30"}
        value={saisie}
        onChange={(e) => setSaisie(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          // Le même geste que le bouton : le brouillon d'une offre se garde au clic.
          bouton.current?.click();
        }}
      />
      <div className="sh-grille" role="group" aria-label={textes?.heures ?? "Heure"}>
        {HEURES.map((h) => (
          <button key={h} type="button" className="sh-case num" aria-pressed={heure?.slice(0, 2) === h} aria-label={`${h} h`} onClick={() => setSaisie(`${h}:${heure?.slice(3) ?? "00"}`)}>
            {h}
          </button>
        ))}
      </div>
      <div className="sh-grille sh-minutes" role="group" aria-label={textes?.minutes ?? "Minutes"}>
        {minutes.map((m) => (
          <button key={m} type="button" className="sh-case num" aria-pressed={heure?.slice(3) === m} aria-label={`${m} min`} disabled={!heure} onClick={() => setSaisie(`${heure!.slice(0, 2)}:${m}`)}>
            :{m}
          </button>
        ))}
      </div>
      <button ref={bouton} type="button" className="ec-btn ec-btn--primary ec-btn--block" disabled={!heure} onClick={valider}>
        {heure ? (textes?.valider ?? "Choisir {heure}").replace("{heure}", heure) : (textes?.choisirHeure ?? "Choisis l'heure")}
      </button>
    </Feuille>
  );
}

/** Un champ d'heure : un bouton qui dit l'heure choisie et ouvre la feuille. Poste `nom` comme un champ ordinaire. */
export function SelecteurHeure({
  nom,
  libelle,
  valeur,
  surChangement,
  requis,
  pas,
  textes,
  ouvertAuDepart = false,
}: {
  nom?: string;
  /** Ce que le champ dit à un lecteur d'écran, et le titre de la feuille. */
  libelle: string;
  valeur: string;
  surChangement: (heure: HeureLocale) => void;
  requis?: boolean;
  pas?: number;
  textes?: TextesChoix;
  /** La personne vient de demander à choisir une heure : pas de deuxième toucher. */
  ouvertAuDepart?: boolean;
}) {
  const [ouvert, setOuvert] = useState(ouvertAuDepart);
  const [pose, setPose] = useState<Element | null>(null);
  const boite = useRef<HTMLSpanElement>(null);
  const affiche = valeur || (textes?.choisirHeure ?? "Choisir l'heure");
  return (
    <span className="sd-champ-boite" ref={boite}>
      <button type="button" className="ec-input sd-champ" aria-haspopup="dialog" aria-label={`${libelle} : ${affiche}`} data-vide={valeur ? undefined : ""} onClick={() => (setPose(boite.current?.closest(".hpage") ?? null), setOuvert(true))}>
        <Icone icone={Clock} />
        <span className="sd-champ-texte num">{affiche}</span>
      </button>
      {nom && <input type="hidden" name={nom} value={valeur} />}
      {requis && <ChampRequis valeur={valeur} />}
      {ouvert && <FeuilleHeure titre={libelle} depart={valeur} pas={pas} textes={textes} pose={pose} surChoix={surChangement} surFermeture={() => setOuvert(false)} />}
    </span>
  );
}

/** Le même champ sans état à tenir côté écran : pour un formulaire serveur qui veut juste une heure (poste `nom`). */
export function ChampHeure({ valeurInitiale = "", ...reste }: Omit<Parameters<typeof SelecteurHeure>[0], "valeur" | "surChangement"> & { valeurInitiale?: string }) {
  const [valeur, setValeur] = useState(valeurInitiale);
  return <SelecteurHeure {...reste} valeur={valeur} surChangement={setValeur} />;
}
