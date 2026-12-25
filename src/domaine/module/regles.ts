/**
 * E5 — Règles du module de réservation (site de la cave, page hébergée), sans base ni écran.
 * Plan : docs/produit/plans/e5-module.md. Toutes les limites viennent de la cave (table `caves`) ;
 * ce fichier ne garde que les règles écrites dans la référence (section E5, section 12).
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { instantDepuis } from "@/domaine/calendrier/heure";
import type { Creneau } from "@/domaine/calendrier/regles";
import { LANGUES, type Confirmation, type Langue, type ModePrix } from "@/domaine/offres/choix";
import type { EtatDevis, StatutReservation } from "@/domaine/reservations/choix";

/** Ce que le visiteur obtient selon l'offre (E1.9, E3.8) : une réservation confirmée ou une demande. */
export type IssueEnLigne = { statut: StatutReservation; devis: EtatDevis | null; type: "confirmee" | "demande" | "devis" | "paiement" };

export function issueEnLigne(o: { confirmation: Confirmation; modePrix: ModePrix; modeDisponibilite: string }): IssueEnLigne {
  if (o.modePrix === "sur_devis") return { statut: "demandee", devis: "a_chiffrer", type: "devis" };
  if (o.confirmation === "par_la_cave" || o.modeDisponibilite === "sur_demande") return { statut: "demandee", devis: null, type: "demande" };
  return { statut: "confirmee", devis: null, type: "confirmee" };
}

/** Le délai de réponse à annoncer pour une demande ; `null` si la visite commence avant sa fin : la cave répond alors avant la visite. */
export function delaiReponse(date: string, heure: string, delaiHeures: number, maintenant: Date): number | null {
  const debut = instantDepuis(date, heure);
  return debut && debut.getTime() - maintenant.getTime() < delaiHeures * 3_600_000 ? null : delaiHeures;
}

/** Pourquoi un visiteur ne peut pas réserver ce créneau. Le visiteur ne force jamais (contrairement à la cave, E3). */
export type RefusEnLigne = "indisponible" | "places" | "personnes";

/**
 * Règle E5 : le module ne propose que les créneaux réellement disponibles, et revérifie au moment de valider.
 * Le délai minimum de l'offre et l'horizon de la cave s'appliquent au visiteur (E1.9, E2).
 */
export function refusCreneau(
  c: Pick<Creneau, "etat" | "restantes" | "horsGrille" | "date"> | undefined,
  personnes: number,
  o: { personnesMin: number; personnesMax: number },
  dernierJour: string,
): RefusEnLigne | null {
  if (!Number.isInteger(personnes) || personnes < Math.max(1, o.personnesMin) || personnes > o.personnesMax) return "personnes";
  if (!c || c.horsGrille || c.date > dernierJour) return "indisponible";
  if (c.etat === "complet") return "places";
  if (c.etat !== "ouvert") return "indisponible";
  if (personnes > c.restantes) return "places";
  return null;
}

/** Un créneau que le visiteur voit (et peut toucher s'il reste de la place). */
export function creneauVisible(c: Pick<Creneau, "etat" | "horsGrille">): boolean {
  return !c.horsGrille && (c.etat === "ouvert" || c.etat === "complet");
}

/* ---------- Langue (E5.4) ---------- */

const estLangue = (v: string | null | undefined): v is Langue => !!v && (LANGUES as readonly string[]).includes(v);

/**
 * La langue du module : celle demandée par le site (`?lang=`, posée par le code à coller depuis la langue de la page),
 * sinon celle du navigateur, et seulement si la cave la propose. Sinon la première langue de la cave.
 */
export function langueDuModule(demandee: string | null | undefined, acceptLanguage: string | null | undefined, languesCave: readonly Langue[]): Langue {
  const proposees = languesCave.length ? languesCave : (["fr"] as Langue[]);
  const court = (v: string) => v.trim().slice(0, 2).toLowerCase();
  if (demandee && estLangue(court(demandee)) && proposees.includes(court(demandee) as Langue)) return court(demandee) as Langue;
  const navigateur = (acceptLanguage ?? "")
    .split(",")
    .map((p) => {
      const [tag, q] = p.split(";q=");
      return { l: court(tag ?? ""), q: q === undefined ? 1 : Number(q) || 0 };
    })
    .filter((x) => estLangue(x.l) && proposees.includes(x.l as Langue))
    .sort((a, b) => b.q - a.q);
  return (navigateur[0]?.l as Langue | undefined) ?? proposees[0];
}

/* ---------- Couleur (E5.5) ---------- */

export const FORMAT_COULEUR = /^#[0-9a-f]{6}$/i;

export function couleurValide(v: string): boolean {
  return FORMAT_COULEUR.test(v.trim());
}

/** Luminance relative (WCAG 2.1). */
function luminance(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** Le texte posé sur la couleur de la cave : clair ou foncé, celui qui contraste le plus (WCAG). */
export function texteSurCouleur(hex: string, clair: string, fonce: string): string {
  const l = luminance(hex);
  const contrasteClair = (luminance(clair) + 0.05) / (l + 0.05);
  const contrasteFonce = (l + 0.05) / (luminance(fonce) + 0.05);
  return contrasteClair >= contrasteFonce ? clair : fonce;
}

/* ---------- Protection contre les robots et les abus (E5.8) ---------- */

/** Les réglages de la cave (table `caves`), valeurs de départ posées par la migration 0008. */
export type ReglagesProtection = {
  delaiMinSecondes: number;
  delaiMaxMinutes: number;
  maxParVisiteur: number;
  maxParAdresse: number;
  fenetreMinutes: number;
};

/**
 * Le jeton du formulaire : l'heure où la page des coordonnées a été affichée, signée par le serveur.
 * Un robot qui envoie le formulaire sans l'afficher, ou trop vite, est refusé.
 */
export function signerFormulaire(affiche: Date, cle: string): string {
  const t = String(affiche.getTime());
  return `${t}.${createHmac("sha256", cle).update(t).digest("hex")}`;
}

export type VerdictFormulaire = "ok" | "faux" | "trop_vite" | "expire";

export function verifierFormulaire(jeton: string, maintenant: Date, cle: string, r: Pick<ReglagesProtection, "delaiMinSecondes" | "delaiMaxMinutes">): VerdictFormulaire {
  const [t, signature] = jeton.split(".");
  if (!t || !signature || !/^\d+$/.test(t)) return "faux";
  const attendue = createHmac("sha256", cle).update(t).digest("hex");
  if (signature.length !== attendue.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(attendue))) return "faux";
  const ecart = maintenant.getTime() - Number(t);
  if (ecart < r.delaiMinSecondes * 1000) return "trop_vite";
  if (ecart > r.delaiMaxMinutes * 60_000) return "expire";
  return "ok";
}

/**
 * Un humain pressé (remplissage automatique du téléphone) envoie parfois avant le délai minimum.
 * Plutôt que de le refuser, on attend le reste du délai : un jeton bien signé coûte ce temps à un robot,
 * et le visiteur ne perd rien (campagnes E5 du 3.12.2026). 0 si rien à attendre ou si le jeton est faux.
 */
export function attenteAvantVerification(jeton: string, maintenant: Date, cle: string, r: Pick<ReglagesProtection, "delaiMinSecondes" | "delaiMaxMinutes">): number {
  if (verifierFormulaire(jeton, maintenant, cle, r) !== "trop_vite") return 0;
  // Un minuteur peut se réveiller juste avant l'échéance. La vérification reste stricte.
  const margeMs = 20;
  return Number(jeton.split(".")[0]) + r.delaiMinSecondes * 1000 - maintenant.getTime() + margeMs;
}

/** L'empreinte d'une adresse IP ou e-mail, propre à la cave : on compte sans garder l'adresse en clair (nLPD). */
export function empreinte(caveId: string, valeur: string, cle: string): string {
  return createHmac("sha256", cle).update(`${caveId}:${valeur.trim().toLowerCase()}`).digest("hex");
}

/** Les deux encres du design system (`--surface` et `--ink`, tokens.css) entre lesquelles on choisit sur la couleur de la cave. */
export const ENCRES = { claire: "#ffffff", foncee: "#1c1917" } as const;

/**
 * La clé qui signe le formulaire et les empreintes (E5.8). `ENCAVE_SECRET_FORMULAIRE` si elle est posée ;
 * sinon dérivée de l'adresse de la base, déjà secrète : rien à régler dans Vercel pour que la protection marche.
 */
export function cleFormulaire(env: Record<string, string | undefined> = process.env): string {
  const propre = env.ENCAVE_SECRET_FORMULAIRE?.trim();
  if (propre) return propre;
  return createHash("sha256").update(`encave-formulaire:${env.DATABASE_URL ?? ""}`).digest("hex");
}

/** L'adresse IP du visiteur, telle que Vercel la transmet (première de la liste). */
export function adresseIp(enTetes: { get(nom: string): string | null }): string {
  return (enTetes.get("x-forwarded-for") ?? "").split(",")[0].trim() || enTetes.get("x-real-ip") || "";
}

/** Le POST du module intégré peut arriver sans origine. Seul le formulaire reçoit cette preuve. */
export function preuvePaiement(slug: string, jeton: string): string {
  return createHmac("sha256", cleFormulaire()).update(JSON.stringify(["paiement", slug, jeton])).digest("hex");
}
