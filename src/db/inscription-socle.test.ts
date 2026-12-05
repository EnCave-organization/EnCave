// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, limitesAcces, modelesOffre } from "./schema";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";

let b: Base;
let fermer: () => Promise<void>;
beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
});
afterAll(() => fermer());

describe("migration 0016 : socle de l'inscription (D-099)", () => {
  it("trois modèles d'offre, lisibles par le rôle applicatif sans cave déclarée, jamais modifiables", async () => {
    const lus = await b.transaction(async (tx) => {
      await tx.execute(sql`set local role encave_app`);
      return tx.select().from(modelesOffre).orderBy(modelesOffre.position);
    });
    expect(lus.map((m) => [m.position, m.type, m.modeDisponibilite, m.prixCentimes])).toEqual([
      [1, "degustation", "reguliers", 2500],
      [2, "visite", "reguliers", 3500],
      [3, "groupe", "sur_demande", 4500],
    ]);
    await expect(
      b.transaction(async (tx) => {
        await tx.execute(sql`set local role encave_app`);
        await tx.execute(sql`update modeles_offre set prix_centimes = 1`);
      }),
    ).rejects.toThrow();
  });

  it("les limites par adresse IP restent fermées au rôle applicatif", async () => {
    await b.insert(limitesAcces).values({ type: "code", empreinte: "abc" });
    await expect(
      b.transaction(async (tx) => {
        await tx.execute(sql`set local role encave_app`);
        await tx.select().from(limitesAcces);
      }),
    ).rejects.toThrow();
  });

  it("une cave existante garde ses valeurs : origine manuelle, aucune fiche du registre, liste vide", async () => {
    const id = crypto.randomUUID();
    await avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "ancienne", nom: "Ancienne", adresse: "Fully", ...REGLAGES_DEPART_CAVE }), b);
    const [c] = await avecCave(id, (tx) => tx.select().from(caves), b).then((l) => l.filter((x) => x.id === id));
    expect(c.origine).toBe("manuelle");
    expect(c.registreSlug).toBeNull();
    expect(c.pasOuverts).toEqual([]);
  });

  it("un jour d'ouverture hors de 1 à 7 est refusé", async () => {
    const id = crypto.randomUUID();
    await expect(
      avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "jour-faux", nom: "x", adresse: "x", joursOuverture: [0, 8], ...REGLAGES_DEPART_CAVE }), b),
    ).rejects.toThrow();
  });
});
