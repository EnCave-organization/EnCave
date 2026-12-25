import { demanderJson } from "@/connecteurs/openrouter/client";
import type { Cas } from "./cas";
import { apiEurope } from "./tarifs";

type Tarif = { entree: number; sortie: number };
type Usage = { prompt_tokens: number; completion_tokens: number; cost?: number };
export function cout(u: Usage, t: Tarif) {
  return (u.prompt_tokens * t.entree + u.completion_tokens * t.sortie) / 1e6;
}

type Ligne = {
  cas: Cas; modele: string; valide: boolean; brut: string; suite?: string;
  alertes: string[]; ms: number; usd: number; jetons: string;
};
const sortieMax = 4096; // Raisonnement compris.

export async function jouer(cas: Cas[], modeles: Map<string, Tarif>, budget: number, appel: typeof fetch, cle = "test") {
  if (!Number.isFinite(budget) || budget <= 0) throw new Error("Budget USD positif requis.");
  const lignes: Ligne[] = [];
  let depense = 0, reserve = 0, arret = "";
  // Alterner les modèles pour comparer les mêmes cas même en cas d'arrêt anticipé.
  for (const c of cas) for (const [modele, tarif] of modeles) {
    const debut = performance.now();
    let brut = "", usd = 0, jetons = "?", tentatives = 0;
    const mesurer: typeof fetch = async (_url, init) => {
      const corps = JSON.parse(String(init?.body));
      // Une borne volontairement large pour les textes fixes, le schéma et le gabarit du fournisseur.
      const entreeMax = Buffer.byteLength(String(init?.body)) + 2048;
      const maximum = cout({ prompt_tokens: entreeMax, completion_tokens: sortieMax }, tarif);
      if (!Number.isFinite(maximum) || maximum <= 0 || depense + reserve + maximum > budget) {
        arret = "Budget insuffisant avant " + c.id + " / " + modele;
        throw new Error(arret);
      }
      tentatives++;
      reserve += maximum;
      corps.max_tokens = sortieMax;
      corps.reasoning = { effort: "low" };
      corps.provider.max_price = { prompt: tarif.entree, completion: tarif.sortie, request: 0 };
      corps.provider.require_parameters = true;
      const r = await appel(apiEurope + "/chat/completions", { ...init, redirect: "error", body: JSON.stringify(corps) });
      if (!r.ok) return r; // Garder la réserve, y compris avant un réessai.
      const data = await r.clone().json();
      const contenu = data.choices?.[0]?.message?.content;
      brut = typeof contenu === "string" ? contenu : JSON.stringify(data.choices ?? []);
      const u: Usage | undefined = data.usage;
      if (u && [u.prompt_tokens, u.completion_tokens].every(n => Number.isSafeInteger(n) && n >= 0)) {
        jetons = u.prompt_tokens + "/" + u.completion_tokens;
        usd = cout(u, tarif);
        reserve -= maximum;
        depense += Math.max(usd, Number.isFinite(u.cost) ? u.cost! : 0);
        if (Math.max(usd, u.cost ?? 0) > maximum) arret = "Coût supérieur à la réserve, vérifier le tarif.";
      }
      return r;
    };
    let bilan = null;
    try {
      const valeur = await demanderJson({
        modele, cle, appel: mesurer, nomSchema: c.nomSchema, schema: c.schema, delaiMs: c.delaiMs,
        messages: [{ role: "system", content: c.systeme }, { role: "user", content: c.contenu }],
      });
      bilan = c.verifier(valeur);
    } catch (e) {
      if (!brut) brut = e instanceof Error ? e.message : "Échec";
    }
    if (tentatives) lignes.push({
      cas: c, modele, brut, valide: !!bilan, alertes: bilan?.alertes ?? ["hors schéma ou échec"],
      suite: bilan?.suite, ms: Math.round(performance.now() - debut), usd, jetons,
    });
    if (arret) return { lignes, depense, reserve, arret, cas, modeles, budget };
  }
  return { lignes, depense, reserve, arret, cas, modeles, budget };
}

function cellule(s: string) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll("|", "&#124;").replaceAll("\n", "<br>");
}

export function rapport(r: Awaited<ReturnType<typeof jouer>>) {
  const noms = [...r.modeles.keys()];
  const md = [
    "# Banc IA EnCave", "", r.arret || "Passage terminé.",
    "À relire par un humain · naturel, promesses et attribution des prix adulte/enfant quand le libellé ne précède pas le montant.",
    "Budget " + r.budget + " USD · coût retenu " + r.depense.toFixed(6) + " USD · réserve sans usage " + r.reserve.toFixed(6) + " USD.",
    "", ...[...r.modeles].map(([id, t]) => "- " + id + " · USD par million de jetons (entrée / sortie) " + t.entree + " / " + t.sortie),
    "", "Les erreurs comptent comme invalides. Les alertes portent sur les sorties valides. Les coûts par tâche sont estimés hors usages manquants.",
    "", "| Modèle | Tâche | Valides / essais | Avec alerte | Médiane ms | Max ms | USD |", "|---|---|---|---|---|---|---|",
  ];
  for (const modele of noms) for (const t of new Set(r.cas.map(c => c.tache))) {
    const ls = r.lignes.filter(l => l.modele === modele && l.cas.tache === t);
    if (!ls.length) continue;
    const temps = ls.map(l => l.ms).sort((a, b) => a - b);
    const n = temps.length;
    const med = (temps[Math.floor((n - 1) / 2)] + temps[Math.floor(n / 2)]) / 2;
    const valides = ls.filter(l => l.valide);
    md.push("| " + [modele, t, valides.length + "/" + n + " (" + Math.round(100 * valides.length / n) + "%)",
      valides.filter(l => l.alertes.length).length, med, temps[n - 1], ls.reduce((s, l) => s + l.usd, 0).toFixed(6)].join(" | ") + " |");
  }
  for (const c of r.cas) {
    const lignes = r.lignes.filter(l => l.cas === c);
    if (!lignes.length) {
      md.push("", "## " + c.id, "", "Non exécuté pour tous les modèles.");
      continue;
    }
    md.push("", "## " + c.id, "", cellule(c.contenu), "", "Attendu · " + c.consigne, "",
      "| " + noms.join(" | ") + " |", "|" + "---|".repeat(noms.length),
      "| " + noms.map(m => {
        const l = lignes.find(l => l.modele === m);
        if (!l) return "Non exécuté";
        return cellule([l.alertes.join(", ") || "OK", l.ms + " ms · jetons entrée/sortie " + l.jetons,
          l.brut, l.suite].filter(Boolean).join("\n"));
      }).join(" | ") + " |");
  }
  return md.join("\n") + "\n";
}
