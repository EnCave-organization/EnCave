import { describe, expect, it } from "vitest";
import {
  appliquerTraductions,
  languesAPublier,
  languesARelire,
  messageLanguesAjoutees,
  appliquerTexteFrancais,
  copieDeOffre,
  etatOffre,
  groupeCatalogue,
  lieuDans,
  nomsOptionsDans,
  optionsReserveesDans,
  optionsChangees,
  manquesDans,
  bandeauLangues,
  texteManques,
  nouvelleOffre,
  retirerLangues,
  verifierPublication,
  type Offre,
  type ReglagesNouvelleOffre,
} from "./regles";
import { formaterDate, libelleAnnulation, libelleDelai, libelleDuree, libellePrix, formaterChf } from "./format";
import { erreursParChamp, lireMontant, schemaSaisieOffre, type SaisieOffre } from "./saisie";

const reglages: ReglagesNouvelleOffre = {
  adresse: "Rue du Test 1, 1926 Fully",
  langues: ["fr", "de", "en"],
  offreTypeDefaut: "degustation",
  offreModePrixDefaut: "par_personne",
  offreDureeMinutesDefaut: 75,
  offrePersonnesMinDefaut: 3,
  offrePersonnesMaxDefaut: 9,
  offreConfirmationDefaut: "par_la_cave",
  offreDelaiMinHeuresDefaut: 5,
  offreAnnulationHeuresDefaut: 36,
};

function offre(modif: Partial<Offre> = {}): Offre {
  return {
    ...nouvelleOffre(reglages),
    prixCentimes: 2500,
    textes: [
      { langue: "fr", titre: "Dégustation", description: "Six vins.", etat: "relu" },
      { langue: "de", titre: "Degustation", description: "Sechs Weine.", etat: "relu" },
      { langue: "en", titre: "Tasting", description: "Six wines.", etat: "relu" },
    ],
    ...modif,
  };
}

describe("E1 — une offre est réservable si elle est publiée et a un créneau à venir", () => {
  it("publiée avec 1 créneau à venir : réservable", () => {
    expect(etatOffre({ statut: "publiee", archiveeLe: null }, 1)).toBe("reservable");
  });
  it("publiée sans créneau : non réservable, à régler", () => {
    const etat = etatOffre({ statut: "publiee", archiveeLe: null }, 0);
    expect(etat).toBe("sans_creneau");
    expect(groupeCatalogue(etat)).toBe("a_regler");
  });
  it("brouillon avec créneaux, ou archivée : non réservable", () => {
    expect(etatOffre({ statut: "brouillon", archiveeLe: null }, 5)).toBe("brouillon");
    expect(etatOffre({ statut: "publiee", archiveeLe: new Date() }, 5)).toBe("archivee");
    expect(groupeCatalogue(etatOffre({ statut: "publiee", archiveeLe: new Date() }, 5))).toBe("archivees");
  });
});

describe("E1.1 et E1.9 — une nouvelle offre part des réglages de la cave", () => {
  it("reprend durée, personnes, confirmation, délai, annulation, langues et adresse", () => {
    const o = nouvelleOffre(reglages);
    expect(o).toMatchObject({
      statut: "brouillon",
      type: "degustation",
      modePrix: "par_personne",
      dureeMinutes: 75,
      personnesMin: 3,
      personnesMax: 9,
      confirmation: "par_la_cave",
      delaiMinHeures: 5,
      annulationGratuiteHeures: 36,
      lieu: "Rue du Test 1, 1926 Fully",
      languesPubliees: ["fr", "de", "en"],
    });
  });
});

describe("E1 — publication et langues (critère : trois langues ou choix explicite)", () => {
  it("FR, DE et EN relus : publication possible", () => {
    expect(verifierPublication(offre())).toEqual({ ok: true });
  });
  it("DE proposé par l'IA, pas relu : refusé, une langue reste à relire", () => {
    const o = offre();
    o.textes[1].etat = "a_relire";
    const v = verifierPublication(o);
    expect(v.ok).toBe(false);
    if (!v.ok) {
      expect(v.languesARelire).toEqual(["de"]);
      expect(v.raisons).toContain("Une langue reste à relire.");
    }
  });
  it("langue publiée sans aucun texte : à relire", () => {
    const o = offre({ textes: [{ langue: "fr", titre: "Visite", description: "", etat: "relu" }] });
    const v = verifierPublication(o);
    expect(v.ok || v.languesARelire).toEqual(["de", "en"]);
  });
  it("« publier sans cette langue » retire DE et rend la publication possible", () => {
    const o = offre();
    o.textes[1].etat = "a_relire";
    const sansDe = retirerLangues(o, ["de"]);
    expect(sansDe.languesPubliees).toEqual(["fr", "en"]);
    expect(verifierPublication(sansDe)).toEqual({ ok: true });
  });
  it("le français ne se retire jamais", () => {
    expect(retirerLangues(offre(), ["fr", "de"]).languesPubliees).toEqual(["fr", "en"]);
  });
  it("sans titre français : refusé", () => {
    const v = verifierPublication(offre({ textes: [] , languesPubliees: ["fr"] }));
    expect(v.ok || v.raisons).toContain("Donne au moins un titre en français.");
  });
  it("E1.3 : par personne ou forfait sans prix : refusé ; gratuit ou sur devis sans prix : accepté", () => {
    expect(verifierPublication(offre({ prixCentimes: null })).ok).toBe(false);
    expect(verifierPublication(offre({ modePrix: "forfait_groupe", prixCentimes: null })).ok).toBe(false);
    expect(verifierPublication(offre({ modePrix: "gratuit", prixCentimes: null })).ok).toBe(true);
    expect(verifierPublication(offre({ modePrix: "sur_devis", prixCentimes: null })).ok).toBe(true);
  });
  it("E1.6 : lieu vide : refusé", () => {
    expect(verifierPublication(offre({ lieu: "  " })).ok).toBe(false);
  });
  it("modifier le français fait repasser les traductions relues « à relire »", () => {
    const o = offre();
    const apres = appliquerTexteFrancais(o.textes, "Dégustation des cépages", "Six vins.");
    expect(apres.find((t) => t.langue === "de")?.etat).toBe("a_relire");
    expect(apres.find((t) => t.langue === "fr")?.etat).toBe("relu");
    const inchange = appliquerTexteFrancais(o.textes, "Dégustation", "Six vins.");
    expect(inchange.find((t) => t.langue === "de")?.etat).toBe("relu");
  });
});

describe("E1.1 — dupliquer", () => {
  it("crée un brouillon « (copie) » avec les mêmes prix, options et textes", () => {
    const o = offre({ id: "x", statut: "publiee", archiveeLe: new Date(), options: [{ id: "o1", nom: "Planchette", prixCentimes: 1800 }] });
    const c = copieDeOffre(o);
    expect(c.id).toBeUndefined();
    expect(c.statut).toBe("brouillon");
    expect(c.archiveeLe).toBeNull();
    expect(c.prixCentimes).toBe(2500);
    expect(c.options).toEqual([{ nom: "Planchette", prixCentimes: 1800 }]);
    expect(c.textes[0].titre).toBe("Dégustation (copie)");
    expect(c.textes[1].titre).toBe("Degustation");
    expect(o.textes[0].titre).toBe("Dégustation");
  });
});

describe("E1.3 et E1.4 — saisie de la fiche", () => {
  const base: SaisieOffre = {
    type: "degustation",
    titre: "Dégustation",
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
  } as unknown as SaisieOffre;
  const lire = (modif: Record<string, unknown>) => schemaSaisieOffre.safeParse({ ...base, ...modif });

  it("E8.1 — paiement en ligne : acompte entre 10 et 90 %, prix fixé et confirmation immédiate exigés", () => {
    expect(lire({ modePaiement: "acompte", acomptePourcent: "30" }).success).toBe(true);
    expect(erreursParChamp(lire({ modePaiement: "acompte", acomptePourcent: "5" }).error!).acomptePourcent).toMatch(/10 à 90/);
    expect(erreursParChamp(lire({ modePaiement: "complet", modePrix: "sur_devis", prix: "" }).error!).modePaiement).toMatch(/prix fixé/);
    expect(erreursParChamp(lire({ modePaiement: "complet", confirmation: "par_la_cave" }).error!).modePaiement).toMatch(/confirmation immédiate/);
    expect(lire({ modePaiement: "sur_place", confirmation: "par_la_cave" }).success).toBe(true);
  });
  it("« 25,50 » et « 25.5 » donnent 2550 centimes", () => {
    expect(lireMontant("25,50")).toBe(2550);
    expect(lireMontant("25.5")).toBe(2550);
    expect(lireMontant("1'250")).toBe(125000);
    expect(lireMontant("")).toBeNull();
  });
  it("prix négatif ou en lettres : refusé avec un message en français", () => {
    for (const prix of ["-5", "vingt"]) {
      const r = lire({ prix });
      expect(r.success).toBe(false);
      if (!r.success) expect(erreursParChamp(r.error).prix).toMatch(/francs/);
    }
  });
  it("tarif enfant 0 = enfant gratuit, vide = pas de tarif enfant", () => {
    expect(lire({ prixEnfant: "0" }).data?.prixEnfant).toBe(0);
    expect(lire({ prixEnfant: "" }).data?.prixEnfant).toBeNull();
  });
  it("gratuit avec un prix : le prix est retiré", () => {
    expect(lire({ modePrix: "gratuit", prix: "20" }).data?.prix).toBeNull();
  });
  it("min 6, max 4 : refusé ; min 0 : refusé", () => {
    expect(erreursParChamp(lire({ personnesMin: "6", personnesMax: "4" }).error!).personnesMax).toBeDefined();
    expect(lire({ personnesMin: "0" }).success).toBe(false);
  });
  it("durée variable acceptée", () => {
    expect(lire({ duree: "" }).data?.duree).toBeNull();
  });
  it("aucune langue parlée, ou langue inconnue : refusé", () => {
    expect(lire({ languesParlees: [] }).success).toBe(false);
    expect(lire({ languesParlees: ["it"] }).success).toBe(false);
  });
  it("type hors des cinq : refusé", () => {
    expect(lire({ type: "concert" }).success).toBe(false);
  });
  it("E1.5 : option sans nom ou sans prix : refusée ; « Planchette, 18 » : 1800 centimes", () => {
    expect(lire({ options: [{ nom: "", prix: "18" }] }).success).toBe(false);
    expect(lire({ options: [{ nom: "Planchette", prix: "0" }] }).success).toBe(false);
    expect(lire({ options: [{ nom: "Planchette", prix: "18" }] }).data?.options).toEqual([
      { nom: "Planchette", prixCentimes: 1800 },
    ]);
  });
  it("délai négatif : refusé", () => {
    expect(lire({ delaiMinHeures: "-1" }).success).toBe(false);
  });
});

describe("Affichage", () => {
  it("prix, durée, délai, annulation", () => {
    expect(formaterChf(2500)).toBe("25 CHF");
    // Minuit et demi à Zurich, encore la veille en temps universel.
    expect(formaterDate(new Date("2026-10-14T22:30:00Z"))).toBe("15.10.2026");
    expect(formaterChf(2550)).toBe("25.50 CHF");
    expect(libellePrix({ modePrix: "par_personne", prixCentimes: 2500 })).toEqual(["25 CHF", "par personne"]);
    expect(libellePrix({ modePrix: "sur_devis", prixCentimes: null })[0]).toBe("Sur devis");
    expect(libelleDuree(90)).toBe("1 h 30");
    expect(libelleDuree(null)).toBe("Durée variable");
    expect(libelleDelai(72)).toBe("3 jours");
    expect(libelleDelai(2)).toBe("2 heures");
    expect(libelleAnnulation(168)).toBe("7 jours avant");
    expect(libelleAnnulation(0)).toBe("La dernière minute");
  });
});

describe("E1.7 — traductions saisies par la cave", () => {
  const avant = [
    { langue: "fr" as const, titre: "Dégustation", description: "Six vins.", etat: "relu" as const },
    { langue: "de" as const, titre: "Degustation", description: "Sechs Weine.", etat: "relu" as const },
  ];
  it("traduction non touchée, français changé : repasse à relire", () => {
    const fr = appliquerTexteFrancais(avant, "Dégustation des cépages", "Six vins.");
    const r = appliquerTraductions(avant, fr, [{ langue: "de", titre: "Degustation", description: "Sechs Weine.", etat: "relu" }]);
    expect(r.find((t) => t.langue === "de")?.etat).toBe("a_relire");
  });
  it("traduction écrite par la cave : prise telle quelle ; vidée : retirée", () => {
    const fr = appliquerTexteFrancais(avant, "Dégustation", "Six vins.");
    const r = appliquerTraductions(avant, fr, [
      { langue: "en", titre: "Tasting", description: "Six wines.", etat: "relu" },
      { langue: "de", titre: "", description: "", etat: "relu" },
    ]);
    expect(r.map((t) => t.langue)).toEqual(["fr", "en"]);
  });
  it("les langues à relire de l'offre", () => {
    expect(languesARelire({ textes: avant, languesPubliees: ["fr", "de", "en"] })).toEqual(["en"]);
  });
});

describe("E4.1 — le lieu de rendez-vous dans la langue du visiteur (campagne métier du 3.12.2026)", () => {
  const offre = {
    lieu: "Au caveau, Chemin des Murets 3",
    textes: [
      { langue: "de" as const, titre: "Degustation", description: "", etat: "relu" as const, lieu: "Im Weinkeller, Chemin des Murets 3" },
      { langue: "en" as const, titre: "Tasting", description: "", etat: "a_relire" as const, lieu: "In the cellar, Chemin des Murets 3" },
    ],
  };
  it("allemand relu : le lieu allemand", () => {
    expect(lieuDans(offre, "de", "Fully")).toBe("Im Weinkeller, Chemin des Murets 3");
  });
  it("traduction pas relue, ou français : le lieu de l'offre", () => {
    expect(lieuDans(offre, "en", "Fully")).toBe("Au caveau, Chemin des Murets 3");
    expect(lieuDans(offre, "fr", "Fully")).toBe("Au caveau, Chemin des Murets 3");
  });
  it("sans lieu : l'adresse de la cave", () => {
    expect(lieuDans({ lieu: " ", textes: [] }, "de", "Chemin des Murets 3, 1926 Fully")).toBe("Chemin des Murets 3, 1926 Fully");
  });
  it("le lieu français change : les traductions relues repassent à relire", () => {
    const fr = { langue: "fr" as const, titre: "T", description: "D", etat: "relu" as const };
    const apres = appliquerTexteFrancais([fr, offre.textes[0]], "T", "D", true);
    expect(apres.find((t) => t.langue === "de")?.etat).toBe("a_relire");
    expect(appliquerTexteFrancais([fr, offre.textes[0]], "T", "D").find((t) => t.langue === "de")?.etat).toBe("relu");
  });
  it("un lieu traduit modifié par la cave est gardé", () => {
    const de = offre.textes[0];
    const apres = appliquerTraductions([de], [de], [{ ...de, lieu: "Im Keller" }]);
    expect(apres.find((t) => t.langue === "de")?.lieu).toBe("Im Keller");
  });
});

describe("Campagne 2 du 3.12.2026 — traductions incomplètes", () => {
  const de = { langue: "de" as const, titre: "", description: "", etat: "relu" as const };
  it("un lieu traduit seul est gardé", () => {
    const apres = appliquerTraductions([], [], [{ ...de, lieu: "Im Weinkeller" }]);
    expect(apres).toEqual([{ ...de, lieu: "Im Weinkeller" }]);
  });
  it("une langue sans titre n'est pas prête, même relue", () => {
    expect(languesARelire({ textes: [{ ...de, lieu: "Im Weinkeller" }], languesPubliees: ["fr", "de"] })).toEqual(["de"]);
  });
  it("ce que le message ne pourra pas dire, par langue", () => {
    const offre = {
      lieu: "Au caveau",
      textes: [
        { langue: "de" as const, titre: "Degustation", description: "", etat: "relu" as const, lieu: "" },
        { langue: "en" as const, titre: "Tasting", description: "", etat: "a_relire" as const, lieu: "In the cellar" },
      ],
    };
    expect(manquesDans(offre, "fr")).toEqual([]);
    expect(manquesDans(offre, "de")).toEqual(["lieu"]);
    expect(manquesDans(offre, "en")).toEqual(["titre", "lieu"]);
    expect(manquesDans({ ...offre, lieu: "" }, "de")).toEqual([]);
    expect(texteManques(["lieu"], "de")).toBe("Le lieu de rendez-vous n'est pas traduit en allemand : le message le donnera en français.");
    expect(texteManques(["titre"], "en")).toContain("pas de titre relu en anglais");
  });
});

describe("Campagne 3 du 3.12.2026 — le bandeau de publication", () => {
  const offre = { textes: [{ langue: "de" as const, titre: "Degustation", description: "", etat: "a_relire" as const }] };
  it("une langue vide n'est pas « à relire »", () => {
    expect(bandeauLangues(offre, ["en"])).toEqual({
      titre: "Une langue n'a pas de texte",
      texte: "Pas de texte en anglais. Un visiteur ne lit jamais un texte que tu n'as pas validé.",
    });
  });
  it("une langue vide et une à relire", () => {
    const b = bandeauLangues(offre, ["de", "en"]);
    expect(b.titre).toBe("Des langues restent à relire");
    expect(b.texte).toBe("Pas de texte en anglais. Le texte en allemand n'est pas encore relu. Un visiteur ne lit jamais un texte que tu n'as pas validé.");
  });
});

describe("Refonte — les options dans la langue du visiteur (D-091)", () => {
  const offre = {
    options: [{ nom: "Plateau de fromages", prixCentimes: 1500 }, { nom: "Bouteille à emporter", prixCentimes: 2500 }],
    textes: [
      { langue: "de" as const, titre: "Degustation", description: "", etat: "relu" as const, options: ["Käseplatte", "Flasche zum Mitnehmen"] },
      { langue: "en" as const, titre: "Tasting", description: "", etat: "a_relire" as const, options: ["Cheese board", "Bottle to take away"] },
    ],
  };
  it("allemand relu : les noms allemands", () => {
    expect(nomsOptionsDans(offre, "de")).toEqual(["Käseplatte", "Flasche zum Mitnehmen"]);
  });
  it("traduction pas relue, ou français : les noms français", () => {
    expect(nomsOptionsDans(offre, "en")).toEqual(["Plateau de fromages", "Bouteille à emporter"]);
    expect(nomsOptionsDans(offre, "fr")).toEqual(["Plateau de fromages", "Bouteille à emporter"]);
  });
  it("un nom traduit vide, ou une option ajoutée depuis : le nom français pour celle-là", () => {
    const de = { ...offre.textes[0], options: ["Käseplatte", " "] };
    expect(nomsOptionsDans({ ...offre, textes: [de] }, "de")).toEqual(["Käseplatte", "Bouteille à emporter"]);
    const plus = { ...offre, options: [...offre.options, { nom: "Visite de la cave", prixCentimes: 0 }] };
    expect(nomsOptionsDans(plus, "de")).toEqual(["Käseplatte", "Flasche zum Mitnehmen", "Visite de la cave"]);
  });
  it("S5 — les options d'une réservation dans la langue du visiteur ; retirée de l'offre depuis, son nom français", () => {
    const prises = [{ nom: "Bouteille à emporter", quantite: 2 }, { nom: "Raclette", quantite: 1 }, { nom: "Plateau de fromages", quantite: 0 }];
    expect(optionsReserveesDans(offre, prises, "de")).toEqual([{ nom: "Flasche zum Mitnehmen", quantite: 2 }, { nom: "Raclette", quantite: 1 }]);
    expect(optionsReserveesDans(offre, prises, "fr")[0].nom).toBe("Bouteille à emporter");
  });
  it("les noms français changent : changement repéré (les traductions repassent à relire)", () => {
    expect(optionsChangees(offre.options, [{ nom: "Plateau de fromages" }, { nom: "Bouteille à emporter" }])).toBe(false);
    expect(optionsChangees(offre.options, [{ nom: "Plateau de fromages du Valais" }, { nom: "Bouteille à emporter" }])).toBe(true);
    expect(optionsChangees(offre.options, [{ nom: "Plateau de fromages" }])).toBe(true);
  });
  it("le français change et une option s'ajoute ou se retire : la traduction repasse à relire, options à jour", () => {
    const avant = [
      { langue: "fr" as const, titre: "Dégustation", description: "", etat: "relu" as const },
      { langue: "de" as const, titre: "Weinprobe", description: "", etat: "relu" as const, lieu: "", options: ["Käseplatte", "Flasche"] },
    ];
    const enregistrer = (titre: string, options: string[]) =>
      appliquerTraductions(avant, appliquerTexteFrancais(avant, titre, "", true), [
        { langue: "de", titre: "Weinprobe", description: "", etat: "relu", lieu: "", options },
      ]).find((t) => t.langue === "de");
    expect(enregistrer("Dégustation et repas", ["Käseplatte", "Flasche", ""])).toMatchObject({ etat: "a_relire", options: ["Käseplatte", "Flasche", ""] });
    expect(enregistrer("Dégustation et repas", ["Flasche"])).toMatchObject({ etat: "a_relire", options: ["Flasche"] });
    expect(enregistrer("Dégustation et repas", ["Käseplatte", "Flasche", "Brot"])).toMatchObject({ etat: "relu" });
    expect(enregistrer("Dégustation", ["Käseplatte", "Flasche", ""])).toMatchObject({ etat: "a_relire" });
    // La cave écrit un mot déjà présent ailleurs dans la liste, ou échange deux traductions : c'est sa saisie.
    expect(enregistrer("Dégustation et repas", ["Flasche", "Flasche"])).toMatchObject({ etat: "relu", options: ["Flasche", "Flasche"] });
    expect(enregistrer("Dégustation et repas", ["Flasche", "Käseplatte"])).toMatchObject({ etat: "relu" });
  });

  it("une traduction d'options écrite par la cave est gardée", () => {
    const de = offre.textes[0];
    const apres = appliquerTraductions([de], [de], [{ ...de, options: ["Käse", "Flasche"] }]);
    expect(apres.find((t) => t.langue === "de")?.options).toEqual(["Käse", "Flasche"]);
  });
});

describe("Pilote — une langue arrive après la publication", () => {
  const de = { langue: "de" as const, titre: "Degustation", description: "", etat: "relu" as const };
  const en = { langue: "en" as const, titre: "Tasting", description: "", etat: "relu" as const };
  const publiee = (languesPubliees: Offre["languesPubliees"], textes: Offre["textes"]) => offre({ statut: "publiee", languesPubliees, textes });

  it("publiée en français, cave en français et allemand, allemand relu : l'allemand arrive", () => {
    expect(languesAPublier(publiee(["fr"], [de]), ["fr", "de"])).toEqual(["fr", "de"]);
  });
  it("allemand à relire, ou relu sans titre : le français seul", () => {
    expect(languesAPublier(publiee(["fr"], [{ ...de, etat: "a_relire" }]), ["fr", "de"])).toEqual(["fr"]);
    expect(languesAPublier(publiee(["fr"], [{ ...de, titre: " " }]), ["fr", "de"])).toEqual(["fr"]);
  });
  it("anglais relu, hors des langues de la cave : pas ajouté", () => {
    expect(languesAPublier(publiee(["fr"], [en]), ["fr", "de"])).toEqual(["fr"]);
  });
  it("une langue publiée qui repasse à relire, ou que la cave ne parle plus, n'est jamais retirée", () => {
    expect(languesAPublier(publiee(["fr", "de"], [{ ...de, etat: "a_relire" }]), ["fr", "de"])).toEqual(["fr", "de"]);
    expect(languesAPublier(publiee(["fr", "de"], [de]), ["fr"])).toEqual(["fr", "de"]);
  });
  it("l'ordre des langues déjà publiées est gardé, la nouvelle va à la fin", () => {
    expect(languesAPublier(publiee(["de", "fr"], [de, en]), ["fr", "de", "en"])).toEqual(["de", "fr", "en"]);
  });
  it("un brouillon ne change pas", () => {
    expect(languesAPublier(offre({ languesPubliees: ["fr"], textes: [de] }), ["fr", "de"])).toEqual(["fr"]);
  });
  it("le message dit la langue gagnée, sans promettre une offre visible quand elle n'a pas de créneau ou qu'elle est archivée", () => {
    expect(messageLanguesAjoutees(["de"], "reservable")).toBe("Offre enregistrée. Elle est maintenant visible aussi en allemand.");
    expect(messageLanguesAjoutees(["de", "en"], "sans_creneau")).toBe("Offre enregistrée. Elle sera visible aussi en allemand et en anglais dès qu'elle aura un créneau à venir.");
    expect(messageLanguesAjoutees(["de"], "archivee")).toBeNull();
    // S11 — Cave en attente de validation : rien n'est encore visible.
    expect(messageLanguesAjoutees(["de"], "reservable", false)).toBe("Offre enregistrée. Elle sera visible aussi en allemand dès que ta cave est vérifiée.");
    expect(messageLanguesAjoutees(["de"], "sans_creneau", false)).toMatch(/créneau à venir et que ta cave sera vérifiée/);
    expect(messageLanguesAjoutees([], "reservable")).toBeNull();
  });
});
