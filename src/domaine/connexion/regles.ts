/**
 * Les règles pures de la connexion : codes, sessions, rôles. Rien n'y touche la base ni le réseau.
 */
import { createHash, randomBytes, randomInt } from "node:crypto";
import { CODE_CHIFFRES, DOMAINE_DE_TEST, ROLES, type Role } from "./choix";
import { normaliserEmail } from "./email";
import { environnement } from "@/lib/environnement";

export * from "./choix";
export * from "./email";

/** Une adresse d'essai : le domaine réservé « .example », qui n'a jamais de boîte (RFC 2606). */
export function adresseDeTest(email: string): boolean {
  return normaliserEmail(email).endsWith(`.${DOMAINE_DE_TEST}`);
}

/** Une adresse d'essai est acceptée comme une vraie seulement tant que `ENCAVE_DEMO` est à « oui », et jamais en production. */
export function essaiPermis(email: string, env: Record<string, string | undefined>): boolean {
  return environnement(env) !== "production" && env.ENCAVE_DEMO === "oui" && adresseDeTest(email);
}

/**
 * Le code s'affiche à l'écran (aucun e-mail ne part) pour une adresse d’essai liée uniquement à des démos, ou pour une adresse
 * d'essai inconnue quand `ENCAVE_DEMO` est à « oui ». Jamais pour une vraie adresse : la liste vide
 * ne compte pas pour « toutes les caves sont fictives » (piège de `every`).
 * En production, jamais : la démo privée reçoit son code par e-mail, comme une vraie cave.
 */
export function codeAffiche(acces: { demonstration: boolean }[], email: string, env: Record<string, string | undefined>): boolean {
  if (environnement(env) === "production") return false;
  if (acces.length) return adresseDeTest(email) && acces.every((a) => a.demonstration);
  return essaiPermis(email, env);
}

/** Un code de six chiffres tiré au hasard (générateur cryptographique). */
export function genererCode(): string {
  return String(randomInt(0, 10 ** CODE_CHIFFRES)).padStart(CODE_CHIFFRES, "0");
}

/** Ce qu'on garde en base d'un code ou d'un jeton : jamais la valeur, son empreinte. */
export function empreinte(valeur: string): string {
  return createHash("sha256").update(valeur).digest("hex");
}

/** L'empreinte d'un code tient à son adresse : un code ne vaut que pour elle. */
export function empreinteCode(email: string, code: string): string {
  return empreinte(`${normaliserEmail(email)}:${code}`);
}

/** Le jeton de session, posé dans un cookie : 32 octets au hasard. */
export function genererJeton(): string {
  return randomBytes(32).toString("base64url");
}

/** Ce que la personne a tapé : seulement les chiffres (« 123 456 » vaut « 123456 »). */
export function nettoyerCode(saisi: string): string {
  return saisi.replace(/\D/g, "");
}

export function estRole(r: string): r is Role {
  return (ROLES as readonly string[]).includes(r);
}

/** La page où EnCave valide les caves en attente (D-125). Son contrôle d'accès est dans la page et ses actions. */
export const PAGE_VALIDER = "/valider";

/**
 * Après connexion, on ne suit qu'une adresse de l'application (« /cave/… » ou « /valider »), jamais un autre site.
 */
export function suiteSure(suite: string | null | undefined): string | null {
  if (!suite) return null;
  if (suite === PAGE_VALIDER) return suite;
  return /^\/cave\/[a-z0-9-]+(\/[A-Za-z0-9\-_/]*)?(\?[^\s]*)?$/.test(suite) && !suite.startsWith("//") ? suite : null;
}

/** Dit quand une page demandée n'est pas permise au rôle (campagnes connexion : le renvoi muet perdait la personne). */
export const MESSAGE_REFUS_ROLE = "Cette page n'est pas ouverte à ton rôle. Le propriétaire peut le changer dans Réglages, Équipe.";

/** La première page : « Aujourd'hui » pour tous les rôles (E7, maquette : la page du jour ouvre l'application). */
export function pageDeDepart(slug: string): string {
  return `/cave/${slug}/aujourdhui`;
}

/** Il reste au moins un propriétaire : sans lui, personne ne règle plus la cave. */
export function resteUnProprietaire(roles: Role[]): boolean {
  return roles.includes("proprietaire");
}

/** Les refus de Réglages, Équipe. Seule la clé passe dans l'adresse, jamais le texte (audit n° 12). */
export const MESSAGES_EQUIPE = {
  demonstration: "Dans la démo, utilise une adresse d’essai en .example, par exemple lea@cave.example.",
  sans_boite: "Une adresse en .example ne reçoit aucun e-mail : la personne n'aurait jamais son code. Écris sa vraie adresse.",
  nom: "Écris le nom de la personne.",
  email: "Cette adresse e-mail n'est pas valable.",
  role: "Choisis un rôle.",
  doublon: "Cette adresse fait déjà partie de l'équipe.",
  proprietaire: "Il faut garder au moins un propriétaire.",
  absent: "Cette personne ne fait plus partie de l'équipe.",
} as const;
export type CleEquipe = keyof typeof MESSAGES_EQUIPE;
