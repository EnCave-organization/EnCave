import { fireEvent, render } from "@testing-library/react";
import { expect, it } from "vitest";
import { AvecBilan } from "./bilan";

function envoyer(cle: string) {
  const vue = render(
    <AvecBilan offre={{ modePrix: "par_personne", prixCentimes: 1000, prixEnfantCentimes: null, modePaiement: "sur_place", acomptePourcent: 30 }}
      initial={{ adultes: 2, enfants: 0, options: [] }} minimum={1} plafond={12} disponible issue="confirmee" langue="fr" recap={null}>
      <form onSubmit={e => e.preventDefault()}>
        <input type="hidden" name="formulaire" value="" />
        <input type="hidden" name="soumission" value={cle} />
      </form>
    </AvecBilan>,
  );
  const form = vue.container.querySelector("form")!;
  fireEvent.submit(form);
  const envoyee = Object.fromEntries(new FormData(form));
  vue.unmount();
  return envoyee;
}

it("retour aux coordonnées : même formulaire, nouvelle clé par envoi, nouveau formulaire au parcours suivant", () => {
  history.replaceState({ route: "coord" }, "", "/r/cave?etape=coord");
  const rendu = crypto.randomUUID();
  const premiere = envoyer(rendu);
  expect(history.state.route).toBe("coord");
  const retour = envoyer(crypto.randomUUID());
  expect(retour.formulaire).toBe(premiere.formulaire);
  expect(retour.soumission).not.toBe(premiere.soumission);
  history.pushState({}, "", location.href);
  expect(envoyer(rendu).formulaire).not.toBe(premiere.formulaire);
});
