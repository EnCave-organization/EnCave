"use client";

import { useState } from "react";
import { tempsParMois } from "./soirs";

const CURSEURS = [
  { id: "messages", libelle: "Messages reçus par semaine", min: 0, max: 40, pas: 1, depart: 6 },
  { id: "minutes", libelle: "Minutes par réponse, traduction comprise", min: 1, max: 30, pas: 1, depart: 10 },
  { id: "reste", libelle: "Minutes par semaine pour recopier, rappeler, faire la liste", min: 0, max: 240, pas: 10, depart: 60 },
];

/** Le vigneron met ses chiffres : la page n'annonce aucun gain, elle montre le travail d'aujourd'hui. */
export function Calcul({ gratuit }: { gratuit: string }) {
  const [valeurs, setValeurs] = useState(CURSEURS.map((c) => c.depart));
  return (
    <section className="sec" id="calcul">
      <div className="wrap">
        <h2 data-split>Compte tes soirs de bureau.</h2>
        <p className="lead rv">Reprends ta dernière semaine de visites et mets tes chiffres.</p>
        <div className="calcul rv">
          <div>
            {CURSEURS.map((c, i) => (
              <div key={c.id} className="reglage">
                <label htmlFor={c.id}>{c.libelle}</label>
                <span className="valeur" aria-hidden="true">{valeurs[i]}</span>
                <input
                  id={c.id} type="range" min={c.min} max={c.max} step={c.pas} value={valeurs[i]}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setValeurs((v) => v.map((x, k) => (k === i ? n : x)));
                  }}
                />
              </div>
            ))}
          </div>
          <div className="total">
            <p aria-live="polite">Aujourd’hui, tu y passes <strong>{tempsParMois(valeurs[0], valeurs[1], valeurs[2])}</strong> par mois.</p>
            <p className="suite">C’est ce travail que l’agent prépare. Il te reste à relire et à envoyer. Tes {gratuit} gratuits te diront combien de soirs ça te rend.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
