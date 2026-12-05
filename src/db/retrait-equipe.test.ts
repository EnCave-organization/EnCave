// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves } from "./schema";
import { ajouterMembre, dernierRetrait, retirerMembre, listerMembres } from "./connexion";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";

let b: Base;
let fermer: () => Promise<void>;
let caveId: string;

async function nouvelleCave(slug: string, nom: string): Promise<string> {
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ id, slug, nom, adresse: "x", ...REGLAGES_DEPART_CAVE }), b);
  return id;
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveId = await nouvelleCave("trois-murets-test", "Cave des Trois Murets");
  await ajouterMembre(caveId, { email: "claire@trois-murets.example", nom: "Claire", role: "proprietaire" }, b);
});
afterAll(() => fermer());

describe("2.6 : une adresse retirée d'une équipe le sait après son code", () => {
  it("une adresse retirée de l'équipe retrouve le nom de la cave qui l'a retirée", async () => {
    const id = await ajouterMembre(caveId, { email: "Sophie@trois-murets.example", nom: "Sophie", role: "accueil" }, b);
    expect(await dernierRetrait("sophie@trois-murets.example", b)).toBeNull();
    await retirerMembre(caveId, id, b);
    const r = await dernierRetrait("SOPHIE@trois-murets.example", b);
    expect(r?.caveNom).toBe("Cave des Trois Murets");
    expect(r?.le).toBeInstanceOf(Date);
  });

  it("une adresse qui n'a jamais été dans une équipe ne ressemble à rien : null", async () => {
    expect(await dernierRetrait("inconnue@exemple.ch", b)).toBeNull();
  });

  it("une adresse remise dans l'équipe n'est plus signalée comme retirée", async () => {
    const id = await ajouterMembre(caveId, { email: "paul@trois-murets.example", nom: "Paul", role: "bureau" }, b);
    await retirerMembre(caveId, id, b);
    expect((await dernierRetrait("paul@trois-murets.example", b))?.caveNom).toBe("Cave des Trois Murets");
    await ajouterMembre(caveId, { email: "paul@trois-murets.example", nom: "Paul", role: "bureau" }, b);
    expect(await dernierRetrait("paul@trois-murets.example", b)).toBeNull();
  });

  it("le dernier retrait gagne quand l'adresse a été retirée de deux caves", async () => {
    const autre = await nouvelleCave("autre-cave", "Autre Cave");
    await ajouterMembre(autre, { email: "chef@autre.ch", nom: "Chef", role: "proprietaire" }, b);
    const a = await ajouterMembre(caveId, { email: "lou@exemple.ch", nom: "Lou", role: "bureau" }, b);
    const c = await ajouterMembre(autre, { email: "lou@exemple.ch", nom: "Lou", role: "bureau" }, b);
    await retirerMembre(caveId, a, b);
    await new Promise((r) => setTimeout(r, 15));
    await retirerMembre(autre, c, b);
    expect((await dernierRetrait("lou@exemple.ch", b))?.caveNom).toBe("Autre Cave");
  });

  it("retirer quelqu'un ne change rien pour les autres membres", async () => {
    expect((await listerMembres(caveId, b)).map((m) => m.email)).toContain("claire@trois-murets.example");
  });
});
