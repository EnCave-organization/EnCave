/**
 * E6.7 et E6.8 — De la phrase du vigneron à la réponse. Les questions simples se lisent sans IA ;
 * les autres passent par l'IA, qui remplit seulement la fiche. Les chiffres viennent toujours d'EnCave.
 */
import { interpreteurOpenRouter } from "@/connecteurs/openrouter/assistant";
import { jourPourIA, offresPourAssistant, placesDuJour, quiVient } from "@/db/demandes";
import type { Cave } from "@/db/offres";
import { dateDite, dateEnChiffres, lirePhraseSimple, nomDuTexte, signaleUneDateEnChiffres, manquePourBloquer, manquePourInscrire, offresDuCreneau, signaleUneDate, AIDE_ASSISTANT } from "@/domaine/assistant/regles";
import { IntentionImpossible, LONGUEUR_MAX_PHRASE, type Intention, type Interpreteur } from "@/domaine/assistant/intention";
import { dateLocale, estDateLocale } from "@/domaine/calendrier/heure";
import { libelleEtatCreneau, libelleJour } from "@/domaine/calendrier/format";
import { refusDuCreneau } from "@/domaine/reservations/regles";
import { LANGUES, LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { peutAcceder, type Role } from "@/domaine/connexion/regles";
import type { ReponseAssistant } from "./types";

const pers = (n: number) => `${n} pers.`;
const DATE_PAS_COMPRISE = "Je n'ai pas compris le jour. Écris-le par exemple « le 18 décembre », « samedi » ou « demain ».";
const EXEMPLE_PHRASE = "Redis la phrase en entier, par exemple « Ajoute 6 personnes samedi 15h, groupe Müller ».";

export async function repondre(cave: Cave, role: Role, phrase: string, maintenant: Date = new Date(), interprete: Interpreteur = interpreteurOpenRouter): Promise<ReponseAssistant> {
  const propre = phrase.trim().slice(0, LONGUEUR_MAX_PHRASE);
  if (!propre) return { type: "texte", texte: AIDE_ASSISTANT };
  const aujourdhui = dateLocale(maintenant);
  let i: Intention | null = lirePhraseSimple(propre, aujourdhui);
  if (!i) {
    try {
      i = await interprete(propre, { aujourdhui: jourPourIA(aujourdhui), offres: await offresPourAssistant(cave.id) });
    } catch (e) {
      if (!(e instanceof IntentionImpossible)) throw e;
      return { type: "erreur", texte: "L'assistant ne répond pas pour l'instant. Réessaie dans un moment, ou passe par le menu." };
    }
  }
  // La date écrite dans la phrase gagne sur celle de l'IA : un jour en chiffres se lit en code (sûr). Écrit mais illisible
  // (« le 31 février »), on ne prend jamais la date de l'IA, qui retombe sur aujourd'hui. Sinon : la date de l'IA, puis celle des mots.
  const dateIA = i.date && estDateLocale(i.date) ? i.date : null;
  const date = dateEnChiffres(propre, aujourdhui) ?? (signaleUneDateEnChiffres(propre) ? null : (dateIA ?? dateDite(propre, aujourdhui)));
  const jour = date ? libelleJour(date) : "";
  if (i.intention !== "inconnu" && !date && signaleUneDate(propre)) return { type: "texte", texte: DATE_PAS_COMPRISE };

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
    const places = (await placesDuJour(cave, d, maintenant)).places.filter((p) => !i!.offreId || p.offreId === i!.offreId);
    return {
      type: "liste",
      titre: `${libelleJour(d)} :`,
      lignes: places.map((p) => `${p.heure} · ${p.offre} : ${p.etat === "ouvert" && p.restantes ? `${p.restantes} places libres sur ${p.capacite}` : (libelleEtatCreneau({ etat: p.etat }) ?? "complet").replace(/ : $/, "").toLowerCase()}`),
      vide: "Aucun créneau ce jour-là.",
    };
  }
  if (i.intention === "inscrire" || i.intention === "bloquer") {
    if (!peutAcceder(role, "gerer_reservations")) return { type: "texte", texte: "Ton rôle permet de voir les réservations, pas d'en inscrire ni de bloquer un créneau." };
  }
  if (i.intention === "inscrire") return preparerInscription(cave, { ...i, nom: nomDuTexte(propre, i.nom) }, date, maintenant);
  if (i.intention === "bloquer") {
    const manque = manquePourBloquer(i);
    if (manque || !date) return { type: "texte", texte: manque ?? "Quel jour faut-il bloquer ?" };
    const places = (await placesDuJour(cave, date, maintenant)).places.filter((p) => p.heure === i!.heure && p.etat !== "bloque" && (!i!.offreId || p.offreId === i!.offreId));
    if (!places.length) return { type: "texte", texte: `Il n'y a pas de créneau ouvert ${jour.toLowerCase()} à ${i.heure}.` };
    return {
      type: "bloquer",
      texte: `Je peux bloquer ${jour.toLowerCase()} à ${i.heure}. Les personnes déjà inscrites restent.`,
      cartes: places.map((p) => ({ offreId: p.offreId, offre: p.offre, date, jour, heure: p.heure, inscrits: p.capacite - p.restantes })),
    };
  }
  return { type: "texte", texte: AIDE_ASSISTANT };
}

/**
 * « Ajoute 13 personnes samedi 10h, groupe Bovier » : une seule offre à cette heure, c'est elle ; plusieurs, le vigneron choisit
 * parmi elles (boutons) ; aucune, on le dit. Rien ne s'écrit : on rend une carte à valider.
 */
export async function preparerInscription(cave: Cave, i: Intention, date: string | null, maintenant: Date = new Date()): Promise<ReponseAssistant> {
  const disponibilites = date ? await placesDuJour(cave, date, maintenant) : null;
  const jour = date ? libelleJour(date) : "";
  if (disponibilites?.ferme) return { type: "texte", texte: `La cave est fermée ${jour.toLowerCase()}.` };
  const creneaux = disponibilites?.places ?? [];
  const places = creneaux.filter(p => !refusDuCreneau(p.etat));
  const vise = (p: typeof places[number]) => p.heure === i.heure && (!i.offreId || p.offreId === i.offreId);
  if (!places.some(vise)) {
    const indisponible = creneaux.find(vise);
    if (indisponible) return { type: "texte", texte: refusDuCreneau(indisponible.etat)! };
  }
  if (!i.offreId && date && i.heure) {
    const options = offresDuCreneau(i.heure, places);
    if (options.length === 1) i = { ...i, offreId: options[0].offreId };
    else if (options.length === 0) {
      const heures = [...new Set(places.map((p) => p.heure))];
      return { type: "texte", texte: `Aucune offre n'a de créneau ${jour.toLowerCase()} à ${i.heure}.${heures.length ? ` Ce jour-là, il y a des créneaux à ${heures.join(", ")}.` : " Aucun créneau ce jour-là."}` };
    } else {
      const manqueAilleurs = manquePourInscrire({ ...i, offreId: options[0].offreId });
      if (manqueAilleurs && manqueAilleurs !== "À quel nom ?") return { type: "texte", texte: `${manqueAilleurs} ${EXEMPLE_PHRASE}` };
      return { type: "choisir_offre", texte: `Plusieurs offres ont un créneau ${jour.toLowerCase()} à ${i.heure}. Pour laquelle ?`, options, brouillon: { ...i, date } };
    }
  }
  const manque = manquePourInscrire(i);
  if (manque || !date) return { type: "texte", texte: `${manque ?? "Pour quel jour ?"} ${EXEMPLE_PHRASE}` };
  const c = places.find((p) => p.offreId === i.offreId && p.heure === i.heure);
  if (!c) return { type: "texte", texte: `Il n'y a pas de créneau ${jour.toLowerCase()} à ${i.heure} pour cette offre.` };
  const n = (i.adultes ?? 0) + (i.enfants ?? 0);
  const langue = i.langue && (LANGUES as readonly string[]).includes(i.langue) ? i.langue : LANGUE_DE_SAISIE;
  const libres = c.restantes;
  return {
    type: "inscrire",
    texte: libres === 0 ? "Ce créneau est complet." : libres < n ? `Attention : il ne reste que ${libres} place${libres > 1 ? "s" : ""} à ce créneau, pour ${n} personnes. Tu peux quand même inscrire : c'est toi qui connais ton caveau.` : `J'ai compris ceci. Il reste ${c.restantes} places à ce créneau.`,
    carte: { offreId: c.offreId, offre: c.offre, date, jour, heure: c.heure, adultes: i.adultes ?? 0, enfants: i.enfants ?? 0, nom: i.nom!.trim(), contact: i.contact?.trim() ?? "", langue, restantes: libres, peutForcer: libres < n, remarques: i.remarques },
  };
}
