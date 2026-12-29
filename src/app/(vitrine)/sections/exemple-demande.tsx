"use client";

import { useEffect, useState } from "react";
import { Telephone } from "./telephone";

/** Les trois temps d'une demande collée, et la part de l'écran à montrer pour chacun. */
const ETAPES = [
  { titre: "Tu colles le message", texte: "Un e-mail, un WhatsApp, dans la langue du client.", decalage: 0 },
  { titre: "L’agent le lit", texte: "Le jour, l’heure, six personnes. EnCave vérifie tes places.", decalage: 22.3 },
  { titre: "Ta réponse est prête", texte: "En français pour toi, en allemand pour eux. Tu relis, tu envoies.", decalage: 53 },
];
const PAUSE_MS = 4200;

/** L'exemple avance seul, sauf en mouvement réduit ; il s'arrête dès que la personne touche une étape ou y arrive au clavier. */
export function ExempleDemande() {
  const [etape, setEtape] = useState(0);
  const [seul, setSeul] = useState(true);

  useEffect(() => {
    if (!seul || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const minuterie = setInterval(() => setEtape((n) => (n + 1) % ETAPES.length), PAUSE_MS);
    return () => clearInterval(minuterie);
  }, [seul]);

  return (
    <>
      <div className="v-etapes stg" role="group" aria-label="Voir l’exemple en trois étapes" onFocus={() => setSeul(false)}>
        {ETAPES.map((e, i) => (
          <button
            key={e.titre}
            type="button"
            aria-pressed={i === etape}
            onClick={() => {
              setSeul(false);
              setEtape(i);
            }}
          >
            <b>{e.titre}</b>
            {e.texte}
          </button>
        ))}
      </div>
      <figure className="exemple stg">
        <Telephone
          immediat
          src="/vitrine/ecrans/demande.webp"
          hauteur={3140}
          decalage={ETAPES[etape].decalage}
          alt="L’écran d’une demande dans EnCave : le message d’Anna Müller en allemand, ce que l’assistant a compris, puis la réponse proposée en français et en allemand."
        />
        <figcaption>Le vrai écran d’EnCave, avec une cave inventée.</figcaption>
      </figure>
    </>
  );
}
