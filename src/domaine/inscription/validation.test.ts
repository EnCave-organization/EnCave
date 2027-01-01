import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { domaineAdresse } from "./regles";
import { classerRegistre, avisInscription, publicationAutomatique, quandInscrite } from "./validation";

it("la concordance dépend du site du registre et distingue un site absent", () => {
  expect(avisInscription("Cave A", "a", "a@cave.ch", "https://www.cave.ch", true)).toContain("Domaine concordant : oui");
  expect(avisInscription("Cave A", "a", "a@autre.ch", "https://cave.ch", false)).toContain("Domaine concordant : non");
  expect(avisInscription("Cave A", "a", "a@autre.ch", null, false)).toContain("sans site au registre");
});

it("l'alerte précise la décision", () => {
  expect(avisInscription("A", "a", "a@cave.ch", "https://cave.ch", true)).toContain("publiée automatiquement");
  expect(avisInscription("A", "a", "a@gmail.com", null, false)).toContain("en attente");
});

it("une seule fiche, un domaine propre et une session prouvée sont nécessaires", () => {
  const fiche = { slug: "prive", nom: "Privé", site: "https://www.prive.ch" };
  const email = "contact@prive.ch";
  expect(publicationAutomatique(email, true, "Privé", fiche, [fiche])).toBe(true);
  expect(publicationAutomatique(email, false, "Privé", fiche, [fiche])).toBe(false);
  expect(publicationAutomatique(email, true, "Privé", fiche, [fiche, { slug: "autre", site: "https://visites.prive.ch" }])).toBe(false);
  for (const slug of ["bourgeoisie-de-grimentz", "domaine-de-chateauneuf", "sonneur", "satellites-of-love", "caveau-des-vignerons", "bretton", "cave-du-vieux-pressoir-michel-reuse", "cri-du-merle", "orcyre", "philippe-buthet", "christophe-abbet", "les-combes"]) {
    expect(publicationAutomatique(email, true, "Privé", { ...fiche, slug }, [{ ...fiche, slug }])).toBe(false);
  }
});

it("l'alerte respecte la décision même si le domaine concorde", () => {
  expect(avisInscription("A", "a", "a@cave.ch", "https://cave.ch", false)).toContain("en attente");
});

it("compare les noms sans les mentions usuelles mais exige un nom distinctif", () => {
  const fiche = { slug: "mont", nom: "Cave du Clos-Étoilé SA", site: "https://mont.ch" };
  const publie = (nom: string) => publicationAutomatique("a@mont.ch", true, nom, fiche, [fiche]);
  expect(publie(" DOMAINE du Clos   etoile Sàrl")).toBe(true);
  expect(publie("Du Clos-Étoilé S.A.")).toBe(true);
  expect(publie("Du Clos-Étoilé 酒")).toBe(false);
  expect(publie("Cave du Clos Royal")).toBe(false);
  expect(publie("Cave SA")).toBe(false);
  const avis = avisInscription("Clos Royal", "mont", "a@mont.ch", fiche.site, false, fiche.nom);
  expect(avis).toContain("Clos Royal");
  expect(avis).toContain(fiche.nom);
});

it("classe les fiches du CSV sans réseau et repère les sous-domaines partagés", () => {
  const fiches = classerRegistre("slug,nom,site\na,A,\nbretton,B,cavedebretton.ch\nc,C,vs.ch\nd,D,clos.ch\ne,E,www.clos.ch\nf,F,unique.ch");
  expect(fiches.map(f => f.classe)).toEqual(["sans site", "exception connue", "domaine tiers ou partagé",
    "domaine tiers ou partagé", "domaine tiers ou partagé", "publiable automatiquement"]);
  expect(fiches.at(-1)?.domaine).toBe("unique.ch");
});

it("regroupe les adresses de la même cave sans plafonner ensemble les clients des messageries", () => {
  expect(domaineAdresse("a@club.EXEMPLE.co.uk")).toBe("exemple.co.uk");
  expect(domaineAdresse("a@gmail.com")).toBeNull();
  expect(domaineAdresse("a@bluewin.ch")).toBeNull();
});

it("ne publie pas seule une fiche du registre dont le domaine a changé de mains", () => {
  const fiches = classerRegistre(readFileSync("caves/registre.csv", "utf8"));
  const fiche = (slug: string) => fiches.find(f => f.slug === slug);
  for (const slug of ["domaine-tsallin", "tsampehro", "deux-cretes"]) expect(fiche(slug)?.classe).toBe("exception connue");
  for (const slug of ["domaine-tsallin", "deux-cretes"]) expect(fiche(slug)?.site).toBeNull();
  expect(fiche("tsampehro")?.domaine).toBe("clos-tsampehro.com");
});

it("écarte Line Dorsaz et rappelle le précédent dans l'alerte", () => {
  expect(classerRegistre("slug,nom,site\nline-dorsaz,Line Dorsaz,projetdzegne.ch")[0].classe).toBe("exception connue");
  const raison = "Fiche déjà refusée le 24.12.2026";
  expect(avisInscription("A", "a", "a@mont.ch", null, false, "A", raison)).toContain(raison);
});

it("dit quand la cave s'est inscrite, à l'heure suisse", () => {
  const maintenant = new Date("2026-12-26T08:00:00Z");
  expect(quandInscrite(new Date("2026-12-25T23:30:00Z"), maintenant)).toBe("aujourd'hui à 00:30");
  expect(quandInscrite(new Date("2026-12-25T17:05:00Z"), maintenant)).toBe("hier à 18:05");
  expect(quandInscrite(new Date("2026-12-24T08:00:00Z"), maintenant)).toBe("le 24 décembre à 09:00");
});
