// @vitest-environment node
import { expect, it, vi } from "vitest";
import type { Transaction } from "./client";
import { chiffrerDemande, reservationDeLaCave } from "./reservations";

it("compare la date après SELECT FOR UPDATE et refuse aussi une version vide", async () => {
  const id = "2ce0aa70-6035-4fca-951d-a9d544fdcfee";
  const r = { id, modifieeLe: new Date("2026-12-24T12:00:01Z") };
  const verrouiller = vi.fn(async () => [r]);
  const tx = {
    select: () => ({ from: () => ({ where: () => ({ for: verrouiller }) }) }),
  } as unknown as Transaction;
  await expect(reservationDeLaCave(tx, id, "2026-12-24T12:00:00.000Z")).rejects.toThrow(/entre-temps/);
  expect(verrouiller).toHaveBeenCalledWith("update");
  await expect(reservationDeLaCave(tx, id, "")).rejects.toThrow(/entre-temps/);
  expect(await reservationDeLaCave(tx, id, r.modifieeLe.toISOString())).toBe(r);
});

it.each([-500, 0, 10_000_001])("refuse le prix de %i centimes avant toute écriture", async prix => {
  await expect(chiffrerDemande("cave", "demande", prix)).rejects.toThrow(/100 000 CHF/);
});
