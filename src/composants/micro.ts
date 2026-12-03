/** Le premier format que le navigateur sait enregistrer parmi ceux que l'IA sait lire (E1.8, E6.7). */
import { REGLES_DICTEE } from "@/domaine/offres/dictee";

export function formatEnregistrement(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const types = Object.keys(REGLES_DICTEE.formats).flatMap((t) => (t === "audio/webm" ? [`${t};codecs=opus`, t] : [t]));
  return types.find((t) => MediaRecorder.isTypeSupported(t));
}
