import { afterEach, expect, it, vi } from "vitest";
import { peutValiderCaves } from "./alertes";

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["alertes@encave.ch", " Alertes@EnCave.ch ", true],
  ["alertes@encave.ch", "autre@encave.ch", false],
  ["alertes@encave.ch", "", false],
  ["alertes@encave.ch", null, false],
  ["", "", false],
  ["", "alertes@encave.ch", false],
  // Le code d'une adresse d'essai s'affiche à l'écran : elle ne peut jamais valider.
  ["sam@encave.example", "sam@encave.example", false],
])("boîte « %s », connecté « %s » : %s", (boite, email, attendu) => {
  vi.stubEnv("ENCAVE_EMAIL_ALERTES", boite);
  expect(peutValiderCaves(email)).toBe(attendu);
});
