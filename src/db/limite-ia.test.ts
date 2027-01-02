// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { creerBaseDeTest } from "./base-de-test";
import type { Base } from "./client";
import { reserverAppelIA, sousLimiteIA } from "./limites";
import { LIMITE_IA, MESSAGE_LIMITE_IA } from "@/domaine/limite-ia";

let b: Base;
let fermer: () => Promise<void>;
beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(() => fermer());

const MAX = LIMITE_IA.appelsParHeure;
const MIDI = new Date("2027-01-02T12:00:00Z");
const plus = (minutes: number) => new Date(MIDI.getTime() + minutes * 60_000);

it("D-205 — des appels lancés tous ensemble ne dépassent pas la limite, et l'autre cave garde la sienne", async () => {
  const [a, autre] = [randomUUID(), randomUUID()];
  const reponses = await Promise.all(Array.from({ length: MAX + 10 }, () => reserverAppelIA("ia", a, MAX, MIDI, b)));
  expect(reponses.filter(Boolean)).toHaveLength(MAX);
  expect(await reserverAppelIA("ia", autre, MAX, MIDI, b)).toBe(true);
  // L'assistant a son propre compte.
  expect(await reserverAppelIA("assistant", a, MAX, MIDI, b)).toBe(true);
});

it("D-205 — un refus ne compte pas : l'IA reprend une heure après l'appel fait", async () => {
  const a = randomUUID();
  expect(await reserverAppelIA("ia", a, 1, MIDI, b)).toBe(true);
  expect(await reserverAppelIA("ia", a, 1, plus(59), b)).toBe(false);
  // Si le refus de 59 comptait, celui-ci serait refusé aussi.
  expect(await reserverAppelIA("ia", a, 1, plus(61), b)).toBe(true);
});

it("D-205 — sousLimiteIA laisse passer l'appel, puis refuse avec l'erreur de l'écran sans appeler l'IA", async () => {
  class Panne extends Error {}
  const a = randomUUID();
  const ia = vi.fn(async (texte: string, langue: string) => `[${langue}] ${texte}`);
  const limitee = sousLimiteIA(a, ia, Panne, b);
  expect(await limitee("Bonjour", "de")).toBe("[de] Bonjour");
  for (let i = 1; i < MAX; i++) await reserverAppelIA("ia", a, MAX, new Date(), b);
  await expect(limitee("Encore", "de")).rejects.toThrow(new Panne(MESSAGE_LIMITE_IA));
  await expect(limitee("Encore", "de")).rejects.toBeInstanceOf(Panne);
  expect(ia).toHaveBeenCalledTimes(1);
});
