import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Audit n° 16 — Seul `exigerAccesAction` empêche une personne d'une cave d'agir sur une autre cave.
 * Chaque action exportée d'un fichier « use server » du back-office et des premiers pas doit y passer,
 * directement ou par une fonction du même fichier qui l'appelle (`cave()`, `faire()`…). Une action oubliée fait échouer ce test.
 */
function fichiers(dossier: string): string[] {
  return readdirSync(dossier).flatMap((n) => {
    const p = join(dossier, n);
    if (statSync(p).isDirectory()) return fichiers(p);
    return /\.tsx?$/.test(n) && !n.includes(".test.") ? [p] : [];
  });
}

/** Les morceaux du fichier, un par déclaration de premier niveau : nom, exportée ou non, texte. */
function declarations(source: string) {
  const re = /^(export )?(?:async )?(?:function|const) (\w+)/gm;
  const debuts = [...source.matchAll(re)];
  return debuts.map((m, i) => ({ nom: m[2], exportee: !!m[1], texte: source.slice(m.index, debuts[i + 1]?.index ?? source.length) }));
}

const actionsServeur = ["src/app/cave", "src/app/premiers-pas"].flatMap(fichiers).filter((f) => /^["']use server["']/.test(readFileSync(f, "utf8")));

describe("audit n° 16 — chaque action du back-office contrôle l'accès", () => {
  it("les fichiers d'actions sont trouvés", () => {
    expect(actionsServeur.length).toBeGreaterThan(10);
  });

  for (const f of actionsServeur) {
    it(f, () => {
      const decl = declarations(readFileSync(f, "utf8"));
      // Les fonctions du fichier qui contrôlent l'accès, elles-mêmes ou par une autre qui le fait.
      const gardes = new Set<string>(["exigerAccesAction"]);
      for (let change = true; change; ) {
        change = false;
        for (const d of decl) {
          if (!gardes.has(d.nom) && [...gardes].some((g) => new RegExp(`\\b${g}\\(`).test(d.texte.slice(d.nom.length)))) {
            gardes.add(d.nom);
            change = true;
          }
        }
      }
      const sansControle = decl.filter((d) => d.exportee && /^export async function/.test(d.texte) && !gardes.has(d.nom)).map((d) => d.nom);
      expect(sansControle, `actions sans exigerAccesAction dans ${f}`).toEqual([]);
    });
  }
});
