"use server";
/**
 * E5.3 — Le visiteur valide sa réservation. Rien n'est cru de la page : `reserverEnLigne` revérifie
 * les places, l'offre, les bornes et les protections (E5.8) au moment même.
 */
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCave } from "@/db/offres";
import { adresseIp, cleFormulaire, reserverEnLigne } from "@/db/en-ligne";
import { langueDuModule } from "@/domaine/module/regles";
import { adresse, type Etat } from "./commun";

const texte = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const entier = (v: string) => (/^\d{1,3}$/.test(v) ? Number(v) : NaN);

export async function reserver(slug: string, fd: FormData) {
  const cave = await trouverCave(slug);
  if (!cave) redirect(`/r/${slug}`);
  const enTetes = await headers();
  const options = Object.fromEntries([...fd.keys()].filter((k) => k.startsWith("o_")).map((k) => [k.slice(2), texte(fd, k)]));
  const etat: Etat = {
    lang: texte(fd, "lang") || undefined,
    cadre: texte(fd, "cadre") || undefined,
    offre: texte(fd, "offre"),
    mois: texte(fd, "mois") || undefined,
    date: texte(fd, "date"),
    heure: texte(fd, "heure"),
    a: texte(fd, "a"),
    e: texte(fd, "e") || undefined,
    options,
  };
  const langue = langueDuModule(etat.lang, enTetes.get("accept-language"), cave.langues);
  const r = await reserverEnLigne(
    cave,
    {
      offreId: etat.offre!,
      date: etat.date!,
      heure: etat.heure!,
      adultes: entier(etat.a ?? ""),
      enfants: etat.e ? entier(etat.e) : 0,
      options: Object.entries(options).map(([optionId, n]) => ({ optionId, quantite: entier(n) })),
      nom: texte(fd, "nom").slice(0, 120),
      email: texte(fd, "email").slice(0, 254),
      telephone: texte(fd, "telephone").slice(0, 40),
      remarques: texte(fd, "remarques"),
      accord: fd.get("accord") === "on",
      langue,
      jetonFormulaire: texte(fd, "jeton"),
      piege: texte(fd, "site_web"),
    },
    { maintenant: new Date(), adresseIp: adresseIp(enTetes), cle: cleFormulaire() },
  );
  if (!r.ok) {
    // Le créneau n'est plus bon : retour au calendrier ; le nombre : retour aux personnes ; le reste : on reste sur les coordonnées.
    if (r.refus === "indisponible" || r.refus === "places" || r.refus === "date") redirect(adresse(slug, etat, { heure: undefined, date: undefined, erreur: r.refus }));
    if (r.refus === "personnes") redirect(adresse(slug, etat, { erreur: r.refus }));
    redirect(adresse(slug, etat, { etape: "coord", erreur: r.refus }));
  }
  const suite = new URLSearchParams();
  if (etat.lang) suite.set("lang", etat.lang);
  if (etat.cadre) suite.set("cadre", etat.cadre);
  if (r.jeton) {
    // Le message au visiteur et l'alerte à la cave partent juste après la réponse (mode essai : rien ne part).
    envoyerBientot(cave.id);
    revalidatePath(`/cave/${slug}`, "layout");
  }
  const q = suite.toString();
  redirect(`/r/${slug}/merci${r.jeton ? `/${r.jeton}` : ""}${q ? `?${q}` : ""}`);
}
