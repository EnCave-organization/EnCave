/**
 * Règles métier du catalogue d'offres (E1), sans base ni écran.
 * Chaque règle cite la référence produit (docs/produit/reference-encave.md, E1).
 */
import type { ModePaiement } from "@/domaine/paiement/choix";
import {
  LANGUE_DE_SAISIE,
  LANGUES,
  LIBELLES_LANGUE,
  MODES_AVEC_PRIX,
  type Confirmation,
  type EtatTexte,
  type Langue,
  type ModePrix,
  type TypeOffre,
} from "./choix";
import { modeDisponibiliteParDefaut, type ModeDisponibilite } from "@/domaine/calendrier/choix";

export type TexteOffre = {
  langue: Langue;
  titre: string;
  description: string;
  etat: EtatTexte;
  /**
   * Le lieu de rendez-vous dans cette langue (« Im Weinkeller, Chemin des Murets 3 »), relu avec le reste.
   * En français, et quand il est vide, c'est le lieu de l'offre qui vaut.
   */
  lieu?: string;
  /** Les noms des options dans cette langue, dans l'ordre des options de l'offre. Vide : les noms français. */
  options?: string[];
};

export type OptionOffre = {
  id?: string;
  nom: string;
  prixCentimes: number;
};

export type StatutOffre = "brouillon" | "publiee";

export type Offre = {
  id?: string;
  type: TypeOffre;
  statut: StatutOffre;
  archiveeLe: Date | null;
  modePrix: ModePrix;
  prixCentimes: number | null;
  /** `null` : pas de tarif enfant. `0` : enfant gratuit. */
  prixEnfantCentimes: number | null;
  /** `null` : durée variable. */
  dureeMinutes: number | null;
  personnesMin: number;
  personnesMax: number;
  languesParlees: Langue[];
  /** Les langues dans lesquelles la fiche est montrée au visiteur (choix explicite de la cave). */
  languesPubliees: Langue[];
  confirmation: Confirmation;
  delaiMinHeures: number;
  annulationGratuiteHeures: number;
  /** E8.1 — Sans paiement, sur place, acompte ou complet en ligne. */
  modePaiement: ModePaiement;
  /** E8.1 — La part payée en ligne pour un acompte. */
  acomptePourcent: number | null;
  lieu: string;
  infosPratiques: string;
  textes: TexteOffre[];
  options: OptionOffre[];
  /** E2 — Créneaux réguliers, dates précises ou sur demande. */
  modeDisponibilite: ModeDisponibilite;
};

/** Les réglages d'une cave qui servent de point de départ à une nouvelle offre (table `caves`). */
export type ReglagesNouvelleOffre = {
  adresse: string;
  langues: Langue[];
  offreTypeDefaut: TypeOffre;
  offreModePrixDefaut: ModePrix;
  offreDureeMinutesDefaut: number | null;
  offrePersonnesMinDefaut: number;
  offrePersonnesMaxDefaut: number;
  offreConfirmationDefaut: Confirmation;
  offreDelaiMinHeuresDefaut: number;
  offreAnnulationHeuresDefaut: number;
};

/** E1.1 et E1.9 — Une nouvelle offre part des réglages de la cave, jamais d'une constante. */
export function nouvelleOffre(cave: ReglagesNouvelleOffre): Offre {
  return {
    type: cave.offreTypeDefaut,
    statut: "brouillon",
    archiveeLe: null,
    modePrix: cave.offreModePrixDefaut,
    prixCentimes: null,
    prixEnfantCentimes: null,
    dureeMinutes: cave.offreDureeMinutesDefaut,
    personnesMin: cave.offrePersonnesMinDefaut,
    personnesMax: cave.offrePersonnesMaxDefaut,
    languesParlees: [...cave.langues],
    languesPubliees: [...cave.langues],
    confirmation: cave.offreConfirmationDefaut,
    delaiMinHeures: cave.offreDelaiMinHeuresDefaut,
    annulationGratuiteHeures: cave.offreAnnulationHeuresDefaut,
    // D-066 : sur place par défaut ; la cave choisit l'acompte ou le paiement complet offre par offre.
    modePaiement: "sur_place",
    acomptePourcent: null,
    lieu: cave.adresse,
    infosPratiques: "",
    textes: [],
    options: [],
    modeDisponibilite: modeDisponibiliteParDefaut(cave.offreTypeDefaut),
  };
}

export type EtatOffre = "brouillon" | "sans_creneau" | "reservable" | "archivee";

/**
 * Règle de gestion E1 : une offre n'est réservable que si elle est publiée
 * et qu'elle a au moins un créneau à venir. Les créneaux viennent d'E2 :
 * on reçoit leur nombre.
 */
export function etatOffre(offre: Pick<Offre, "statut" | "archiveeLe">, creneauxAVenir: number): EtatOffre {
  if (offre.archiveeLe) return "archivee";
  if (offre.statut === "brouillon") return "brouillon";
  return creneauxAVenir > 0 ? "reservable" : "sans_creneau";
}

/** Les trois groupes de la liste des offres : ce qui attend la cave d'abord (design system, principe 2). */
export type GroupeCatalogue = "a_regler" | "reservables" | "archivees";

export function groupeCatalogue(etat: EtatOffre): GroupeCatalogue {
  if (etat === "archivee") return "archivees";
  if (etat === "reservable") return "reservables";
  return "a_regler";
}

export function texteDans(offre: Pick<Offre, "textes">, langue: Langue): TexteOffre | undefined {
  return offre.textes.find((t) => t.langue === langue);
}

export function titreOffre(offre: Pick<Offre, "textes">): string {
  return texteDans(offre, LANGUE_DE_SAISIE)?.titre.trim() ?? "";
}

export type VerdictPublication =
  | { ok: true }
  | { ok: false; raisons: string[]; languesARelire: Langue[] };

/** Ce qu'un visiteur doit toujours trouver sur une offre en ligne, par champ de la fiche : sans prix, elle se réserverait gratuitement. */
export function manquesEnLigne(offre: Pick<Offre, "modePrix" | "prixCentimes" | "lieu">): { prix?: string; lieu?: string } {
  return {
    ...(MODES_AVEC_PRIX.includes(offre.modePrix) && !offre.prixCentimes && { prix: "Indique le prix, ou choisis « Gratuit »." }),
    ...(!offre.lieu.trim() && { lieu: "Indique le lieu de rendez-vous." }),
  };
}

/**
 * Peut-on publier ? Critère d'acceptation E1 : la fiche existe dans chaque langue
 * publiée, relue par la cave, ou la cave a retiré explicitement cette langue.
 */
export function verifierPublication(offre: Offre): VerdictPublication {
  const raisons: string[] = [];
  if (!titreOffre(offre)) raisons.push("Donne au moins un titre en français.");
  raisons.push(...Object.values(manquesEnLigne(offre)));
  if (!offre.languesPubliees.includes(LANGUE_DE_SAISIE)) {
    raisons.push("Le français est toujours publié.");
  }
  const aRelire = languesARelire(offre);
  if (aRelire.length) raisons.push("Une langue reste à relire.");
  return raisons.length ? { ok: false, raisons, languesARelire: aRelire } : { ok: true };
}

/**
 * Le bandeau de publication : une langue sans texte n'est pas « à relire », elle est vide (campagne 3 du 3.12.2026).
 */
export function bandeauLangues(offre: Pick<Offre, "textes">, langues: Langue[]): { titre: string; texte: string } {
  const nom = (ls: Langue[]) => ls.map((l) => LIBELLES_LANGUE[l].toLowerCase()).join(" et en ");
  const vides = langues.filter((l) => !texteDans(offre, l)?.titre.trim());
  const aRelire = langues.filter((l) => !vides.includes(l));
  const phrases = [
    vides.length ? `Pas de texte en ${nom(vides)}.` : "",
    aRelire.length ? `Le texte en ${nom(aRelire)} n'est pas encore relu.` : "",
  ].filter(Boolean);
  const plusieurs = langues.length > 1;
  const titre = aRelire.length
    ? plusieurs ? "Des langues restent à relire" : "Une langue reste à relire"
    : plusieurs ? "Des langues n'ont pas de texte" : "Une langue n'a pas de texte";
  return { titre, texte: `${phrases.join(" ")} Un visiteur ne lit jamais un texte que tu n'as pas validé.` };
}

/** « Publier sans cette langue » : la cave retire explicitement les langues non relues. */
export function retirerLangues(offre: Offre, langues: Langue[]): Offre {
  return {
    ...offre,
    languesPubliees: offre.languesPubliees.filter((l) => l === LANGUE_DE_SAISIE || !langues.includes(l)),
  };
}

/**
 * Une offre publiée gagne toute langue de la cave dont le texte est relu, avec un titre (E1.7, pilote).
 * Rien n'est jamais retiré, et un brouillon ne change pas : ses langues se choisissent en le publiant.
 */
export function languesAPublier(offre: Pick<Offre, "statut" | "languesPubliees" | "textes">, languesCave: readonly Langue[]): Langue[] {
  if (offre.statut !== "publiee") return offre.languesPubliees;
  const prete = (l: Langue) => {
    const t = texteDans(offre, l);
    return languesCave.includes(l) && t?.etat === "relu" && !!t.titre.trim();
  };
  // Les nouvelles à la fin : la première langue publiée sert de repli et ne doit pas changer.
  return [...offre.languesPubliees, ...LANGUES.filter((l) => !offre.languesPubliees.includes(l) && prete(l))];
}

/** Le message après « Enregistrer » : les langues que l'offre vient de gagner. Sans créneau, ou cave pas encore vérifiée (`verifiee`), elle n'est pas encore visible. */
export function messageLanguesAjoutees(langues: readonly Langue[], etat: EtatOffre, verifiee = true): string | null {
  if (!langues.length || (etat !== "reservable" && etat !== "sans_creneau")) return null;
  const noms = langues.map((l) => `en ${LIBELLES_LANGUE[l].toLowerCase()}`).join(" et ");
  if (!verifiee) return `Offre enregistrée. Elle sera visible aussi ${noms} ${etat === "reservable" ? "une fois ta cave validée" : "quand elle aura un créneau à venir et que ta cave sera validée"}.`;
  return etat === "reservable"
    ? `Offre enregistrée. Elle est maintenant visible aussi ${noms}.`
    : `Offre enregistrée. Elle sera visible aussi ${noms} dès qu'elle aura un créneau à venir.`;
}

/**
 * Quand le français change, les traductions relues ne correspondent plus :
 * elles repassent « à relire » (choix le plus sûr : un visiteur ne lit jamais
 * un texte que la cave n'a pas validé).
 */
export function appliquerTexteFrancais(textes: TexteOffre[], titre: string, description: string, lieuChange = false): TexteOffre[] {
  const avant = textes.find((t) => t.langue === LANGUE_DE_SAISIE);
  const change = !avant || avant.titre !== titre || avant.description !== description || lieuChange;
  const fr: TexteOffre = { langue: LANGUE_DE_SAISIE, titre, description, etat: "relu" };
  const autres = textes
    .filter((t) => t.langue !== LANGUE_DE_SAISIE)
    .map((t) => (change && avant && t.etat === "relu" ? { ...t, etat: "a_relire" as const } : t));
  return [fr, ...autres];
}

/** Libellé ajouté au titre d'une copie (E1.1). */
export const SUFFIXE_COPIE = " (copie)";

/** E1.1 — Dupliquer : un brouillon, mêmes réglages, textes et options, jamais publié ni archivé. */
export function copieDeOffre(offre: Offre): Offre {
  return {
    ...offre,
    id: undefined,
    statut: "brouillon",
    archiveeLe: null,
    languesParlees: [...offre.languesParlees],
    languesPubliees: [...offre.languesPubliees],
    textes: offre.textes.map((t) =>
      t.langue === LANGUE_DE_SAISIE ? { ...t, titre: t.titre + SUFFIXE_COPIE } : { ...t },
    ),
    options: offre.options.map((o) => ({ nom: o.nom, prixCentimes: o.prixCentimes })),
  };
}

export type TraductionSaisie = { langue: Langue; titre: string; description: string; etat: EtatTexte; lieu?: string; options?: string[] };

const memesNoms = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((x, i) => x === b[i]);
/** Les noms écrits de `b` viennent-ils tous de `a`, dans le même ordre ? Vrai après un simple ajout ou retrait d'option. */
const nomsRestes = (a: string[] = [], b: string[] = []) => {
  let i = 0;
  return b.filter((x) => x.trim()).every((x) => (i = a.indexOf(x, i) + 1) > 0);
};
/** Des noms d'options gardés seulement s'il y en a un d'écrit (une traduction sans options reste comme avant). */
const avecOptions = (noms: string[] | undefined) => {
  const n = (noms ?? []).map((x) => x.trim());
  return n.some(Boolean) ? { options: n } : {};
};

/**
 * E1.7 — Applique les traductions saisies dans la fiche.
 * - `avant` : les textes en base ; `apresFrancais` : les mêmes après `appliquerTexteFrancais`.
 * - Une traduction que la cave n'a pas touchée garde l'état calculé (elle peut être
 *   repassée « à relire » parce que le français a changé).
 * - Une traduction modifiée prend ce que la cave a saisi.
 * - Une option ajoutée ou retirée en français allonge ou raccourcit la liste sans que la cave ait rien traduit :
 *   la liste est mise à jour, l'état calculé est gardé.
 * - Une traduction vidée est retirée.
 */
export function appliquerTraductions(
  avant: TexteOffre[],
  apresFrancais: TexteOffre[],
  traductions: TraductionSaisie[],
): TexteOffre[] {
  let textes = [...apresFrancais];
  for (const t of traductions) {
    if (t.langue === LANGUE_DE_SAISIE) continue;
    const ancien = avant.find((x) => x.langue === t.langue);
    const intacte =
      ancien &&
      ancien.titre === t.titre &&
      ancien.description === t.description &&
      (ancien.lieu ?? "") === (t.lieu ?? "") &&
      nomsRestes(ancien.options, t.options) &&
      ancien.etat === t.etat;
    if (intacte && (t.options === undefined || memesNoms(ancien.options, t.options))) continue;
    const etat = (intacte && textes.find((x) => x.langue === t.langue)?.etat) || t.etat;
    textes = textes.filter((x) => x.langue !== t.langue);
    if (t.titre.trim() || t.description.trim() || (t.lieu ?? "").trim() || (t.options ?? []).some((x) => x.trim())) {
      textes.push({ langue: t.langue, titre: t.titre.trim(), description: t.description.trim(), etat, lieu: (t.lieu ?? "").trim(), ...avecOptions(t.options) });
    }
  }
  return textes;
}

/**
 * E4.1 — Le lieu de rendez-vous dit au visiteur dans sa langue : la traduction relue s'il y en a une,
 * sinon le lieu de l'offre, sinon l'adresse de la cave.
 */
export function lieuDans(offre: Pick<Offre, "lieu" | "textes">, langue: Langue, adresseCave: string): string {
  const t = langue === LANGUE_DE_SAISIE ? undefined : texteDans(offre, langue);
  if (t && t.etat === "relu" && t.lieu?.trim()) return t.lieu.trim();
  return offre.lieu.trim() || adresseCave;
}

/**
 * Retour des testeurs (D-091) — Les options dites au visiteur dans sa langue : le nom traduit et relu,
 * sinon le nom français (une option ajoutée après la traduction reste en français jusqu'à la relecture).
 */
export function nomsOptionsDans(offre: Pick<Offre, "options" | "textes">, langue: Langue): string[] {
  const t = langue === LANGUE_DE_SAISIE ? undefined : texteDans(offre, langue);
  const traduits = t?.etat === "relu" ? (t.options ?? []) : [];
  return offre.options.map((o, i) => traduits[i]?.trim() || o.nom);
}

/** Les options prises par une réservation, dites au visiteur dans sa langue. Une option retirée de l'offre depuis garde son nom français. */
export function optionsReserveesDans(offre: Pick<Offre, "options" | "textes">, prises: { nom: string; quantite: number }[], langue: Langue): { nom: string; quantite: number }[] {
  const noms = nomsOptionsDans(offre, langue);
  return prises.filter((p) => p.quantite > 0).map((p) => ({ nom: noms[offre.options.findIndex((o) => o.nom === p.nom)] ?? p.nom, quantite: p.quantite }));
}

/** Une adresse reprise telle quelle ne nécessite pas de mention de langue. */
export function lieuRedige(lieu: string, adresse: string): boolean {
  const nettoyer = (texte: string) => texte.trim().replace(/\s+/g, " ");
  const indication = nettoyer(lieu);
  return indication !== "" && indication !== nettoyer(adresse);
}

/** Une traduction identique au français peut avoir été relue (par exemple « Raclette »). */
export function textesEnFrancais(t: TexteOffre | undefined, langue: Langue, nombreOptions: number, lieu: string, adresse: string) {
  const relu = t?.langue === langue && t.etat === "relu" ? t : undefined;
  return {
    lieu: langue !== LANGUE_DE_SAISIE && !relu?.lieu?.trim() && lieuRedige(lieu, adresse),
    options: Array.from({ length: nombreOptions }, (_, i) => langue !== LANGUE_DE_SAISIE && !relu?.options?.[i]?.trim()),
  };
}

/** Les noms français des options ont changé : les traductions relues repassent « à relire », comme pour le lieu. */
export function optionsChangees(avant: Pick<OptionOffre, "nom">[], apres: Pick<OptionOffre, "nom">[]): boolean {
  return !memesNoms(avant.map((o) => o.nom), apres.map((o) => o.nom));
}

/**
 * Une option gardée telle quelle (même nom, même prix) garde son identifiant : le visiteur ou la cave qui l'a cochée
 * juste avant l'enregistrement la retrouve. Un autre prix ou un autre nom, c'est une autre option.
 */
export function garderIdentifiants(avant: OptionOffre[], apres: OptionOffre[]): OptionOffre[] {
  const libres = [...avant];
  return apres.map(({ nom, prixCentimes }) => {
    const i = libres.findIndex((o) => o.nom === nom && o.prixCentimes === prixCentimes);
    return i < 0 ? { nom, prixCentimes } : { id: libres.splice(i, 1)[0].id, nom, prixCentimes };
  });
}

/** Ce qu'un message dans cette langue ne pourra pas dire au visiteur, faute de traduction relue (campagne 2 du 3.12.2026). */
export type Manque = "titre" | "lieu";

export function manquesDans(offre: Pick<Offre, "lieu" | "textes">, langue: Langue): Manque[] {
  if (langue === LANGUE_DE_SAISIE) return [];
  const t = texteDans(offre, langue);
  const relu = t?.etat === "relu";
  const m: Manque[] = [];
  if (!relu || !t?.titre.trim()) m.push("titre");
  if (offre.lieu.trim() && (!relu || !t?.lieu?.trim())) m.push("lieu");
  return m;
}

/** La phrase qui avertit la cave à la saisie d'une réservation. */
export function texteManques(manques: Manque[], langue: Langue): string {
  const en = `en ${LIBELLES_LANGUE[langue].toLowerCase()}`;
  const titre = manques.includes("titre");
  const lieu = manques.includes("lieu");
  if (titre && lieu) return `Cette offre n'est pas relue ${en} : le message nommera seulement le type d'offre et donnera le lieu en français.`;
  if (titre) return `Cette offre n'a pas de titre relu ${en} : le message nommera seulement le type d'offre.`;
  return `Le lieu de rendez-vous n'est pas traduit ${en} : le message le donnera en français.`;
}

/** Les langues de la cave qui ne sont pas prêtes pour le visiteur (pour les étiquettes « DE ? »). */
export function languesARelire(offre: Pick<Offre, "textes" | "languesPubliees">): Langue[] {
  return offre.languesPubliees.filter((l) => {
    if (l === LANGUE_DE_SAISIE) return false;
    const t = texteDans(offre, l);
    return !t || t.etat !== "relu" || !t.titre.trim();
  });
}
