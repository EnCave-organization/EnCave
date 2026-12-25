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

function memoriserEtape(form: HTMLFormElement) {
  const soumission = form.querySelector<HTMLInputElement>('input[name="soumission"]');
  const formulaire = form.querySelector<HTMLInputElement>('input[name="formulaire"]');
  if (soumission && formulaire) {
    // L'historique identifie le formulaire sans conserver de coordonnées.
    // Le serveur rapproche les envois de ce formulaire selon leur contenu.
    const etat = window.history.state;
    formulaire.value = etat?.soumissionEnCave ?? crypto.randomUUID?.() ?? soumission.value;
    if (!etat?.soumissionEnCave) window.history.replaceState({ ...etat, soumissionEnCave: formulaire.value }, "");
    soumission.value = crypto.randomUUID?.() ?? soumission.value;
    return;
  }
  // Étape 3 : seuls les compteurs figurent dans l'adresse.
  const url = new URL(window.location.href);
  for (const champ of form.querySelectorAll<HTMLInputElement>('input[type="number"]')) {
    url.searchParams.set(champ.name, champ.value);
  }
  window.history.replaceState(null, "", url);
}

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

  const reprendre = useCallback((bloc: HTMLDivElement | null) => {
    // Next peut réutiliser le rendu initial de l’étape au retour.
    const params = new URLSearchParams(window.location.search);
    for (const champ of bloc?.querySelectorAll<HTMLInputElement>('input[type="number"]') ?? []) {
      const valeur = params.get(champ.name);
      if (valeur && /^\d+$/.test(valeur) && champ.value === champ.defaultValue) champ.value = valeur;
    }
    relire(bloc);
  }, [relire]);

  const groupe = typeof choix === "string" ? null : choix;
  const n = groupe ? groupe.adultes + groupe.enfants : 0;
  const valide = groupe && groupe.adultes >= 1 && n >= minimum && n <= plafond;
  const total = valide ? montantReservation(offre, groupe.adultes, groupe.enfants, groupe.options) : null;
  const paiement = montantEnLigne(issue, disponible, offre, total);
  return (
    <div className="mod-reservation" ref={reprendre} onInput={e => relire(e.currentTarget)}
      onSubmitCapture={e => memoriserEtape(e.target as HTMLFormElement)}>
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
