import { codeAffiche } from "@/domaine/connexion/regles";
import type { EnvoiCode } from "./envoi";

/** Ce que l'écran du code doit savoir entre les deux étapes (cookie de dix minutes, illisible par la page). */
export type Attente = { email: string; demo?: string; retenu?: boolean };

export function lireAttente(brut: string | undefined): Attente | null {
  if (!brut) return null;
  try {
    const a = JSON.parse(brut) as Attente;
    return typeof a.email === "string" && a.email ? a : null;
  } catch {
    return null;
  }
}

/**
 * L'attente posée dans le cookie après une demande de code. Même forme pour une adresse connue et une inconnue :
 * seul le code d'une cave fictive (ou d'une adresse d'essai en mode essai) s'affiche à l'écran, jamais celui d'une vraie adresse.
 */
export function attenteDe(
  email: string,
  r: { code: string; acces: { demonstration: boolean }[] },
  envoi: EnvoiCode,
  env: Record<string, string | undefined> = process.env,
): Attente {
  if (codeAffiche(r.acces, email, env)) return { email, demo: r.code };
  return envoi === "retenu" ? { email, retenu: true } : { email };
}
