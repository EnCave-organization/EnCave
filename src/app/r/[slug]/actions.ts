"use server";
/**
 * E5.3 — Le visiteur valide sa réservation. Rien n'est cru de la page : `reserverEnLigne` revérifie
 * les places, l'offre, les bornes et les protections (E5.8) au moment même.
 */
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { envoyerBientot } from "@/app/envois";
import { trouverCavePublique } from "@/db/offres";
import { adresseIp, cleFormulaire, reserverEnLigne } from "@/db/en-ligne";
import { attenteAvantVerification, langueDuModule } from "@/domaine/module/regles";
import { assistantConnu, COOKIE_ORIGINE } from "@/domaine/visibilite-ia/regles";
import { adresse, COOKIE_SAISIE, type Etat, type Saisie } from "./commun";

const texte = (fd: FormData, k: string) => String(fd.get(k) ?? "");
const entier = (v: string) => (/^\d{1,3}$/.test(v) ? Number(v) : NaN);

export async function reserver(slug: string, fd: FormData) {
  const cave = await trouverCavePublique(slug);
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
  const saisie: Saisie = {
    nom: texte(fd, "nom").slice(0, 120),
    email: texte(fd, "email").slice(0, 254),
    telephone: texte(fd, "telephone").slice(0, 40),
    remarques: texte(fd, "remarques").slice(0, 1000),
  };
  const cle = cleFormulaire();
  const pot = await cookies();
  // E5.8 — Un visiteur trop rapide (remplissage automatique) attend le reste du délai, il n'est pas refusé.
  const regles = { delaiMinSecondes: cave.moduleDelaiMinSecondes, delaiMaxMinutes: cave.moduleDelaiMaxMinutes };
  // Un robot qui a rempli le champ piège n'attend pas : il reçoit tout de suite la même réponse que tout le monde.
  if (!texte(fd, "site_web").trim()) {
    for (;;) {
      const attente = attenteAvantVerification(texte(fd, "jeton"), new Date(), cle, regles);
      if (!attente) break;
      await new Promise((fin) => setTimeout(fin, attente));
    }
  }
  const r = await reserverEnLigne(
    cave,
    {
      offreId: etat.offre!,
      date: etat.date!,
      heure: etat.heure!,
      adultes: entier(etat.a ?? ""),
      enfants: etat.e ? entier(etat.e) : 0,
      options: Object.entries(options).map(([optionId, n]) => ({ optionId, quantite: entier(n) })),
      ...saisie,
      accord: fd.get("accord") === "on",
      langue,
      // Absent : une page ouverte avant cette version.
      montantAffiche: fd.has("total") ? (/^\d+$/.test(texte(fd, "total")) ? Number(texte(fd, "total")) : null) : undefined,
      cleSoumission: texte(fd, "soumission"),
      formulaire: texte(fd, "formulaire") || undefined,
      jetonFormulaire: texte(fd, "jeton"),
      piege: texte(fd, "site_web"),
      origine: assistantConnu(pot.get(COOKIE_ORIGINE)?.value),
    },
    { maintenant: new Date(), adresseIp: adresseIp(enTetes), cle },
  );
  if (!r.ok) {
    // Le visiteur ne retape rien : sa saisie revient dans le formulaire (gardée 10 minutes dans son navigateur, rien en base).
    // SameSite=None et Partitioned : le module vit souvent dans un cadre, sur le site de la cave.
    pot.set(COOKIE_SAISIE, JSON.stringify(saisie), { path: `/r/${slug}`, maxAge: 600, httpOnly: true, secure: true, sameSite: "none", partitioned: true });
    // Le créneau n'est plus bon : retour au calendrier ; le nombre : retour aux personnes ; le reste : on reste sur les coordonnées.
    if (r.refus === "indisponible" || r.refus === "places" || r.refus === "date") redirect(adresse(slug, etat, { heure: undefined, date: undefined, erreur: r.refus }));
    // La cave a changé son offre : ses options ont d'autres identifiants, le visiteur les choisit à nouveau.
    if (r.refus === "conditions") redirect(adresse(slug, etat, { options: {}, erreur: r.refus }));
    if (r.refus === "personnes") redirect(adresse(slug, etat, { erreur: r.refus }));
    redirect(adresse(slug, etat, { etape: "coord", erreur: r.refus }));
  }
  // Effacée avec les mêmes attributs : un cookie partitionné (module dans un cadre) ne s'efface qu'ainsi.
  pot.set(COOKIE_SAISIE, "", { path: `/r/${slug}`, maxAge: 0, httpOnly: true, secure: true, sameSite: "none", partitioned: true });
  const suite = new URLSearchParams();
  if (etat.lang) suite.set("lang", etat.lang);
  if (etat.cadre) suite.set("cadre", etat.cadre);
  if (r.jeton) {
    // Le message au visiteur et l'alerte à la cave partent juste après la réponse (mode essai : rien ne part).
    envoyerBientot(cave.id);
    revalidatePath(`/cave/${slug}`, "layout");
  }
  const q = suite.toString();
  // E8 — Paiement en ligne demandé : la page de paiement (en mode essai, une simulation qui le dit).
  if (r.issue === "paiement" && r.jeton) redirect(`/r/${slug}/payer/${r.jeton}${q ? `?${q}` : ""}`);
  redirect(`/r/${slug}/merci${r.jeton ? `/${r.jeton}` : ""}${q ? `?${q}` : ""}`);
}
