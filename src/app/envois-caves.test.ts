import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

/** Ce qui part au nom d'EnCave, sans cave : le code de connexion, l'alerte d'inscription (coupée pour une démo), la réponse à une cave validée (une démo ne se valide jamais), le bilan du soir. */
const SANS_CAVE = ["src/app/connexion/envoi.ts", "src/app/inscription/cave/alerte.ts", "src/app/valider/courriel.ts", "src/app/api/cron/soir/route.ts"];

/** Lisent seulement le mode pour l'afficher, sans rien envoyer : la phrase « e-mails en test » de la page d'accueil (D-193) et du texte pour les assistants IA. */
const AFFICHE_LE_MODE = ["src/app/(vitrine)/page.tsx", "src/app/llms.txt/route.ts"];

const fichiers = (d: string): string[] =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? fichiers(p) : /\.tsx?$/.test(n) && !/\.test\.tsx?$/.test(n) ? [p] : [];
  });

it("tout envoi au nom d'une cave passe par configPourCave : une démonstration n'écrit à personne", () => {
  const sources = fichiers("src").map((f) => ({ f: f.replaceAll("\\", "/"), texte: readFileSync(f, "utf8") })).filter((x) => x.f !== "src/domaine/notifications/regles.ts");
  const nus = sources.filter(({ texte }) => /\bconfigEnvoi\(/.test(texte.replace(/configPourCave\((?:[\w.]+ \?\? )?configEnvoi\(/g, ""))).map((x) => x.f);
  expect(nus.sort()).toEqual([...SANS_CAVE, ...AFFICHE_LE_MODE].sort());
  // Les seuls fichiers qui remettent un message à Brevo ou à Meta : les quatre du dessus, et deux qui appliquent la règle.
  const envoient = sources.filter(({ texte }) => /@\/connecteurs\/(brevo|whatsapp)\/client"/.test(texte) && /\b(envoyerEmail|envoyerTexte)\b/.test(texte)).map((x) => x.f);
  expect(envoient.sort()).toEqual([...SANS_CAVE, "src/db/demandes.ts", "src/db/notifications.ts"].sort());
  expect(sources.find((x) => x.f === "src/db/demandes.ts")!.texte).toContain("configWhatsAppPourCave(reglageWa, cave.demonstration)");
});
