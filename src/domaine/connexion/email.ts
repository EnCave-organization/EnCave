/** L'adresse e-mail, sans rien du serveur : le navigateur s'en sert aussi. */

/** Une adresse e-mail comparée sans majuscules ni espaces autour. */
export function normaliserEmail(email: string): string {
  return email.trim().toLowerCase();
}

/** Une adresse plausible : quelque chose@domaine.ext, sans espace. */
export function emailValide(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliserEmail(email)) && email.length <= 254;
}
