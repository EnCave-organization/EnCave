"use server";
import { exigerAccesAction } from "@/app/acces";
/**
 * E4.4 et E4.6 — Les réglages des messages : adresse de la cave, signature, alertes, modèles.
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { regenererJetonFlux, relierAgenda, retirerAgenda, synchroniserAgendas } from "@/db/agendas";
import { DELAI_SYNCHRO_MS } from "@/domaine/agendas/choix";
import { cleBilan } from "@/domaine/agendas/regles";
import { retourValide } from "../retour";
import { enregistrerModele, enregistrerReglagesMessages, ReglageRefuse, retablirModele } from "@/db/notifications";
import { TYPES_ALERTE, type TypeAlerte } from "@/domaine/notifications/choix";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { TYPES_MESSAGE, type TypeMessage } from "@/domaine/reservations/choix";
import { ReglagePerime } from "@/domaine/caves/empreinte";
import type { ResultatReglage } from "./formulaire-reglage";

const cave = (slug: string) => exigerAccesAction(slug, "messages");

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "");
const reglages = (slug: string) => `/cave/${slug}/reglages/messages`;

/** Le formulaire reste à l'écran : une saisie refusée, ou un réglage enregistré ailleurs entre-temps, ne l'efface pas. */
async function enregistrer(slug: string, ecrire: () => Promise<string>): Promise<ResultatReglage> {
  let version: string;
  try {
    version = await ecrire();
  } catch (e) {
    if (e instanceof ReglageRefuse) return { erreur: e.message };
    if (e instanceof ReglagePerime) return { perimee: true };
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  return { version };
}

export async function enregistrerReglages(slug: string, fd: FormData): Promise<ResultatReglage> {
  const c = await exigerAccesAction(slug, "messages", null);
  const alertes = fd.getAll("alertes").map(String).filter((a): a is TypeAlerte => (TYPES_ALERTE as readonly string[]).includes(a));
  return enregistrer(slug, () =>
    enregistrerReglagesMessages(c.id, { email: texte(fd, "email"), telephone: texte(fd, "telephone"), signature: texte(fd, "signature"), alertes, bilanDuMois: fd.has("bilanDuMois"), lienAvisGoogle: texte(fd, "lienAvisGoogle") }, undefined, texte(fd, "version")),
  );
}

function verifierModele(type: string, langue: string): [TypeMessage, Langue] {
  if (!(TYPES_MESSAGE as readonly string[]).includes(type) || !(LANGUES as readonly string[]).includes(langue)) throw new Error("Message introuvable.");
  return [type as TypeMessage, langue as Langue];
}

export async function enregistrerModeleAction(slug: string, type: string, langue: string, fd: FormData): Promise<ResultatReglage> {
  const c = await exigerAccesAction(slug, "messages", null);
  const [t, l] = verifierModele(type, langue);
  return enregistrer(slug, () => enregistrerModele(c.id, t, l, { sujet: texte(fd, "sujet"), texte: texte(fd, "texte") }, undefined, texte(fd, "version")));
}

export async function retablirModeleAction(slug: string, type: string, langue: string, version: string) {
  const c = await cave(slug);
  const [t, l] = verifierModele(type, langue);
  let suite = "fait=retabli";
  try {
    await retablirModele(c.id, t, l, undefined, version);
  } catch (e) {
    if (!(e instanceof ReglagePerime)) throw e;
    suite = "erreur=change";
  }
  revalidatePath(`/cave/${slug}`, "layout");
  // `le` change à chaque fois : le formulaire repart de ce qui est en base, même rétabli deux fois de suite.
  redirect(`${reglages(slug)}/${t}/${l}?${suite}&le=${Date.now()}`);
}

/* ---------- E2.6 — Agendas reliés (Outlook, Google) et flux des réservations ---------- */

const pageAgendas = (slug: string) => `/cave/${slug}/reglages/agenda`;

/** Pour les agendas : le résultat revient dans l'adresse par une clé (jamais de texte libre, jamais l'adresse de l'agenda). */
function terminerAgendas(slug: string, resultat: { cle: string } | { erreur: string }): never {
  if ("erreur" in resultat) redirect(`${pageAgendas(slug)}?erreur=${resultat.erreur}`);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${pageAgendas(slug)}?fait=${resultat.cle}`);
}

/** Relier un agenda : lecture d'essai (6 s) avant d'enregistrer. Champs du formulaire : `nom`, `adresse`. Propriétaire et bureau. */
export async function relierAgendaAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "agendas");
  const r = await relierAgenda(c, { nom: texte(fd, "nom"), adresse: texte(fd, "adresse") }, new Date());
  terminerAgendas(slug, r.ok ? { cle: "relie" } : { erreur: r.erreur });
}

/** Retirer un agenda relié, avec tous ses rendez-vous. */
export async function retirerAgendaAction(slug: string, agendaId: string) {
  const c = await exigerAccesAction(slug, "agendas");
  terminerAgendas(slug, (await retirerAgenda(c.id, agendaId)) ? { cle: "retire" } : { erreur: "introuvable" });
}

/** Une nouvelle adresse pour le flux des réservations : l'ancienne cesse de marcher. */
export async function regenererFluxAction(slug: string) {
  const c = await exigerAccesAction(slug, "agendas");
  await regenererJetonFlux(c.id);
  terminerAgendas(slug, { cle: "flux" });
}

/**
 * 4.4 — « Synchroniser maintenant » : relit tous les agendas reliés tout de suite et revient là d'où l'on vient
 * (Réglages ou Agenda, champ `retour`) avec un message qui dit ce qui a été lu. Propriétaire et bureau.
 */
export async function synchroniserAgendasAction(slug: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "agendas");
  const bilan = await synchroniserAgendas(c, new Date(), DELAI_SYNCHRO_MS);
  revalidatePath(`/cave/${slug}`, "layout");
  const retour = retourValide(slug, fd.get("retour")) ?? pageAgendas(slug);
  redirect(`${retour}${retour.includes("?") ? "&" : "?"}fait=${cleBilan(bilan)}`);
}
