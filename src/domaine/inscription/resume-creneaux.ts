/**
 * Le résumé du troisième pas, dit en une phrase. Fichier léger : le navigateur l'utilise aussi (pas de zod ici).
 */
import { libelleDuree } from "@/domaine/offres/format";
import { MESSAGES_PAS } from "./choix";

const minutes = (heure: string) => Number(heure.slice(0, 2)) * 60 + Number(heure.slice(3, 5));
const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** « 6 créneaux par semaine, de 1 h chacun, 8 places. Le premier finit à 11:00. » */
export function resumeCreneaux(r: { jours: number[]; heures: string[]; dureeMinutes: number; places: number }): string {
  const n = r.jours.length * r.heures.length;
  if (!n) return MESSAGES_PAS.sansHoraire;
  const premiere = [...r.heures].sort()[0];
  return `${n} créneau${n > 1 ? "x" : ""} par semaine, de ${libelleDuree(r.dureeMinutes)} chacun, ${r.places} place${r.places > 1 ? "s" : ""}. Le premier finit à ${hhmm(minutes(premiere) + r.dureeMinutes)}.`;
}
