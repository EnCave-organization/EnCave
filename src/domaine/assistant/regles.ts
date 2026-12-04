/**
 * E6.7 et E6.8 — Les questions simples du vigneron se lisent sans IA (instantané, gratuit) :
 * « qui vient demain ? », « combien de places samedi ? ». Le reste (inscrire, bloquer, phrases libres)
 * passe par l'IA, qui remplit seulement la fiche (`intention.ts`).
 */
import { ajouterJours, jourDeSemaine, type DateLocale } from "@/domaine/calendrier/heure";
import type { Intention } from "./intention";

/** Les jours de la semaine, 1 = lundi (comme `jourDeSemaine`). */
const JOURS: Record<string, number> = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 7 };

/** Les mots qui demandent une action : jamais lus sans l'IA, qui doit trouver l'offre, l'heure, le nom. */
const MOTS_ACTION = /\b(ajoute|ajouter|inscri\w*|r[ée]serve\w*|bloque\w*|ferme\w*|annule\w*)\b/;
const MOTS_QUI_VIENT = /\b(qui vient|qui viennent|qui est inscrit|qui sont inscrits|programme|qui passe|il y a qui)\b/;
const MOTS_PLACES = /\b(combien de places|places?|libres?|complets?|reste)\b/;

const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** La date dite dans la phrase : aujourd'hui, demain, après-demain, ou un jour de la semaine (le prochain à venir, aujourd'hui compris). */
export function dateDite(phrase: string, aujourdhui: DateLocale): DateLocale | null {
  const p = sansAccents(phrase.toLowerCase());
  if (/\bapres[- ]demain\b/.test(p)) return ajouterJours(aujourdhui, 2);
  if (/\bdemain\b/.test(p)) return ajouterJours(aujourdhui, 1);
  if (/\b(aujourd'?hui|ce soir|ce matin|cet apres-midi)\b/.test(p)) return aujourdhui;
  for (const [nom, n] of Object.entries(JOURS)) {
    if (new RegExp(`\\b${nom}\\b`).test(p)) return ajouterJours(aujourdhui, (n - jourDeSemaine(aujourdhui) + 7) % 7);
  }
  return null;
}

/** Une question simple, lue sans IA ; `null` si la phrase demande l'IA. */
export function lirePhraseSimple(phrase: string, aujourdhui: DateLocale): Intention | null {
  const p = phrase.toLowerCase().trim();
  if (!p || MOTS_ACTION.test(sansAccents(p)) || /\d{1,2}\s*h|\d{1,2}:\d{2}/.test(p)) return null;
  const intention = MOTS_QUI_VIENT.test(p) ? "qui_vient" : MOTS_PLACES.test(p) ? "places" : null;
  if (!intention) return null;
  const date = dateDite(p, aujourdhui);
  // « qui vient le 12 ? » : une date en chiffres se lit mieux par l'IA.
  if (!date && /\d/.test(p)) return null;
  return { intention, date: date ?? aujourdhui, heure: null, offreId: null, adultes: null, enfants: null, nom: null, contact: null, langue: null, remarques: "" };
}

/** Ce que l'assistant sait faire, dit quand il n'a pas compris. */
export const AIDE_ASSISTANT =
  "Je n'ai pas compris. Je sais dire qui vient, combien de places il reste, inscrire une réservation ou bloquer un créneau. Pour le reste, passe par le menu.";

/** Les exemples proposés sous le champ (maquette : assistant). */
export const EXEMPLES_ASSISTANT = ["Qui vient demain ?", "Combien de places samedi ?", "Ajoute 6 personnes samedi 15h, groupe Müller", "Bloque mardi 10h"] as const;

/**
 * « Ajoute 6 personnes samedi 15h » ne nomme pas d'offre : si une seule offre a un créneau à cette heure-là
 * ce jour-là, c'est elle. Plusieurs ou aucune : `null`, l'assistant demande.
 */
export function offreDuCreneau(heure: string | null, creneaux: { offreId: string; heure: string }[]): string | null {
  if (!heure) return null;
  const ids = new Set(creneaux.filter((c) => c.heure === heure).map((c) => c.offreId));
  return ids.size === 1 ? [...ids][0] : null;
}

/** Ce qui manque pour inscrire : l'assistant le demande au lieu de deviner. */
export function manquePourInscrire(i: Intention): string | null {
  if (!i.date) return "Pour quel jour ?";
  if (!i.heure) return "À quelle heure ?";
  if (!i.offreId) return "Pour quelle offre ?";
  if (!i.adultes && !i.enfants) return "Pour combien de personnes ?";
  if (!i.nom?.trim()) return "À quel nom ?";
  return null;
}

export function manquePourBloquer(i: Intention): string | null {
  if (!i.date) return "Quel jour faut-il bloquer ?";
  if (!i.heure) return "À quelle heure ?";
  return null;
}
