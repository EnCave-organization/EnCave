"use server";
import { exigerAccesAction } from "@/app/acces";
/**
 * Les actions de la cave sur ses offres (E1.1 à E1.10).
 * Chaque action vérifie d'abord la personne connectée et son rôle (D-075).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { LANGUES, LANGUE_DE_SAISIE, type Langue } from "@/domaine/offres/choix";
import { erreursParChamp, schemaSaisieOffre } from "@/domaine/offres/saisie";
import {
  ajouterPhoto,
  archiverOffre,
  choisirPhotoPrincipale,
  creerOffre,
  creerOffreAvecCreneaux,
  OffreDejaCreee,
  OffreIncomplete,
  OffreIntrouvable,
  OffrePerimee,
  dicterOffre,
  dupliquerOffre,
  enregistrerOffre,
  proposerTraduction,
  publierOffre,
  restaurerOffre,
  retirerPhoto,
} from "@/db/offres";
import { sousLimiteIA } from "@/db/limites";
import { traducteurOpenRouter } from "@/connecteurs/openrouter/traducteur";
import { TraductionImpossible } from "@/domaine/offres/traduction";
import { PhotoRefusee } from "@/domaine/offres/photos";
import { DicteeImpossible } from "@/domaine/offres/dictee";
import { remplisseurOpenRouter, transcripteurOpenRouter } from "@/connecteurs/openrouter/dictee";
import { stockageVercelBlob } from "@/connecteurs/vercel-blob/stockage";
import { INTENTION_TRADUIRE } from "./intentions";
import { aDesCreneaux, lireCreneauxSaisis, MESSAGE_SANS_CRENEAU, type CreneauxSaisis } from "@/domaine/calendrier/saisie-creneaux";

export type EtatFiche = {
  /** Après création réussie, le navigateur efface sa copie avant de quitter la fiche. */
  destination?: string;
  erreurs?: Record<string, string>;
  message?: string;
  /** Nouvelle offre déjà créée par un envoi d'avant, et touchée depuis : son adresse. */
  dejaCreee?: string;
  /** L'offre a été enregistrée ailleurs entre-temps : rien n'est écrit, la fiche propose de la recharger. */
  perimee?: boolean;
  /** Langues encore à relire quand la cave a demandé de publier. */
  languesARelire?: Langue[];
};

const cave = (slug: string) => exigerAccesAction(slug, "offres");

const chemin = (slug: string, offreId?: string) => `/cave/${slug}/offres${offreId ? `/${offreId}` : ""}`;

/** FormData de la fiche → objet à valider. */
function lireFormulaire(fd: FormData) {
  const texte = (cle: string) => String(fd.get(cle) ?? "");
  const noms = fd.getAll("optionNom").map(String);
  const prix = fd.getAll("optionPrix").map(String);
  return {
    type: texte("type"),
    titre: texte("titre"),
    description: texte("description"),
    modePrix: texte("modePrix"),
    prix: texte("prix"),
    prixEnfant: texte("prixEnfant"),
    duree: texte("duree"),
    personnesMin: texte("personnesMin"),
    personnesMax: texte("personnesMax"),
    languesParlees: fd.getAll("languesParlees").map(String),
    confirmation: texte("confirmation"),
    delaiMinHeures: texte("delaiMinHeures"),
    annulationGratuiteHeures: texte("annulationGratuiteHeures"),
    modePaiement: texte("modePaiement") || undefined,
    acomptePourcent: texte("acomptePourcent"),
    lieu: texte("lieu"),
    infosPratiques: texte("infosPratiques"),
    options: noms.map((nom, i) => ({ nom, prix: prix[i] ?? "" })).filter((o) => o.nom.trim() || o.prix.trim()),
    traductions: LANGUES.filter((l) => l !== LANGUE_DE_SAISIE && fd.has(`titre_${l}`)).map((langue) => ({
      langue,
      titre: texte(`titre_${langue}`),
      description: texte(`description_${langue}`),
      lieu: texte(`lieu_${langue}`),
      ...(fd.has(`option_${langue}`) && { options: fd.getAll(`option_${langue}`).map(String) }),
      etat: texte(`etat_${langue}`),
    })),
  };
}

/** Enregistrer la fiche ; avec `intention=publier`, publier ensuite. */
export async function enregistrerFiche(
  slug: string,
  offreId: string | null,
  _avant: EtatFiche,
  fd: FormData,
): Promise<EtatFiche> {
  function terminer(destination: string): EtatFiche {
    if (offreId) redirect(destination);
    return { destination };
  }
  const c = await exigerAccesAction(slug, "offres", null);
  const intention = String(fd.get("intention") ?? "enregistrer");
  const lu = schemaSaisieOffre.safeParse(lireFormulaire(fd));
  // Refonte (D-088) : une nouvelle offre arrive avec ses créneaux (étape 4), lus et vérifiés avant toute écriture.
  let creneaux: CreneauxSaisis | null = null;
  const erreurs: Record<string, string> = lu.success ? {} : erreursParChamp(lu.error);
  if (!offreId && fd.has("dispoMode")) {
    const cr = lireCreneauxSaisis(
      {
        mode: String(fd.get("dispoMode")),
        horaires: fd.getAll("horaire").map(String),
        dates: fd.getAll("dateCreneau").map(String),
        incompatibles: fd.getAll("incompatibles").map(String),
      },
      new Date(),
    );
    if (!cr.ok) erreurs.creneaux = cr.erreur;
    else if (intention.startsWith("publier") && !aDesCreneaux(cr.creneaux)) erreurs.creneaux = MESSAGE_SANS_CRENEAU;
    else creneaux = cr.creneaux;
  }
  if (!lu.success || Object.keys(erreurs).length) {
    return { erreurs, message: "Certains champs sont à corriger." };
  }
  // La réponse du premier envoi s'est perdue : on n'en crée pas une deuxième. L'écran garde ce qui a été écrit depuis.
  const cle = String(fd.get("cle") ?? "") || undefined;
  const photoChoisie = fd.get("photo");
  const avecPhoto = !offreId && photoChoisie instanceof Blob && photoChoisie.size > 0;
  const envoi = { cle, reessai: fd.has("reessai"), photo: avecPhoto };
  const dejaCreee = (): EtatFiche => ({ dejaCreee: chemin(slug, cle) });
  let id: string;
  let languesAjoutees: Langue[] = [];
  const plus = () => (languesAjoutees.length ? `&plus=${languesAjoutees.join(",")}` : "");
  if (offreId) {
    id = offreId;
    try {
      languesAjoutees = await enregistrerOffre(c, offreId, lu.data, undefined, String(fd.get("version") ?? ""));
    } catch (err) {
      if (err instanceof OffreIncomplete) return { erreurs: err.erreurs, message: `Cette offre est publiée. ${Object.values(err.erreurs).join(" ")}` };
      if (!(err instanceof OffrePerimee)) throw err;
      return { perimee: true };
    }
    revalidatePath(`/r/${slug}`, "layout");
  } else if (creneaux) {
    try {
      id = await creerOffreAvecCreneaux(c, lu.data, creneaux, undefined, envoi);
    } catch (err) {
      if (err instanceof OffreDejaCreee) return dejaCreee();
      if (!(err instanceof OffreIntrouvable)) throw err;
      return { erreurs: { creneaux: "Une offre choisie n'existe plus." }, message: "Certains champs sont à corriger." };
    }
  } else {
    try {
      id = await creerOffre(c, lu.data, undefined, envoi);
    } catch (err) {
      if (!(err instanceof OffreDejaCreee)) throw err;
      return dejaCreee();
    }
  }

  // 3.6 — La photo choisie pendant la création est ajoutée tout de suite après l'offre. Si elle échoue, l'offre reste créée
  // (la refaire créerait un doublon) : un message dit d'ajouter la photo sur la fiche.
  let sansPhoto = false;
  if (avecPhoto) {
    try {
      await ajouterPhoto(c.id, id, photoChoisie, stockageVercelBlob);
    } catch {
      sansPhoto = true;
    }
  }

  if (intention.startsWith(INTENTION_TRADUIRE)) {
    const langue = intention.slice(INTENTION_TRADUIRE.length) as Langue;
    if (!LANGUES.includes(langue) || langue === LANGUE_DE_SAISIE) throw new Error("Langue inconnue.");
    let echec = false;
    try {
      await proposerTraduction(c.id, id, langue, sousLimiteIA(c.id, traducteurOpenRouter, TraductionImpossible));
      // La proposition remplace le texte tout juste publié : elle est à relire, le visiteur ne la lit pas encore.
      languesAjoutees = languesAjoutees.filter((l) => l !== langue);
    } catch (err) {
      if (!(err instanceof TraductionImpossible)) throw err;
      echec = true;
    }
    revalidatePath(chemin(slug));
    // L'échec passe par l'adresse : l'enregistrement qui précède a changé la version de l'offre, la fiche repart de zéro
    // et un message gardé dans le formulaire serait perdu.
    return terminer(`${chemin(slug, id)}?l=${langue}&fait=${echec ? "non-traduite" : "traduite"}${plus()}`);
  }
  if (intention.startsWith("publier")) {
    const sans = intention === "publier-sans" ? fd.getAll("sansLangue").map(String) as Langue[] : [];
    const verdict = await publierOffre(c, id, sans);
    revalidatePath(chemin(slug));
    if (!verdict.ok) {
      // On recharge la fiche avec la raison dans l'adresse : l'enregistrement qui précède change la version
      // de l'offre, la fiche repart de zéro et un état gardé dans le formulaire serait perdu (« Publier » muet).
      const q = new URLSearchParams({ a: "relire" });
      for (const l of sans) q.append("sans", l);
      return terminer(`${chemin(slug, id)}?${q}`);
    }
    // Refonte (retour de Sam) : après l'enregistrement, on revient à la liste, un message propose d'ouvrir l'offre.
    return terminer(`${chemin(slug)}?fait=${sansPhoto ? "publiee-sans-photo" : "publiee"}&offre=${id}`);
  }
  revalidatePath(chemin(slug));
  return terminer(`${chemin(slug)}?fait=${offreId ? "enregistree" : sansPhoto ? "brouillon-sans-photo" : "brouillon"}&offre=${id}${plus()}`);
}

export async function dupliquer(slug: string, offreId: string) {
  const c = await cave(slug);
  const copie = await dupliquerOffre(c.id, offreId);
  revalidatePath(chemin(slug));
  redirect(`${chemin(slug, copie)}?fait=copiee`);
}

export async function archiver(slug: string, offreId: string) {
  const c = await cave(slug);
  await archiverOffre(c.id, offreId);
  revalidatePath(chemin(slug));
  redirect(`${chemin(slug)}?fait=archivee&offre=${offreId}`);
}

export async function restaurer(slug: string, offreId: string) {
  const c = await cave(slug);
  await restaurerOffre(c.id, offreId);
  revalidatePath(chemin(slug));
  redirect(`${chemin(slug)}?fait=restauree&offre=${offreId}`);
}

export type EtatPhotos = { erreur?: string; perimee?: boolean };

/**
 * E1.6 — Un geste sur les photos part tout de suite, puis la fiche se rafraîchit. Si l'offre a changé ailleurs,
 * ce rafraîchissement effacerait ce qui est tapé : rien n'est fait, et la fiche propose de recharger.
 */
async function gestePhoto(slug: string, offreId: string, ecrire: () => Promise<void>): Promise<EtatPhotos> {
  try {
    await ecrire();
  } catch (err) {
    if (err instanceof OffrePerimee) return { perimee: true };
    if (err instanceof PhotoRefusee) return { erreur: err.message };
    throw err;
  }
  revalidatePath(chemin(slug));
  revalidatePath(chemin(slug, offreId));
  return {};
}

/** E1.6 — Ajouter une photo. Une photo refusée revient avec la raison, la fiche reste telle quelle. */
export async function ajouterPhotoOffre(slug: string, offreId: string, version: string, fd: FormData): Promise<EtatPhotos> {
  const c = await cave(slug);
  const photo = fd.get("photo");
  if (!(photo instanceof Blob)) return { erreur: "Choisis une photo." };
  return gestePhoto(slug, offreId, () => ajouterPhoto(c.id, offreId, photo, stockageVercelBlob, undefined, version));
}

export async function retirerPhotoOffre(slug: string, offreId: string, version: string, photoId: string): Promise<EtatPhotos> {
  const c = await cave(slug);
  return gestePhoto(slug, offreId, () => retirerPhoto(c.id, offreId, photoId, stockageVercelBlob, undefined, version));
}

export async function choisirPrincipale(slug: string, offreId: string, version: string, photoId: string): Promise<EtatPhotos> {
  const c = await cave(slug);
  return gestePhoto(slug, offreId, () => choisirPhotoPrincipale(c.id, offreId, photoId, undefined, version));
}

/** E1.8 — Dicter une offre : un brouillon rempli par l'IA, que la cave relit. */
export async function dicter(slug: string, fd: FormData): Promise<{ erreur?: string }> {
  const c = await cave(slug);
  const audio = fd.get("audio");
  if (!(audio instanceof Blob)) return { erreur: "Enregistre un message d'abord." };
  let id: string;
  try {
    id = await dicterOffre(c, audio, sousLimiteIA(c.id, transcripteurOpenRouter, DicteeImpossible), remplisseurOpenRouter);
  } catch (err) {
    if (!(err instanceof DicteeImpossible)) throw err;
    return { erreur: `${err.message} Tu peux réessayer ou remplir la fiche toi-même.` };
  }
  // Les langues de la cave sont proposées tout de suite, à relire. Une par une : chaque proposition change la version de l'offre.
  const langues = c.langues.filter((l) => l !== LANGUE_DE_SAISIE);
  let suite = langues.length ? "dictee-traduite" : "dictee";
  for (const l of langues) {
    try {
      await proposerTraduction(c.id, id, l, sousLimiteIA(c.id, traducteurOpenRouter, TraductionImpossible));
    } catch (err) {
      // La dictée est gardée : la cave demande le texte manquant sur la fiche.
      if (!(err instanceof TraductionImpossible)) throw err;
      suite = "dictee-non-traduite";
    }
  }
  revalidatePath(chemin(slug));
  redirect(`${chemin(slug, id)}?fait=${suite}`);
}
