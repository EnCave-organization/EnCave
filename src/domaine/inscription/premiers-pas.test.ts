import { describe, expect, it } from "vitest";
import { nouvelleOffre, type Offre } from "@/domaine/offres/regles";
import { REGLAGES_DEPART_CAVE } from "@/domaine/caves/depart";
import {
  aRelireAvantPublication,
  avancementListe,
  entreesDeLaListe,
  etatOuverture,
  listeVisible,
  numeroDuPas,
  offreTraduite,
  modePremiereOffre,
  pasApresOffre,
  pasPrecedent,
  resumeCreneaux,
  saisieDepuisPremiereOffre,
  validerPas1,
  estPas,
} from "./premiers-pas";

const depart = () => nouvelleOffre({ ...REGLAGES_DEPART_CAVE, adresse: "Rue du Caveau 3, Fully" });
const champs = { titre: "Dégustation de 5 vins", prix: "25", duree: "60", places: "8" };

describe("les quatre pas", () => {
  it("l'ordre, le numéro, le suivant et le précédent", () => {
    expect(estPas("offre")).toBe(true);
    expect(estPas("plus-tard")).toBe(false);
    expect(numeroDuPas("cave")).toBe(1);
    expect(numeroDuPas("lien")).toBe(4);
    expect(pasPrecedent("cave")).toBeNull();
    expect(pasPrecedent("horaires")).toBe("offre");
  });
});

describe("l'offre « sur demande » saute les horaires", () => {
  it("créneaux réguliers : horaires ; sur demande : directement le lien", () => {
    expect(pasApresOffre("reguliers")).toBe("horaires");
    expect(pasApresOffre("dates")).toBe("horaires");
    expect(pasApresOffre("sur_demande")).toBe("lien");
  });

  it("un événement sans date reçoit des créneaux réguliers, les seuls que le pas 3 sait poser ; une offre publiée garde son mode", () => {
    const o = (statut: string, modeDisponibilite: "dates" | "sur_demande" | "reguliers") => ({ statut, modeDisponibilite, aDesDates: false });
    expect(modePremiereOffre(o("brouillon", "dates"), undefined, "evenement")).toBe("reguliers");
    expect(modePremiereOffre(o("brouillon", "sur_demande"), undefined, "groupe")).toBe("sur_demande");
    expect(modePremiereOffre({ ...o("brouillon", "dates"), aDesDates: true }, undefined, "evenement")).toBe("dates");
    expect(modePremiereOffre(o("publiee", "dates"), undefined, "evenement")).toBe("dates");
    expect(modePremiereOffre(o("brouillon", "dates"), { modeDisponibilite: "sur_demande" }, "evenement")).toBe("sur_demande");
  });
});

describe("pas 1 : ta cave", () => {
  it("langues, jours et adresse valides sont acceptés et nettoyés", () => {
    const r = validerPas1({ langues: ["fr", "de", "fr"], jours: ["5", "4", "4"], adresse: "  Rue du Caveau 3  " });
    expect(r).toEqual({ ok: true, valeurs: { langues: ["fr", "de"], jours: [4, 5], adresse: "Rue du Caveau 3" } });
  });
  it("une adresse vide garde l'adresse actuelle (null) ; aucun jour : null", () => {
    expect(validerPas1({ langues: ["fr"], jours: [], adresse: " " })).toEqual({ ok: true, valeurs: { langues: ["fr"], jours: null, adresse: null } });
  });
  it("un jour hors 1 à 7 est refusé", () => {
    for (const j of ["0", "8", "x", "-1", "1.5"]) {
      const r = validerPas1({ langues: ["fr"], jours: [j], adresse: "" });
      expect(r.ok).toBe(false);
    }
  });
  it("sans langue ou avec une langue inconnue : refusé", () => {
    expect(validerPas1({ langues: [], jours: [], adresse: "" }).ok).toBe(false);
    expect(validerPas1({ langues: ["it"], jours: [], adresse: "" }).ok).toBe(false);
  });
  it("V2 — le téléphone : nettoyé, vide accepté, incomplet ou illisible refusé", () => {
    const avec = (telephone: string) => validerPas1({ langues: ["fr"], jours: [], adresse: "", telephone });
    expect(avec(" 027 555 01 20 ")).toMatchObject({ ok: true, valeurs: { telephone: "027 555 01 20" } });
    expect(avec("+41 (0)79 555 01 20")).toMatchObject({ ok: true });
    expect(avec("  ")).toMatchObject({ ok: true, valeurs: { telephone: null } });
    for (const faux of ["027 55", "appelle-moi", "cave@exemple.ch", "027 555 01 20 / 079 555 01 20"]) expect(avec(faux), faux).toMatchObject({ ok: false, erreurs: { telephone: expect.stringContaining("numéro") } });
  });
  it("une adresse trop longue est refusée", () => {
    expect(validerPas1({ langues: ["fr"], jours: [], adresse: "x".repeat(201) }).ok).toBe(false);
  });
});

describe("pas 2 : la première offre, saisie", () => {
  it("places 1 : le minimum de personnes passe à 1", () => {
    const r = saisieDepuisPremiereOffre({ ...champs, places: "1" }, depart());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.saisie.personnesMin).toBe(1);
    expect(r.saisie.personnesMax).toBe(1);
  });
  it("8 places : minimum = celui de la cave (2), maximum = 8 ; le lieu est l'adresse de la cave", () => {
    const r = saisieDepuisPremiereOffre(champs, depart());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.saisie).toMatchObject({ titre: "Dégustation de 5 vins", prix: 2500, duree: 60, personnesMin: 2, personnesMax: 8, lieu: "Rue du Caveau 3, Fully" });
  });
  it("le prix accepte la virgule", () => {
    const r = saisieDepuisPremiereOffre({ ...champs, prix: "25,50" }, depart());
    expect(r.ok && r.saisie.prix).toBe(2550);
  });
  it("prix vide, titre vide : un message clair par champ", () => {
    const r = saisieDepuisPremiereOffre({ ...champs, titre: "  ", prix: "" }, depart());
    expect(r).toEqual({ ok: false, erreurs: { titre: "Donne un titre à ton offre.", prix: "Indique un prix." } });
  });
  it("un prix illisible ou nul est refusé", () => {
    expect(saisieDepuisPremiereOffre({ ...champs, prix: "abc" }, depart()).ok).toBe(false);
    expect(saisieDepuisPremiereOffre({ ...champs, prix: "0" }, depart())).toEqual({ ok: false, erreurs: { prix: "Indique un prix." } });
  });
  it("la durée est bornée : 15 à 480 minutes", () => {
    for (const d of ["14", "481", "", "abc", "60.5"]) expect(saisieDepuisPremiereOffre({ ...champs, duree: d }, depart()).ok, d).toBe(false);
    for (const d of ["15", "480"]) expect(saisieDepuisPremiereOffre({ ...champs, duree: d }, depart()).ok, d).toBe(true);
  });
  it("les places sont bornées", () => {
    expect(saisieDepuisPremiereOffre({ ...champs, places: "0" }, depart()).ok).toBe(false);
    expect(saisieDepuisPremiereOffre({ ...champs, places: "61" }, depart()).ok).toBe(false);
  });
  it("la base du prix est celle que l'écran montre : groupe, gratuit ou sur devis ne deviennent pas « par personne »", () => {
    const lire = (modePrix: string | undefined, prix: string, de: Offre["modePrix"] = "par_personne") => {
      const r = saisieDepuisPremiereOffre({ ...champs, prix, modePrix }, { ...depart(), modePrix: de });
      return r.ok ? [r.saisie.modePrix, r.saisie.prix] : r.erreurs;
    };
    expect(lire("forfait_groupe", "200")).toEqual(["forfait_groupe", 20000]);
    expect(lire("gratuit", "", "gratuit")).toEqual(["gratuit", null]);
    expect(lire("sur_devis", "", "sur_devis")).toEqual(["sur_devis", null]);
    // « Mettre un prix » sur une offre dictée gratuite.
    expect(lire("par_personne", "25", "gratuit")).toEqual(["par_personne", 2500]);
    expect(lire("par_personne", "", "gratuit")).toEqual({ prix: "Indique un prix." });
    // Page ouverte avant la mise à jour : pas de base envoyée, celle de l'offre reste.
    expect(lire("", "200", "forfait_groupe")).toEqual(["forfait_groupe", 20000]);
  });
  it("avant de publier, la cave lit ce que l'IA a écrit ailleurs que dans les champs", () => {
    const cave = { adresse: "Rue du Caveau 3, Fully", langues: depart().languesParlees, offrePersonnesMinDefaut: depart().personnesMin };
    expect(aRelireAvantPublication(depart(), cave)).toEqual([]);
    const dictee: Offre = {
      ...depart(),
      textes: [{ langue: "fr", titre: "Balade", description: "On marche dans les vignes.", etat: "relu" }],
      prixEnfantCentimes: 0,
      options: [{ nom: "Planchette", prixCentimes: 1550 }, { nom: "Raclette", prixCentimes: 2000 }],
      lieu: "Gare de Fully",
      infosPratiques: "Prends de bonnes chaussures.",
      languesParlees: ["fr"],
      personnesMin: 6,
    };
    expect(aRelireAvantPublication(dictee, { ...cave, langues: ["fr", "de"] }).map((l) => `${l.nom} : ${l.texte}`)).toEqual([
      "Description : On marche dans les vignes.",
      "Tarif enfant : gratuit",
      "En option : Planchette, 15.50 CHF ; Raclette, 20 CHF",
      "Rendez-vous : Gare de Fully",
      "À savoir avant de venir : Prends de bonnes chaussures.",
      "Langues pendant la visite : français",
      "Groupe : 6 personnes au minimum",
    ]);
  });
  it("une offre existante garde sa description, ses options et son type", () => {
    const existante: Offre = {
      ...depart(),
      type: "visite",
      textes: [{ langue: "fr", titre: "Ancien", description: "Une belle visite.", etat: "relu" }],
      options: [{ nom: "Planchette", prixCentimes: 1500 }],
    };
    const r = saisieDepuisPremiereOffre(champs, existante);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.saisie).toMatchObject({ type: "visite", description: "Une belle visite.", options: [{ nom: "Planchette", prixCentimes: 1500 }] });
  });
});

describe("pas 3 : le résumé des créneaux", () => {
  /** Le résumé, ses espaces insécables lus comme des espaces. */
  const resume = (r: Parameters<typeof resumeCreneaux>[0]) => resumeCreneaux(r).replaceAll("\u00a0", " ");
  it("3 jours, 2 heures, 1 h, 8 places : les jours et les heures, puis la fin du premier", () => {
    expect(resume({ jours: [4, 5, 6], heures: ["16:00", "10:00"], dureeMinutes: 60, places: 8 })).toBe("Du jeudi au samedi à 10 h et à 16 h. Jusqu'à 8 personnes à chaque fois. Le premier rendez-vous finit à 11 h.");
  });
  it("un seul créneau, une seule place, 1 h 30", () => {
    expect(resume({ jours: [4], heures: ["10:00"], dureeMinutes: 90, places: 1 })).toBe("Le jeudi à 10 h. 1 personne à chaque fois. Le premier rendez-vous finit à 11 h 30.");
  });
  it("sans jour ou sans heure : on dit quoi faire", () => {
    expect(resumeCreneaux({ jours: [], heures: ["10:00"], dureeMinutes: 60, places: 8 })).toBe("Choisis au moins un jour et une heure pour ouvrir des créneaux.");
    expect(resumeCreneaux({ jours: [4], heures: [], dureeMinutes: 60, places: 8 })).toBe("Choisis au moins un jour et une heure pour ouvrir des créneaux.");
  });
  it("la fin passe minuit sans casser l'affichage", () => {
    expect(resume({ jours: [5], heures: ["23:30"], dureeMinutes: 60, places: 4 })).toContain("finit à 0 h 30.");
  });
});

describe("Aujourd'hui, premier jour : l'état de l'ouverture", () => {
  it("0 offre publiée : publier", () => expect(etatOuverture({ offresPubliees: 0, offresReservables: 0, reservations: 0 })).toBe("publier"));
  it("une offre publiée sans créneau à venir : horaires", () => expect(etatOuverture({ offresPubliees: 1, offresReservables: 0, reservations: 0 })).toBe("horaires"));
  it("une offre avec créneau : ouverte", () => expect(etatOuverture({ offresPubliees: 1, offresReservables: 1, reservations: 0 })).toBe("ouverte"));
  it("dès la première réservation : masquée", () => expect(etatOuverture({ offresPubliees: 1, offresReservables: 1, reservations: 1 })).toBe("masquee"));
});

describe("Aujourd'hui, la liste « Pour aller plus loin »", () => {
  const base = { offrePubliee: true, paiementVisible: true, paiementPret: false, membres: 1, pasOuverts: [] as string[], languesCave: ["fr"], offreTraduite: false };
  const faits = (l: ReturnType<typeof entreesDeLaListe>) => Object.fromEntries(l.map((e) => [e.cle, e.fait]));

  it("une cave en français seul : pas de traduction", () => {
    const l = entreesDeLaListe(base);
    expect(l.map((e) => e.cle)).toEqual(["offre", "paiement", "equipe", "module", "messages"]);
    expect(avancementListe(l)).toEqual({ faits: 1, total: 5 });
  });
  it("une cave qui ne peut pas encaisser en ligne : la ligne n'existe pas, et la liste peut se finir sans elle", () => {
    const sans = { ...base, paiementVisible: false };
    expect(entreesDeLaListe(sans).map((e) => e.cle)).toEqual(["offre", "equipe", "module", "messages"]);
    expect(avancementListe(entreesDeLaListe(sans))).toEqual({ faits: 1, total: 4 });
    expect(listeVisible(entreesDeLaListe({ ...sans, membres: 2, pasOuverts: ["module", "messages"] }), null)).toBe(false);
  });
  it("Stripe prêt et deux membres : cochés ; le module ouvert : coché", () => {
    const l = entreesDeLaListe({ ...base, paiementPret: true, membres: 2, pasOuverts: ["module"] });
    expect(faits(l)).toMatchObject({ offre: true, paiement: true, equipe: true, module: true, messages: false });
    expect(avancementListe(l)).toEqual({ faits: 4, total: 5 });
  });
  it("avec une autre langue, la traduction apparaît ; traduite, elle est cochée", () => {
    const l = entreesDeLaListe({ ...base, languesCave: ["fr", "de"] });
    expect(l.map((e) => e.cle)).toContain("traduction");
    expect(faits(entreesDeLaListe({ ...base, languesCave: ["fr", "de"], offreTraduite: true })).traduction).toBe(true);
    // Rien à traduire tant qu'aucune offre n'est en ligne.
    expect(entreesDeLaListe({ ...base, languesCave: ["fr", "de"], offrePubliee: false }).map((e) => e.cle)).not.toContain("traduction");
  });
  it("pas d'offre publiée : la première entrée n'est pas cochée", () => {
    expect(faits(entreesDeLaListe({ ...base, offrePubliee: false })).offre).toBe(false);
  });
  it("la liste disparaît quand la cave l'a masquée ou quand tout est fait", () => {
    const l = entreesDeLaListe(base);
    expect(listeVisible(l, null)).toBe(true);
    expect(listeVisible(l, new Date())).toBe(false);
    const tout = entreesDeLaListe({ ...base, paiementPret: true, membres: 3, pasOuverts: ["module", "messages"] });
    expect(listeVisible(tout, null)).toBe(false);
  });
  it("offreTraduite : chaque autre langue de la cave a un texte relu", () => {
    const o: Offre = {
      ...depart(),
      statut: "publiee",
      textes: [
        { langue: "fr", titre: "A", description: "", etat: "relu" },
        { langue: "de", titre: "A", description: "", etat: "relu" },
        { langue: "en", titre: "A", description: "", etat: "a_relire" },
      ],
    };
    expect(offreTraduite(o, ["fr", "de"])).toBe(true);
    expect(offreTraduite(o, ["fr", "de", "en"])).toBe(false);
  });
});
