"use server";
/**
 * EnCave valide une cave en attente (D-125), ou revient dessus. Chaque action revérifie l'adresse connectée :
 * cacher un bouton ne protège rien. Refuser reste une commande (`pnpm cave:valider`), car ça ne se rattrape pas.
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { emailConnecte } from "@/app/acces";
import { envoyerBientot } from "@/app/envois";
import { base } from "@/db/client";
import { fermerSession } from "@/db/connexion";
import { deciderInscription, inscritDe } from "@/db/validation";
import { COOKIE_SESSION, PAGE_VALIDER } from "@/domaine/connexion/regles";
import { peutValiderCaves } from "@/lib/alertes";
import { prevenirCaveValidee } from "./courriel";

const versConnexion = `/connexion?suite=${encodeURIComponent(PAGE_VALIDER)}`;

async function decider(slug: string, decision: "validee" | "en_attente") {
  const email = await emailConnecte();
  if (!email) redirect(versConnexion);
  if (!peutValiderCaves(email)) throw new Error("Cette action est réservée à EnCave.");
  // Déjà traitée (double appui, deux onglets) : rien ne change, et la page dit l'état lu en base.
  const change = await deciderInscription(slug, decision, base(), new Date(), email);
  const inscrit = change && decision === "validee" ? await inscritDe(slug) : null;
  let prevenue = true;
  if (inscrit) {
    // Ses messages retenus partent maintenant, sans attendre sa prochaine action ou la tâche du soir ; puis on tient le « on te répond sous 24 h ».
    envoyerBientot(inscrit.caveId);
    // On attend l'envoi : s'il échoue, la page le dit, sinon la cave attendrait une réponse que personne ne lui donne.
    prevenue = await prevenirCaveValidee(slug, inscrit.nom, inscrit.email);
  }
  redirect(`${PAGE_VALIDER}?${new URLSearchParams({ fait: decision, plus: slug, ...(!prevenue && { erreur: "courriel" }) })}`);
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
