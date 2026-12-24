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
export function AvecBilan({ offre, initial, disponible, issue, langue, recap, children }: {
  offre: Pick<OffreModule, "modePrix" | "prixCentimes" | "prixEnfantCentimes" | "modePaiement" | "acomptePourcent">;
  initial: Choix;
  disponible: boolean;
  issue: IssueEnLigne["type"];
  langue: Langue;
  recap: ReactNode;
  children: ReactNode;
}) {
  const [choix, changer] = useState(initial);
  const T = TEXTES_MODULE[langue];
  const total = montantReservation(offre, choix.adultes, choix.enfants, choix.options);
  const paiement = montantEnLigne(issue, disponible, offre, total);
  return (
    <div className="mod-reservation" onInput={e => {
      const champ = e.target;
      if (!(champ instanceof HTMLInputElement) || champ.type !== "number" || !champ.form) return;
      const valeurs = new FormData(champ.form);
      changer({
        adultes: Number(valeurs.get("a")), enfants: Number(valeurs.get("e")),
        options: initial.options.map(o => ({ ...o, quantite: Number(valeurs.get("o_" + o.id)) })),
      });
    }}>
      <aside className="mod-bilan">
        {recap}
        <div aria-live="polite" aria-atomic="true">
          <div className="mod-total">
            <span>{T.personnes(choix.adultes + choix.enfants)} · {T.total}</span>
            <b className="num">{total === null ? T.surDevis : total ? formaterChf(total) : T.gratuit}</b>
          </div>
          {!!total && <p className="mod-hint">{!paiement ? T.surPlace : paiement < total
            ? T.payerAcompte(formaterChf(paiement), formaterChf(total - paiement))
            : T.payerComplet(formaterChf(paiement))}</p>}
        </div>
      </aside>
      <div className="mod-saisie">{children}</div>
    </div>
  );
}
