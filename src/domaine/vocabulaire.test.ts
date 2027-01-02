import { readdirSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

/** Les seuls fichiers qui gardent le mot, et pourquoi. */
const PERMIS = new Set([
  "db/seed.ts", // remplace le mot dans les démos déjà créées
  "domaine/assistant/conversation.ts", // demande à l'assistant de ne pas l'écrire
  "domaine/inscription/validation.ts", // le nom d'une vraie cave
  "domaine/offres/dictee.ts", // un vigneron peut le dire
  "domaine/offres/traduction.ts", // une cave peut l'avoir écrit
  "domaine/reservations/choix.ts", // l'ancien nom d'un motif déjà enregistré
]);

it("D-201 — EnCave n'écrit pas « caveau » : en Valais, on dit « cave » ou « carnotzet »", () => {
  const fautifs = readdirSync("src", { recursive: true, encoding: "utf8" })
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !PERMIS.has(f))
    .filter((f) => /\bcaveaux?\b/i.test(readFileSync(`src/${f}`, "utf8")));
  expect(fautifs).toEqual([]);
});
