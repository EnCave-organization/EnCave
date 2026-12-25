// Signale ce que fait un agent, pour l'étage en direct.
//   node factory/direct/noter.mjs debut <agent> "<mission>" [--pr 12] [--etat reunion]
//   node factory/direct/noter.mjs fin <agent> ["<résultat>"]
//   node factory/direct/noter.mjs relever
// Écrit dans le dossier partagé du Project : un fichier par jour et par thread, plus github.json
// et threads.json, qui réunit les journaux des derniers jours pour que la page n'ait qu'un fichier à ouvrir.
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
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

if (!["debut", "fin", "relever", "reunir"].includes(ordre)) arreter("Ordre attendu : debut, fin ou relever.");
if (["debut", "fin"].includes(ordre) && !projet.equipe.some((a) => a.id === agent)) arreter(`Agent inconnu : ${agent}. Voir page/projet.json.`);
if (ordre === "debut" && !texte) arreter("Il manque la mission, en quelques mots.");
if (pr !== undefined && !/^\d+$/.test(pr)) arreter("--pr attend un numéro.");
if (!["travail", "reunion"].includes(etat)) arreter("--etat attend travail ou reunion.");
if (!existsSync(PARTAGE)) arreter(`Dossier partagé absent (${PARTAGE}) : le direct ne marche que dans un thread du Project.`);

const dossier = join(PARTAGE, projet.direct.dossier);
mkdirSync(dossier, { recursive: true });

if (ordre === "relever") {
  try { reunir(); } catch (erreur) { console.error(`Journaux non réunis : ${erreur.message}`); }
  await releverGithub();
} else if (ordre === "reunir") reunir();
else {
  signaler();
  // GitHub complète : tests, second avis, fusions. Relu à part pour ne pas faire attendre le thread, une fois par minute au plus.
  // Le créneau est pris avant de lancer le relevé : trois agents qui démarrent ensemble n'en font qu'un.
  const creneau = join(dossier, "github.releve");
  const libre = !existsSync(creneau) || Date.now() - statSync(creneau).mtimeMs > 60_000;
  if (libre) writeFileSync(creneau, new Date().toISOString());
  spawn(process.execPath, [fileURLToPath(import.meta.url), libre ? "relever" : "reunir"], { detached: true, stdio: "ignore" }).unref();
}

function signaler() {
  const maintenant = new Date().toISOString();
  const jourDe = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: projet.fuseau, dateStyle: "short" }).format(new Date(d));
  // Une machine = un thread : son journal local suit la mission même si la branche ou le jour changent.
  const local = join(process.env.FACTORY_LOCAL ?? tmpdir(), "factory-thread.json");
  // Deux agents lancés en même temps écrivent à tour de rôle dans la copie locale, puis elle part entière.
  avecVerrou(`${local}.verrou`, () => {
    const { thread, activites: avant } = existsSync(local) ? JSON.parse(readFileSync(local, "utf8")) : { thread: randomUUID().slice(0, 8), activites: [] };
    const activites = ordre === "debut"
      ? commencer(avant, { agent, texte, etat, pr: pr && Number(pr), depot: projet.depot, thread }, maintenant)
      : terminer(avant, { agent, texte }, maintenant);
    const changee = activites.find((a, i) => a !== avant[i]);
    if (!changee) { console.error(`Aucune mission ouverte pour ${agent} : rien à fermer.`); return; }
    writeFileSync(local, JSON.stringify({ thread, activites }));
    // Chaque mission reste dans le fichier du jour où elle a commencé.
    const jour = jourDe(changee.debut);
    mkdirSync(join(dossier, jour), { recursive: true });
    writeFileSync(join(dossier, jour, `${thread}.json`), JSON.stringify({ source: thread, releveLe: maintenant,
      activites: activites.filter((a) => jourDe(a.debut) === jour) }));
    console.log(`${ordre} · ${agent}`);
  });
}

// Une copie en retard ou abîmée n'est pas grave : la page compare les tailles et relit les journaux qui diffèrent.
function reunir() {
  const depuis = new Date(Date.now() - 4 * 86_400_000).toISOString().slice(0, 10), tous = {};
  for (const jour of readdirSync(dossier).filter((j) => /^\d{4}-\d{2}-\d{2}$/.test(j) && j >= depuis)) {
    for (const nom of readdirSync(join(dossier, jour)).filter((n) => n.endsWith(".json"))) {
      const brut = readFileSync(join(dossier, jour, nom));
      try { tous[`${jour}/${nom}`] = { taille: brut.length, contenu: JSON.parse(brut) }; } catch { /* en cours d'écriture */ }
    }
  }
  writeFileSync(join(dossier, "threads.json"), JSON.stringify(tous));
}

async function releverGithub() {
  // Les PR déjà lues restent hors de portée de la page (.cache), qui ne relit que les activités.
  const memoire = join(dossier, "github.cache");
  let avant = null;
  try { avant = JSON.parse(readFileSync(memoire, "utf8")); } catch { /* absente ou abîmée : on relit tout */ }
  try {
    const { prs, ...releve } = await relever(projet, { jours: 3, avant });
    writeFileSync(memoire, JSON.stringify({ prs }));
    writeFileSync(join(dossier, "github.json"), JSON.stringify(releve));
  } catch (erreur) { console.error(`GitHub non relevé : ${erreur.message.split("\n")[0]}`); }
}

function avecVerrou(chemin, faire) {
  for (let essai = 0; ; essai++) {
    try { mkdirSync(chemin); break; } catch (erreur) {
      if (erreur.code !== "EEXIST") throw erreur;
      // Un verrou de plus de cinq secondes appartient à une commande interrompue.
      if (essai >= 100) { rmSync(chemin, { recursive: true, force: true }); essai = 0; }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 50);
    }
  }
  try { faire(); } finally { rmSync(chemin, { recursive: true, force: true }); }
}

function arreter(message) { console.error(message); process.exit(1); }
