// Monte et rend le film « Voir une démo » en deux formats (D-103), avec HyperFrames.
// Usage : node scripts/demo-video/monter.mjs [--apercu 2,14,30 | --son]
//   sans option : rend public/demo/encave-demo-paysage.mp4 et public/demo/encave-demo-portrait.mp4,
//   et leurs images d'aperçu (.jpg) ;
//   --apercu : seulement des images fixes aux secondes données, dans scripts/demo-video/.montage/ ;
//   --son : seulement la bande-son (son.mjs), reposée sur les vidéos déjà rendues, sans refaire l'image.
// Avant : node scripts/demo-video/capturer.mjs (les écrans de la cave de démonstration).
import { cp, mkdir, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mixer } from "./son.mjs";

const VERSION_HYPERFRAMES = "0.10.15"; // épinglée : le même film se rend pareil dans six mois
const ici = fileURLToPath(new URL(".", import.meta.url));
const racine = fileURLToPath(new URL("../../", import.meta.url));
const montage = `${ici}.montage/`;
const sortie = `${racine}public/demo/`;

const FORMATS = {
  paysage: { L: 1920, H: 1080, souris: ["1500px", "520px", "1060px", "818px"] },
  portrait: { L: 1080, H: 1920, souris: ["820px", "1320px", "268px", "1690px"] },
};

const i = process.argv.indexOf("--apercu");
const apercu = i > 0 ? process.argv[i + 1] : null;
const sonSeulement = process.argv.includes("--son");

/** Pose la bande-son sur une vidéo rendue (l'image est copiée telle quelle). */
async function sonoriser(mp4) {
  const son = `${montage}son.m4a`;
  await mkdir(montage, { recursive: true });
  await mixer(`${ici}film/`, `${montage}son/`, son);
  const muette = `${montage}muette.mp4`;
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mp4, "-map", "0:v", "-c", "copy", muette]);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", muette, "-i", son, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "copy", "-shortest", "-movflags", "+faststart", mp4]);
}

if (sonSeulement) {
  for (const nom of Object.keys(FORMATS)) await sonoriser(`${sortie}encave-demo-${nom}.mp4`);
  console.log("Bande-son posée sur les deux vidéos.");
  process.exit(0);
}
const gabarit = await readFile(`${ici}film/film.html`, "utf8");
await mkdir(sortie, { recursive: true });

for (const [nom, f] of Object.entries(FORMATS)) {
  const dossier = `${montage}${nom}/`;
  await rm(dossier, { recursive: true, force: true });
  await mkdir(dossier, { recursive: true });
  await cp(`${ici}film/captures`, `${dossier}captures`, { recursive: true });
  await cp(`${ici}film/fonts`, `${dossier}fonts`, { recursive: true });
  await cp(`${racine}node_modules/gsap/dist/gsap.min.js`, `${dossier}gsap.min.js`);
  const [x0, y0, x1, y1] = f.souris;
  const html = gabarit
    .replaceAll("__FORMAT__", nom)
    .replaceAll("__L__", String(f.L))
    .replaceAll("__H__", String(f.H))
    .replace('"__SOURIS_X0__"', `"${x0}"`)
    .replace('"__SOURIS_Y0__"', `"${y0}"`)
    .replace('"__SOURIS_X1__"', `"${x1}"`)
    .replace('"__SOURIS_Y1__"', `"${y1}"`);
  await writeFile(`${dossier}index.html`, html);
  await writeFile(`${dossier}hyperframes.json`, JSON.stringify({ paths: { assets: "captures" } }, null, 2));
  await writeFile(`${dossier}meta.json`, JSON.stringify({ id: `encave-demo-${nom}`, name: `EnCave démo ${nom}` }, null, 2));

  const hf = (...args) => execFileSync("npx", ["--yes", `hyperframes@${VERSION_HYPERFRAMES}`, ...args], { cwd: dossier, stdio: "inherit", env: { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" } });
  if (apercu) {
    hf("snapshot", "--at", apercu);
    continue;
  }
  const mp4 = `${sortie}encave-demo-${nom}.mp4`;
  // 30 images par seconde et un débit plafonné : la vidéo reste légère pour un téléphone en 4G.
  hf("render", "--output", mp4, "--fps", "30", "--crf", "26", "--quiet");
  await sonoriser(mp4);
  // Image d'aperçu, montrée avant que la vidéo ne se charge : la scène du visiteur.
  const largeur = nom === "paysage" ? "1280:-2" : "720:-2";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "15.5", "-i", mp4, "-frames:v", "1", "-vf", `scale=${largeur}`, "-q:v", "4", `${sortie}encave-demo-${nom}.jpg`]);
}
console.log(apercu ? `Aperçus dans ${montage}` : `Vidéos dans ${sortie} : ${(await readdir(sortie)).join(", ")}`);
