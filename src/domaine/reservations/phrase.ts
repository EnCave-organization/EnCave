/**
 * E3.1 — La phrase qui dit une inscription : « Inscrire Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes. »
 * Elle se remplit pendant la saisie, puis revient dans le message après l'enregistrement.
 */
import { heureParlee, jourParle, personnesParlees, quandParle } from "@/domaine/calendrier/format";
import { avecArticle } from "@/domaine/offres/article";

/** `date` et `heure` vides : elles restent à choisir. */
export type Inscription = { nom: string; titre: string; date: string; heure: string; adultes: number; enfants: number };
/** `fort` : ce que la cave a choisi ; `trou` : ce qui manque encore. */
export type Segment = { texte: string; fort?: true; trou?: true };

const fort = (texte: string): Segment => ({ texte, fort: true });
const trou = (texte: string): Segment => ({ texte: texte.replace(" ?", "\u00a0?"), trou: true });

export function phraseInscription(i: Inscription, aujourdhui: string, forme: "saisie" | "inscrit" | "demande" = "saisie"): Segment[] {
  const { article, nom } = avecArticle(i.titre);
  const quand = i.date && i.heure
    ? [fort(quandParle(i.date, i.heure, aujourdhui))]
    : [i.date ? fort(jourParle(i.date, aujourdhui)) : trou("quel jour ?"), { texte: " à " }, i.heure ? fort(heureParlee(i.heure)) : trou("quelle heure ?")];
  return [
    { texte: { saisie: "Inscrire ", inscrit: "Tu as inscrit ", demande: "C'est noté\u00a0: " }[forme] },
    i.nom.trim() ? fort(i.nom.trim()) : trou("qui ?"),
    ...(forme === "demande" ? [{ texte: " demande " }, fort(i.titre)] : [{ texte: ` ${article}` }, fort(nom)]),
    { texte: ", " },
    ...quand,
    { texte: ", " },
    fort(personnesParlees(i.adultes, i.enfants)),
    { texte: "." },
  ];
}

/** Ce que reçoit le visiteur après une modification : le message part, attend la validation de la cave, revient à la cave, ou n'existe pas. */
const SUITES_MODIFICATION = {
  part: "Un message part au visiteur.",
  attend: "Le message au visiteur partira une fois ta cave validée.",
  a_la_main: "Rien ne lui est envoyé\u00a0: préviens-le toi-même.",
  aucun: "Rien n'est envoyé au visiteur.",
} as const;

/** E3.6 — « C'est modifié : Laura Bonvin, samedi 16 janvier à 10 h, 2 personnes. Un message part au visiteur. » */
export function phraseModification(i: Inscription, aujourdhui: string, suite: keyof typeof SUITES_MODIFICATION): string {
  return `C'est modifié\u00a0: ${i.nom.trim()}, ${quandParle(i.date, i.heure, aujourdhui)}, ${personnesParlees(i.adultes, i.enfants)}. ${SUITES_MODIFICATION[suite]}`;
}
