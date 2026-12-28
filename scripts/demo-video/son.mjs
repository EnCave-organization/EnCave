// La bande-son du film « Voir une démo » (D-104) : voix off, musique de fond et bruitages, mixés par ffmpeg.
// Les instants suivent le minutage de film/film.html (touchers .tap, glissements, alerte) : à changer ensemble.
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";

/** Voix off (MiniMax Speech 2.8 HD par Treg, voix French_MaleNarrator) : fichier, départ en secondes, texte lu. */
export const VOIX = [
  { fichier: "v1.mp3", debut: 0.6, texte: "Une réservation, de votre site à votre agenda." },
  { fichier: "v2.mp3", debut: 5.3, texte: "Sur votre site, un bouton Réserver. Une ligne à coller, c'est tout." },
  { fichier: "v3.mp3", debut: 11.8, texte: "Le visiteur choisit sa dégustation, le jour, l'heure, le nombre de personnes. En français, en allemand ou en anglais. C'est réservé, et confirmé tout de suite." },
  { fichier: "v4.mp3", debut: 27.4, texte: "Vous êtes à la vigne ? L'alerte arrive par e-mail. C'est déjà dans l'agenda." },
  { fichier: "v5.mp3", debut: 34.9, texte: "Un e-mail en allemand ? L'assistant le lit, trouve un créneau libre et prépare la réponse. Vous relisez, vous envoyez." },
  { fichier: "v6.mp3", debut: 47.5, texte: "Le jour J, la liste est prête. Arrivé, d'un geste." },
  { fichier: "v7.mp3", debut: 54.0, texte: "EnCave. Toi à la vigne, tes agents au bureau." },
];

/** Bruitages fabriqués par ffmpeg (aucun fichier tiers) : un toucher, un glissement, une alerte, une réussite. */
const BRUITS = {
  toucher: ["-f", "lavfi", "-i", "sine=f=1800:d=0.05,volume=0.6", "-f", "lavfi", "-i", "anoisesrc=d=0.03:c=white:a=0.5", "-filter_complex", "[1]highpass=f=3000[n];[0][n]amix=inputs=2:normalize=0,afade=t=out:st=0.005:d=0.045"],
  glisse: ["-f", "lavfi", "-i", "anoisesrc=d=0.6:c=pink:a=0.6", "-af", "bandpass=f=1200:w=900,afade=t=in:d=0.25,afade=t=out:st=0.3:d=0.3,volume=0.7"],
  alerte: ["-f", "lavfi", "-i", "sine=f=1318.5:d=1.2", "-f", "lavfi", "-i", "sine=f=1975.5:d=1.2", "-filter_complex", "[0]volume=0.35,afade=t=out:st=0:d=1.2:curve=exp[a];[1]volume=0.25,adelay=110,afade=t=out:st=0.11:d=1.0:curve=exp[b];[a][b]amix=inputs=2:normalize=0"],
  reussite: ["-f", "lavfi", "-i", "sine=f=1046.5:d=0.9", "-f", "lavfi", "-i", "sine=f=1568:d=0.9", "-filter_complex", "[0]volume=0.25,afade=t=out:st=0:d=0.9:curve=exp[a];[1]volume=0.22,adelay=90,afade=t=out:st=0.09:d=0.8:curve=exp[b];[a][b]amix=inputs=2:normalize=0"],
};

/** Les bruitages dans le temps du film : clic de souris, touchers, glissements d'écran, alerte, réservation faite, réponse envoyée. */
export const REPERES = [
  ["toucher", 8.9], ["toucher", 13.6], ["glisse", 13.95], ["toucher", 16.8], ["glisse", 17.15], ["toucher", 19.8], ["glisse", 20.15],
  ["glisse", 23.35], ["reussite", 23.9], ["alerte", 28.2], ["toucher", 30.4], ["glisse", 30.75], ["toucher", 36.6], ["glisse", 36.95],
  ["toucher", 43.6], ["reussite", 44.1], ["toucher", 50.6],
];

const DUREE = 60;

/** Fabrique la bande-son (AAC) du film dans `sortie`, à partir des fichiers de `film/`. */
export async function mixer(dossierFilm, travail, sortie) {
  await mkdir(travail, { recursive: true });
  for (const [nom, args] of Object.entries(BRUITS)) {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...args, "-ar", "44100", "-ac", "2", `${travail}${nom}.wav`]);
  }
  const entrees = ["-i", `${dossierFilm}musique/disco-french-touch.mp3`];
  for (const v of VOIX) entrees.push("-i", `${dossierFilm}voix/${v.fichier}`);
  for (const [nom] of REPERES) entrees.push("-i", `${travail}${nom}.wav`);

  const ms = (s) => Math.round(s * 1000);
  const f = [];
  VOIX.forEach((v, i) => f.push(`[${i + 1}]aformat=sample_rates=44100:channel_layouts=stereo,adelay=${ms(v.debut)}|${ms(v.debut)}[v${i}]`));
  f.push(`${VOIX.map((_, i) => `[v${i}]`).join("")}amix=inputs=${VOIX.length}:normalize=0,volume=1.0,apad=whole_dur=${DUREE},asplit[voix][cle]`);
  REPERES.forEach(([nom, t], i) => {
    const gain = nom === "toucher" ? 0.9 : nom === "glisse" ? 0.35 : 0.55;
    f.push(`[${i + 1 + VOIX.length}]volume=${gain},adelay=${ms(t)}|${ms(t)}[b${i}]`);
  });
  f.push(`${REPERES.map((_, i) => `[b${i}]`).join("")}amix=inputs=${REPERES.length}:normalize=0,apad=whole_dur=${DUREE}[bruits]`);
  // Musique : elle entre tout de suite, finit en fondu, et baisse sous la voix (compression par la voix) sans disparaître.
  f.push(`[0]aformat=sample_rates=44100:channel_layouts=stereo,atrim=0:${DUREE},afade=t=in:d=0.4,afade=t=out:st=${DUREE - 2.5}:d=2.5,volume=0.5[m]`);
  f.push(`[m][cle]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=280:makeup=1[musique]`);
  f.push(`[musique][voix][bruits]amix=inputs=3:normalize=0,atrim=0:${DUREE},loudnorm=I=-16:TP=-1.5:LRA=11`);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", ...entrees, "-filter_complex", f.join(";"), "-ar", "44100", "-c:a", "aac", "-b:a", "128k", sortie]);
}
