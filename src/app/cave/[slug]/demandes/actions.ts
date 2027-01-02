"use server";
/**
 * E6 — Les gestes de la cave sur une demande : coller un message reçu, valider ou corriger la réponse,
 * écrire soi-même, classer, inscrire la réservation quand le visiteur confirme.
 * Chaque action vérifie la personne connectée et son rôle (D-075). Les envois partent après la réponse (`after`).
 */
import { after } from "next/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { exigerAccesAction } from "@/app/acces";
import { envoyerBientot } from "@/app/envois";
import { analyseurOpenRouter, traducteurReponseOpenRouter } from "@/connecteurs/openrouter/assistant";
import { classerDemande, rouvrirDemande, DemandeRefusee, expedierReponses, inscrireDepuisDemande, lireDemande, preparerReponse, recevoirDemande, validerReponse } from "@/db/demandes";
import { sousLimiteIA } from "@/db/limites";
import { SaisieReservationRefusee } from "@/db/reservations";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { AnalyseImpossible } from "@/domaine/demandes/analyse";
import { TraductionReponseImpossible } from "@/domaine/demandes/traduction";
import { CANAUX_DEMANDE, type CanalDemande } from "@/domaine/demandes/choix";
import { LANGUE_DE_SAISIE } from "@/domaine/offres/choix";

/** Rien n'est parti : pourquoi, et le texte de la cave, à remettre dans le champ. */
export type ReponseGardee = { reponse: string; refus: "traduction" | "changee" | "deja" | "coupure" | "classement" | "maj" | "session" | "panne" };

const texte = (fd: FormData, cle: string) => String(fd.get(cle) ?? "");
const boite = (slug: string, id?: string) => `/cave/${slug}/demandes${id ? `/${id}` : ""}`;

/** Les réponses validées partent juste après la réponse à la cave, derrière le garde-fou D-064. */
function expedierBientot(caveId: string) {
  after(async () => {
    try {
      await expedierReponses(caveId);
    } catch (e) {
      console.error("Réponses aux demandes : échec de l'envoi, la tâche du soir reprendra.", e);
    }
  });
}

/** Un refus revient comme une clé lisible dans l'adresse ; jamais de texte libre. */
const ERREURS = {
  vide: "vide",
  deja: "deja",
  ouverte: "ouverte",
  changee: "changee",
  creneau: "creneau",
  traduction: "traduction",
  introuvable: "introuvable",
  places: "places",
  prix: "prix",
} as const;

function cleErreur(e: unknown): string | null {
  if (e instanceof SaisieReservationRefusee) return e.message === MESSAGES_RESERVATION.prixChange ? ERREURS.prix : ERREURS.places;
  if (!(e instanceof DemandeRefusee)) return null;
  const m = e.message;
  if (m.includes("vide")) return ERREURS.vide;
  if (m.includes("déjà ouverte")) return ERREURS.ouverte;
  if (m.includes("déjà")) return ERREURS.deja;
  if (m.includes("changé")) return ERREURS.changee;
  if (m.includes("proposé") || m.includes("confirmation")) return ERREURS.creneau;
  if (m.includes("Réessaie")) return ERREURS.traduction;
  return ERREURS.introuvable;
}

/** `garder` : le refus qui reste sur l'écran, avec ce que la cave a tapé, au lieu de recharger la page. */
async function faire<T = never>(chemin: string, ecrire: () => Promise<string | void>, slug: string, garder?: (cle: string) => T | null): Promise<T> {
  let suite: string | void;
  try {
    suite = await ecrire();
  } catch (e) {
    const cle = cleErreur(e);
    const garde = cle && garder?.(cle);
    if (garde) return garde;
    if (cle) redirect(`${chemin}?erreur=${cle}`);
    throw e;
  }
  revalidatePath(`/cave/${slug}`, "layout");
  redirect(suite ?? chemin);
}

/** Ces refus gardent l'écran et le texte tapé ; les autres rechargent la demande. */
const garderTexte = (reponse: string) => (cle: string): ReponseGardee | null =>
  cle === ERREURS.traduction || cle === ERREURS.changee || cle === ERREURS.deja ? { reponse, refus: cle } : null;

/** Ce collage est déjà dans la boîte, avec un autre texte : l'adresse de la demande. */
export type CollageGarde = { dejaLa: string };

/** E6.1 (en attendant la boîte reliée) — La cave colle un message reçu ; l'assistant le lit comme s'il venait d'arriver. */
export async function collerMessage(slug: string, fd: FormData): Promise<CollageGarde | void> {
  const c = await exigerAccesAction(slug, "demandes", null);
  const canal = texte(fd, "canal") as CanalDemande;
  if (!CANAUX_DEMANDE.includes(canal)) throw new Error("Canal inconnu.");
  let garde: CollageGarde | null = null;
  return faire<CollageGarde>(
    `${boite(slug)}`,
    async () => {
      const r = await recevoirDemande(
        c,
        { canal, expediteurNom: texte(fd, "nom"), expediteurContact: texte(fd, "contact"), sujet: texte(fd, "sujet"), texte: texte(fd, "texte"), cle: texte(fd, "cle") || undefined },
        { analyseur: sousLimiteIA(c.id, analyseurOpenRouter, AnalyseImpossible), source: "collee" },
      );
      if (r.ignoree) return `${boite(slug)}?fait=ignoree`;
      if (r.autreTexte) {
        garde = { dejaLa: boite(slug, r.id) };
        throw new DemandeRefusee("Ce message est déjà dans tes demandes.");
      }
      if (r.envoiAuto) expedierBientot(c.id);
      return `${boite(slug, r.id)}?fait=${r.envoiAuto ? "auto" : "recue"}`;
    },
    slug,
    () => garde,
  );
}

/** E6.5 — Valider (et peut-être corriger) la réponse : elle part. */
export async function envoyerReponse(slug: string, id: string, _avant: ReponseGardee | null, fd: FormData): Promise<ReponseGardee | null> {
  const c = await exigerAccesAction(slug, "demandes", null);
  const ecrit = texte(fd, "reponse");
  return faire<ReponseGardee>(
    boite(slug, id),
    async () => {
      const r = await validerReponse(c, id, ecrit, c.acces.nom, { version: texte(fd, "version") });
      if (r.etat === "a_la_main") return `${boite(slug, id)}?fait=remplis`;
      expedierBientot(c.id);
      // Refonte : la réponse partie, on revient à la liste ; le message rouvre la demande.
      return `${boite(slug)}?fait=envoyee&d=${id}`;
    },
    slug,
    garderTexte(ecrit),
  );
}

/**
 * La cave écrit sa réponse en français. Pour un visiteur francophone, elle part tout de suite ;
 * sinon l'IA la traduit et la montre avant l'envoi. Si rien ne part, le texte français revient à l'écran.
 */
export async function ecrireReponse(slug: string, id: string, _avant: ReponseGardee | null, fd: FormData): Promise<ReponseGardee | null> {
  const c = await exigerAccesAction(slug, "demandes", null);
  const ecrit = texte(fd, "reponse");
  return faire<ReponseGardee>(
    boite(slug, id),
    async () => {
      const d = await lireDemande(c.id, id);
      if (!d) throw new DemandeRefusee("Cette demande n'existe pas.");
      if (d.langue === LANGUE_DE_SAISIE) {
        await preparerReponse(c.id, id, ecrit, sousLimiteIA(c.id, traducteurReponseOpenRouter, TraductionReponseImpossible), undefined, texte(fd, "version"));
        const r = await validerReponse(c, id, ecrit, c.acces.nom);
        if (r.etat !== "a_la_main") expedierBientot(c.id);
        return `${boite(slug)}?fait=envoyee&d=${id}`;
      }
      await preparerReponse(c.id, id, ecrit, sousLimiteIA(c.id, traducteurReponseOpenRouter, TraductionReponseImpossible), undefined, texte(fd, "version"));
      return `${boite(slug, id)}?fait=traduite`;
    },
    slug,
    garderTexte(ecrit),
  );
}

/**
 * La cave corrige en français la réponse proposée : l'assistant refait la traduction, à relire avant l'envoi.
 * Les créneaux proposés restent attachés : ils sont revérifiés à l'envoi, comme quand elle corrige la traduction.
 */
export async function corrigerEnFrancais(slug: string, id: string, _avant: ReponseGardee | null, fd: FormData): Promise<ReponseGardee | null> {
  const c = await exigerAccesAction(slug, "demandes", null);
  return faire<ReponseGardee>(
    boite(slug, id),
    async () => {
      await preparerReponse(c.id, id, texte(fd, "francais"), sousLimiteIA(c.id, traducteurReponseOpenRouter, TraductionReponseImpossible), undefined, texte(fd, "version"), true);
      return `${boite(slug, id)}?fait=traduite`;
    },
    slug,
    garderTexte(texte(fd, "reponse")),
  );
}

export async function rouvrir(slug: string, id: string) {
  const c = await exigerAccesAction(slug, "demandes");
  await faire(boite(slug, id), async () => {
    await rouvrirDemande(c.id, id);
    return boite(slug, id);
  }, slug);
}

/** « Classer sans répondre », sous la réponse en cours : un refus garde l'écran et le texte tapé. */
export async function classerSansRepondre(slug: string, id: string, fd: FormData): Promise<ReponseGardee | null> {
  const c = await exigerAccesAction(slug, "demandes", null);
  return faire<ReponseGardee>(boite(slug, id), async () => {
    await classerDemande(c.id, id, undefined, texte(fd, "version") || undefined);
    return `${boite(slug)}?fait=classee&d=${id}`;
  }, slug, garderTexte(texte(fd, "reponse")));
}

export async function classer(slug: string, id: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "demandes");
  await faire(boite(slug, id), async () => {
    await classerDemande(c.id, id, undefined, texte(fd, "version") || undefined);
    return `${boite(slug)}?fait=classee&d=${id}`;
  }, slug);
}

/** E6.6 — Le visiteur a confirmé un créneau (par retour d'e-mail ou WhatsApp) : la réservation s'inscrit. */
export async function visiteurConfirme(slug: string, id: string, date: string, heure: string, fd: FormData) {
  const c = await exigerAccesAction(slug, "demandes");
  // Absent : une page ouverte avant cette version. Vide : sur devis.
  const montant = texte(fd, "montantAffiche");
  const montantAffiche = !fd.has("montantAffiche") ? undefined : montant === "" ? null : Number(montant);
  await faire(boite(slug, id), async () => {
    const { nomFiche } = await inscrireDepuisDemande(c, id, { date, heure, montantAffiche });
    envoyerBientot(c.id);
    return `${boite(slug, id)}?fait=${nomFiche ? "inscrite-connu" : "inscrite"}`;
  }, slug);
}
