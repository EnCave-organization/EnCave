/**
 * Les règles pures de la connexion : codes, sessions, rôles. Rien n'y touche la base ni le réseau.
 */
import { createHash, randomBytes, randomInt } from "node:crypto";
import { ACCES, CODE_CHIFFRES, ROLES, type Partie, type Role } from "./choix";

export * from "./choix";

/** Une adresse e-mail comparée sans majuscules ni espaces autour. */
export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Une adresse plausible : quelque chose@domaine.ext, sans espace. */
export function emailValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliserEmail(email)) && email.length <= 254;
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

export function peutAcceder(role: Role, partie: Partie): boolean {
  return (ACCES[partie] as readonly Role[]).includes(role);
}

/**
 * Après connexion, on ne suit qu'une adresse de l'application (« /cave/… »), jamais un autre site.
 */
export function suiteSure(suite: string | null | undefined): string | null {
  if (!suite) return null;
  return /^\/cave\/[a-z0-9-]+(\/[A-Za-z0-9\-_/]*)?(\?[^\s]*)?$/.test(suite) && !suite.startsWith("//") ? suite : null;
}

/** Dit quand une page demandée n'est pas permise au rôle (campagnes connexion : le renvoi muet perdait la personne). */
export const MESSAGE_REFUS_ROLE = "Cette page n'est pas ouverte à ton rôle. Le propriétaire peut le changer dans Réglages, Équipe.";

/** La première page d'un rôle : l'accueil commence par l'agenda, les autres par les réservations. */
export function pageDeDepart(slug: string, role: Role): string {
  return role === "accueil" ? `/cave/${slug}/agenda` : `/cave/${slug}/reservations`;
}

/** Il reste au moins un propriétaire : sans lui, personne ne règle plus la cave. */
export function resteUnProprietaire(roles: Role[]): boolean {
  return roles.includes("proprietaire");
}
