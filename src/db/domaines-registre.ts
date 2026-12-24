import { readFileSync } from "node:fs";
import { classerRegistre } from "@/domaine/inscription/validation";

async function verifier(domaine: string) {
  const serveur = domaine.endsWith(".ch") ? "rdap.nic.ch" : "rdap.org";
  try {
    const reponse = await fetch("https://" + serveur + "/domain/" + encodeURIComponent(domaine), {
      signal: AbortSignal.timeout(10_000),
      headers: { Accept: "application/rdap+json, application/json" },
    });
    await reponse.body?.cancel();
    if (reponse.status === 404) return "NON ENREGISTRÉ";
    return reponse.ok ? "enregistré" : "à vérifier (HTTP " + reponse.status + ")";
  } catch {
    return "à vérifier (réseau indisponible)";
  }
}

async function main() {
  const reseau = process.argv.includes("--reseau");
  const fiches = classerRegistre(readFileSync("caves/registre.csv", "utf8"));
  const totaux = new Map<string, number>();
  for (const { slug, site, domaine, classe } of fiches) {
    totaux.set(classe, (totaux.get(classe) ?? 0) + 1);
    const etat = reseau && classe === "publiable automatiquement" && domaine ? await verifier(domaine) : "";
    console.log([slug, site ?? "", classe, etat].join("\t"));
  }
  for (const [classe, nombre] of totaux) console.log(classe, nombre);
}

void main();
