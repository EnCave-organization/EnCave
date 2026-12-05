/**
 * E6.7 et E6.8 — Les questions simples du vigneron se lisent sans IA (instantané, gratuit) :
 * « qui vient demain ? », « combien de places samedi ? ». Le reste (inscrire, bloquer, phrases libres)
 * passe par l'IA, qui remplit seulement la fiche (`intention.ts`).
 */
import { ajouterJours, estDateLocale, jourDeSemaine, type DateLocale } from "@/domaine/calendrier/heure";
import type { Intention } from "./intention";

/** Les jours de la semaine, 1 = lundi (comme `jourDeSemaine`). */
const JOURS: Record<string, number> = { lundi: 1, mardi: 2, mercredi: 3, jeudi: 4, vendredi: 5, samedi: 6, dimanche: 7 };

/** Les mots qui demandent une action : jamais lus sans l'IA, qui doit trouver l'offre, l'heure, le nom. */
const MOTS_ACTION = /\b(ajoute|ajouter|inscri\w*|r[ée]serve\w*|bloque\w*|ferme\w*|annule\w*)\b/;
const MOTS_QUI_VIENT = /\b(qui vient|qui viennent|qui est inscrit|qui sont inscrits|programme|qui passe|il y a qui)\b/;
const MOTS_PLACES = /\b(combien de places|places?|libres?|complets?|reste|dispo\w*)\b/;

const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "");

/** Les mois, par leur début (« déc. », « décembre » → 12). */
const MOIS: [RegExp, number][] = [
  [/^janv/, 1],
  [/^fevr/, 2],
  [/^mars/, 3],
  [/^avr/, 4],
  [/^mai/, 5],
  [/^juin/, 6],
  [/^juil/, 7],
  [/^aout/, 8],
  [/^sept/, 9],
  [/^oct/, 10],
  [/^nov/, 11],
  [/^dec/, 12],
];
const NOM_MOIS = "janv\\w*|fevr\\w*|mars|avr\\w*|mai|juin|juil\\w*|aout|sept\\w*|oct\\w*|nov\\w*|dec\\w*";
const DATE_AVEC_MOIS = new RegExp(`\\b(\\d{1,2})(?:er)?\\s*(${NOM_MOIS})\\b\\.?(?:\\s*(\\d{4}))?`);
const DATE_EN_CHIFFRES = /\b(\d{1,2})[./](\d{1,2})(?:[./](\d{4}|\d{2}))?\b/;
const LE_JOUR_SEUL = /\ble\s+(\d{1,2})(?:er)?\b(?!\s*(?:h\b|:|pers|adulte|enfant|chf))/;
const JOUR_RELATIF = /\b(apres[- ]demain|demain|aujourd'?hui|ce soir|ce matin|cet apres-midi|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)\b/;

const deuxChiffres = (n: number) => String(n).padStart(2, "0");

/** Un jour du calendrier qui existe vraiment (pas de 31 février), sinon `null`. */
function jourValide(annee: number, mois: number, jour: number): DateLocale | null {
  const d = `${annee}-${deuxChiffres(mois)}-${deuxChiffres(jour)}`;
  return estDateLocale(d) && new Date(`${d}T00:00:00Z`).getUTCDate() === jour ? d : null;
}

/**
 * Une date écrite en chiffres : « 18 décembre », « 18 déc. », « 18.12 », « 18/12/2026 », « le 18 ».
 * Sans année, c'est la prochaine fois que ce jour revient (aujourd'hui compris). `null` si on ne la lit pas.
 */
/** Jours dictés en lettres (« dix-huit décembre », « premier ») : remis en chiffres pour la lecture de date. */
const UNITES = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const JOURS_EN_LETTRES: [string, number][] = ([
  ...UNITES.slice(1).map((m, i) => [m, i + 1] as [string, number]),
  ["vingt", 20], ["vingt-et-un", 21], ["vingt et un", 21], ["trente", 30], ["trente-et-un", 31], ["trente et un", 31],
  ...UNITES.slice(2, 10).map((m, i) => [`vingt-${m}`, 22 + i] as [string, number]),
  ["premier", 1], ["1er", 1],
] as [string, number][]).sort((a, b) => b[0].length - a[0].length);

const MOIS_EN_LETTRES = "(?:janv|fevr|mars|avr|mai|juin|juil|aout|sept|oct|nov|dec)";

/** Seulement devant un mois (« dix-huit décembre ») ou après « le » (« le premier ») : « sept » reste septembre, « huit personnes » reste tel quel. */
export function joursEnChiffres(p: string): string {
  let r = p;
  for (const [mot, n] of JOURS_EN_LETTRES) {
    const m = mot.replace(/[ -]/g, "[ -]");
    r = r.replace(new RegExp(`(^|[^a-z0-9-])${m}(?= ${MOIS_EN_LETTRES})`, "g"), `$1${n}`);
    r = r.replace(new RegExp(`(\\ble )${m}(?=[^a-z0-9-]|$)`, "g"), `$1${n}`);
  }
  return r;
}

export function dateEnChiffres(phrase: string, aujourdhui: DateLocale): DateLocale | null {
  const p = joursEnChiffres(sansAccents(phrase.toLowerCase()));
  const [annee0, mois0] = aujourdhui.split("-").map(Number);
  let jour: number;
  let mois: number | null = null;
  let annee: number | null = null;
  const m1 = DATE_AVEC_MOIS.exec(p);
  const m2 = m1 ? null : DATE_EN_CHIFFRES.exec(p);
  const m3 = m1 || m2 ? null : LE_JOUR_SEUL.exec(p);
  if (m1) {
    jour = Number(m1[1]);
    mois = MOIS.find(([re]) => re.test(m1[2]))?.[1] ?? null;
    if (mois === null) return null;
    annee = m1[3] ? Number(m1[3]) : null;
  } else if (m2) {
    jour = Number(m2[1]);
    mois = Number(m2[2]);
    annee = m2[3] ? (m2[3].length === 2 ? 2000 + Number(m2[3]) : Number(m2[3])) : null;
  } else if (m3) {
    jour = Number(m3[1]);
  } else return null;

  if (mois === null) {
    // « le 18 » : ce mois-ci si le jour n'est pas passé, sinon le prochain mois qui a ce jour.
    for (let k = 0; k < 13; k++) {
      const total = mois0 - 1 + k;
      const d = jourValide(annee0 + Math.floor(total / 12), (total % 12) + 1, jour);
      if (d && d >= aujourdhui) return d;
    }
    return null;
  }
  if (mois < 1 || mois > 12) return null;
  if (annee !== null) return jourValide(annee, mois, jour);
  const cetteAnnee = jourValide(annee0, mois, jour);
  if (cetteAnnee && cetteAnnee >= aujourdhui) return cetteAnnee;
  return jourValide(annee0 + 1, mois, jour);
}

/** La phrase écrit-elle un jour en chiffres (« 18 décembre », « 18.12 », « le 18 »), qu'on sache le lire ou non ? */
export function signaleUneDateEnChiffres(phrase: string): boolean {
  const p = joursEnChiffres(sansAccents(phrase.toLowerCase()));
  return DATE_AVEC_MOIS.test(p) || DATE_EN_CHIFFRES.test(p) || LE_JOUR_SEUL.test(p);
}

/** La phrase parle-t-elle d'un jour (en chiffres, en mots, « demain »…) ? Sert à ne jamais retomber sur aujourd'hui sans le dire. */
export function signaleUneDate(phrase: string): boolean {
  const p = sansAccents(phrase.toLowerCase());
  return DATE_AVEC_MOIS.test(p) || DATE_EN_CHIFFRES.test(p) || LE_JOUR_SEUL.test(p) || JOUR_RELATIF.test(p);
}

/** La date dite dans la phrase : un jour en chiffres, aujourd'hui, demain, après-demain, ou un jour de la semaine (le prochain à venir, aujourd'hui compris). */
export function dateDite(phrase: string, aujourdhui: DateLocale): DateLocale | null {
  const p = sansAccents(phrase.toLowerCase());
  const enChiffres = dateEnChiffres(p, aujourdhui);
  if (enChiffres) return enChiffres;
  if (/\bapres[- ]demain\b/.test(p)) return ajouterJours(aujourdhui, 2);
  if (/\bdemain\b/.test(p)) return ajouterJours(aujourdhui, 1);
  if (/\b(aujourd'?hui|ce soir|ce matin|cet apres-midi)\b/.test(p)) return aujourdhui;
  for (const [nom, n] of Object.entries(JOURS)) {
    if (new RegExp(`\\b${nom}\\b`).test(p)) return ajouterJours(aujourdhui, (n - jourDeSemaine(aujourdhui) + 7) % 7);
  }
  return null;
}

const MOTS_GROUPE = /^(groupe|famille)$/i;
const NOM_DIT = /(?:^|[\s,;(])(groupe|famille|au nom de|pour|chez|monsieur|madame|mme|m\.)\s+(\p{Lu}[\p{L}'’-]*(?:\s+(?:(?:de|du|von|van|le|la)\s+)?\p{Lu}[\p{L}'’-]*){0,2})/giu;

/**
 * Le nom dit gagne sur celui de l'IA : « groupe Bovier » ne devient jamais « Groupe Beauvilliers ».
 * Si le nom rendu par l'IA est écrit tel quel dans la phrase, on le garde ; sinon on reprend le nom écrit après « groupe », « famille », « pour »…
 * Sans nom lisible dans la phrase, on garde celui de l'IA.
 */
export function nomDuTexte(phrase: string, nomIA: string | null): string | null {
  const nom = nomIA?.trim();
  if (!nom) return nomIA;
  const p = sansAccents(phrase.toLowerCase());
  const motsDuNom = nom.split(/\s+/).filter((m) => m.length >= 3 && !MOTS_GROUPE.test(m));
  if (motsDuNom.length && motsDuNom.every((m) => p.includes(sansAccents(m.toLowerCase())))) return nom;
  const dit = [...phrase.matchAll(NOM_DIT)].at(-1);
  if (!dit) return nom;
  const mot = dit[1].toLowerCase();
  return MOTS_GROUPE.test(mot) ? `${mot[0].toUpperCase()}${mot.slice(1)} ${dit[2]}` : dit[2];
}

/** Une question simple, lue sans IA ; `null` si la phrase demande l'IA. */
export function lirePhraseSimple(phrase: string, aujourdhui: DateLocale): Intention | null {
  const p = phrase.toLowerCase().trim();
  if (!p || MOTS_ACTION.test(sansAccents(p)) || /\d{1,2}\s*h\b|\d{1,2}:\d{2}/.test(p)) return null;
  const intention = MOTS_QUI_VIENT.test(p) ? "qui_vient" : MOTS_PLACES.test(p) ? "places" : null;
  if (!intention) return null;
  const date = dateDite(p, aujourdhui);
  // Une date donnée mais pas lue (« le 31 février ») : on passe la main à l'IA, jamais à aujourd'hui.
  if (!date && signaleUneDate(p)) return null;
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

/** Toutes les offres qui ont un créneau à cette heure-là, chacune une fois : le vigneron choisit parmi elles. */
export function offresDuCreneau(heure: string | null, creneaux: { offreId: string; offre: string; heure: string }[]): { offreId: string; offre: string }[] {
  if (!heure) return [];
  const vues = new Map<string, string>();
  for (const c of creneaux) if (c.heure === heure && !vues.has(c.offreId)) vues.set(c.offreId, c.offre);
  return [...vues].map(([offreId, offre]) => ({ offreId, offre }));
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
