"use client";

import { useState, type ReactNode } from "react";
import type { OffreModule } from "@/db/en-ligne";
import type { IssueEnLigne } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import type { Langue } from "@/domaine/offres/choix";
import { formaterChf } from "@/domaine/offres/format";
import { montantEnLigne } from "@/domaine/paiement/regles";
import { montantReservation } from "@/domaine/reservations/regles";

type Choix = { adultes: number; enfants: number; options: (OffreModule["options"][number] & { quantite: number })[] };

/** Les compteurs émettent input aussi bien au clavier qu’avec les boutons + et −. */
export function AvecBilan({ offre, initial, minimum, plafond, disponible, issue, langue, recap, children }: {
  offre: Pick<OffreModule, "modePrix" | "prixCentimes" | "prixEnfantCentimes" | "modePaiement" | "acomptePourcent">;
  initial: Choix;
  minimum: number;
  plafond: number;
  disponible: boolean;
  issue: IssueEnLigne["type"];
  langue: Langue;
  recap: ReactNode;
  children: ReactNode;
}) {
  const [choix, changer] = useState(initial);
  const T = TEXTES_MODULE[langue];
  const n = choix.adultes + choix.enfants;
  const valide = choix.adultes >= 1 && n >= minimum && n <= plafond;
  const total = montantReservation(offre, choix.adultes, choix.enfants, choix.options);
  const paiement = montantEnLigne(issue, disponible, offre, total);
  return (
    <div className="mod-reservation" onInput={e => {
      const champ = e.target;
      if (!(champ instanceof HTMLInputElement) || champ.type !== "number" || !champ.form) return;
      const champs = Array.from(champ.form.querySelectorAll<HTMLInputElement>('input[type="number"]'));
      const adultes = champs.find(c => c.name === "a")!.valueAsNumber;
      const enfants = champs.find(c => c.name === "e")?.valueAsNumber ?? 0;
      const nombre = adultes + enfants;
      if (!Number.isInteger(adultes) || !Number.isInteger(enfants) || adultes < 1 || enfants < 0 || nombre > plafond) return;
      for (const option of champs.filter(c => c.name.startsWith("o_"))) {
        option.max = String(nombre);
        if (option.valueAsNumber > nombre) option.value = String(nombre);
      }
      if (champs.some(c => !c.value || !c.validity.valid)) return;
      const valeurs = new FormData(champ.form);
      changer({
        adultes, enfants,
        options: initial.options.map(o => ({ ...o, quantite: Number(valeurs.get("o_" + o.id)) })),
      });
    }}>
      <aside className="mod-bilan">
        {recap}
        <div aria-live="polite" aria-atomic="true">
          <div className="mod-total">
            <span>{T.personnes(n)} · {T.total}</span>
            <b className="num">{!valide ? "—" : total === null ? T.surDevis : total ? formaterChf(total) : T.gratuit}</b>
          </div>
          {valide && !!total && <p className="mod-hint">{!paiement ? T.surPlace : paiement < total
            ? T.payerAcompte(formaterChf(paiement), formaterChf(total - paiement))
            : T.payerComplet(formaterChf(paiement))}</p>}
        </div>
      </aside>
      <div className="mod-saisie">{children}</div>
    </div>
  );
}
