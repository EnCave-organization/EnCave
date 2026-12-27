import { describe, expect, it } from "vitest";
import { LANGUES } from "@/domaine/offres/choix";
import { EDITEUR } from "@/lib/editeur";
import { PRESTATAIRES } from "@/lib/prestataires";
import { sectionsConfidentialite } from "./confidentialite";

const cave = { nom: "Cave des Trois Murets", raisonSociale: "Claire Dubuis", adresse: "Chemin des Murets 3, 1926 Fully", email: "cave@example.ch", telephone: null as string | null };
const texte = (langue: (typeof LANGUES)[number], c = cave) => sectionsConfidentialite(c, langue).flatMap((s) => [s.titre, ...s.lignes]).join("\n");

describe("La politique de confidentialité du visiteur", () => {
  it.each(LANGUES)("%s : la cave responsable, son contact, celui d'EnCave et chaque prestataire", (langue) => {
    const t = texte(langue);
    for (const attendu of ["Claire Dubuis", cave.adresse, cave.email, EDITEUR.email, ...PRESTATAIRES.map((p) => p.nom[langue])]) expect(t).toContain(attendu);
  });

  it("en allemand et en anglais : aucun mot de français", () => {
    for (const langue of ["de", "en"] as const) expect(texte(langue)).not.toMatch(/données|réservation|\bvous\b|\bvotre\b|héberge|société|États/);
  });

  it("chaque langue dit les mêmes sections, avec le même nombre de lignes", () => {
    const forme = (l: (typeof LANGUES)[number]) => sectionsConfidentialite(cave, l).map((s) => s.lignes.length);
    expect(forme("de")).toEqual(forme("fr"));
    expect(forme("en")).toEqual(forme("fr"));
  });

  it("avec un téléphone, l'e-mail de la cave n'est pas publié ; sans raison sociale, le nom de la cave", () => {
    const t = texte("fr", { ...cave, raisonSociale: "", telephone: "027 746 00 00" });
    expect(t).toContain("Téléphone : 027 746 00 00");
    expect(t).not.toContain(cave.email);
    expect(t).toContain("Cave des Trois Murets est responsable");
  });
});
