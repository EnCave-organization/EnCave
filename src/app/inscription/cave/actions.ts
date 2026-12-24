"use server";
/**
 * « Ouvrir ma cave » (D-099) : chercher sa cave dans le registre, puis l'ouvrir.
 * Les deux actions demandent une adresse confirmée par un code (session, avec ou sans cave).
 */
import { after } from "next/server";
import { alerterInscription } from "./alerte";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { emailConnecte, identiteConnectee } from "@/app/acces";
import { chercherDansRegistre, RechercheRefusee } from "@/db/registre";
import { ouvrirCave } from "@/db/inscription";
import { adresseIp } from "@/domaine/module/regles";
import { MESSAGES_REFUS_OUVERTURE, pageApresOuverture, validerOuverture, type ErreursOuverture } from "@/domaine/inscription/regles";

export type FicheProposee = { slug: string; nom: string; commune: string; site: string | null; dejaOuverte: boolean };

export type PageProposee = { fiches: FicheProposee[]; reste: boolean };

/** Une page de fiches (`decalage` pour « Voir plus »). Sans session ou avec une recherche trop courte : rien. */
export async function chercherCaveAction(q: string, decalage = 0): Promise<PageProposee> {
  if (!(await emailConnecte())) return { fiches: [], reste: false };
  try {
    const page = await chercherDansRegistre(String(q), undefined, Number(decalage) || 0);
    return { fiches: page.fiches.map(({ slug, nom, commune, site, dejaOuverte }) => ({ slug, nom, commune, site, dejaOuverte })), reste: page.reste };
  } catch (e) {
    if (e instanceof RechercheRefusee) return { fiches: [], reste: false };
    throw e;
  }
}

export type EtatOuverture = {
  valeurs?: { nom: string; commune: string; site: string; prenom: string; nomFamille: string; conditions: boolean; registreSlug: string };
  erreurs?: ErreursOuverture;
  refus?: string;
};

export async function ouvrirCaveAction(_avant: EtatOuverture, fd: FormData): Promise<EtatOuverture> {
  const identite = await identiteConnectee();
  if (!identite) redirect("/inscription");
  const { email, codeParEmail } = identite;
  const texte = (k: string) => String(fd.get(k) ?? "");
  const valeurs = {
    nom: texte("nom"),
    commune: texte("commune"),
    site: texte("site"),
    prenom: texte("prenom"),
    nomFamille: texte("nomFamille"),
    conditions: texte("conditions") === "oui",
    registreSlug: texte("registreSlug"),
  };
  const v = validerOuverture(valeurs);
  if (!v.ok) return { valeurs, erreurs: v.erreurs };
  const r = await ouvrirCave({ email, codeParEmail, saisie: v.saisie, registreSlug: valeurs.registreSlug || null, ip: adresseIp(await headers()) });
  if (r.etat === "ouverte") {
    if (!r.demonstration) after(() => alerterInscription(v.saisie.nom, r.slug, email, r.siteRegistre, r.automatique, r.nomRegistre, r.antecedent));
    redirect(pageApresOuverture(r.slug));
  }
  if (r.raison === "deja_ouverte") redirect(pageApresOuverture(r.slug));
  return { valeurs, refus: MESSAGES_REFUS_OUVERTURE[r.raison] };
}
