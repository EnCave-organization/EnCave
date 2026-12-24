"use client";
/**
 * E5.3 — Le compteur de personnes (adultes, enfants, options) : un champ nombre entouré de − et +.
 * Le champ reste un vrai `<input type="number">` envoyé avec le formulaire : sans JavaScript, il se tape au clavier.
 * Les boutons ne font que le pousser d'un cran, dans ses bornes ; le message de limite vient de la validation douce, sous la ligne.
 */
import { useRef } from "react";
import { Minus, Plus } from "lucide-react";
import { Icone } from "@/composants/icones";

type Props = { id: string; name: string; min: number; max: number; defaultValue: number; required?: boolean; moins: string; plus: string };

export function Compteur({ id, name, min, max, defaultValue, required, moins, plus }: Props) {
  const champ = useRef<HTMLInputElement>(null);
  const pousser = (sens: 1 | -1) => {
    const c = champ.current;
    if (!c) return;
    const v = Number(c.value === "" ? min : c.value) + sens;
    c.value = String(Math.min(Number(c.max), Math.max(min, v)));
    c.dispatchEvent(new Event("input", { bubbles: true }));
  };
  return (
    <span className="mod-compteur">
      <button type="button" className="mod-pas" aria-label={moins} onClick={() => pousser(-1)}>
        <Icone icone={Minus} taille={18} />
      </button>
      <input ref={champ} id={id} className="ec-input mod-nombre" type="number" name={name} inputMode="numeric" min={min} max={max} defaultValue={defaultValue} required={required} />
      <button type="button" className="mod-pas" aria-label={plus} onClick={() => pousser(1)}>
        <Icone icone={Plus} taille={18} />
      </button>
    </span>
  );
}
