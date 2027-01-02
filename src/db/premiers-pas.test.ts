// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { caves, journal, membres, offreHoraires } from "./schema";
import { archiverOffre, dicterOffre, ecrirePremiereOffre, enregistrerOffre, listerOffres, lireOffre, OffrePerimee, PremiereOffreDejaLa, trouverCave, type Cave } from "./offres";
import { ajouterHoraires, remplacerHoraires, SaisieCalendrierRefusee } from "./calendrier";
import { creerReservation } from "./reservations";
import { changerLogo, ReglageModuleRefuse } from "./en-ligne";
import { listerModeles } from "./modeles";
import { enregistrerPas1, lireOuverture, marquerPasOuvert, masquerListe, noterLienCopie } from "./premiers-pas";
import { contexteDe } from "./calendrier";
import { nouvelleOffre, type Offre } from "@/domaine/offres/regles";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import { modePremiereOffre, saisieDepuisPremiereOffre, validerPas1 } from "@/domaine/inscription/premiers-pas";
import { resumerCalendrier } from "@/domaine/calendrier/regles";
import { DicteeImpossible, type ExtraitDictee, type Remplisseur, type Transcripteur } from "@/domaine/offres/dictee";
import { REGLES_PHOTOS, type Stockage } from "@/domaine/offres/photos";
import { chargerCalendrier } from "./calendrier";

let b: Base;
let fermer: () => Promise<void>;
let caveA: Cave;
let caveB: Cave;
// Lundi 7 décembre 2026, 09:00 en Suisse.
const MAINTENANT = new Date("2026-12-07T08:00:00Z");

async function nouvelleCave(slug: string, langues: ("fr" | "de" | "en")[] = ["fr", "de", "en"]): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) => tx.insert(caves).values({ ...REGLAGES_DEPART_CAVE, id, slug, nom: slug, adresse: "Fully", langues, origine: "inscription" }),
    b,
  );
  await avecCave(id, (tx) => tx.insert(membres).values({ caveId: id, email: `${slug}@exemple.ch`, nom: "Claire", role: "proprietaire" }), b);
  return (await trouverCave(slug, b))!;
}

async function relire(c: Cave): Promise<Cave> {
  return (await trouverCave(c.slug, b))!;
}

const champs = { titre: "Dégustation de 5 vins", prix: "25", duree: "60", places: "8" };
function saisieDe(cave: Cave, depart: Offre = nouvelleOffre(cave)) {
  const r = saisieDepuisPremiereOffre(champs, depart);
  if (!r.ok) throw new Error("saisie refusée");
  return r.saisie;
}

beforeAll(async () => {
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("pp-a");
  caveB = await nouvelleCave("pp-b");
});
afterAll(() => fermer());

describe("modèles d'offre (table en lecture seule)", () => {
  it("trois modèles, dans l'ordre : 5 vins, visite, apéro sur demande", async () => {
    const m = await listerModeles(b);
    expect(m.map((x) => [x.position, x.titre, x.prixCentimes, x.modeDisponibilite])).toEqual([
      [1, "Dégustation de 5 vins", 2500, "reguliers"],
      [2, "Visite de la cave et dégustation", 3500, "reguliers"],
      [3, "Apéro au carnotzet", 4500, "sur_demande"],
    ]);
  });

  it("l'application ne peut pas les modifier", async () => {
    await expect(avecCave(caveA.id, (tx) => tx.execute(sql`update modeles_offre set prix_centimes = 1`), b)).rejects.toThrow();
  });
});

describe("pas 1 : ta cave", () => {
  it("langues, jours et adresse sont écrits, et notés au journal", async () => {
    const v = validerPas1({ langues: ["fr", "en"], jours: ["4", "5", "6"], adresse: "Rue du Caveau 3, Fully" });
    if (!v.ok) throw new Error("refusé");
    await enregistrerPas1(caveA.id, v.valeurs, b);
    const c = await relire(caveA);
    expect(c).toMatchObject({ langues: ["fr", "en"], joursOuverture: [4, 5, 6], adresse: "Rue du Caveau 3, Fully" });
    const j = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.action, "premier_pas_cave")), b);
    expect(j).toHaveLength(1);
  });

  it("une adresse vide garde l'adresse actuelle", async () => {
    const v = validerPas1({ langues: ["fr"], jours: [], adresse: "" });
    if (!v.ok) throw new Error("refusé");
    await enregistrerPas1(caveB.id, v.valeurs, b);
    expect(await relire(caveB)).toMatchObject({ langues: ["fr"], joursOuverture: null, adresse: "Fully" });
  });

  it("V2 — le téléphone va dans la colonne des Réglages ; laissé vide, il s'efface ; pas demandé, il reste", async () => {
    const ecrire = (telephone?: string | null) => enregistrerPas1(caveB.id, { langues: ["fr"], jours: null, adresse: null, telephone }, b);
    await ecrire("027 555 01 20");
    expect((await relire(caveB)).telephone).toBe("027 555 01 20");
    await ecrire();
    expect((await relire(caveB)).telephone).toBe("027 555 01 20");
    await ecrire(null);
    expect((await relire(caveB)).telephone).toBeNull();
  });

  it("un jour hors 1 à 7 est refusé, aussi par la base", async () => {
    expect(validerPas1({ langues: ["fr"], jours: ["8"], adresse: "" }).ok).toBe(false);
    await expect(avecCave(caveA.id, (tx) => tx.update(caves).set({ joursOuverture: [8] }).where(eq(caves.id, caveA.id)), b)).rejects.toThrow();
  });

  it("une cave ne change que ses propres réglages", async () => {
    const avant = await relire(caveB);
    await enregistrerPas1(caveA.id, { langues: ["fr"], jours: [1], adresse: "Ailleurs" }, b);
    expect(await relire(caveB)).toMatchObject({ langues: avant.langues, adresse: avant.adresse });
  });
});

describe("pas 1 : le logo", () => {
  const depots: string[] = [];
  const stockage: Stockage = {
    deposer: async (chemin) => (depots.push(chemin), `https://stock.exemple/${chemin}`),
    supprimer: async () => undefined,
  };

  it("un logo valide est posé", async () => {
    await changerLogo(caveA.id, new Blob([new Uint8Array(1000)], { type: "image/png" }), stockage, b);
    expect((await relire(caveA)).logoUrl).toContain(`caves/${caveA.id}/logo`);
  });

  it("un logo trop gros est refusé, rien n'est écrit ni déposé", async () => {
    const avant = (await relire(caveA)).logoUrl;
    const n = depots.length;
    const gros = new Blob([new Uint8Array(REGLES_PHOTOS.poidsMaxOctets + 1)], { type: "image/png" });
    await expect(changerLogo(caveA.id, gros, stockage, b)).rejects.toBeInstanceOf(ReglageModuleRefuse);
    expect((await relire(caveA)).logoUrl).toBe(avant);
    expect(depots.length).toBe(n);
  });
});

describe("pas 2 : la première offre", () => {
  it("depuis « 5 vins » : offre publiée, 2500 centimes, 8 places, français seulement", async () => {
    const cave = await relire(caveB);
    const r = await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers" }, b);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const o = (await lireOffre(cave.id, r.id, b))!;
    expect(o).toMatchObject({ statut: "publiee", prixCentimes: 2500, personnesMax: 8, languesPubliees: ["fr"], modeDisponibilite: "reguliers", lieu: "Fully" });
    expect(o.textes).toMatchObject([{ langue: "fr", titre: "Dégustation de 5 vins", etat: "relu" }]);
    const j = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.objetId, r.id)), b);
    expect(j.map((x) => x.action).sort()).toEqual(["creee", "publiee"]);
  });

  it("une cave en trois langues publie en français seulement, sans traduction à relire", async () => {
    const cave = await nouvelleCave("pp-trois-langues");
    const r = await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers" }, b);
    expect(r.ok).toBe(true);
    if (r.ok) expect((await lireOffre(cave.id, r.id, b))!.languesPubliees).toEqual(["fr"]);
  });

  it("au retour, la même offre est modifiée, pas dupliquée", async () => {
    const cave = await relire(caveB);
    const [premiere] = await listerOffres(cave.id, b);
    const r = await ecrirePremiereOffre(
      cave,
      saisieDe(cave, premiere),
      { offreId: premiere.id, mode: "reguliers" },
      b,
    );
    expect(r).toEqual({ ok: true, id: premiere.id });
    const r2 = await ecrirePremiereOffre(
      cave,
      (() => {
        const s = saisieDepuisPremiereOffre({ ...champs, titre: "Dégustation de 7 vins", prix: "32", places: "10" }, premiere);
        if (!s.ok) throw new Error("refusé");
        return s.saisie;
      })(),
      { offreId: premiere.id, mode: "reguliers" },
      b,
    );
    expect(r2).toEqual({ ok: true, id: premiere.id });
    const liste = await listerOffres(cave.id, b);
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ statut: "publiee", prixCentimes: 3200, personnesMax: 10 });
    expect(liste[0].textes[0].titre).toBe("Dégustation de 7 vins");
  });

  it("au retour depuis un onglet resté ouvert, l'offre modifiée ailleurs n'est pas écrasée", async () => {
    const cave = await relire(caveB);
    const [avant] = await listerOffres(cave.id, b);
    const version = avant.modifieeLe.toISOString();
    await enregistrerOffre(cave, avant.id, { ...saisieDe(cave, avant), prix: 4400 }, b, version);
    await expect(ecrirePremiereOffre(cave, saisieDe(cave, avant), { offreId: avant.id, mode: "reguliers", version }, b)).rejects.toThrow(OffrePerimee);
    expect((await lireOffre(cave.id, avant.id, b))!.prixCentimes).toBe(4400);
  });

  it("Pilote : l'allemand relu arrive quand la cave le coche au premier pas, et le retour au pas 2 ne le retire pas", async () => {
    const cave = await nouvelleCave("pp-allemand", ["fr"]);
    const r = await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers" }, b);
    if (!r.ok) throw new Error("refusé");
    await enregistrerOffre(cave, r.id, { ...saisieDe(cave), traductions: [{ langue: "de", titre: "Degustation von 5 Weinen", description: "", lieu: "", etat: "relu" }] }, b);
    const publiees = async () => (await lireOffre(cave.id, r.id, b))!.languesPubliees;
    expect(await publiees()).toEqual(["fr"]);
    await enregistrerPas1(cave.id, { langues: ["fr", "de"], jours: null, adresse: null }, b);
    expect(await publiees()).toEqual(["fr", "de"]);
    const offre = (await lireOffre(cave.id, r.id, b))!;
    await ecrirePremiereOffre(await relire(cave), saisieDe(cave, offre), { offreId: r.id, mode: "reguliers" }, b);
    expect(await publiees()).toEqual(["fr", "de"]);
  });

  it("le modèle « sur demande » crée une offre sur demande, réservable sans horaire", async () => {
    const cave = await nouvelleCave("pp-demande");
    const [, , apero] = await listerModeles(b);
    const depart: Offre = { ...nouvelleOffre(cave), type: apero.type };
    const r = await ecrirePremiereOffre(cave, saisieDe(cave, depart), { offreId: null, mode: apero.modeDisponibilite }, b);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const o = (await lireOffre(cave.id, r.id, b))!;
    expect(o).toMatchObject({ type: "groupe", modeDisponibilite: "sur_demande", statut: "publiee" });
    const { offres, dispo } = await chargerCalendrier(cave.id, b);
    const resume = resumerCalendrier(offres, dispo, contexteDe(cave, MAINTENANT), "2026-12-07", cave.horizonJours);
    expect(resume.get(r.id)!.etat).toBe("reservable");
  });

  it("une publication refusée n'écrit rien", async () => {
    const cave = await nouvelleCave("pp-sans-lieu");
    await avecCave(cave.id, (tx) => tx.update(caves).set({ adresse: "" }).where(eq(caves.id, cave.id)), b);
    const vide = await relire(cave);
    const r = await ecrirePremiereOffre(vide, saisieDe(vide), { offreId: null, mode: "reguliers" }, b);
    expect(r.ok).toBe(false);
    expect(await listerOffres(cave.id, b)).toHaveLength(0);
  });

  it("réponse perdue, puis un nouvel essai : une seule offre, avec ce qui a été écrit en dernier", async () => {
    const cave = await nouvelleCave("pp-coupure");
    const cle = crypto.randomUUID();
    expect(await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers", cle }, b)).toEqual({ ok: true, id: cle });
    expect(await ecrirePremiereOffre(cave, { ...saisieDe(cave), prix: 3100 }, { offreId: null, mode: "reguliers", cle, reessai: true }, b)).toEqual({ ok: true, id: cle });
    expect(await listerOffres(cave.id, b)).toMatchObject([{ id: cle, prixCentimes: 3100, statut: "publiee" }]);
    // Touchée depuis (par l'essai ci-dessus, comme par un collègue) : on ne l'écrase plus, l'écran propose de l'ouvrir.
    await expect(ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers", cle, reessai: true }, b)).rejects.toMatchObject({ offreId: cle });
    expect(await listerOffres(cave.id, b)).toMatchObject([{ prixCentimes: 3100 }]);
  });

  it("deux onglets ouverts avant la première offre, envoyés ensemble : une seule est créée", async () => {
    const cave = await nouvelleCave("pp-onglets");
    const envoi = () => ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers", cle: crypto.randomUUID() }, b);
    const [un, deux] = await Promise.allSettled([envoi(), envoi()]);
    const refus = [un, deux].filter((r) => r.status === "rejected");
    expect(refus).toHaveLength(1);
    expect(refus[0].reason).toBeInstanceOf(PremiereOffreDejaLa);
    const liste = await listerOffres(cave.id, b);
    expect(liste).toHaveLength(1);
    expect(refus[0].reason.offreId).toBe(liste[0].id);
  });

  it("une première offre archivée n'empêche pas d'en créer une autre", async () => {
    const cave = await nouvelleCave("pp-archivee");
    const r = await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers" }, b);
    if (!r.ok) throw new Error("refusé");
    await archiverOffre(cave.id, r.id, b);
    expect(await ecrirePremiereOffre(cave, saisieDe(cave), { offreId: null, mode: "reguliers" }, b)).toMatchObject({ ok: true });
  });

  it("une autre cave ne peut pas modifier mon offre", async () => {
    const [mienne] = await listerOffres(caveB.id, b);
    const a = await relire(caveA);
    await expect(ecrirePremiereOffre(a, saisieDe(a), { offreId: mienne.id, mode: "reguliers" }, b)).rejects.toThrow();
    expect(await lireOffre(caveB.id, mienne.id, b)).toMatchObject({ statut: "publiee" });
  });
});

describe("pas 2 : la dictée", () => {
  const audio = new Blob([new Uint8Array(2000)], { type: "audio/webm" });
  const dit = "Une dégustation de cinq vins à trente francs, une heure, huit personnes.";
  const transcrire: Transcripteur = async () => dit;
  const extrait: ExtraitDictee = {
    type: "degustation", titre: "Dégustation de cinq vins", description: "Cinq vins de la cave.", modePrix: "par_personne",
    prixFrancs: 30, prixEnfantFrancs: null, dureeMinutes: 60, personnesMin: 2, personnesMax: 8, lieu: null, infosPratiques: null, languesParlees: [], horaires: [], options: [],
  };
  const remplir: Remplisseur = async () => extrait;

  it("le brouillon dicté se relit, puis se publie : la même offre", async () => {
    const cave = await nouvelleCave("pp-dictee");
    const id = await dicterOffre(cave, audio, transcrire, remplir, b);
    const brouillon = (await lireOffre(cave.id, id, b))!;
    expect(brouillon.statut).toBe("brouillon");
    const r = saisieDepuisPremiereOffre({ titre: "Dégustation de cinq vins", prix: "30", duree: "60", places: "8" }, brouillon);
    if (!r.ok) throw new Error("refusé");
    expect(r.saisie.description).toBe("Cinq vins de la cave.");
    expect(await ecrirePremiereOffre(cave, r.saisie, { offreId: id, mode: "reguliers" }, b)).toEqual({ ok: true, id });
    expect(await listerOffres(cave.id, b)).toHaveLength(1);
    expect(await lireOffre(cave.id, id, b)).toMatchObject({ statut: "publiee", dictee: dit });
  });

  it("un apéro dicté « tous les vendredis à 18 h » : publié avec ce créneau, sans autre heure ni phrase cachée", async () => {
    const cave = await nouvelleCave("pp-dictee-apero");
    const id = await dicterOffre(cave, audio, transcrire, async () => ({ ...extrait, type: "evenement", horaires: [{ jour: 5, heure: "18:00" }] }), b);
    const brouillon = (await lireOffre(cave.id, id, b))!;
    const r = saisieDepuisPremiereOffre({ titre: "Apéro", prix: "30", duree: "60", places: "8" }, brouillon);
    if (!r.ok) throw new Error("refusé");
    const mode = modePremiereOffre({ ...brouillon, aDesDates: false }, undefined, brouillon.type);
    expect(await ecrirePremiereOffre(cave, r.saisie, { offreId: id, mode }, b)).toEqual({ ok: true, id });
    expect(await lireOffre(cave.id, id, b)).toMatchObject({ statut: "publiee", modeDisponibilite: "reguliers", infosPratiques: "" });
    const poses = await avecCave(cave.id, (tx) => tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, id)), b);
    expect(poses.map((h) => [h.jour, h.heure])).toEqual([[5, "18:00"]]);
  });

  it("si l'IA échoue : message clair, rien n'est écrit", async () => {
    const cave = await nouvelleCave("pp-dictee-panne");
    const panne: Remplisseur = async () => {
      throw new DicteeImpossible("L'IA n'a pas répondu à temps.");
    };
    await expect(dicterOffre(cave, audio, transcrire, panne, b)).rejects.toThrow(/à temps/);
    expect(await listerOffres(cave.id, b)).toHaveLength(0);
  });
});

describe("pas 3 : remplacerHoraires", () => {
  let offreId: string;
  beforeAll(async () => {
    const [o] = await listerOffres(caveB.id, b);
    offreId = o.id;
  });
  const lire = async (id = offreId) => (await avecCave(caveB.id, (tx) => tx.select().from(offreHoraires).where(eq(offreHoraires.offreId, id)), b)).map((h) => `${h.jour} ${h.heure}`).sort();

  it("appelé deux fois : seuls les derniers horaires restent", async () => {
    await ajouterHoraires(caveB.id, offreId, [1], "08:00", b);
    await remplacerHoraires(caveB.id, offreId, [4, 5, 6], ["10:00", "16:00"], b);
    expect(await lire()).toHaveLength(6);
    await remplacerHoraires(caveB.id, offreId, [5], ["11:00"], b);
    expect(await lire()).toEqual(["5 11:00"]);
  });

  it("une heure « 25:00 » est refusée et rien n'est écrit", async () => {
    await expect(remplacerHoraires(caveB.id, offreId, [4], ["10:00", "25:00"], b)).rejects.toBeInstanceOf(SaisieCalendrierRefusee);
    expect(await lire()).toEqual(["5 11:00"]);
  });

  it("sans jour ou sans heure : refusé, rien n'est écrit", async () => {
    await expect(remplacerHoraires(caveB.id, offreId, [], ["10:00"], b)).rejects.toBeInstanceOf(SaisieCalendrierRefusee);
    await expect(remplacerHoraires(caveB.id, offreId, [4], [], b)).rejects.toBeInstanceOf(SaisieCalendrierRefusee);
    expect(await lire()).toEqual(["5 11:00"]);
  });

  it("deux fois la même heure ne crée qu'un horaire", async () => {
    await remplacerHoraires(caveB.id, offreId, [4, 4], ["10:00", "10:00"], b);
    expect(await lire()).toEqual(["4 10:00"]);
  });

  it("l'offre d'une autre cave reste intacte", async () => {
    await expect(remplacerHoraires(caveA.id, offreId, [1], ["09:00"], b)).rejects.toThrow();
    expect(await lire()).toEqual(["4 10:00"]);
  });

  it("l'offre devient réservable : un créneau à venir existe", async () => {
    await remplacerHoraires(caveB.id, offreId, [4, 5, 6], ["10:00", "16:00"], b);
    const cave = await relire(caveB);
    const { offres, dispo } = await chargerCalendrier(cave.id, b);
    const resume = resumerCalendrier(offres, dispo, contexteDe(cave, MAINTENANT), "2026-12-07", cave.horizonJours);
    expect(resume.get(offreId)).toMatchObject({ etat: "reservable" });
    expect(resume.get(offreId)!.nbAVenir).toBeGreaterThan(20);
  });
});

describe("pas 4 : le lien copié", () => {
  it("le premier « Copier le lien » pose lien_copie_le, les suivants ne le changent pas", async () => {
    const t1 = new Date("2026-12-07T09:03:00Z");
    expect(await noterLienCopie(caveB.id, t1, b)).toBe(true);
    expect((await relire(caveB)).lienCopieLe).toEqual(t1);
    expect(await noterLienCopie(caveB.id, new Date("2026-12-08T10:00:00Z"), b)).toBe(false);
    expect((await relire(caveB)).lienCopieLe).toEqual(t1);
  });

  it("une autre cave n'est pas touchée", async () => {
    expect((await relire(caveA)).lienCopieLe).toBeNull();
  });
});

describe("Aujourd'hui : liste et lecture", () => {
  it("marquerPasOuvert ajoute « module » une fois, refuse une clé inconnue", async () => {
    await marquerPasOuvert(caveA.id, "module", b);
    await marquerPasOuvert(caveA.id, "module", b);
    await marquerPasOuvert(caveA.id, "messages", b);
    expect((await relire(caveA)).pasOuverts).toEqual(["module", "messages"]);
    await expect(marquerPasOuvert(caveA.id, "autre" as never, b)).rejects.toThrow();
    expect((await relire(caveB)).pasOuverts).toEqual([]);
  });

  it("« Masquer » pose liste_masquee_le, une seule fois", async () => {
    const t = new Date("2026-12-07T10:00:00Z");
    await masquerListe(caveA.id, t, b);
    await masquerListe(caveA.id, new Date("2026-12-09T10:00:00Z"), b);
    expect((await relire(caveA)).listeMasqueeLe).toEqual(t);
    expect((await relire(caveB)).listeMasqueeLe).toBeNull();
  });

  it("lireOuverture compte les réservations et les membres de la cave seulement", async () => {
    const cave = await relire(caveB);
    expect(await lireOuverture(cave.id, b)).toEqual({ reservations: 0, membres: 1 });
    await avecCave(cave.id, (tx) => tx.insert(membres).values({ caveId: cave.id, email: "bureau@exemple.ch", nom: "Léa", role: "bureau" }), b);
    const [o] = await listerOffres(cave.id, b);
    await creerReservation(
      cave,
      { offreId: o.id, date: "2026-12-10", heure: "10:00", adultes: 2, enfants: 0, nom: "Anna Müller", contact: "", langue: "fr", canal: "telephone", remarques: "", options: [], forcer: false },
      MAINTENANT,
      b,
    );
    expect(await lireOuverture(cave.id, b)).toEqual({ reservations: 1, membres: 2 });
    expect(await lireOuverture(caveA.id, b)).toEqual({ reservations: 0, membres: 1 });
  });
});
