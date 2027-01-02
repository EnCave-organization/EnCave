// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, membres, offres, offreDates, offreHoraires, offresIncompatibles, offreTextes, journal, reservations, visiteurs } from "./schema";
import { definirIncompatibles } from "./calendrier";
import {
  ajouterPhoto,
  archiverOffre,
  choisirPhotoPrincipale,
  creerOffre,
  creerOffreAvecCreneaux,
  OffreDejaCreee,
  OffreIncomplete,
  OffreIntrouvable,
  OffrePerimee,
  dicterOffre,
  dupliquerOffre,
  enregistrerOffre,
  listerOffres,
  lireOffre,
  proposerTraduction,
  publierOffre,
  restaurerOffre,
  retirerPhoto,
  trouverCave,
  type Cave,
} from "./offres";
import { lireModule } from "./en-ligne";
import { remettreDemoAZero, RemiseRefusee, semer } from "./seed";
import { schemaSaisieOffre, type SaisieOffre } from "@/domaine/offres/saisie";
import { DicteeImpossible, type ExtraitDictee, type Remplisseur, type Transcripteur } from "@/domaine/offres/dictee";
import { PhotoRefusee, REGLES_PHOTOS, type Stockage } from "@/domaine/offres/photos";
import { TraductionImpossible, type Traducteur } from "@/domaine/offres/traduction";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;

const reglages = {
  langues: ["fr", "de", "en"] as ("fr" | "de" | "en")[],
  offreTypeDefaut: "visite" as const,
  offreModePrixDefaut: "par_personne" as const,
  offreDureeMinutesDefaut: 75,
  offrePersonnesMinDefaut: 3,
  offrePersonnesMaxDefaut: 9,
  offreConfirmationDefaut: "par_la_cave" as const,
  offreDelaiMinHeuresDefaut: 5,
  offreAnnulationHeuresDefaut: 36,
  ageMaxEnfant: 12,
  horizonJours: 180,
  demandeDelaiHeures: 48,
};

async function nouvelleCave(slug: string, adresse: string): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(id, (tx) => tx.insert(caves).values({ id, slug, nom: slug, adresse, ...reglages }), b);
  return (await trouverCave(slug, b))!;
}

function saisie(modif: Partial<Record<keyof SaisieOffre, unknown>> = {}) {
  return schemaSaisieOffre.parse({
    type: "degustation",
    titre: "Dégustation",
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
    options: [{ nom: "Planchette", prix: "18" }],
    ...modif,
  });
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("cave-a", "Rue A 1, 1926 Fully");
  caveB = await nouvelleCave("cave-b", "Rue B 2, 1950 Sion");
}, 60_000);

afterAll(async () => fermer?.());

describe("E1.1 — créer, modifier, dupliquer, archiver", () => {
  it("créer : un brouillon avec son texte français relu et ses options", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const o = await lireOffre(caveA.id, id, b);
    expect(o?.statut).toBe("brouillon");
    expect(o?.textes).toEqual([{ langue: "fr", titre: "Dégustation", description: "Six vins.", etat: "relu" }]);
    expect(o?.options).toMatchObject([{ nom: "Planchette", prixCentimes: 1800 }]);
    expect(o?.languesPubliees).toEqual(["fr", "de", "en"]);
  });

  it("E1.6 et E1.9 : une nouvelle offre prend les langues publiées de la cave", async () => {
    const id = await creerOffre(caveB, saisie(), b);
    expect((await lireOffre(caveB.id, id, b))?.languesPubliees).toEqual(reglages.langues);
  });

  it("enregistrer, publier, archiver : une option inchangée garde son identifiant, une option changée en prend un neuf", async () => {
    const verre = { nom: "Verre gravé", prix: "9" };
    const id = await creerOffre(caveA, saisie({ options: [{ nom: "Planchette", prix: "18" }, verre] }), b);
    const lire = async () => (await lireOffre(caveA.id, id, b))!.options;
    const [planchette, grave] = await lire();
    await enregistrerOffre(caveA, id, saisie({ prix: "30", options: [{ nom: "Planchette", prix: "18" }, verre] }), b);
    await publierOffre(caveA, id, ["de", "en"], b);
    await archiverOffre(caveA.id, id, b);
    await restaurerOffre(caveA.id, id, b);
    expect(await lire()).toEqual([planchette, grave]);
    // Réordonnées, avec une nouvelle : les anciennes suivent leur identifiant.
    await enregistrerOffre(caveA, id, saisie({ options: [verre, { nom: "Raclette", prix: "25" }, { nom: "Planchette", prix: "18" }] }), b);
    const ordre = await lire();
    expect(ordre.map((o) => o.nom)).toEqual(["Verre gravé", "Raclette", "Planchette"]);
    expect([ordre[0].id, ordre[2].id]).toEqual([grave.id, planchette.id]);
    // Un autre prix n'est plus l'option que le visiteur a lue ; une option retirée disparaît.
    await enregistrerOffre(caveA, id, saisie({ options: [{ nom: "Planchette", prix: "20" }] }), b);
    const [chere, ...reste] = await lire();
    expect(reste).toEqual([]);
    expect(chere).toMatchObject({ nom: "Planchette", prixCentimes: 2000 });
    expect(chere.id).not.toBe(planchette.id);
  });

  it("dupliquer : la copie a ses propres options, l'original garde les siennes", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const [avant] = (await lireOffre(caveA.id, id, b))!.options;
    const copie = (await lireOffre(caveA.id, await dupliquerOffre(caveA.id, id, b), b))!;
    expect(copie.options[0].id).not.toBe(avant.id);
    expect((await lireOffre(caveA.id, id, b))!.options).toEqual([avant]);
  });

  it("modifier le prix d'une offre : nouvelle valeur, date de modification avancée", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const avant = (await lireOffre(caveA.id, id, b))!;
    await enregistrerOffre(caveA, id, saisie({ prix: "30" }), b);
    const apres = (await lireOffre(caveA.id, id, b))!;
    expect(apres.prixCentimes).toBe(3000);
    expect(apres.modifieeLe.getTime()).toBeGreaterThanOrEqual(avant.modifieeLe.getTime());
  });

  it("publier : refusé tant que l'allemand et l'anglais manquent ; accepté en les retirant explicitement", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const refus = await publierOffre(caveA, id, [], b);
    expect(refus.ok).toBe(false);
    expect((await lireOffre(caveA.id, id, b))?.statut).toBe("brouillon");
    const ok = await publierOffre(caveA, id, ["de", "en"], b);
    expect(ok.ok).toBe(true);
    const o = await lireOffre(caveA.id, id, b);
    expect(o?.statut).toBe("publiee");
    expect(o?.languesPubliees).toEqual(["fr"]);
  });

  it("E1.7 : une traduction écrite par la cave permet de publier dans cette langue", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await enregistrerOffre(caveA, id, saisie({ traductions: [
      { langue: "de", titre: "Degustation", description: "Sechs Weine.", etat: "relu" },
      { langue: "en", titre: "Tasting", description: "", etat: "a_relire" },
    ] }), b);
    const refus = await publierOffre(caveA, id, [], b);
    expect(refus.ok || refus.languesARelire).toEqual(["en"]);
    expect((await publierOffre(caveA, id, ["en"], b)).ok).toBe(true);
    expect((await lireOffre(caveA.id, id, b))?.languesPubliees).toEqual(["fr", "de"]);
  });

  it("republier repart des langues de la cave : une langue retirée puis traduite revient", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await publierOffre(caveA, id, ["de", "en"], b);
    await enregistrerOffre(caveA, id, saisie({ traductions: [
      { langue: "de", titre: "Degustation", description: "", etat: "relu" },
    ] }), b);
    await publierOffre(caveA, id, ["en"], b);
    expect((await lireOffre(caveA.id, id, b))?.languesPubliees).toEqual(["fr", "de"]);
  });

  it("dupliquer : un brouillon « (copie) », l'original intact", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await publierOffre(caveA, id, ["de", "en"], b);
    const copie = await dupliquerOffre(caveA.id, id, b);
    const c = (await lireOffre(caveA.id, copie, b))!;
    expect(c.statut).toBe("brouillon");
    expect(c.textes[0].titre).toBe("Dégustation (copie)");
    expect(c.options).toMatchObject([{ nom: "Planchette", prixCentimes: 1800 }]);
    expect((await lireOffre(caveA.id, id, b))?.statut).toBe("publiee");
  });

  it("archiver : la ligne existe toujours ; remettre en service : retrouve son statut", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await publierOffre(caveA, id, ["de", "en"], b);
    await archiverOffre(caveA.id, id, b);
    const archivee = (await lireOffre(caveA.id, id, b))!;
    expect(archivee.archiveeLe).not.toBeNull();
    expect(archivee.statut).toBe("publiee");
    await restaurerOffre(caveA.id, id, b);
    const remise = (await lireOffre(caveA.id, id, b))!;
    expect(remise.archiveeLe).toBeNull();
    expect(remise.statut).toBe("publiee");
  });

  it("traçabilité : chaque action est notée au journal de la cave", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await archiverOffre(caveA.id, id, b);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(sql`objet_id = ${id}`), b);
    expect(lignes.map((l) => l.action)).toEqual(["creee", "archivee"]);
  });

  it("E1.2 : un type inconnu est refusé par la base", async () => {
    await expect(
      avecCave(caveA.id, (tx) => tx.execute(sql`insert into offres (cave_id, type, mode_prix, personnes_min, personnes_max, langues_parlees, langues_publiees, confirmation, delai_min_heures, annulation_gratuite_heures, mode_disponibilite) values (${caveA.id}, 'concert', 'gratuit', 1, 1, '{fr}', '{fr}', 'immediate', 0, 0, 'reguliers')`), b),
    ).rejects.toThrow();
  });
});

describe("E1.7 — l'IA propose l'allemand et l'anglais", () => {
  const fauxTraducteur: Traducteur = async (t, vers) => ({ titre: `[${vers}] ${t.titre}`, description: `[${vers}] ${t.description}`, lieu: `[${vers}] ${t.lieu}`, options: t.options.map((x) => `[${vers}] ${x}`) });
  const enPanne: Traducteur = async () => {
    throw new TraductionImpossible("L'IA n'a pas répondu à temps.");
  };

  it("la proposition arrive « à relire » et ne permet pas de publier avant relecture", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await proposerTraduction(caveA.id, id, "de", fauxTraducteur, b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o.textes.find((t) => t.langue === "de")).toEqual({
      langue: "de", titre: "[de] Dégustation", description: "[de] Six vins.", etat: "a_relire", lieu: "[de] Au caveau", options: ["[de] Planchette"],
    });
    const refus = await publierOffre(caveA, id, ["en"], b);
    expect(refus.ok || refus.languesARelire).toEqual(["de"]);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(sql`objet_id = ${id}`), b);
    expect(lignes.map((l) => l.action)).toContain("traduction_proposee");
  });

  it("remplace la proposition précédente de la même langue, sans toucher aux autres", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await proposerTraduction(caveA.id, id, "en", fauxTraducteur, b);
    await enregistrerOffre(caveA, id, saisie({ titre: "Visite", traductions: [
      { langue: "en", titre: "[en] Dégustation", description: "[en] Six vins.", etat: "relu" },
    ] }), b);
    await proposerTraduction(caveA.id, id, "en", fauxTraducteur, b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o.textes.filter((t) => t.langue === "en")).toEqual([
      { langue: "en", titre: "[en] Visite", description: "[en] Six vins.", etat: "a_relire", lieu: "[en] Au caveau", options: ["[en] Planchette"] },
    ]);
    expect(o.textes.find((t) => t.langue === "fr")?.titre).toBe("Visite");
  });

  it("les options voyagent avec la traduction ; un nom français changé la fait relire (D-091)", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await proposerTraduction(caveA.id, id, "de", fauxTraducteur, b);
    const de = { langue: "de" as const, titre: "[de] Dégustation", description: "[de] Six vins.", lieu: "[de] Au caveau", etat: "relu" as const, options: ["Brettchen"] };
    await enregistrerOffre(caveA, id, saisie({ traductions: [de] }), b);
    expect((await lireOffre(caveA.id, id, b))!.textes.find((t) => t.langue === "de")).toMatchObject({ etat: "relu", options: ["Brettchen"] });
    await enregistrerOffre(caveA, id, saisie({ options: [{ nom: "Planchette valaisanne", prix: "18" }], traductions: [de] }), b);
    expect((await lireOffre(caveA.id, id, b))!.textes.find((t) => t.langue === "de")?.etat).toBe("a_relire");
  });

  it("si l'IA échoue, rien n'est écrit", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await expect(proposerTraduction(caveA.id, id, "de", enPanne, b)).rejects.toThrow(/à temps/);
    expect((await lireOffre(caveA.id, id, b))!.textes.map((t) => t.langue)).toEqual(["fr"]);
  });

  it("un texte enregistré pendant que l'IA écrit n'est pas remplacé par sa proposition", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const lent: Traducteur = async (t, langue) => {
      await enregistrerOffre(caveA, id, saisie({ traductions: [{ langue: "de", titre: "Von Hand", description: "", lieu: "", etat: "relu" }] }), b);
      return fauxTraducteur(t, langue);
    };
    await expect(proposerTraduction(caveA.id, id, "de", lent, b)).rejects.toBeInstanceOf(TraductionImpossible);
    expect((await lireOffre(caveA.id, id, b))!.textes.find((t) => t.langue === "de")).toMatchObject({ titre: "Von Hand", etat: "relu" });
  });

  it("sans titre français, pas d'appel à l'IA", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await avecCave(caveA.id, (tx) => tx.update(offreTextes).set({ titre: " " }).where(sql`offre_id = ${id}`), b);
    let appels = 0;
    const compte: Traducteur = async (t, v) => (appels++, fauxTraducteur(t, v));
    await expect(proposerTraduction(caveA.id, id, "de", compte, b)).rejects.toBeInstanceOf(TraductionImpossible);
    expect(appels).toBe(0);
  });

  it("A ne peut pas faire traduire une offre de B", async () => {
    const idB = await creerOffre(caveB, saisie(), b);
    await expect(proposerTraduction(caveA.id, idB, "de", fauxTraducteur, b)).rejects.toThrow(/n'existe pas/);
    expect((await lireOffre(caveB.id, idB, b))!.textes).toHaveLength(1);
  });
});

describe("E1.6 — photos d'une offre", () => {
  function fauxStockage() {
    const fichiers = new Set<string>();
    let n = 0;
    const stockage: Stockage & { fichiers: Set<string>; enPanne?: boolean } = {
      fichiers,
      async deposer(chemin) {
        if (stockage.enPanne) throw new Error("stockage indisponible");
        const url = `https://stockage.test/${chemin}-${n++}`;
        fichiers.add(url);
        return url;
      },
      async supprimer(url) {
        fichiers.delete(url);
      },
    };
    return stockage;
  }
  const jpeg = (octets = 1000) => new Blob([new Uint8Array(octets)], { type: "image/jpeg" });

  it("ajouter : la première photo est la principale, rangée sous la cave et l'offre", async () => {
    const st = fauxStockage();
    const id = await creerOffre(caveA, saisie(), b);
    await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o.photos).toHaveLength(2);
    expect(o.photos[0].url).toContain(`caves/${caveA.id}/offres/${id}/photo.jpg`);
    expect(o.photos[0].url).toMatch(/-0$/);
  });

  it("choisir la principale la met en premier", async () => {
    const st = fauxStockage();
    const id = await creerOffre(caveA, saisie(), b);
    await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    const [p1, p2] = (await lireOffre(caveA.id, id, b))!.photos;
    await choisirPhotoPrincipale(caveA.id, id, p2.id, b);
    expect((await lireOffre(caveA.id, id, b))!.photos.map((p) => p.id)).toEqual([p2.id, p1.id]);
  });

  it("refuse un format inconnu, une photo trop lourde, et au-delà du maximum ; rien n'est déposé", async () => {
    const st = fauxStockage();
    const id = await creerOffre(caveA, saisie(), b);
    await expect(ajouterPhoto(caveA.id, id, new Blob(["x"], { type: "image/gif" }), st, b)).rejects.toBeInstanceOf(PhotoRefusee);
    await expect(ajouterPhoto(caveA.id, id, jpeg(REGLES_PHOTOS.poidsMaxOctets + 1), st, b)).rejects.toThrow(/trop lourde/);
    for (let i = 0; i < REGLES_PHOTOS.maxParOffre; i++) await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    await expect(ajouterPhoto(caveA.id, id, jpeg(), st, b)).rejects.toThrow(/au plus/);
    expect(st.fichiers.size).toBe(REGLES_PHOTOS.maxParOffre);
  });

  it("si le stockage échoue, rien n'est écrit", async () => {
    const st = fauxStockage();
    st.enPanne = true;
    const id = await creerOffre(caveA, saisie(), b);
    await expect(ajouterPhoto(caveA.id, id, jpeg(), st, b)).rejects.toThrow(/indisponible/);
    expect((await lireOffre(caveA.id, id, b))!.photos).toEqual([]);
  });

  it("retirer supprime le fichier, sauf s'il sert encore à une copie de l'offre", async () => {
    const st = fauxStockage();
    const id = await creerOffre(caveA, saisie(), b);
    await ajouterPhoto(caveA.id, id, jpeg(), st, b);
    const copie = await dupliquerOffre(caveA.id, id, b);
    const [p] = (await lireOffre(caveA.id, id, b))!.photos;
    const [pc] = (await lireOffre(caveA.id, copie, b))!.photos;
    expect(pc.url).toBe(p.url);
    await retirerPhoto(caveA.id, id, p.id, st, b);
    expect((await lireOffre(caveA.id, id, b))!.photos).toEqual([]);
    expect(st.fichiers.has(p.url)).toBe(true);
    await retirerPhoto(caveA.id, copie, pc.id, st, b);
    expect(st.fichiers.has(p.url)).toBe(false);
  });

  it("A ne peut ni ajouter, ni retirer, ni réordonner les photos de B", async () => {
    const st = fauxStockage();
    const idB = await creerOffre(caveB, saisie(), b);
    await ajouterPhoto(caveB.id, idB, jpeg(), st, b);
    const [p] = (await lireOffre(caveB.id, idB, b))!.photos;
    await expect(ajouterPhoto(caveA.id, idB, jpeg(), st, b)).rejects.toThrow(/n'existe pas/);
    await expect(retirerPhoto(caveA.id, idB, p.id, st, b)).rejects.toThrow(/n'existe pas/);
    await expect(choisirPhotoPrincipale(caveA.id, idB, p.id, b)).rejects.toThrow(/n'existe pas/);
    const idA = await creerOffre(caveA, saisie(), b);
    await expect(retirerPhoto(caveA.id, idA, p.id, st, b)).rejects.toThrow(/n'existe pas/);
    expect((await lireOffre(caveB.id, idB, b))!.photos).toHaveLength(1);
    expect(st.fichiers.has(p.url)).toBe(true);
  });
});

describe("E1.8 — dicter une offre", () => {
  const audio = new Blob([new Uint8Array(2000)], { type: "audio/webm;codecs=opus" });
  const dit = "Un apéro le vendredi au caveau, trente-cinq francs par tête, entre six et seize personnes.";
  const transcrire: Transcripteur = async () => dit;
  const remplir: Remplisseur = async (): Promise<ExtraitDictee> => ({
    type: "evenement", titre: "Apéro du vendredi", description: "Trois vins.", modePrix: "par_personne",
    prixFrancs: 35, prixEnfantFrancs: null, dureeMinutes: 90, personnesMin: 6, personnesMax: 16,
    lieu: null, infosPratiques: null, languesParlees: ["fr"], horaires: [{ jour: 5, heure: "18:00" }], options: [{ nom: "Planchette", prixFrancs: 18 }],
  });

  it("crée un brouillon rempli par l'IA, garde la dictée et la note au journal", async () => {
    const id = await dicterOffre(caveA, audio, transcrire, remplir, b);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o).toMatchObject({ statut: "brouillon", type: "evenement", prixCentimes: 3500, personnesMin: 6, personnesMax: 16, dictee: dit, lieu: caveA.adresse });
    expect(o.options).toMatchObject([{ nom: "Planchette", prixCentimes: 1800 }]);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(sql`objet_id = ${id}`), b);
    expect(lignes.map((l) => l.action)).toEqual(["dictee"]);
    expect(await lireOffre(caveB.id, id, b)).toBeNull();
  });

  it("si l'IA échoue, rien n'est écrit ; un enregistrement vide n'appelle pas l'IA", async () => {
    const avant = (await listerOffres(caveA.id, b)).length;
    const panne: Remplisseur = async () => {
      throw new DicteeImpossible("L'IA n'a pas répondu à temps.");
    };
    await expect(dicterOffre(caveA, audio, transcrire, panne, b)).rejects.toThrow(/à temps/);
    let appels = 0;
    const compte: Transcripteur = async () => (appels++, dit);
    await expect(dicterOffre(caveA, new Blob([], { type: "audio/webm" }), compte, remplir, b)).rejects.toThrow(/vide/);
    expect(appels).toBe(0);
    expect((await listerOffres(caveA.id, b)).length).toBe(avant);
  });

  it("les heures dictées deviennent des créneaux réguliers, même pour un événement ; un groupe reste sur demande", async () => {
    const heures = async (type: ExtraitDictee["type"]) => {
      const id = await dicterOffre(caveA, audio, transcrire, async () => ({ ...(await remplir(dit)), type }), b);
      return (await avecCave(caveA.id, (tx) => tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, id)), b)).map((h) => [h.jour, h.heure]);
    };
    expect(await heures("degustation")).toEqual([[5, "18:00"]]);
    expect(await heures("evenement")).toEqual([[5, "18:00"]]);
    expect(await heures("groupe")).toEqual([]);
  });

  it("une copie d'une offre dictée n'emporte pas la dictée", async () => {
    const id = await dicterOffre(caveA, audio, transcrire, remplir, b);
    const copie = await dupliquerOffre(caveA.id, id, b);
    expect((await lireOffre(caveA.id, copie, b))!.dictee).toBeNull();
  });
});

describe("Cloisonnement entre caves", () => {
  it("la cave A ne voit aucune offre de B", async () => {
    const idB = await creerOffre(caveB, saisie({ titre: "Offre de B" }), b);
    const listeA = await listerOffres(caveA.id, b);
    expect(listeA.length).toBeGreaterThan(0);
    expect(listeA.find((o) => o.id === idB)).toBeUndefined();
    expect(await lireOffre(caveA.id, idB, b)).toBeNull();
  });

  it("A ne peut ni modifier, ni publier, ni dupliquer, ni archiver une offre de B", async () => {
    const idB = await creerOffre(caveB, saisie({ titre: "Intacte" }), b);
    await expect(enregistrerOffre(caveA, idB, saisie({ titre: "Volée" }), b)).rejects.toThrow(/n'existe pas/);
    await expect(publierOffre(caveA, idB, ["de", "en"], b)).rejects.toThrow(/n'existe pas/);
    await expect(dupliquerOffre(caveA.id, idB, b)).rejects.toThrow(/n'existe pas/);
    await expect(archiverOffre(caveA.id, idB, b)).rejects.toThrow(/n'existe pas/);
    const o = (await lireOffre(caveB.id, idB, b))!;
    expect(o.textes[0].titre).toBe("Intacte");
    expect(o.archiveeLe).toBeNull();
  });

  it("une requête directe de A sur les lignes de B ne touche rien", async () => {
    const idB = await creerOffre(caveB, saisie(), b);
    const r = await avecCave(caveA.id, (tx) => tx.update(offres).set({ lieu: "piraté" }).where(sql`id = ${idB}`).returning(), b);
    expect(r).toHaveLength(0);
    const textes = await avecCave(caveA.id, (tx) => tx.select().from(offreTextes).where(sql`offre_id = ${idB}`), b);
    expect(textes).toHaveLength(0);
  });

  it("A ne peut pas écrire une ligne au nom de B", async () => {
    await expect(
      avecCave(caveA.id, (tx) => tx.execute(sql`insert into offres (cave_id, type, mode_prix, personnes_min, personnes_max, langues_parlees, langues_publiees, confirmation, delai_min_heures, annulation_gratuite_heures, mode_disponibilite) values (${caveB.id}, 'visite', 'gratuit', 1, 1, '{fr}', '{fr}', 'immediate', 0, 0, 'reguliers')`), b),
    ).rejects.toMatchObject({ cause: { message: expect.stringMatching(/row-level security/) } });
  });

  it("sans cave déclarée, aucune offre n'est visible (échoue fermé)", async () => {
    const lignes = await sansCave((tx) => tx.select().from(offres), b);
    expect(lignes).toHaveLength(0);
  });

  it("A ne peut pas modifier la fiche de la cave B", async () => {
    const r = await avecCave(caveA.id, (tx) => tx.update(caves).set({ nom: "volé" }).where(sql`id = ${caveB.id}`).returning(), b);
    expect(r).toHaveLength(0);
  });

  it("toute table avec cave_id a la sécurité au niveau des lignes activée et forcée", async () => {
    const r = await b.execute(sql`
      select c.relname, c.relrowsecurity, c.relforcerowsecurity
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'
        and (exists (select 1 from information_schema.columns k where k.table_name = c.relname and k.column_name = 'cave_id') or c.relname = 'caves')`);
    expect(r.rows.length).toBeGreaterThanOrEqual(5);
    for (const t of r.rows) {
      // `membres` (D-075) : RLS activée mais pas forcée. La connexion lit l'équipe par adresse e-mail, avant toute cave
      // déclarée, avec la connexion propriétaire ; sous `encave_app`, elle reste cloisonnée (connexion.test.ts, « chaque cave ne voit que son équipe »).
      if (t.relname === "membres") expect(t).toMatchObject({ relrowsecurity: true });
      else expect(t).toMatchObject({ relrowsecurity: true, relforcerowsecurity: true });
    }
  });
});

describe("Seed de démonstration", () => {
  it("crée la Cave des Trois Murets et ses offres, une seule fois", async () => {
    const id = await semer(b);
    await semer(b);
    const liste = await listerOffres(id, b);
    expect(liste.length).toBe(7);
    expect(liste.filter((o) => o.archiveeLe)).toHaveLength(1);
    expect(liste.filter((o) => o.statut === "brouillon")).toHaveLength(1);
  });

  it("D-081 : remettre la démo à zéro efface les essais et rend l'état de départ", async () => {
    const id = await semer(b);
    const avant = await avecCave(id, (tx) => tx.select({ id: reservations.id }).from(reservations), b);
    // Des traces d'essais : une offre, un visiteur, une personne ajoutée, une couleur changée.
    await creerOffre((await trouverCave("trois-murets", b))!, saisie({ titre: "TEST offre" }), b);
    await avecCave(id, async (tx) => {
      await tx.insert(visiteurs).values({ caveId: id, nom: "TEST visiteur", email: "test@example.com", langue: "fr" });
      await tx.insert(membres).values({ caveId: id, email: "saison@example.com", nom: "Saison", role: "accueil" });
      await tx.update(caves).set({ couleur: "#123456", lienAvisGoogle: "https://g.page/x", paiementCompte: "acct_test_demo", paiementPret: true }).where(eq(caves.id, id));
    }, b);

    await remettreDemoAZero(id, b);

    const liste = await listerOffres(id, b);
    expect(liste.flatMap((o) => o.textes.map((t) => t.titre))).not.toContain("TEST offre");
    expect(liste.length).toBe(7);
    const lu = await avecCave(id, async (tx) => ({
      visiteurs: await tx.select({ nom: visiteurs.nom }).from(visiteurs),
      membres: await tx.select({ email: membres.email }).from(membres),
      reservations: await tx.select({ id: reservations.id }).from(reservations),
      cave: (await tx.select().from(caves).where(eq(caves.id, id)))[0],
    }), b);
    expect(lu.visiteurs.map((v) => v.nom)).not.toContain("TEST visiteur");
    expect(lu.membres.map((m) => m.email).sort()).toEqual(["claire@trois-murets.example", "lea@trois-murets.example", "pierre@trois-murets.example"]);
    expect(lu.reservations.length).toBe(avant.length);
    expect(lu.cave).toMatchObject({ couleur: "#8a1c2c", lienAvisGoogle: "", demonstration: true, slug: "trois-murets" });
    // Le compte Stripe de test relié à la démo survit à la remise à zéro.
    expect(lu.cave).toMatchObject({ paiementCompte: "acct_test_demo", paiementPret: true });
  });

  it("D-081 : une vraie cave ne se remet jamais à zéro", async () => {
    await creerOffre(caveA, saisie({ titre: "Offre de la vraie cave" }), b);
    await expect(remettreDemoAZero(caveA.id, b)).rejects.toBeInstanceOf(RemiseRefusee);
    expect((await listerOffres(caveA.id, b)).flatMap((o) => o.textes.map((t) => t.titre))).toContain("Offre de la vraie cave");
  });
});

describe("Refonte (D-088) — une nouvelle offre arrive avec ses créneaux", () => {
  it("enregistre l'offre, son mode, ses heures et ses incompatibilités en une fois", async () => {
    const autre = await creerOffre(caveA, saisie({ titre: "Autre offre" }), b);
    const id = await creerOffreAvecCreneaux(
      caveA,
      saisie({ titre: "Avec créneaux" }),
      { mode: "reguliers", horaires: [{ jour: 6, heure: "10:00" }, { jour: 7, heure: "10:00" }], dates: [], incompatibles: [autre] },
      b,
    );
    const lu = await avecCave(
      caveA.id,
      async (tx) => ({
        offre: (await tx.select().from(offres).where(eq(offres.id, id)))[0],
        horaires: await tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, id)),
        incompatibles: await tx.select().from(offresIncompatibles),
      }),
      b,
    );
    expect(lu.offre.statut).toBe("brouillon");
    expect(lu.offre.modeDisponibilite).toBe("reguliers");
    expect(lu.horaires.map((h) => `${h.jour}|${h.heure}`).sort()).toEqual(["6|10:00", "7|10:00"]);
    expect(lu.incompatibles.some((p) => [p.offreA, p.offreB].includes(id) && [p.offreA, p.offreB].includes(autre))).toBe(true);
  });

  it("le même envoi reçu deux fois (réseau coupé) ne crée qu'une offre", async () => {
    const creneaux = { mode: "reguliers" as const, horaires: [{ jour: 6, heure: "10:00" }], dates: [], incompatibles: [] };
    const cle = crypto.randomUUID();
    const essais = await Promise.allSettled([1, 2].map(() => creerOffreAvecCreneaux(caveA, saisie({ titre: "Envoyée deux fois" }), creneaux, b, { cle })));
    expect(essais.map((e) => e.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(essais.find((e) => e.status === "rejected")).toMatchObject({ reason: expect.any(OffreDejaCreee) });
    await expect(creerOffre(caveA, saisie({ titre: "Envoyée deux fois" }), b, { cle })).rejects.toThrow(OffreDejaCreee);
    expect((await listerOffres(caveA.id, b)).filter((o) => o.id === cle)).toHaveLength(1);
    // La clé d'une autre cave ne montre ni ne change rien chez elle.
    await expect(creerOffre(caveB, saisie({ titre: "Intrus" }), b, { cle, reessai: true })).rejects.toThrow(OffreDejaCreee);
    expect(await lireOffre(caveB.id, cle, b)).toBeNull();
    expect((await lireOffre(caveA.id, cle, b))!.textes[0].titre).toBe("Envoyée deux fois");
  });

  it("réessayer après une coupure enregistre ce qui a été écrit depuis, sauf si l'offre a été touchée entre-temps", async () => {
    const cle = crypto.randomUUID();
    const creneaux = (heure: string) => ({ mode: "reguliers" as const, horaires: [{ jour: 6, heure }], dates: [], incompatibles: [] });
    await creerOffreAvecCreneaux(caveA, saisie({ titre: "Début" }), creneaux("10:00"), b, { cle });
    for (const titre of ["Suite", "Suite et fin"]) {
      expect(await creerOffreAvecCreneaux(caveA, saisie({ titre, prix: "42" }), creneaux("11:00"), b, { cle, reessai: true })).toBe(cle);
    }
    expect(await lireOffre(caveA.id, cle, b)).toMatchObject({ prixCentimes: 4200, statut: "brouillon", textes: [{ titre: "Suite et fin" }] });
    const horaires = await avecCave(caveA.id, (tx) => tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, cle)), b);
    expect(horaires.map((h) => h.heure)).toEqual(["11:00"]);
    // La photo du premier envoi est peut-être encore en route.
    const avecPhoto = crypto.randomUUID();
    await creerOffre(caveA, saisie({ titre: "Photo en route" }), b, { cle: avecPhoto, photo: true });
    await expect(creerOffre(caveA, saisie({ titre: "Suite" }), b, { cle: avecPhoto, reessai: true })).rejects.toThrow(OffreDejaCreee);
    // Ses propres incompatibilités, changées d'un essai à l'autre, ne bloquent pas ; celle qu'ajoute l'autre offre, si.
    const [x, y] = [await creerOffre(caveA, saisie({ titre: "X" }), b), await creerOffre(caveA, saisie({ titre: "Y" }), b)];
    for (const incompatibles of [[x, y], [x]]) await creerOffreAvecCreneaux(caveA, saisie({ titre: "Suite et fin" }), { ...creneaux("11:00"), incompatibles }, b, { cle, reessai: true });
    await definirIncompatibles(caveA.id, y, [cle], b);
    await expect(creerOffreAvecCreneaux(caveA, saisie({ titre: "Vieil écran" }), { ...creneaux("11:00"), incompatibles: [x] }, b, { cle, reessai: true })).rejects.toThrow(OffreDejaCreee);
    const paires = await avecCave(caveA.id, (tx) => tx.select().from(offresIncompatibles), b);
    expect(paires.filter((p) => [p.offreA, p.offreB].includes(cle))).toHaveLength(2);
    await definirIncompatibles(caveA.id, y, [], b);
    await enregistrerOffre(caveA, cle, saisie({ titre: "Corrigée ailleurs" }), b);
    await expect(creerOffre(caveA, saisie({ titre: "Vieil écran" }), b, { cle, reessai: true })).rejects.toThrow(OffreDejaCreee);
    expect((await lireOffre(caveA.id, cle, b))!.textes[0].titre).toBe("Corrigée ailleurs");
  });

  it("enregistre des dates précises", async () => {
    const id = await creerOffreAvecCreneaux(
      caveA,
      saisie({ type: "evenement", titre: "Soirée" }),
      { mode: "dates", horaires: [], dates: [{ date: "2030-01-09", heure: "18:30" }], incompatibles: [] },
      b,
    );
    const dates = await avecCave(caveA.id, (tx) => tx.select().from(offreDates).where(eq(offreDates.offreId, id)), b);
    expect(dates.map((d) => `${d.date}|${d.heure}`)).toEqual(["2030-01-09|18:30"]);
  });

  it("refuse une offre incompatible d'une autre cave, et n'écrit rien", async () => {
    const etrangere = await creerOffre(caveB, saisie({ titre: "Chez B" }), b);
    await expect(
      creerOffreAvecCreneaux(caveA, saisie({ titre: "Ne doit pas exister" }), { mode: "sur_demande", horaires: [], dates: [], incompatibles: [etrangere] }, b),
    ).rejects.toBeInstanceOf(OffreIntrouvable);
    const titres = (await listerOffres(caveA.id, b)).flatMap((o) => o.textes.map((t) => t.titre));
    expect(titres).not.toContain("Ne doit pas exister");
  });
});

describe("Pilote — une langue arrive après la publication", () => {
  const de = { langue: "de", titre: "Degustation von 5 Weinen", description: "", etat: "relu" };
  const deARelire = { ...de, etat: "a_relire" };
  const notes = async (id: string) =>
    (await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, id)), b)).filter((l) => l.action === "langue_publiee").map((l) => l.details);
  async function publieeEnFrancais(traductions: object[] = []) {
    const id = await creerOffre(caveA, saisie({ traductions }), b);
    expect((await publierOffre(caveA, id, ["de", "en"], b)).ok).toBe(true);
    return id;
  }

  it("le vigneron écrit l'allemand après avoir publié : le visiteur lit le titre allemand", async () => {
    const cave = await nouvelleCave("cave-langues", "Rue C 3, 1926 Fully");
    const id = await creerOffreAvecCreneaux(cave, saisie(), { mode: "sur_demande", horaires: [], dates: [], incompatibles: [] }, b);
    await publierOffre(cave, id, ["de", "en"], b);
    const enAllemand = async () => (await lireModule(cave, "de", new Date(), {}, b)).offres.map((o) => [o.titre, o.enFrancais]);
    expect(await enAllemand()).toEqual([["Dégustation", true]]);
    expect(await enregistrerOffre(cave, id, saisie({ traductions: [de] }), b)).toEqual(["de"]);
    expect(await enAllemand()).toEqual([["Degustation von 5 Weinen", false]]);
  });

  it("« Publier sans l'allemand », puis un prix changé : l'allemand à relire reste non publié", async () => {
    const id = await publieeEnFrancais([deARelire]);
    expect(await enregistrerOffre(caveA, id, saisie({ prix: "30", traductions: [deARelire] }), b)).toEqual([]);
    expect((await lireOffre(caveA.id, id, b))?.languesPubliees).toEqual(["fr"]);
    expect(await notes(id)).toEqual([]);
  });

  it("« J'ai relu », puis enregistrer : publié en allemand et noté une seule fois au journal", async () => {
    const id = await publieeEnFrancais([deARelire]);
    expect(await enregistrerOffre(caveA, id, saisie({ traductions: [de] }), b)).toEqual(["de"]);
    expect(await enregistrerOffre(caveA, id, saisie({ prix: "31", traductions: [de] }), b)).toEqual([]);
    expect((await lireOffre(caveA.id, id, b))?.languesPubliees).toEqual(["fr", "de"]);
    expect(await notes(id)).toEqual([{ langues: ["de"] }]);
  });

  it("français changé dans le même enregistrement : l'allemand déjà relu est à relire, il n'est pas ajouté", async () => {
    const id = await publieeEnFrancais();
    // L'allemand est relu alors que la cave n'accueille qu'en français : il n'est pas encore publié.
    await enregistrerOffre({ ...caveA, langues: ["fr"] }, id, saisie({ traductions: [de] }), b);
    expect(await enregistrerOffre(caveA, id, saisie({ titre: "Dégustation de 7 vins", traductions: [de] }), b)).toEqual([]);
    expect((await lireOffre(caveA.id, id, b))?.languesPubliees).toEqual(["fr"]);
  });

  it("un brouillon enregistré ne publie rien", async () => {
    const id = await creerOffre({ ...caveA, langues: ["fr"] }, saisie(), b);
    expect(await enregistrerOffre(caveA, id, saisie({ traductions: [de] }), b)).toEqual([]);
    expect(await lireOffre(caveA.id, id, b)).toMatchObject({ statut: "brouillon", languesPubliees: ["fr"] });
  });
});

describe("une offre en ligne garde ce que la publication exige", () => {
  const enLigne = async () => {
    const id = await creerOffre({ ...caveA, langues: ["fr"] }, saisie(), b);
    expect(await publierOffre({ ...caveA, langues: ["fr"] }, id, [], b)).toEqual({ ok: true });
    return id;
  };

  it.each([
    ["prix effacé", { prix: "" }, ["prix"]],
    ["prix à zéro", { prix: "0" }, ["prix"]],
    ["un autre calcul du prix, sans prix", { modePrix: "forfait_groupe", prix: "" }, ["prix"]],
    ["lieu effacé", { lieu: "  " }, ["lieu"]],
    ["les deux", { prix: "", lieu: "" }, ["prix", "lieu"]],
  ])("%s : refusé, champ par champ, rien n'est écrit", async (_nom, modif, champs) => {
    const id = await enLigne();
    const e = await enregistrerOffre(caveA, id, saisie({ titre: "Autre titre", ...modif }), b).catch((x) => x);
    expect(e).toBeInstanceOf(OffreIncomplete);
    expect(Object.keys(e.erreurs)).toEqual(champs);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o).toMatchObject({ statut: "publiee", prixCentimes: 2500, lieu: "Au caveau" });
    expect(o.textes[0].titre).toBe("Dégustation");
  });

  it("archivée, elle reste protégée : la restaurer la remet en ligne sans repasser par « Publier »", async () => {
    const id = await enLigne();
    await archiverOffre(caveA.id, id, b);
    await expect(enregistrerOffre(caveA, id, saisie({ prix: "" }), b)).rejects.toThrow(OffreIncomplete);
  });

  it("vraiment gratuite ou sur devis : le prix peut manquer ; un brouillon reste libre", async () => {
    const id = await enLigne();
    await enregistrerOffre(caveA, id, saisie({ modePrix: "gratuit", prix: "" }), b);
    await enregistrerOffre(caveA, id, saisie({ modePrix: "sur_devis", prix: "" }), b);
    const brouillon = await creerOffre(caveA, saisie(), b);
    await enregistrerOffre(caveA, brouillon, saisie({ prix: "", lieu: "" }), b);
    expect((await lireOffre(caveA.id, brouillon, b))!.prixCentimes).toBeNull();
  });
});

describe("la même offre ouverte dans deux onglets", () => {
  const versionDe = async (id: string) => (await lireOffre(caveA.id, id, b))!.modifieeLe.toISOString();

  it("l'onglet le plus ancien est refusé et n'efface rien ; rechargé, il enregistre", async () => {
    const id = await creerOffre(caveA, saisie({ prix: "25" }), b);
    const affichee = await versionDe(id);
    await enregistrerOffre(caveA, id, saisie({ prix: "32" }), b, affichee);
    await expect(enregistrerOffre(caveA, id, saisie({ titre: "Autre titre", prix: "25" }), b, affichee)).rejects.toThrow(OffrePerimee);
    const o = (await lireOffre(caveA.id, id, b))!;
    expect(o.prixCentimes).toBe(3200);
    expect(o.textes[0].titre).toBe("Dégustation");
    await enregistrerOffre(caveA, id, saisie({ titre: "Autre titre", prix: "32" }), b, o.modifieeLe.toISOString());
    expect((await lireOffre(caveA.id, id, b))!.textes[0].titre).toBe("Autre titre");
  });

  it("deux enregistrements au même instant : un seul passe", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const affichee = await versionDe(id);
    const r = await Promise.allSettled(["30", "31"].map((prix) => enregistrerOffre(caveA, id, saisie({ prix }), b, affichee)));
    expect(r.map((x) => x.status).sort()).toEqual(["fulfilled", "rejected"]);
  });

  it("un formulaire sans version (page d'avant la mise à jour) est refusé ; une photo ajoutée ne périme pas la fiche", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    await expect(enregistrerOffre(caveA, id, saisie(), b, "")).rejects.toThrow(OffrePerimee);
    const affichee = await versionDe(id);
    await ajouterPhoto(caveA.id, id, new Blob(["x"], { type: "image/jpeg" }), { deposer: async () => "https://exemple.test/p.jpg", supprimer: async () => undefined }, b);
    await enregistrerOffre(caveA, id, saisie({ prix: "40" }), b, affichee);
    expect((await lireOffre(caveA.id, id, b))!.prixCentimes).toBe(4000);
  });

  it("un geste sur les photos depuis une fiche dépassée est refusé : rien n'est écrit, aucun fichier ne reste", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const st = { deposer: vi.fn(async () => "https://exemple.test/p.jpg"), supprimer: vi.fn(async () => undefined) };
    const jpeg = new Blob(["x"], { type: "image/jpeg" });
    const affichee = await versionDe(id);
    await ajouterPhoto(caveA.id, id, jpeg, st, b, affichee);
    await ajouterPhoto(caveA.id, id, jpeg, st, b, affichee);
    const avant = (await lireOffre(caveA.id, id, b))!.photos;
    expect(avant).toHaveLength(2);
    await enregistrerOffre(caveA, id, saisie({ prix: "32" }), b, affichee);
    await expect(ajouterPhoto(caveA.id, id, jpeg, st, b, affichee)).rejects.toThrow(OffrePerimee);
    await expect(retirerPhoto(caveA.id, id, avant[0].id, st, b, affichee)).rejects.toThrow(OffrePerimee);
    await expect(choisirPhotoPrincipale(caveA.id, id, avant[1].id, b, affichee)).rejects.toThrow(OffrePerimee);
    expect((await lireOffre(caveA.id, id, b))!.photos).toEqual(avant);
    expect(st.deposer).toHaveBeenCalledTimes(2);
    expect(st.supprimer).not.toHaveBeenCalled();
    const fraiche = await versionDe(id);
    await choisirPhotoPrincipale(caveA.id, id, avant[1].id, b, fraiche);
    expect((await lireOffre(caveA.id, id, b))!.photos[0].id).toBe(avant[1].id);
  });

  it("l'offre change pendant l'envoi de la photo : le fichier déposé est effacé", async () => {
    const id = await creerOffre(caveA, saisie(), b);
    const affichee = await versionDe(id);
    const st = {
      deposer: async () => {
        await enregistrerOffre(caveA, id, saisie({ prix: "32" }), b, affichee);
        return "https://exemple.test/tard.jpg";
      },
      supprimer: vi.fn(async () => undefined),
    };
    await expect(ajouterPhoto(caveA.id, id, new Blob(["x"], { type: "image/jpeg" }), st, b, affichee)).rejects.toThrow(OffrePerimee);
    expect(st.supprimer).toHaveBeenCalledWith("https://exemple.test/tard.jpg");
    expect((await lireOffre(caveA.id, id, b))!.photos).toEqual([]);
  });
});
