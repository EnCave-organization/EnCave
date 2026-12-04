/**
 * E6.7 et E6.8 — De la phrase du vigneron à la réponse. Les questions simples se lisent sans IA ;
 * les autres passent par l'IA, qui remplit seulement la fiche. Les chiffres viennent toujours d'EnCave.
 */
import { interpreteurOpenRouter } from "@/connecteurs/openrouter/assistant";
import { jourPourIA, offresPourAssistant, placesDuJour, quiVient } from "@/db/demandes";
import type { Cave } from "@/db/offres";
import { lirePhraseSimple, manquePourBloquer, manquePourInscrire, offreDuCreneau, AIDE_ASSISTANT } from "@/domaine/assistant/regles";
import { IntentionImpossible, LONGUEUR_MAX_PHRASE, type Intention } from "@/domaine/assistant/intention";
import { dateLocale, estDateLocale } from "@/domaine/calendrier/heure";
import { libelleEtatCreneau, libelleJour } from "@/domaine/calendrier/format";
import type { EtatCreneau } from "@/domaine/calendrier/regles";
import { LANGUES, LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { peutAcceder, type Role } from "@/domaine/connexion/regles";
import type { ReponseAssistant } from "./types";

const pers = (n: number) => `${n} pers.`;

export async function repondre(cave: Cave, role: Role, phrase: string, maintenant: Date = new Date()): Promise<ReponseAssistant> {
  const propre = phrase.trim().slice(0, LONGUEUR_MAX_PHRASE);
  if (!propre) return { type: "texte", texte: AIDE_ASSISTANT };
  const aujourdhui = dateLocale(maintenant);
  let i: Intention | null = lirePhraseSimple(propre, aujourdhui);
  if (!i) {
    try {
      i = await interpreteurOpenRouter(propre, { aujourdhui: jourPourIA(aujourdhui), offres: await offresPourAssistant(cave.id) });
    } catch (e) {
      if (!(e instanceof IntentionImpossible)) throw e;
      return { type: "erreur", texte: "L'assistant ne répond pas pour l'instant. Réessaie dans un moment, ou passe par le menu." };
    }
  }
  const date = i.date && estDateLocale(i.date) ? i.date : null;
  const jour = date ? libelleJour(date) : "";

  if (i.intention === "qui_vient") {
    const d = date ?? aujourdhui;
    const liste = await quiVient(cave.id, d);
    const total = liste.reduce((s, l) => s + l.personnes, 0);
    return {
      type: "liste",
      titre: liste.length ? `${libelleJour(d)} : ${total} personne${total > 1 ? "s" : ""}.` : `${libelleJour(d)}`,
      lignes: liste.map((l) => `${l.heure} · ${l.offre} : ${l.nom} (${pers(l.personnes)})`),
      vide: "Personne n'est inscrit pour l'instant.",
    };
  }
  if (i.intention === "places") {
    const d = date ?? aujourdhui;
    const places = (await placesDuJour(cave, d, maintenant)).filter((p) => !i!.offreId || p.offreId === i!.offreId);
    return {
      type: "liste",
      titre: `${libelleJour(d)} :`,
      lignes: places.map((p) => `${p.heure} · ${p.offre} : ${p.etat === "ouvert" && p.restantes ? `${p.restantes} places libres sur ${p.capacite}` : (libelleEtatCreneau({ etat: p.etat as EtatCreneau }) ?? "complet").replace(/ : $/, "").toLowerCase()}`),
      vide: "Aucun créneau ce jour-là.",
    };
  }
  if (i.intention === "inscrire" || i.intention === "bloquer") {
    if (!peutAcceder(role, "gerer_reservations")) return { type: "texte", texte: "Ton rôle permet de voir les réservations, pas d'en inscrire ni de bloquer un créneau." };
  }
  if (i.intention === "inscrire") {
    const places = date ? await placesDuJour(cave, date, maintenant) : [];
    if (!i.offreId) i = { ...i, offreId: offreDuCreneau(i.heure, places) };
    const manque = manquePourInscrire(i);
    if (manque || !date) return { type: "texte", texte: `${manque ?? "Pour quel jour ?"} Redis la phrase en entier, par exemple « Ajoute 6 personnes samedi 15h, groupe Müller ».` };
    const c = places.find((p) => p.offreId === i!.offreId && p.heure === i!.heure);
    if (!c) return { type: "texte", texte: `Il n'y a pas de créneau ${jour.toLowerCase()} à ${i.heure} pour cette offre.` };
    const n = (i.adultes ?? 0) + (i.enfants ?? 0);
    const langue = i.langue && (LANGUES as readonly string[]).includes(i.langue) ? i.langue : LANGUE_DE_SAISIE;
    return {
      type: "inscrire",
      texte: c.etat !== "ouvert" || c.restantes < n ? `Attention : il ne reste que ${c.etat === "ouvert" ? c.restantes : 0} place${c.restantes > 1 ? "s" : ""} à ce créneau. L'inscription sera refusée.` : `J'ai compris ceci. Il reste ${c.restantes} places à ce créneau.`,
      carte: { offreId: c.offreId, offre: c.offre, date, jour, heure: c.heure, adultes: i.adultes ?? 0, enfants: i.enfants ?? 0, nom: i.nom!.trim(), contact: i.contact?.trim() ?? "", langue, restantes: c.restantes, remarques: i.remarques },
    };
  }
  if (i.intention === "bloquer") {
    const manque = manquePourBloquer(i);
    if (manque || !date) return { type: "texte", texte: manque ?? "Quel jour faut-il bloquer ?" };
    const places = (await placesDuJour(cave, date, maintenant)).filter((p) => p.heure === i!.heure && p.etat !== "bloque" && (!i!.offreId || p.offreId === i!.offreId));
    if (!places.length) return { type: "texte", texte: `Il n'y a pas de créneau ouvert ${jour.toLowerCase()} à ${i.heure}.` };
    return {
      type: "bloquer",
      texte: `Je peux bloquer ${jour.toLowerCase()} à ${i.heure}. Les personnes déjà inscrites restent.`,
      cartes: places.map((p) => ({ offreId: p.offreId, offre: p.offre, date, jour, heure: p.heure, inscrits: p.capacite - p.restantes })),
    };
  }
  return { type: "texte", texte: AIDE_ASSISTANT };
}
