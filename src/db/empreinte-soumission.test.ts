// @vitest-environment node
import { expect, it } from "vitest";
import { empreinteSoumission, type DemandeEnLigne } from "./en-ligne";

const saisie: DemandeEnLigne = {
  formulaire: crypto.randomUUID(), cleSoumission: crypto.randomUUID(), offreId: crypto.randomUUID(),
  nom: "Anna", email: "anna@example.com", telephone: "079 000 00 00", langue: "fr",
  date: "2027-01-16", heure: "15:00", adultes: 2, enfants: 1, remarques: "Terrasse",
  options: [{ optionId: "a", quantite: 1 }, { optionId: "b", quantite: 2 }],
  accord: false, jetonFormulaire: "jeton", piege: "",
};
const signature = (m: Partial<DemandeEnLigne> = {}) => empreinteSoumission("cave", { ...saisie, ...m }, "test");

it("un nouveau rendu et l'ordre des options ne changent pas la saisie", () => {
  expect(signature({ cleSoumission: crypto.randomUUID(), jetonFormulaire: "autre", nom: " Anna ",
    email: "ANNA@example.com", options: [...saisie.options].reverse() })).toBe(signature());
  expect(empreinteSoumission("autre", saisie, "test")).not.toBe(signature());
});

it.each<Partial<DemandeEnLigne>>([
  { formulaire: crypto.randomUUID() }, { nom: "Bruno" }, { email: "b@example.com" }, { telephone: "" },
  { offreId: crypto.randomUUID() }, { date: "2027-01-17" }, { heure: "16:00" }, { adultes: 3 }, { enfants: 0 },
  { options: [] }, { langue: "de" }, { remarques: "Caveau" }, { accord: true },
])("une modification distingue la soumission %j", changement => {
  expect(signature(changement)).not.toBe(signature());
});
