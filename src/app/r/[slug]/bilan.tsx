"use client";

import { messageChamp } from "@/composants/validation-douce";
import { quantiteOption } from "@/domaine/offres/quantite-option";
import { useCallback, useState, type ReactNode } from "react";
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
  const T = TEXTES_MODULE[langue];
  const [choix, changer] = useState<Choix | string>(initial);

  // À l’hydratation, relire aussi ce qui a été saisi avant le chargement des scripts.
  const relire = useCallback((bloc: HTMLDivElement | null) => {
    const adulte = bloc?.querySelector<HTMLInputElement>('input[type="number"][name="a"]');
    if (!adulte?.form) return;
    const form = adulte.form;
    const enfant = form.querySelector<HTMLInputElement>('input[name="e"]');
    const adultes = adulte.valueAsNumber;
    const enfants = enfant?.valueAsNumber ?? 0;
    const nombre = adultes + enfants;
    for (const champ of [adulte, enfant]) {
      if (champ && (!champ.value || !champ.validity.valid)) return changer(messageChamp(champ));
    }
    if (nombre > plafond) return changer(T.refus.personnes);
    for (const champ of form.querySelectorAll<HTMLInputElement>('input[name^="o_"]')) {
      champ.max = String(nombre);
      if (champ.validity.rangeOverflow && !champ.validity.stepMismatch) {
        champ.value = String(quantiteOption(champ.valueAsNumber, nombre));
      }
      if (!champ.value || !champ.validity.valid) return changer(messageChamp(champ));
    }
    const valeurs = new FormData(form);
    changer({
      adultes, enfants,
      options: initial.options.map(o => ({ ...o, quantite: Number(valeurs.get("o_" + o.id)) })),
    });
  }, [initial, plafond, T]);

  const groupe = typeof choix === "string" ? null : choix;
  const n = groupe ? groupe.adultes + groupe.enfants : 0;
  const valide = groupe && groupe.adultes >= 1 && n >= minimum && n <= plafond;
  const total = valide ? montantReservation(offre, groupe.adultes, groupe.enfants, groupe.options) : null;
  const paiement = montantEnLigne(issue, disponible, offre, total);
  return (
    <div className="mod-reservation" ref={relire} onInput={e => relire(e.currentTarget)}>
      <aside className="mod-bilan">
        {recap}
        <div aria-live="polite" aria-atomic="true">
          <div className="mod-total">
            <span>{valide ? T.personnes(n) : "—"} · {T.total}</span>
            <b className="num">{!valide ? "—" : total === null ? T.surDevis : total ? formaterChf(total) : T.gratuit}</b>
          </div>
          {!valide && <p className="mod-hint">{typeof choix === "string" ? choix : T.refus.personnes}</p>}
          {valide && !!total && <p className="mod-hint">{!paiement ? T.surPlace : paiement < total
            ? T.payerAcompte(formaterChf(paiement), formaterChf(total - paiement))
            : T.payerComplet(formaterChf(paiement))}</p>}
        </div>
      </aside>
      <div className="mod-saisie">{children}</div>
    </div>
  );
}
