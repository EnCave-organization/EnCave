"use server";
import { MESSAGE_LIEN_AVIS } from "@/domaine/jour/regles";
import { exigerAccesAction } from "@/app/acces";
/**
 * E4.4 et E4.6 — Les réglages des messages : adresse de la cave, signature, alertes, modèles.
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { enregistrerModele, enregistrerReglagesMessages, ReglageRefuse, retablirModele } from "@/db/notifications";
import { TYPES_ALERTE, type TypeAlerte } from "@/domaine/notifications/choix";
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import { TYPES_MESSAGE, type TypeMessage } from "@/domaine/reservations/choix";

async function cave(slug: string) {
  const c = await exigerAccesAction(slug, "messages");
  return c;
}

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "");
const reglages = (slug: string) => `/cave/${slug}/reglages/messages`;

/** Une saisie refusée revient avec une clé (jamais de texte libre dans l'adresse). */
async function faire(chemin: string, slug: string, ecrire: () => Promise<void>, fait: string) {
  try {
    await ecrire();
  } catch (e) {
    if (e instanceof ReglageRefuse) redirect(`${chemin}?erreur=${e.message.includes("e-mail") ? "email" : e.message === MESSAGE_LIEN_AVIS ? "avis" : "vide"}`);
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(`${chemin}?fait=${fait}`);
}

export async function enregistrerReglages(slug: string, fd: FormData) {
  const c = await cave(slug);
  const alertes = fd.getAll("alertes").map(String).filter((a): a is TypeAlerte => (TYPES_ALERTE as readonly string[]).includes(a));
  await faire(
    reglages(slug),
    slug,
    () => enregistrerReglagesMessages(c.id, { email: texte(fd, "email"), telephone: texte(fd, "telephone"), signature: texte(fd, "signature"), alertes, lienAvisGoogle: texte(fd, "lienAvisGoogle") }),
    "reglages",
  );
}

function verifierModele(type: string, langue: string): [TypeMessage, Langue] {
  if (!(TYPES_MESSAGE as readonly string[]).includes(type) || !(LANGUES as readonly string[]).includes(langue)) throw new Error("Message introuvable.");
  return [type as TypeMessage, langue as Langue];
}

export async function enregistrerModeleAction(slug: string, type: string, langue: string, fd: FormData) {
  const c = await cave(slug);
  const [t, l] = verifierModele(type, langue);
  await faire(`${reglages(slug)}/${t}/${l}`, slug, () => enregistrerModele(c.id, t, l, { sujet: texte(fd, "sujet"), texte: texte(fd, "texte") }), "modele");
}

export async function retablirModeleAction(slug: string, type: string, langue: string) {
  const c = await cave(slug);
  const [t, l] = verifierModele(type, langue);
  await faire(`${reglages(slug)}/${t}/${l}`, slug, () => retablirModele(c.id, t, l), "retabli");
}
