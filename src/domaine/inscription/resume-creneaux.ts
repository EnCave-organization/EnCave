/**
 * Le résumé du troisième pas, dit en une phrase. Fichier léger : le navigateur l'utilise aussi (pas de zod ici).
 */
import { heureParlee } from "@/domaine/calendrier/format";
import { phraseRendezVous } from "@/domaine/calendrier/phrase-rendez-vous";
import { MESSAGES_PAS } from "./choix";

const minutes = (heure: string) => Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** « Du jeudi au samedi à 10 h et à 16 h. Jusqu'à 8 personnes à chaque fois. Le premier rendez-vous finit à 11 h. » */
export function resumeCreneaux(r: { jours: number[]; heures: string[]; dureeMinutes: number; places: number }): string {
  const horaires = r.jours.flatMap((jour) => r.heures.map((heure) => ({ jour, heure })));
  const phrase = phraseRendezVous({ mode: "reguliers", horaires, dates: [], capacite: r.places }, "");
  if (!phrase) return MESSAGES_PAS.sansHoraire;
  const premiere = [...r.heures].sort()[0];
  return `${phrase} Le premier rendez-vous finit à\u00a0${heureParlee(hhmm(minutes(premiere) + r.dureeMinutes))}.`;
}
