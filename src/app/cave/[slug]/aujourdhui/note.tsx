"use client";
/** E7.3 — La note après la visite : un champ, et des mots à ajouter d'un geste (maquette : visitNote). */
import { useRef } from "react";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";

export function NoteApres({ action, note, mentions, max }: { action: (fd: FormData) => Promise<void>; note: string; mentions: readonly string[]; max: number }) {
  const champ = useRef<HTMLTextAreaElement>(null);
  const ajouter = (mot: string) => {
    const t = champ.current;
    if (!t) return;
    t.value = `${t.value.replace(/\s*$/, "")}${t.value.trim() ? " " : ""}${mot}.`;
    t.focus();
  };
  return (
    <FormulaireGarde action={action} dedans className="form stack-sm j-note">
      <label className="ec-field">
        <span className="ec-label">Ce qu&apos;ils ont aimé, ce qu&apos;ils ont acheté</span>
        <textarea ref={champ} className="ec-input" name="note" rows={3} maxLength={max} defaultValue={note} placeholder="Ex. : ont aimé la Petite Arvine, 6 bouteilles achetées" />
      </label>
      <div className="chips">
        {mentions.map((m) => (
          <button key={m} type="button" className="ec-chip" onClick={() => ajouter(m)}>
            {m}
          </button>
        ))}
      </div>
      <p className="quiet">La note reste dans la fiche. Elle n&apos;est jamais envoyée au visiteur.</p>
      <div>
        <button type="submit" className="ec-btn ec-btn--primary ec-btn--sm">
          <AttenteEnvoi />
          Enregistrer la note
        </button>
      </div>
    </FormulaireGarde>
  );
}
