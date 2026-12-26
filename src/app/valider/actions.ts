"use server";
/**
 * EnCave valide une cave en attente (D-125), ou revient dessus. Chaque action revérifie l'adresse connectée :
 * cacher un bouton ne protège rien. Refuser reste une commande (`pnpm cave:valider`), car ça ne se rattrape pas.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { emailConnecte } from "@/app/acces";
import { base } from "@/db/client";
import { fermerSession } from "@/db/connexion";
import { deciderInscription } from "@/db/validation";
import { COOKIE_SESSION, PAGE_VALIDER } from "@/domaine/connexion/regles";
import { peutValiderCaves } from "@/lib/alertes";

const versConnexion = `/connexion?suite=${encodeURIComponent(PAGE_VALIDER)}`;

async function decider(slug: string, decision: "validee" | "en_attente") {
  const email = await emailConnecte();
  if (!email) redirect(versConnexion);
  if (!peutValiderCaves(email)) throw new Error("Cette action est réservée à EnCave.");
  // Déjà traitée (double appui, deux onglets) : rien ne change, et la page dit l'état lu en base.
  await deciderInscription(slug, decision, base(), new Date(), email);
  redirect(`${PAGE_VALIDER}?${new URLSearchParams({ fait: decision, plus: slug })}`);
}

export async function validerCave(slug: string) {
  await decider(slug, "validee");
}

export async function annulerValidation(slug: string) {
  await decider(slug, "en_attente");
}

/** Connecté avec une autre adresse, par exemple celle d'une cave : on ferme cette session et on revient ici. */
export async function changerAdresse() {
  const pot = await cookies();
  const jeton = pot.get(COOKIE_SESSION)?.value;
  if (jeton) await fermerSession(jeton);
  pot.delete(COOKIE_SESSION);
  redirect(versConnexion);
}
