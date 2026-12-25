// Signale ce que fait un agent, pour l'étage en direct.
//   node factory/direct/noter.mjs debut <agent> "<mission>" [--pr 12] [--etat reunion]
//   node factory/direct/noter.mjs fin <agent> ["<résultat>"]
//   node factory/direct/noter.mjs relever
// Écrit dans le dossier partagé du Project : un fichier par jour et par thread, plus github.json.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { commencer, terminer } from "./journal.mjs";
import { relever } from "../collecte/github.mjs";

const projet = JSON.parse(readFileSync(new URL("../page/projet.json", import.meta.url), "utf8"));
const PARTAGE = process.env.FACTORY_PARTAGE ?? "/mnt/project-files/";
const [ordre, agent, ...reste] = process.argv.slice(2);
const option = (nom) => { const i = reste.indexOf(`--${nom}`); return i < 0 ? undefined : reste.splice(i, 2)[1]; };
const pr = option("pr"), etat = option("etat") ?? "travail", texte = reste.join(" ").trim();

if (!["debut", "fin", "relever"].includes(ordre)) arreter("Ordre attendu : debut, fin ou relever.");
if (ordre !== "relever" && !projet.equipe.some((a) => a.id === agent)) arreter(`Agent inconnu : ${agent}. Voir page/projet.json.`);
if (ordre === "debut" && !texte) arreter("Il manque la mission, en quelques mots.");
if (pr !== undefined && !/^\d+$/.test(pr)) arreter("--pr attend un numéro.");
if (!["travail", "reunion"].includes(etat)) arreter("--etat attend travail ou reunion.");
if (!existsSync(PARTAGE)) arreter(`Dossier partagé absent (${PARTAGE}) : le direct ne marche que dans un thread du Project.`);

const dossier = join(PARTAGE, projet.direct.dossier);
mkdirSync(dossier, { recursive: true });
const maintenant = new Date().toISOString();

if (ordre !== "relever") {
  const branche = execFileSync("git", ["-C", fileURLToPath(new URL(".", import.meta.url)), "rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
  const thread = branche.replace(/[^\w-]+/g, "-");
  const jour = new Intl.DateTimeFormat("en-CA", { timeZone: projet.fuseau, dateStyle: "short" }).format(new Date());
  const local = join(tmpdir(), `factory-${jour}-${thread}.json`), partage = join(dossier, jour, `${thread}.json`);
  mkdirSync(join(dossier, jour), { recursive: true });
  // Deux agents lancés en même temps écrivent à tour de rôle dans la copie locale, puis elle part entière.
  avecVerrou(`${local}.verrou`, () => {
    const avant = existsSync(local) ? local : partage;
    const journal = existsSync(avant) ? JSON.parse(readFileSync(avant, "utf8")) : { source: thread, activites: [] };
    const activites = ordre === "debut"
      ? commencer(journal.activites, { agent, texte, etat, pr: pr && Number(pr), depot: projet.depot, thread }, maintenant)
      : terminer(journal.activites, { agent, texte }, maintenant);
    writeFileSync(local, JSON.stringify({ ...journal, releveLe: maintenant, activites }));
    copyFileSync(local, partage);
  });
  console.log(`${ordre} · ${agent}`);
}

// GitHub complète : tests, second avis, fusions. Un relevé de moins d'une minute suffit.
const github = join(dossier, "github.json");
if (ordre === "relever" || !existsSync(github) || Date.now() - statSync(github).mtimeMs > 60_000) {
  try {
    // Les PR déjà lues restent hors de portée de la page (.cache), qui ne relit que les activités.
    const memoire = join(dossier, "github.cache");
    const avant = existsSync(memoire) ? JSON.parse(readFileSync(memoire, "utf8")) : null;
    const { prs, ...releve } = await relever(projet, { jours: 3, avant });
    writeFileSync(memoire, JSON.stringify({ prs }));
    writeFileSync(github, JSON.stringify(releve));
  } catch (erreur) { console.error(`GitHub non relevé : ${erreur.message.split("\n")[0]}`); }
}

function avecVerrou(chemin, faire) {
  for (let essai = 0; ; essai++) {
    try { mkdirSync(chemin); break; } catch (erreur) {
      if (erreur.code !== "EEXIST") throw erreur;
      // Un verrou de plus de cinq secondes appartient à une commande interrompue.
      if (essai >= 100) { rmdirSync(chemin); essai = 0; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try { faire(); } finally { rmdirSync(chemin); }
}

function arreter(message) { console.error(message); process.exit(1); }
