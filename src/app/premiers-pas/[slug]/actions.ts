"use server";
/**
 * Les actions des quatre premiers pas (D-099). Chacune vérifie d'abord la personne connectée : propriétaire seulement
 * (même droit que le module du site). Un refus revient dans l'adresse par une clé, jamais en texte libre.
 */
import { confirmationSansChoix } from "@/domaine/offres/choix";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { remplisseurOpenRouter, transcripteurOpenRouter } from "@/connecteurs/openrouter/dictee";
import { dicterOffre, ecrirePremiereOffre, lireOffre, OffreDejaCreee, OffreIntrouvable, OffrePerimee, PremiereOffreDejaLa } from "@/db/offres";
import { sousLimiteIA } from "@/db/limites";
import { listerModeles } from "@/db/modeles";
import { chargerCalendrier, remplacerHoraires, SaisieCalendrierRefusee } from "@/db/calendrier";
import { enregistrerPas1, noterLienCopie } from "@/db/premiers-pas";
import { DicteeImpossible } from "@/domaine/offres/dictee";
import { nouvelleOffre } from "@/domaine/offres/regles";
import { MESSAGES_PAS } from "@/domaine/inscription/choix";
import { modePremiereOffre, pasApresOffre, saisieDepuisPremiereOffre, validerPas1, type ErreursPas1, type ErreursPremiereOffre, type SaisiePas1 } from "@/domaine/inscription/premiers-pas";
import { lireSaisiePas1 } from "@/domaine/inscription/saisie-pas1";

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "");
const page = (slug: string, pas: string, q = "") => `/premiers-pas/${slug}/${pas}${q}`;

/** `saisie` : un formulaire garde son texte quand la session est finie, et propose de se reconnecter à côté (D-200). */
async function proprietaire(slug: string, saisie = false) {
  return saisie ? exigerAccesAction(slug, "module", null) : exigerAccesAction(slug, "module");
}

/** Un refus rend la saisie avec l'erreur du champ : rien n'est à retaper. */
export type EtatPasCave = { erreurs?: ErreursPas1; saisie?: SaisiePas1 };

/** Pas 1 : langues, jours, adresse, téléphone. Le logo part tout seul, par son propre bouton. */
export async function enregistrerPasCave(slug: string, _avant: EtatPasCave, fd: FormData): Promise<EtatPasCave> {
  const c = await proprietaire(slug, true);
  const saisie = lireSaisiePas1(fd);
  const v = validerPas1(saisie);
  if (!v.ok) return { erreurs: v.erreurs, saisie };
  await enregistrerPas1(c.id, v.valeurs);
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(page(slug, "offre"));
}

/** Pas 2, dictée (E1.8) : le brouillon est écrit, on revient sur le pas pour relire (jamais sur la fiche des offres). */
export async function dicterPremiereOffre(slug: string, fd: FormData): Promise<{ erreur?: string }> {
  const c = await proprietaire(slug);
  const audio = fd.get("audio");
  if (!(audio instanceof Blob)) return { erreur: "Enregistre un message d'abord." };
  let id: string;
  try {
    id = await dicterOffre(c, audio, sousLimiteIA(c.id, transcripteurOpenRouter, DicteeImpossible), remplisseurOpenRouter);
  } catch (err) {
    if (!(err instanceof DicteeImpossible)) throw err;
    return { erreur: `${err.message} Tu peux réessayer ou remplir les champs toi-même.` };
  }
  redirect(page(slug, "offre", `?offre=${id}&dicte=1`));
}

/** `aRecharger` : l'offre a été enregistrée ailleurs entre-temps, voici l'adresse de sa dernière version. `dejaLa` : la cave a déjà une offre, voici son adresse. */
export type EtatPremiereOffre = { erreurs?: ErreursPremiereOffre; aRecharger?: string; dejaLa?: string };

/** Pas 2 : titre, prix, durée, places. Écrit et publie l'offre (la même au retour), puis passe aux horaires ou au lien. */
export async function enregistrerPremiereOffre(slug: string, _avant: EtatPremiereOffre, fd: FormData): Promise<EtatPremiereOffre> {
  const c = await proprietaire(slug, true);
  const existante = texte(fd, "offreId") ? await lireOffre(c.id, texte(fd, "offreId")) : null;
  const aDesDates = existante?.modeDisponibilite === "dates" && (await chargerCalendrier(c.id)).dispo.dates.some((d) => d.offreId === existante.id);
  const modele = texte(fd, "modele") ? (await listerModeles()).find((m) => String(m.position) === texte(fd, "modele")) : undefined;
  const depart = existante ?? nouvelleOffre(c);
  const type = modele?.type ?? depart.type;
  const r = saisieDepuisPremiereOffre(
    { titre: texte(fd, "titre"), prix: texte(fd, "prix"), duree: texte(fd, "duree"), places: texte(fd, "places"), modePrix: texte(fd, "modePrix") },
    { ...depart, type, ...(!existante && { confirmation: confirmationSansChoix(type, depart.confirmation) }) },
  );
  if (!r.ok) return { erreurs: r.erreurs };
  const mode = modePremiereOffre(existante && { ...existante, aDesDates }, modele, r.saisie.type);
  let ecrite: Awaited<ReturnType<typeof ecrirePremiereOffre>>;
  try {
    ecrite = await ecrirePremiereOffre(c, r.saisie, { offreId: existante?.id ?? null, mode, version: texte(fd, "version"), cle: texte(fd, "cle") || undefined, reessai: fd.has("reessai") });
  } catch (e) {
    if (e instanceof OffrePerimee) return { aRecharger: page(slug, "offre", `?offre=${existante!.id}`) };
    if (e instanceof PremiereOffreDejaLa) return { dejaLa: page(slug, "offre", `?offre=${e.offreId}`) };
    // La clé est prise par une offre que la cave a déjà rangée, ou qui n'est pas à elle : le pas montre ce qu'il y a.
    if (e instanceof OffreDejaCreee) return { dejaLa: page(slug, "offre") };
    throw e;
  }
  if (!ecrite.ok) return { erreurs: { autre: MESSAGES_PAS.publication } };
  revalidatePath(`/cave/${slug}`, "layout");
  revalidatePath(`/r/${slug}`, "layout");
  redirect(page(slug, pasApresOffre(mode), `?offre=${ecrite.id}`));
}

/** Pas 3 : jours × heures, en remplacement des horaires réguliers de l'offre. */
export async function enregistrerHoraires(slug: string, offreId: string, fd: FormData) {
  const c = await proprietaire(slug, true);
  try {
    await remplacerHoraires(c.id, offreId, fd.getAll("jour").map(Number), fd.getAll("heure").map(String));
  } catch (e) {
    if (e instanceof SaisieCalendrierRefusee) redirect(page(slug, "horaires", `?offre=${offreId}&erreur=horaires`));
    if (e instanceof OffreIntrouvable) redirect(page(slug, "offre"));
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  revalidatePath(`/r/${slug}`, "layout");
  redirect(page(slug, "lien"));
}

/** Pas 4 et Aujourd'hui : « Copier le lien » est fait. Le premier est noté (la mesure du premier résultat). */
export async function copierLien(slug: string): Promise<void> {
  const c = await proprietaire(slug);
  if (await noterLienCopie(c.id)) revalidatePath(`/cave/${slug}`, "layout");
}
