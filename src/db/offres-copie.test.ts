// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves } from "./schema";
import { archiverOffre, creerOffre, dupliquerOffre, publierOffre, restaurerOffre, trouverCave, type Cave } from "./offres";
import { chargerCalendrier, contexteDe } from "./calendrier";
import { dateLocale } from "@/domaine/calendrier/heure";
import { resumerCalendrier } from "@/domaine/calendrier/regles";
import { groupeCatalogue, titreOffre } from "@/domaine/offres/regles";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";

let b: Base;
let fermer: () => Promise<void>;
let cave: Cave;

const saisie = (titre: string) =>
  schemaSaisieOffre.parse({
    type: "degustation",
    titre,
    description: "Six vins.",
    modePrix: "par_personne",
    prix: "25",
    prixEnfant: "",
    duree: "60",
    personnesMin: "2",
    personnesMax: "12",
    languesParlees: ["fr"],
    confirmation: "immediate",
    delaiMinHeures: "2",
    annulationGratuiteHeures: "24",
    lieu: "Au caveau",
    infosPratiques: "",
    options: [],
  });

/** La liste des offres telle que la page la range : titre et groupe de chaque offre. */
async function liste(): Promise<Record<string, string>> {
  const { offres, dispo } = await chargerCalendrier(cave.id, b);
  const maintenant = new Date();
  const resumes = resumerCalendrier(offres, dispo, contexteDe(cave, maintenant), dateLocale(maintenant), cave.horizonJours);
  return Object.fromEntries(offres.map((o) => [titreOffre(o), groupeCatalogue(resumes.get(o.id)!.etat)]));
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ id, slug: "cave-copie", nom: "Cave copie", adresse: "x", ...REGLAGES_DEPART_CAVE }), b);
  cave = (await trouverCave("cave-copie", b))!;
}, 60_000);
afterAll(async () => fermer?.());

describe("4.2 : dupliquer, archiver, désarchiver : la copie reste à sa place", () => {
  it("la copie d'une offre apparaît dans « À régler » ; archiver puis désarchiver l'original ne la fait pas disparaître", async () => {
    const id = await creerOffre(cave, saisie("Visite A"), b);
    await publierOffre(cave, id, ["de", "en"], b);
    await dupliquerOffre(cave.id, id, b);
    expect(await liste()).toMatchObject({ "Visite A (copie)": "a_regler" });
    await archiverOffre(cave.id, id, b);
    expect(await liste()).toMatchObject({ "Visite A": "archivees", "Visite A (copie)": "a_regler" });
    await restaurerOffre(cave.id, id, b);
    expect(await liste()).toMatchObject({ "Visite A (copie)": "a_regler" });
  });

  it("archiver puis désarchiver la copie : elle revient dans « À régler », pas ailleurs", async () => {
    const id = await creerOffre(cave, saisie("Visite B"), b);
    const copie = await dupliquerOffre(cave.id, id, b);
    await archiverOffre(cave.id, copie, b);
    expect((await liste())["Visite B (copie)"]).toBe("archivees");
    await restaurerOffre(cave.id, copie, b);
    expect((await liste())["Visite B (copie)"]).toBe("a_regler");
  });

  it("dupliquer deux fois donne deux copies distinctes", async () => {
    const id = await creerOffre(cave, saisie("Visite C"), b);
    await dupliquerOffre(cave.id, id, b);
    await dupliquerOffre(cave.id, id, b);
    const { offres } = await chargerCalendrier(cave.id, b);
    expect(offres.filter((o) => titreOffre(o).startsWith("Visite C (copie)"))).toHaveLength(2);
  });
});
