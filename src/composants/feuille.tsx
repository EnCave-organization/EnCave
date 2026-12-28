"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { Icone } from "./icones";

export function Feuille({ titre, boutonFermer, surFermeture, reference, dans, children }: {
  titre: string;
  boutonFermer: string;
  surFermeture: () => void;
  reference?: RefObject<HTMLDialogElement | null>;
  /** L'élément qui porte les couleurs et la langue à suivre (la page d'une cave) ; sinon la page entière. */
  dans?: Element | null;
  children: ReactNode;
}) {
  const idTitre = useId();
  const interne = useRef<HTMLDialogElement>(null);
  const dialogue = reference ?? interne;
  useEffect(() => {
    const d = dialogue.current;
    if (!d) return;
    if (typeof d.showModal === "function") d.showModal();
    else d.setAttribute("open", "");
  }, [dialogue]);

  /** Ferme la feuille ; sans `<dialog>` natif (tests), on la retire et on prévient soi-même. */
  const fermer = () => {
    const d = dialogue.current;
    if (d && typeof d.close === "function") d.close();
    else surFermeture();
  };

  return createPortal(
    <dialog
      ref={dialogue}
      className="sd-feuille"
      aria-labelledby={idTitre}
      onClose={surFermeture}
      onClick={(e) => e.target === dialogue.current && fermer()}
    >
      <div className="sd-coeur">
        <header className="sd-tete">
          <h2 id={idTitre} className="sd-titre">
            {titre}
          </h2>
          <button type="button" className="ec-btn ec-btn--icon" aria-label={boutonFermer} onClick={() => fermer()}>
            <Icone icone={X} />
          </button>
        </header>
        {children}
      </div>
    </dialog>,
    dans ?? document.body,
  );
}
