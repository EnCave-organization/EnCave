import { parse } from "tldts";
/**
 * Les règles pures de l'inscription : slug, recherche, saisie de « Ouvrir ma cave ».
 * Rien n'y touche la base ni le réseau.
 */
import { LANGUES, type Langue } from "@/domaine/offres/choix";
import {
  CANDIDATS_SLUG_MAX,
  LONGUEURS,
  MESSAGES_OUVERTURE,
  MOTS_DE_NOM_A_RETIRER,
  RECHERCHE_MAX,
  RECHERCHE_MIN,
  SLUG_DE_REPLI,
  SLUG_LONGUEUR_MAX,
} from "./choix";

export * from "./choix";

/** Sans accents ni majuscules, tout ce qui n'est pas une lettre ou un chiffre devient une espace. */
export function aplatir(texte: string): string {
  return texte
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** « DE / EN / FR » donne ["fr","de","en"], le français d'abord comme partout (D-162) ; ce qui n'est pas une langue d'EnCave est ignoré. */
export function languesDuRegistre(brut: string): Langue[] {
  const lues = brut
    .split(/[\/,;]/)
    .map((l) => l.trim().toLowerCase())
    .filter((l): l is Langue => (LANGUES as readonly string[]).includes(l));
  return LANGUES.filter((l) => lues.includes(l));
}

/** Ce qu'on cherche dans une fiche : son nom et sa commune, aplatis. */
export function rechercheDe(nom: string, commune: string): string {
  return aplatir(`${nom} ${commune}`);
}

/** Les mots d'une recherche, ou rien si elle est trop courte ou trop longue. */
export function motsDeRecherche(saisie: string): string[] | null {
  const q = saisie.trim();
  if (q.length < RECHERCHE_MIN || q.length > RECHERCHE_MAX) return null;
  const mots = aplatir(q).split(" ").filter(Boolean);
  return mots.length ? mots : null;
}

/** « Cave des Trois Murets » donne « trois-murets » : sans accents, sans « Cave », « Domaine », ni article du début. */
export function slugDepuisNom(nom: string): string {
  const mots = aplatir(nom).split(" ").filter(Boolean);
  while (mots.length && (MOTS_DE_NOM_A_RETIRER as readonly string[]).includes(mots[0])) mots.shift();
  const slug = mots.join("-").slice(0, SLUG_LONGUEUR_MAX).replace(/-+$/, "");
  return slug || SLUG_DE_REPLI;
}

/** Les adresses qu'on essaie dans l'ordre : le nom, puis le nom et la commune, puis la commune numérotée. */
export function candidatsDeSlug(nom: string, commune: string, combien = CANDIDATS_SLUG_MAX): string[] {
  const base = slugDepuisNom(nom);
  const lieu = aplatir(commune).replace(/ /g, "-");
  const liste = [base];
  const avecLieu = lieu ? `${base}-${lieu}`.slice(0, SLUG_LONGUEUR_MAX).replace(/-+$/, "") : base;
  if (lieu) liste.push(avecLieu);
  for (let n = 2; liste.length < combien; n++) liste.push(`${avecLieu}-${n}`);
  return liste.slice(0, combien);
}

/**
 * Le site de la cave : « www.ta-cave.ch » devient « https://www.ta-cave.ch ».
 * Vide reste vide ; ce qui n'est pas une adresse web rend `null`.
 */
export function normaliserSite(saisi: string): string | null {
  const s = saisi.trim();
  if (!s) return "";
  const avecProtocole = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  if (!/^https?:\/\//i.test(avecProtocole)) return null;
  try {
    const u = new URL(avecProtocole);
    if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname)) return null;
    return avecProtocole;
  } catch {
    return null;
  }
}

export type SaisieOuverture = { nom: string; commune: string; site: string; prenom: string; nomFamille: string; conditions: boolean };
export type OuvertureValide = { nom: string; commune: string; site: string; prenom: string; nomFamille: string };
export type ErreursOuverture = Partial<Record<keyof SaisieOuverture, string>>;

/** « Ouvrir ma cave » : une erreur par champ, dans les mots de la maquette. */
export function validerOuverture(s: SaisieOuverture): { ok: true; saisie: OuvertureValide } | { ok: false; erreurs: ErreursOuverture } {
  const erreurs: ErreursOuverture = {};
  const nom = s.nom.trim();
  const commune = s.commune.trim();
  const prenom = s.prenom.trim();
  const nomFamille = s.nomFamille.trim();
  const site = normaliserSite(s.site);
  if (!nom) erreurs.nom = MESSAGES_OUVERTURE.nom;
  else if (nom.length > LONGUEURS.nom) erreurs.nom = MESSAGES_OUVERTURE.trop_long;
  if (!commune) erreurs.commune = MESSAGES_OUVERTURE.commune;
  else if (commune.length > LONGUEURS.commune) erreurs.commune = MESSAGES_OUVERTURE.trop_long;
  if (!prenom) erreurs.prenom = MESSAGES_OUVERTURE.prenom;
  else if (prenom.length > LONGUEURS.prenom) erreurs.prenom = MESSAGES_OUVERTURE.trop_long;
  if (!nomFamille) erreurs.nomFamille = MESSAGES_OUVERTURE.nomFamille;
  else if (nomFamille.length > LONGUEURS.nomFamille) erreurs.nomFamille = MESSAGES_OUVERTURE.trop_long;
  if (site === null) erreurs.site = MESSAGES_OUVERTURE.site;
  else if (site.length > LONGUEURS.site) erreurs.site = MESSAGES_OUVERTURE.trop_long;
  if (!s.conditions) erreurs.conditions = MESSAGES_OUVERTURE.conditions;
  if (Object.keys(erreurs).length) return { ok: false, erreurs };
  return { ok: true, saisie: { nom, commune, site: site!, prenom, nomFamille } };
}

/** D-125 : une boîte partagée par le public ne prouve pas le rattachement à une cave. */
const MESSAGERIES = new Set([
  "gmail.com", "googlemail.com", "bluewin.ch", "bluemail.ch", "sunrise.ch", "hispeed.ch", "upcmail.ch",
  "freesurf.ch", "sunrise.net", "green.ch", "tele2.ch", "econophone.ch", "dplanet.ch", "solnet.ch",
  "netplus.ch", "net2000.ch", "vtx.ch", "swissonline.ch", "quickline.ch", "romandie.com", "laposte.net",
  "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "protonmail.ch", "pm.me",
  "ik.me", "etik.com", "ikmail.com", "mail.com", "aol.com", "web.de", "yandex.com", "orange.fr", "free.fr",
  "tuta.com", "tuta.io", "tutanota.com", "msn.com", "ymail.com", "hey.com", "fastmail.com",
]);

const DOMAINES_TIERS = new Set([
  "vs.ch", "admin.ch", "valdanniviers.ch", "valais.ch", "myswitzerland.com",
  "business.site", "jimdofree.com", "jimdo.com", "wixsite.com", "wordpress.com", "webnode.ch",
  "facebook.com", "instagram.com", "linkedin.com", "youtube.com", "linktr.ee", "google.com", "sites.google.com",
]);

function enregistrable(hote: string, pourPublication = true) {
  const { domain, domainWithoutSuffix, isIcann, isPrivate } = parse(hote, { allowPrivateDomains: true, extractHostname: false });
  if (!domain || !isIcann || isPrivate || MESSAGERIES.has(domain) || (pourPublication && DOMAINES_TIERS.has(domain))) return null;
  if (/^(hotmail|outlook|live|yahoo|gmx)$/.test(domainWithoutSuffix ?? "")) return null;
  return domain;
}

export function domaineAdresse(email: string) {
  const adresse = /^[^@\s]+@([a-z0-9.-]+)$/i.exec(email.trim());
  return adresse ? enregistrable(adresse[1].toLowerCase(), false) : null;
}

export function domaineSite(site: string | null) {
  if (!site) return null;
  try {
    const url = new URL(site);
    return ["https:", "http:"].includes(url.protocol) ? enregistrable(url.hostname) : null;
  } catch {
    return null;
  }
}

/** Seul le site importé du registre fait foi pour publier automatiquement. */
export function domaineCorrespond(email: string, site: string | null): boolean {
  const domaine = domaineSite(site);
  return !!domaine && domaine === domaineAdresse(email);
}

/** Où va la personne juste après « Ouvrir ma cave » : le premier des quatre premiers pas. */
export function pageApresOuverture(slug: string): string {
  return `/premiers-pas/${slug}/cave`;
}
