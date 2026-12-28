"use client";
/**
 * Une recherche qui répond pendant la frappe, sans toucher Entrée. Vider le champ rend la liste entière.
 * L'adresse de la page reste la seule source : la recherche se recharge, se partage et suit le bouton retour.
 */
import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Icone } from "./icones";

/** Le temps de finir un mot : une requête par pause, pas une par lettre. */
export const ATTENTE_FRAPPE_MS = 250;

export function RechercheVive({
  adresse,
  texte,
  parametres,
  libelle,
  exemple,
  id,
}: {
  /** La page de la liste, sans paramètre. */
  adresse: string;
  /** La recherche affichée par la page. */
  texte: string;
  /** Ce qui accompagne une recherche, par exemple le filtre « toutes ». Absent quand le champ est vide. */
  parametres?: Record<string, string>;
  libelle: string;
  exemple: string;
  id?: string;
}) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const [saisie, setSaisie] = useState(texte);
  const [demande, setDemande] = useState(texte);
  const [affiche, setAffiche] = useState(texte);
  const minuterie = useRef<ReturnType<typeof setTimeout>>(undefined);
  // L'adresse a changé sans nous (retour, menu) : le champ la suit. Une réponse à notre frappe n'efface jamais la suite.
  if (texte !== affiche) {
    setAffiche(texte);
    if (texte !== demande) {
      setSaisie(texte);
      setDemande(texte);
    }
  }
  // Écran quitté pendant la frappe : la recherche en attente ne ramène personne ici.
  useEffect(() => () => clearTimeout(minuterie.current), []);
  // Le champ vient de suivre l'adresse : la frappe d'avant ne relance pas l'ancienne recherche.
  useEffect(() => {
    if (saisie === texte && demande === texte) clearTimeout(minuterie.current);
  }, [saisie, demande, texte]);

  function chercher(valeur: string) {
    clearTimeout(minuterie.current);
    const q = valeur.trim();
    // Une recherche abandonnée en route (un filtre touché entre-temps) n'est ni affichée ni en cours : elle se relance.
    if (q === demande && (enCours || q === texte)) return;
    setDemande(q);
    demarrer(() => router.replace(q ? `${adresse}?${new URLSearchParams({ q, ...parametres })}` : adresse, { scroll: false }));
  }

  return (
    <form
      className="ec-search"
      role="search"
      action={adresse}
      aria-busy={enCours}
      onSubmit={(e) => {
        e.preventDefault();
        chercher(saisie);
      }}
    >
      <Icone icone={Search} />
      <input
        className="ec-input"
        id={id}
        name="q"
        type="search"
        autoComplete="off"
        value={saisie}
        onChange={(e) => {
          const valeur = e.target.value;
          setSaisie(valeur);
          clearTimeout(minuterie.current);
          minuterie.current = setTimeout(() => chercher(valeur), ATTENTE_FRAPPE_MS);
        }}
        placeholder={exemple}
        aria-label={libelle}
      />
      {Object.entries(parametres ?? {}).map(([nom, valeur]) => (
        <input key={nom} type="hidden" name={nom} value={valeur} />
      ))}
    </form>
  );
}
