import { tmpdir } from "node:os";
import { join } from "node:path";
import { controleRdap, type CacheRdap } from "./rdap";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { classerRegistre } from "@/domaine/inscription/validation";

async function main() {
  const reseau = process.argv.includes("--reseau");
  const fichier = join(tmpdir(), "encave-rdap-v1.json");
  const cache: CacheRdap = reseau && existsSync(fichier) ? JSON.parse(readFileSync(fichier, "utf8")) : {};
  const verifier = controleRdap(cache);
  const bilan = { "enregistré": 0, "non enregistré": 0, "non vérifié": 0 };
  const fiches = classerRegistre(readFileSync("caves/registre.csv", "utf8"));
  const totaux = new Map<string, number>();
  for (const { slug, site, domaine, classe } of fiches) {
    totaux.set(classe, (totaux.get(classe) ?? 0) + 1);
    const etat = reseau && classe === "publiable automatiquement" && domaine ? await verifier(domaine) : "";
    if (etat) {
      bilan[etat]++;
      if (etat !== "non vérifié") {
        const provisoire = fichier + "." + process.pid;
        writeFileSync(provisoire, JSON.stringify(cache), { mode: 0o600 });
        renameSync(provisoire, fichier);
      }
    }
    console.log([slug, site ?? "", classe, etat].join("\t"));
  }
  for (const [classe, nombre] of totaux) console.log(classe, nombre);
  if (reseau) console.log("Enregistrés", bilan["enregistré"], "· non enregistrés", bilan["non enregistré"], "· non vérifiés", bilan["non vérifié"]);
}

void main();
