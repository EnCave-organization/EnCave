// Monte et rend le film « Voir une démo » en deux formats (D-102), avec HyperFrames.
// Usage : node scripts/demo-video/monter.mjs [--apercu 2,14,30]
//   sans option : rend public/demo/encave-demo-paysage.mp4 et public/demo/encave-demo-portrait.mp4,
//   et leurs images d'aperçu (.jpg) ;
//   --apercu : seulement des images fixes aux secondes données, dans scripts/demo-video/.montage/.
// Avant : node scripts/demo-video/capturer.mjs (les écrans de la cave de démonstration).
import { cp, mkdir, readFile, rm, writeFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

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
  // Image d'aperçu, montrée avant que la vidéo ne se charge : la scène du visiteur.
  const largeur = nom === "paysage" ? "1280:-2" : "720:-2";
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", "15.5", "-i", mp4, "-frames:v", "1", "-vf", `scale=${largeur}`, "-q:v", "4", `${sortie}encave-demo-${nom}.jpg`]);
}
console.log(apercu ? `Aperçus dans ${montage}` : `Vidéos dans ${sortie} : ${(await readdir(sortie)).join(", ")}`);
