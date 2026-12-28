"use client";

import { useState } from "react";
import { Icone } from "./sections/icones";
import { lienOuvrirCave } from "./liens";
import Link from "next/link";
import type { Formule } from "@/lib/offre-commerciale";

type Mode = "normal" | "founder";

/** Les chiffres un par un : l'animation les fait rouler (animations.tsx), sans toucher au texte. */
function Chiffres({ valeur }: { valeur: number }) {
  return (
    <>
      {String(valeur)
        .split("")
        .map((c, i) => (
          <span className="dg" key={i}>
            {c}
          </span>
        ))}
    </>
  );
}

export type FormuleAffichee = Formule & { prixFondateur: number };

/**
 * L'interrupteur « Prix normal / Prix fondateur » et les trois cartes de formules.
 * Seul état de la page côté React : le mode. Les prix arrivent déjà calculés par la page (offre-commerciale.ts),
 * donc le HTML envoyé les contient, avec ou sans JavaScript.
 */
export function InterrupteurPrix({ formules, placesRestantes }: { formules: FormuleAffichee[]; placesRestantes: number }) {
  // Tant qu'il reste des places fondatrices, la page s'ouvre sur le prix fondateur (le HTML envoyé aussi).
  const [mode, setMode] = useState<Mode>(placesRestantes > 0 ? "founder" : "normal");
  const fondateur = mode === "founder";
  return (
    <>
      <div className="ptog rv">
        <div className="seg" role="group" aria-label="Type de prix" data-mode={mode}>
          <span className="th" aria-hidden="true"></span>
          <button type="button" data-mode="normal" aria-pressed={!fondateur} onClick={() => setMode("normal")}>Prix normal</button>
          <button type="button" data-mode="founder" aria-pressed={fondateur} onClick={() => setMode("founder")}>Prix fondateur</button>
        </div>
        {placesRestantes > 0 && <p className="places">Encore {placesRestantes} {placesRestantes === 1 ? "place fondatrice" : "places fondatrices"}</p>}
      </div>

      <div className="plans" id="plans" data-mode={mode}>
        {formules.map((f) => (
          <article key={f.id} className={`plan ${f.recommandee ? "hot " : ""}${f.statut === "bientot" ? "soon " : ""}cas`} data-price={f.prix}>
            <div className={f.statut === "ouverte" ? "shell v-lift" : "shell"}>
              <div className="core">
                <div>
                  <div className="v-nom">
                    <h3 className="pn">{f.nom}</h3>
                    {f.recommandee && <span className="badge">Recommandé</span>}
                    {f.statut === "bientot" && <span className="badge soon">Bientôt</span>}
                  </div>
                  <p className="v-who">{f.pour}</p>
                </div>
                {/* Le prix complet est dans l'étiquette ; les chiffres qui roulent sont décoratifs. */}
                <div className="price" role="img" aria-label={fondateur ? `${f.prixFondateur} CHF par mois, prix fondateur à vie` : `${f.prix} CHF par mois`}>
                  <span className="v">
                    <span className="nv" aria-hidden="true"><Chiffres valeur={f.prix} /></span>
                    <span className="fv" aria-hidden="true"><Chiffres valeur={f.prixFondateur} /></span>
                  </span>
                  <span className="u">CHF par mois</span>
                </div>
                <p className="was">Prix fondateur, à vie. Au lieu de {f.prix} CHF.</p>
                <ul className="feat">
                  {f.caracteristiques.map((c) => (
                    <li key={c.texte} className={c.reprise ? "all" : undefined}>{c.texte}</li>
                  ))}
                </ul>
                {f.statut === "ouverte" ? (
                  <Link className={`btn ${f.recommandee ? "pri " : ""}block`} href={lienOuvrirCave()}>
                    Ouvrir ma cave<span className="bub"><Icone nom="arrow" /></span>
                  </Link>
                ) : (
                  <p className="soonnote">Pas encore disponible.</p>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
