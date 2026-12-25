import { fireEvent, render } from "@testing-library/react";
import { expect, it } from "vitest";
import { AvecBilan } from "./bilan";

function envoyer(cle: string) {
  const vue = render(
    <AvecBilan offre={{ modePrix: "par_personne", prixCentimes: 1000, prixEnfantCentimes: null, modePaiement: "sur_place", acomptePourcent: 30 }}
      initial={{ adultes: 2, enfants: 0, options: [] }} minimum={1} plafond={12} disponible issue="confirmee" langue="fr" recap={null}>
      <form onSubmit={e => e.preventDefault()}>
        <input type="hidden" name="soumission" value={cle} />
      </form>
    </AvecBilan>,
  );
  const form = vue.container.querySelector("form")!;
  fireEvent.submit(form);
  const envoyee = new FormData(form).get("soumission");
  vue.unmount();
  return envoyee;
}

it("retour aux coordonnées : un nouveau rendu renvoie la même clé, un nouveau parcours en reçoit une autre", () => {
  history.replaceState({ route: "coord" }, "", "/r/cave?etape=coord");
  const rendu = crypto.randomUUID();
  const premiere = envoyer(rendu);
  expect(history.state.route).toBe("coord");
  expect(envoyer(crypto.randomUUID())).toBe(premiere);
  history.pushState({}, "", location.href);
  expect(envoyer(rendu)).not.toBe(premiere);
});
