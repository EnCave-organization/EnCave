/**
 * Qui est connecté, et à quoi il a droit (D-075). Un seul point d'entrée pour le back-office :
 * chaque page et chaque action d'une cave passent par `exigerAcces`.
 */
import { cache } from "react";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { definirAuteur } from "@/db/client";
import type { Cave } from "@/db/offres";
import { identiteDeSession, sessionDuJeton, type Acces, type Session } from "@/db/connexion";
import { SESSION_FINIE } from "@/domaine/connexion/choix";
import { COOKIE_SESSION, pageDeDepart, peutAcceder, type Partie } from "@/domaine/connexion/regles";

/** La session de cette requête : lue une fois par affichage (`cache`), et une fois par action (mémoire par requête). */
const memoire = new WeakMap<object, Promise<Session | null>>();

async function lireSession(): Promise<Session | null> {
  // Cache Components : la session est lue à chaque demande. Sans `connection()`, la lecture de l'heure qui suit
  // (`new Date()` dans `sessionDuJeton`) était signalée pendant le pré-rendu des liens (page « Aujourd'hui », « /connexion »).
  await connection();
  const pot = await cookies();
  const deja = memoire.get(pot);
  if (deja) return deja;
  const jeton = pot.get(COOKIE_SESSION)?.value;
  const p = jeton ? sessionDuJeton(jeton) : Promise.resolve(null);
  memoire.set(pot, p);
  return p;
}

export const sessionCourante = cache(lireSession);

/**
 * D-099 — L'adresse e-mail confirmée par un code, avec ou sans cave : pour « Ouvrir ma cave ».
 * Ne donne accès à aucune cave (`sessionCourante` reste la seule porte du back-office).
 */
export const identiteConnectee = cache(async () => {
  await connection();
  const jeton = (await cookies()).get(COOKIE_SESSION)?.value;
  return jeton ? identiteDeSession(jeton) : null;
});

export const emailConnecte = async () => (await identiteConnectee())?.email ?? null;

// Le journal note la personne connectée (traçabilité, section 9).
definirAuteur(async (caveId) => {
  const s = await lireSession();
  if (!s) return null;
  const a = s.acces.find((x) => x.caveId === caveId);
  return a ? `${a.nom} <${s.email}>` : s.email;
});

export type CaveConnectee = Cave & { acces: Acces };

/**
 * La cave de l'adresse, pour une personne connectée qui en fait partie, avec le droit demandé.
 * Pas connecté : page de connexion, puis retour ici. Pas de cette cave : « Page introuvable ».
 * Pas le droit (rôle) : page de départ de son rôle.
 */
export async function exigerAcces(slug: string, partie: Partie): Promise<CaveConnectee> {
  const session = await sessionCourante();
  if (!session) redirect(`/connexion?suite=${encodeURIComponent(`/cave/${slug}`)}`);
  const acces = session.acces.find((a) => a.slug === slug);
  if (!acces) notFound();
  if (!peutAcceder(acces.role, partie)) redirect(`${pageDeDepart(slug)}?refus=role`);
  return { ...acces.cave, acces };
}

/**
 * Une session expirée renvoie à la connexion, puis à `suite`. Un refus de droits interrompt l'action.
 * `suite` à `null` : le formulaire garde sa saisie (`lireCoupure`). Partir à la connexion l'effacerait, l'écran propose donc de se reconnecter à côté.
 */
export async function exigerAccesAction(slug: string, partie: Partie, suite: string | null = `/cave/${slug}`): Promise<CaveConnectee> {
  const session = await sessionCourante();
  if (!session && suite === null) throw Object.assign(new Error("Session finie pendant une saisie : l'écran propose de se reconnecter."), { digest: SESSION_FINIE });
  if (!session) redirect(`/connexion?suite=${encodeURIComponent(suite!)}`);
  const acces = session.acces.find((a) => a.slug === slug);
  if (!acces) throw new Error("Connexion nécessaire : reconnecte-toi.");
  if (!peutAcceder(acces.role, partie)) throw new Error("Ton rôle ne permet pas cette action.");
  return { ...acces.cave, acces };
}
