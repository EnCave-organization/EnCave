// Monte la vidéo du jour (D-155) : un scénario, des captures et des voix deviennent un MP4 vertical avec sous-titres.
// Usage : node scripts/video-du-jour/monter.mjs <dossier> [--apercu]
//   <dossier>/scenario.json (format dans le README), captures/, voix/1.mp3, 2.mp3… (une par scène, dans l'ordre).
//   Sans voix pour une scène, sa durée vient de la longueur du texte : la vidéo reste lisible en muet.
//   --apercu : une planche d'images fixes (contact-sheet.jpg, chemin affiché), au lieu de la vidéo.
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const VERSION_HYPERFRAMES = "0.10.15"; // la même que le film de démo
const AVANT = 0.5; // silence avant la voix, en secondes
const APRES = 0.7;
const ZOOM = 900 / 390; // une capture de 390 px de large, montrée sur 900
const ici = fileURLToPath(new URL(".", import.meta.url));
const film = `${ici}../demo-video/film/`;

const dossier = process.argv[2] && resolve(process.argv[2]);
if (!dossier) throw new Error("Usage : node scripts/video-du-jour/monter.mjs <dossier> [--apercu]");
const apercu = process.argv.includes("--apercu");
const scenario = JSON.parse(await readFile(`${dossier}/scenario.json`, "utf8"));

const lancer = (cmd, args, options = {}) => execFileSync(cmd, args, { stdio: ["ignore", "pipe", "inherit"], ...options }).toString();
const echapper = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const rond = (n) => Math.round(n * 100) / 100;

/** Découpe le texte lu en sous-titres d'environ 80 signes, coupés aux phrases, puis aux virgules ou aux mots. */
function decouper(texte) {
  const morceaux = [];
  for (const phrase of texte.split(/(?<=[.!?…])\s+/)) {
    let ligne = "";
    for (const bout of phrase.split(/(?<=,)\s+/).flatMap((b) => (b.length > 80 ? b.split(/\s+/) : [b]))) {
      if (ligne && `${ligne} ${bout}`.length > 80) {
        morceaux.push(ligne);
        ligne = bout;
      } else ligne = ligne ? `${ligne} ${bout}` : bout;
    }
    if (ligne) morceaux.push(ligne);
  }
  return morceaux;
}

let t = 0;
const plan = scenario.scenes.map((s, i) => {
  const voix = `${dossier}/voix/${i + 1}.mp3`;
  const avecVoix = existsSync(voix);
  const lu = avecVoix ? Number(lancer("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", voix])) : s.voix.length / 14;
  const debut = t;
  const duree = rond(AVANT + lu + APRES + (i === scenario.scenes.length - 1 ? 1.5 : 0));
  t = rond(t + duree);
  // Chaque sous-titre dure en proportion de sa longueur.
  const lignes = decouper(s.voix);
  const total = lignes.reduce((n, l) => n + l.length, 0);
  let passe = 0;
  const sousTitres = lignes.map((texte) => {
    const c = { texte, debut: rond(debut + AVANT + (lu * passe) / total) };
    passe += texte.length;
    return { ...c, fin: rond(debut + AVANT + (lu * passe) / total) };
  });
  const repartir = (n) => Array.from({ length: n }, (_, k) => rond(debut + AVANT + (lu * k) / n));
  return { debut, duree, voix: avecVoix ? voix : null, sousTitres, ...(s.captures && { images: repartir(s.captures.length) }), ...(s.points && { points: repartir(s.points.length) }) };
});
const DUREE = t;

const scenes = scenario.scenes.map((s, i) => {
  const { debut, duree, sousTitres } = plan[i];
  const premiere = i === 0;
  const derniere = i === scenario.scenes.length - 1;
  const corps = premiere
    ? `<div class="ouverture"><p class="jour">${echapper(scenario.jour)}</p><h1>${echapper(s.titre)}</h1></div>`
    : `<div class="tete"><h2>${echapper(s.titre)}</h2></div>` +
      (s.captures ? `<div class="ecran">${s.captures.map((c) => `<img src="captures/${echapper(c.image)}" style="top: ${Math.round(-(c.haut ?? 0) * ZOOM)}px" alt="" />`).join("")}</div>` : "") +
      (s.points ? `<div class="liste">${s.points.map((p) => `<div>${echapper(p)}</div>`).join("")}</div>` : "");
  const st = sousTitres.map((c) => `<p class="st">${echapper(c.texte)}</p>`).join("");
  const credit = derniere ? `<div class="credit">Musique : « Bossa Antigua », Kevin MacLeod (incompetech.com), CC BY 4.0</div>` : "";
  return `<section id="s${i}" class="clip${premiere || derniere ? " sombre" : ""}" data-start="${debut}" data-duration="${duree}" data-track-index="1"><div class="scene">${corps}${credit}</div><div>${st}</div></section>`;
});

const montage = `${dossier}/.montage/`;
await rm(montage, { recursive: true, force: true });
await mkdir(montage, { recursive: true });
await cp(`${film}fonts`, `${montage}fonts`, { recursive: true });
if (existsSync(`${dossier}/captures`)) await cp(`${dossier}/captures`, `${montage}captures`, { recursive: true });
await cp(`${ici}../../node_modules/gsap/dist/gsap.min.js`, `${montage}gsap.min.js`);
const gabarit = await readFile(`${ici}film.html`, "utf8");
// Le plan est lu par un <script> : « < » y est écrit en échappé, pour qu'aucun texte ne ferme la balise.
const planEcrit = JSON.stringify(plan.map((p) => ({ ...p, voix: undefined }))).replaceAll("<", "\\u003c");
await writeFile(`${montage}index.html`, gabarit.replaceAll("__DUREE__", String(DUREE)).replace("__SCENES__", () => scenes.join("\n")).replace("__PLAN__", () => planEcrit));
await writeFile(`${montage}hyperframes.json`, JSON.stringify({ paths: { assets: "captures" } }));
await writeFile(`${montage}meta.json`, JSON.stringify({ id: "video-du-jour", name: "EnCave, la vidéo du jour" }));

const hf = (...args) => execFileSync("npx", ["--yes", `hyperframes@${VERSION_HYPERFRAMES}`, ...args], { cwd: montage, stdio: "inherit", env: { ...process.env, HYPERFRAMES_SKIP_SKILLS: "1" } });

if (apercu) {
  // La fin de chaque scène : tout y est affiché.
  hf("snapshot", "--at", plan.map((p) => rond(p.debut + p.duree - 1.6)).join(","));
  process.exit(0);
}

hf("render", "--output", `${montage}muette.mp4`, "--fps", "24", "--crf", "26", "--quiet");

// Le son : les voix à leur instant, la musique en boucle et baissée sous la voix.
const parlees = plan.filter((p) => p.voix);
const entrees = ["-stream_loop", "-1", "-i", `${film}musique/bossa-antigua-kevin-macleod.mp3`, ...parlees.flatMap((p) => ["-i", p.voix])];
const format = "aformat=sample_rates=44100:channel_layouts=stereo";
const f = [`[0]${format},atrim=0:${DUREE},afade=t=in:d=1.5,afade=t=out:st=${rond(DUREE - 3)}:d=3,volume=0.45[m]`];
if (parlees.length) {
  parlees.forEach((p, i) => f.push(`[${i + 1}]${format},adelay=${Math.round((p.debut + AVANT) * 1000)}:all=1[v${i}]`));
  f.push(`${parlees.map((_, i) => `[v${i}]`).join("")}amix=inputs=${parlees.length}:normalize=0,apad=whole_dur=${DUREE},asplit[voix][cle]`);
  f.push("[m][cle]sidechaincompress=threshold=0.015:ratio=8:attack=30:release=450[musique]");
  f.push(`[musique][voix]amix=inputs=2:normalize=0,atrim=0:${DUREE},loudnorm=I=-16:TP=-1.5:LRA=11[son]`);
} else f.push("[m]loudnorm=I=-24:TP=-2[son]");
const sortie = `${dossier}/video.mp4`;
lancer("ffmpeg", ["-y", "-loglevel", "error", "-i", `${montage}muette.mp4`, ...entrees, "-filter_complex", f.join(";").replace(/\[(\d+)\]/g, (_, n) => `[${Number(n) + 1}]`), "-map", "0:v", "-map", "[son]", "-c:v", "copy", "-ar", "44100", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", "-t", String(DUREE), sortie]);
console.log(`${sortie} : ${Math.round(DUREE)} s, ${parlees.length} voix sur ${plan.length}`);
