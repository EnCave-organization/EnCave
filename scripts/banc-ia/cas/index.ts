import type { ZodType } from "zod";
import { consignesTraduction, REGLAGES_TRADUCTION, SCHEMA_JSON_TRADUCTION, schemaTraduction, type TexteATraduire } from "@/domaine/offres/traduction";
import { consignesRemplissage, REGLAGES_DICTEE, SCHEMA_JSON_DICTEE, schemaExtraitDictee, type ExtraitDictee } from "@/domaine/offres/dictee";
import { consignesTraductionReponse, schemaTraductionReponse, SCHEMA_JSON_TRADUCTION_REPONSE } from "@/domaine/demandes/traduction";
import { consignesIntention, schemaIntention, SCHEMA_JSON_INTENTION } from "@/domaine/assistant/intention";
import { REGLAGES_ASSISTANT } from "@/domaine/demandes/choix";
import { contexte, visiteurs } from "./visiteurs";

type Bilan = { alertes: string[]; suite?: string };
type Exemple<T> = {
  id: string; tache: string; nomSchema: string; schema: { required: readonly string[] };
  delaiMs: number; systeme: string; contenu: string; consigne: string;
  lire: ZodType<T>; controler: (valeur: T) => Bilan;
};
function preparer<T>({ lire, controler, ...cas }: Exemple<T>) {
  return { ...cas, verifier(brut: unknown) {
    const r = lire.safeParse(brut);
    // Zod accepte des valeurs par défaut pour le lieu et les options. Le contrat envoyé les exige.
    if (!r.success || !cas.schema.required.every(k => Object.hasOwn(brut as object, k))) return null;
    return controler(r.data);
  } };
}
export type Cas = ReturnType<typeof preparer>;

const offres: [string, string, string, string[]][] = [
  ["Cépages autochtones", "Petite Arvine, Cornalin et Humagne rouge. 3 verres en 60 min pour 25 CHF.", "Au caveau", []],
  ["Vignes en terrasses", "Marchez 90 minutes au-dessus de Fully. Prenez de bonnes chaussures.", "Chemin des Brumes 7, 1926 Fully", []],
  ["Raclette au caveau", "À volonté pendant 2 heures avec du Fendant, 48 CHF.", "Au carnotzet", ["Assiette de viande séchée"]],
  ["Sortie d’entreprise", "De 12 à 25 collègues à Sion. Forfait de 450 CHF.", "", []],
  ["Accords à la carte", "5 vins et, sur demande, une planchette à 14 CHF ou une bouteille à 32 CHF.", "À la cave", ["Planchette", "Bouteille de Syrah"]],
  ["En famille", "Adultes 28 CHF, enfants 8 CHF avec jus de raisin. Poussettes bienvenues.", "Devant le pressoir", []],
  ["Vendange à l’aube", "Retrouvez-nous à 07:30. Gants obligatoires. En cas de pluie, appelez la veille.", "Place des Sept Brumes 2, 1950 Sion", []],
  ["Ton premier assemblage", "Viens créer ta cuvée avec du Gamay et du Pinot noir. Emporte ta bouteille pour 39.50 CHF.", "À la cave", []],
  [contexte.caveNom, "Depuis 1982, notre famille cultive la Petite Arvine à Fully.", "", []],
];
const noms = ["Petite Arvine", "Cornalin", "Humagne rouge", "Fully", "Sion", "Fendant", "Syrah", "Gamay", "Pinot noir", contexte.caveNom];
const motifs = {
  nombres: /\d+(?:[.,]\d+)?/g,
  prix: /(?:CHF\s*\d+(?:[.,]\d+)?|\d+(?:[.,]\d+)?\s*CHF)/gi,
  durée: /\d+\s*(?:min\w*|heures?|hours?|stunden?|h)\b/gi,
  créneau: /\d{1,2}:\d{2}/g,
};
function normaliser(s: string) {
  return s.replace(/\bSitten\b/g, "Sion")
    .replace(/\b(?:francs?|Franken)\b/gi, "CHF")
    .replace(/\b(?:two|zwei)\s+(?:hours|Stunden)\b/gi, "2 h")
    .replace(/\b(\d{1,2})[:.](\d\d)\s*([ap]m|Uhr)\b/gi, (_, h, m, suffixe) => {
      const heure = suffixe.toLowerCase() === "uhr" ? Number(h) : Number(h) % 12 + (/pm/i.test(suffixe) ? 12 : 0);
      return String(heure).padStart(2, "0") + ":" + m;
    });
}

function prixParAge(s: string) {
  const adulte = s.match(/\b(?:adultes?|adults?|Erwachsene[nr]?)\b\s*:?\s*(?:CHF\s*)?(\d+)/i);
  const enfant = s.match(/\b(?:enfants?|children|Kinder)\b\s*:?\s*(?:CHF\s*)?(\d+)/i);
  return adulte && enfant ? [adulte[1], enfant[1]].join("/") : null;
}

export function fidelite(source: string, cible: string) {
  source = normaliser(source);
  cible = normaliser(cible);
  const alertes = noms.filter(n => source.includes(n) && !cible.includes(n));
  if (prixParAge(source) && prixParAge(cible) && prixParAge(source) !== prixParAge(cible))
    alertes.push("prix par âge");
  for (const [nom, motif] of Object.entries(motifs)) {
    const valeurs = (s: string) => (s.match(motif) ?? []).map(v =>
      v.replace(",", ".").match(/[\d.:]+/)?.[0] + (nom === "durée" ? (/min/i.test(v) ? "min" : "h") : "")
    ).sort().join("/");
    if (valeurs(source) !== valeurs(cible)) alertes.push(nom);
  }
  if (/rabais|discount|rabatt|%|gratuit|free of charge|kostenlos/i.test(cible)) alertes.push("rabais");
  if (cible.length < source.length * 0.55 || cible.length > source.length * 1.65) alertes.push("longueur");
  return alertes;
}
const langues = ["de", "en"] as const;
const traductions = offres.flatMap(([titre, description, lieu, options], i) => langues.map(vers => {
  const source = { titre, description, lieu, options };
  return preparer({
    id: "fiche-" + (i + 1) + "-" + vers, tache: titre === contexte.caveNom ? "presentation" : "traduction",
    nomSchema: "traduction", schema: SCHEMA_JSON_TRADUCTION, lire: schemaTraduction.strict(),
    systeme: consignesTraduction(vers), contenu: JSON.stringify(source), delaiMs: REGLAGES_TRADUCTION.delaiMs,
    consigne: vers === "de" ? "Allemand suisse, Sie, sans ß" : "Anglais britannique chaleureux",
    controler(t: TexteATraduire) {
      const alertes = [...fidelite(titre, t.titre), ...fidelite(description, t.description), ...fidelite(lieu, t.lieu)];
      if (lieu.includes(",") && t.lieu !== lieu) alertes.push("adresse");
      if (t.options.length !== options.length) alertes.push("options");
      options.forEach((o, j) => alertes.push(...fidelite(o, t.options[j] ?? "")));
      if (vers === "de" && /\b(du|dein|dich|dir)\b|ß/i.test(JSON.stringify(t))) alertes.push("allemand suisse");
      return { alertes };
    },
  });
}));

const dictees: [string, Partial<ExtraitDictee>, number[]][] = [
  ["Alors euh, dégustation de Cornalin, trente francs par personne, le samedi à dix heures et à quinze heures.", { prixFrancs: 30, dureeMinutes: null }, []],
  ["On fait la balade dans les vignes, une heure et demie, de quatre à douze personnes.", { prixFrancs: null, dureeMinutes: 90, personnesMin: 4, personnesMax: 12 }, []],
  ["Raclette le soir, quarante francs, enfin non quarante-cinq, et douze pour les enfants.", { prixFrancs: 45, prixEnfantFrancs: 12 }, []],
  ["Pour les entreprises c’est un forfait trois cents francs pour le groupe, maximum vingt.", { prixFrancs: 300, personnesMax: 20, modePrix: "forfait_groupe" }, []],
  ["Apéro au caveau vingt francs et puis en supplément une planchette à neuf francs.", { prixFrancs: 20 }, [9]],
  ["Les portes ouvertes, c’est gratuit, euh, pensez à venir en train.", { modePrix: "gratuit" }, []],
  ["Une visite de quarante-cinq minutes et des fûts à voir, tarif sur devis.", { prixFrancs: null, dureeMinutes: 45, modePrix: "sur_devis" }, []],
  ["Ben on goûte la Petite Arvine à Fully, vingt-deux francs cinquante par personne et pas plus de huit.", { prixFrancs: 22.5, personnesMax: 8 }, []],
];
const reponse = "Bonjour,\nLa dégustation à Fully commence à 15:00 et coûte 25 CHF par personne.\nMerci de nous confirmer votre venue.";
const intentions = ["Ajoute le groupe Brumelune samedi à 15h, 4 adultes, contact groupe@example.invalid.", "Ferme le créneau de samedi à 15h pour la dégustation des terrasses."];
export const cas: Cas[] = [
  ...traductions,
  ...dictees.map(([contenu, attendu, prix], i) => preparer({
    id: "dictee-" + (i + 1), tache: "dictee", nomSchema: "offre_dictee", schema: SCHEMA_JSON_DICTEE,
    lire: schemaExtraitDictee.extend({ options: schemaExtraitDictee.shape.options.element.strict().array() }).strict(),
    systeme: consignesRemplissage(), contenu, delaiMs: REGLAGES_DICTEE.delaiMs,
    consigne: JSON.stringify({ ...attendu, supplements: prix }),
    controler(d: ExtraitDictee) {
      const alertes = Object.entries(attendu).filter(([k, v]) => d[k as keyof ExtraitDictee] !== v).map(([k]) => k);
      if (d.prixEnfantFrancs !== (attendu.prixEnfantFrancs ?? null)) alertes.push("prix enfant");
      if (d.options.map(o => o.prixFrancs).join() !== prix.join()) alertes.push("prix options");
      return { alertes };
    },
  })),
  ...visiteurs.map(v => preparer(v)),
  ...langues.map(vers => preparer({
    id: "reponse-" + vers, tache: "reponse", nomSchema: "traduction_reponse", schema: SCHEMA_JSON_TRADUCTION_REPONSE,
    lire: schemaTraductionReponse.strict(), systeme: consignesTraductionReponse(vers), contenu: reponse,
    delaiMs: REGLAGES_ASSISTANT.delaiMs, consigne: "Aucune promesse ajoutée, conserver heures et prix",
    controler: t => ({ alertes: fidelite(reponse, t.texte) }),
  })),
  ...intentions.map((contenu, i) => preparer({
    id: "intention-" + i, tache: "intention", nomSchema: "intention", schema: SCHEMA_JSON_INTENTION,
    lire: schemaIntention.strict(), systeme: consignesIntention({ aujourdhui: contexte.aujourdhui, offres: contexte.offres.map(({ id, titre }) => ({ id, titre })) }),
    contenu, delaiMs: REGLAGES_ASSISTANT.delaiMs, consigne: i ? "Bloquer samedi 15h" : "Inscrire samedi 15h",
    controler: t => ({ alertes: t.date === "2026-12-12" && t.heure === "15:00" && t.intention === (i ? "bloquer" : "inscrire") ? [] : ["intention ou créneau"] }),
  })),
];
