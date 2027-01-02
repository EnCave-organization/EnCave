// @vitest-environment node
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it } from "vitest";
import { creerBaseDeTest } from "./base-de-test";
import type { Base } from "./client";
import { reserverAppelIA } from "./limites";
import { LIMITE_IA } from "@/domaine/limite-ia";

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

it("D-205 — un refus ne compte pas : l'IA reprend une heure après les appels faits", async () => {
  const a = randomUUID();
  for (let i = 0; i < MAX; i++) await reserverAppelIA("ia", a, MAX, MIDI, b);
  expect(await reserverAppelIA("ia", a, MAX, plus(59), b)).toBe(false);
  expect(await reserverAppelIA("ia", a, MAX, plus(61), b)).toBe(true);
});
