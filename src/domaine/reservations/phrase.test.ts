import { expect, it } from "vitest";
import { phraseInscription, type Inscription } from "./phrase";

const laura: Inscription = { nom: "Laura Bonvin", titre: "Dégustation dans les vignes", date: "2027-01-09", heure: "10:00", adultes: 2, enfants: 0 };
const segments = (m: Partial<Inscription> = {}, forme?: Parameters<typeof phraseInscription>[2]) => phraseInscription({ ...laura, ...m }, "2026-12-29", forme);
const dire = (...a: Parameters<typeof segments>) => segments(...a).map((s) => s.texte).join("").replace(/\u00a0/g, " ");
const trous = (m: Partial<Inscription>) => segments(m).filter((s) => s.trou).map((s) => s.texte.replace(/\u00a0/g, " "));

it("la phrase à relire au client", () => {
  expect(dire()).toBe("Inscrire Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes.");
  expect(segments().filter((s) => s.fort).map((s) => s.texte.replace(/\u00a0/g, " "))).toEqual(["Laura Bonvin", "Dégustation dans les vignes", "samedi 9 janvier à 10 h", "2 personnes"]);
});
it("ce qui manque devient un trou", () => {
  expect(trous({ nom: "  " })).toEqual(["qui ?"]);
  expect(trous({ date: "", heure: "" })).toEqual(["quel jour ?", "quelle heure ?"]);
  expect(dire({ nom: "", date: "", heure: "" })).toBe("Inscrire qui ? à la Dégustation dans les vignes, quel jour ? à quelle heure ?, 2 personnes.");
  expect(dire({ heure: "" })).toBe("Inscrire Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à quelle heure ?, 2 personnes.");
});
it("2 adultes et 1 enfant, demain", () => {
  expect(dire({ enfants: 1, date: "2026-12-30" })).toBe("Inscrire Laura Bonvin à la Dégustation dans les vignes, demain, mercredi 30 décembre à 10 h, 2 adultes et 1 enfant.");
});
it("après l'enregistrement : inscrit, ou demande notée", () => {
  expect(dire({}, "inscrit")).toBe("Tu as inscrit Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes.");
  expect(dire({ nom: "Fiduciaire Morand", titre: "Sortie d'entreprise", adultes: 14 }, "demande"))
    .toBe("C'est noté : Fiduciaire Morand demande Sortie d'entreprise, samedi 9 janvier à 10 h, 14 personnes.");
});
