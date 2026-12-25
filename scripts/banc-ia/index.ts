import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative, isAbsolute } from "node:path";
import { parseArgs } from "node:util";
import { tarifsEurope } from "./tarifs";
import { cas } from "./cas";
import { jouer, rapport } from "./banc";

async function lancer() {
  const cle = process.env.OPENROUTER_API_KEY?.trim();
  if (!cle) throw new Error("OPENROUTER_API_KEY manque dans le processus. Aucun appel effectué.");
  const args = process.argv.slice(2);
  const { values } = parseArgs({
    args: args[0] === "--" ? args.slice(1) : args,
    options: { modeles: { type: "string" }, taches: { type: "string" }, "budget-usd": { type: "string", default: "2" } },
  });
  const budget = Number(values["budget-usd"]);
  if (!Number.isFinite(budget) || budget <= 0) throw new Error("Budget USD positif requis.");
  const liste = (s: string) => [...new Set(s.split(",").map(v => v.trim()))];
  const ids = liste(values.modeles ?? "");
  if (ids.some(id => !/^[\w.-]+\/[\w.-]+$/.test(id))) throw new Error("--modeles fournisseur/modele,... requis.");
  const taches = liste(values.taches ?? cas.map(c => c.tache).join(","));
  if (taches.some(t => !cas.some(c => c.tache === t))) throw new Error("Tâche inconnue.");
  const chemin = relative(process.cwd(), tmpdir());
  if (!isAbsolute(chemin) && !chemin.startsWith("..")) throw new Error("Le dossier temporaire doit être hors du dépôt.");
  const dossier = await mkdtemp(join(tmpdir(), "encave-ia-"));
  const fichier = join(dossier, "rapport.md");
  const modeles = await tarifsEurope(ids);
  const resultat = await jouer(cas.filter(c => taches.includes(c.tache)), modeles, budget, fetch, cle);
  await writeFile(fichier, rapport(resultat), { flag: "wx" });
  console.log(fichier);
  if (resultat.arret) throw new Error(resultat.arret);
}

lancer().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
