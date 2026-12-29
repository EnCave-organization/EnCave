import { describe, expect, it } from "vitest";
import {
  refusTelephoneCave,
  heureRetenue,
  separerOffres,
  refusDeplacement,
  autreNom,
  sansAccents,
  actionsPossibles,
  etatDemande,
  filtrer,
  libelleStatut,
  libelleHistorique,
  montantReservation,
  normaliserContact,
  refusContact,
  personnes,
  tientDesPlaces,
  verifierPlace,
  verifierSaisie,
  MESSAGES_RESERVATION,
} from "./regles";

const tarif = { modePrix: "par_personne" as const, prixCentimes: 2500, prixEnfantCentimes: 0 };

describe("téléphone de la cave", () => {
  it.each(["", "027 746 12 34", "0800 800 800", "+33 4 50 12 34 56"])("accepte %j", (v) => expect(refusTelephoneCave(v)).toBeNull());
  it.each(["027 55", "027 746 12 34/35", "027 746 12 34 / 35", "027 555 01 200", "027 746 12 34 ou 079 555 01 20"])("refuse %j : pas un seul numéro complet", (v) => expect(refusTelephoneCave(v)).toBe(MESSAGES_RESERVATION.telephoneCave));
});

describe("montant (E3.4)", () => {
  it("par personne, enfant gratuit, une option", () => {
    expect(montantReservation(tarif, 2, 1, [{ nom: "Planchette", prixCentimes: 1800, quantite: 1 }])).toBe(6800);
  });
  it("prix enfant vide : prix adulte", () => {
    expect(montantReservation({ ...tarif, prixEnfantCentimes: null }, 1, 2, [])).toBe(7500);
  });
  it("forfait, gratuit, devis", () => {
    expect(montantReservation({ modePrix: "forfait_groupe", prixCentimes: 48000, prixEnfantCentimes: null }, 6, 0, [])).toBe(48000);
    expect(montantReservation({ modePrix: "gratuit", prixCentimes: null, prixEnfantCentimes: null }, 6, 0, [])).toBe(0);
    expect(montantReservation({ modePrix: "sur_devis", prixCentimes: null, prixEnfantCentimes: null }, 6, 0, [])).toBeNull();
  });
  it("devis chiffré : prix par personne", () => {
    expect(montantReservation({ modePrix: "sur_devis", prixCentimes: null, prixEnfantCentimes: null }, 10, 4, [], 5800)).toBe(81200);
  });
});

describe("places (E3.2)", () => {
  it("annulées ne tiennent pas de places", () => {
    expect(tientDesPlaces("annulee_cave")).toBe(false);
    expect(tientDesPlaces("annulee_visiteur")).toBe(false);
    for (const s of ["demandee", "confirmee", "venue", "absente"] as const) expect(tientDesPlaces(s)).toBe(true);
  });
  it("personnes = adultes + enfants", () => expect(personnes({ adultes: 2, enfants: 3 })).toBe(5));
  it("il reste 2 places, on en demande 4", () => {
    expect(verifierPlace({ etat: "ouvert", restantes: 2 }, 4, false)).toBe("Il reste 2 places à cette heure, pas 4.");
    expect(verifierPlace({ etat: "ouvert", restantes: 2 }, 4, true)).toBeNull();
    expect(verifierPlace({ etat: "ouvert", restantes: 4 }, 4, false)).toBeNull();
  });
  it("une carte de l'assistant validée après fermeture ne force que la capacité", () => {
    expect(verifierPlace({ etat: "ferme", restantes: 0 }, 2, "capacite")).toBe(MESSAGES_RESERVATION.ferme);
    expect(verifierPlace({ etat: "bloque", restantes: 0 }, 2, "capacite")).toBe(MESSAGES_RESERVATION.bloque);
    expect(verifierPlace({ etat: "complet", restantes: 0 }, 2, "capacite")).toBeNull();
  });
  it("bloqué, fermé, occupé : refus sauf forcer ; passé : toujours", () => {
    expect(verifierPlace({ etat: "bloque", restantes: 10 }, 2, false)).toBe(MESSAGES_RESERVATION.bloque);
    expect(verifierPlace({ etat: "bloque", restantes: 10 }, 2, true)).toBeNull();
    expect(verifierPlace({ etat: "ferme", restantes: 10 }, 2, false)).toBe(MESSAGES_RESERVATION.ferme);
    expect(verifierPlace({ etat: "occupe", restantes: 10 }, 2, false)).toBe(MESSAGES_RESERVATION.occupe);
    expect(verifierPlace({ etat: "passe", restantes: 10 }, 2, true)).toBe(MESSAGES_RESERVATION.passe);
  });
  it("trop proche : la cave peut toujours saisir", () => {
    expect(verifierPlace({ etat: "trop_proche", restantes: 10 }, 2, false)).toBeNull();
  });
});

describe("statuts (E3.3)", () => {
  const auj = "2026-12-10";
  it("confirmée à venir : annuler, modifier, pas encore venue", () => {
    const a = actionsPossibles({ statut: "confirmee", devis: null, date: "2026-12-12" }, auj);
    expect(a).toEqual(expect.arrayContaining(["annuler", "modifier"]));
    expect(a).not.toContain("venue");
  });
  it("confirmée le jour même : venue, absente", () => {
    expect(actionsPossibles({ statut: "confirmee", devis: null, date: auj }, auj)).toEqual(expect.arrayContaining(["venue", "absente", "annuler"]));
  });
  it("demandée : confirmer, refuser", () => {
    expect(actionsPossibles({ statut: "demandee", devis: null, date: "2026-12-12" }, auj)).toEqual(["confirmer", "refuser"]);
  });
  it("devis à chiffrer, puis envoyé", () => {
    expect(actionsPossibles({ statut: "demandee", devis: "a_chiffrer", date: "2026-12-12" }, auj)).toEqual(["chiffrer", "refuser"]);
    expect(actionsPossibles({ statut: "demandee", devis: "envoye", date: "2026-12-12" }, auj)).toEqual(["accepter", "chiffrer", "refuser"]);
  });
  it("annulée : rien ; venue ↔ absente", () => {
    expect(actionsPossibles({ statut: "annulee_cave", devis: null, date: auj }, auj)).toEqual([]);
    expect(actionsPossibles({ statut: "venue", devis: null, date: auj }, auj)).toEqual(["absente"]);
    expect(actionsPossibles({ statut: "absente", devis: null, date: auj }, auj)).toEqual(["venue"]);
  });
});

describe("demande tenue 48 h", () => {
  const tenue = new Date("2026-12-12T10:00:00Z");
  it("encore tenue", () => expect(etatDemande(tenue, new Date("2026-12-11T10:00:00Z"))).toEqual({ depasse: false, heures: 24 }));
  it("délai dépassé, toujours tenue", () => expect(etatDemande(tenue, new Date("2026-12-12T11:00:00Z"))).toEqual({ depasse: true, heures: 1 }));
});

describe("saisie (E3.1)", () => {
  const ok = { nom: "Anna Müller", adultes: 2, enfants: 0, langue: "de", canal: "telephone" };
  it("nom obligatoire, au moins un adulte", () => {
    expect(verifierSaisie(ok)).toBeNull();
    expect(verifierSaisie({ ...ok, nom: "  " })).toBe(MESSAGES_RESERVATION.nom);
    expect(verifierSaisie({ ...ok, adultes: 0 })).toBe(MESSAGES_RESERVATION.adultes);
    expect(verifierSaisie({ ...ok, enfants: -1 })).toBe(MESSAGES_RESERVATION.enfants);
    expect(verifierSaisie({ ...ok, langue: "it" })).toBe(MESSAGES_RESERVATION.langue);
    expect(verifierSaisie({ ...ok, canal: "pigeon" })).toBe(MESSAGES_RESERVATION.canal);
  });
  it("contact : e-mail ou téléphone", () => {
    expect(normaliserContact(" Anna@Exemple.ch ")).toEqual({ email: "anna@exemple.ch", telephone: null });
    expect(normaliserContact("079 123 45 67")).toEqual({ email: null, telephone: "+41791234567" });
    expect(normaliserContact("+41 79 123 45 67")).toEqual({ email: null, telephone: "+41791234567" });
    // Audit n° 13 : la même cave écrite de trois façons reste un seul visiteur.
    for (const v of ["+41 (0)27 746 12 34", "027 746 12 34", "0041 27 746 12 34"]) expect(normaliserContact(v).telephone).toBe("+41277461234");
    expect(normaliserContact("")).toEqual({ email: null, telephone: null });
  });
  it("contact : téléphone et e-mail ensemble, le mot avec « @ » est l'e-mail", () => {
    const deux = { email: "luc@example.com", telephone: "+41790000013" };
    for (const v of ["079 000 00 13 et luc@example.com", "Luc@Example.com, 079 000 00 13", "luc@example.com/079 000 00 13", "<luc@example.com>; +41 (0)79 000 00 13", "(luc@example.com) 079 000 00 13."]) {
      expect(normaliserContact(v)).toEqual(deux);
      expect(refusContact(v)).toBeNull();
    }
  });
  it("une barre oblique dans l'adresse reste, entre deux contacts elle sépare", () => {
    expect(normaliserContact("Voyages/groupes@example.com")).toEqual({ email: "voyages/groupes@example.com", telephone: null });
    expect(normaliserContact("079 000 00 13/luc@example.com")).toEqual({ email: "luc@example.com", telephone: "+41790000013" });
    expect(refusContact("a@example.com/b@example.com")).toBe(MESSAGES_RESERVATION.deuxEmails);
  });
  it.each([
    ["", null],
    ["jean.rey@gmail.com", null],
    ["079 000 00 13", null],
    ["+41 (0)27 746 12 34", null],
    ["+33 6 12 34 56 78", null],
    ["jean.rey@gmial", MESSAGES_RESERVATION.emailIncomplet],
    ["jean.rey@", MESSAGES_RESERVATION.emailIncomplet],
    ["jean.rey @example.com", MESSAGES_RESERVATION.emailIncomplet],
    ["079 000 00 13 et luc@example", MESSAGES_RESERVATION.emailIncomplet],
    ["a@example.com b@example.com", MESSAGES_RESERVATION.deuxEmails],
    ["079 000 00", MESSAGES_RESERVATION.telephoneIncomplet],
    ["luc@example.com 079 000", MESSAGES_RESERVATION.telephoneIncomplet],
    ["jean rey@example.com", MESSAGES_RESERVATION.telephoneIncomplet],
    ["Jean Rey", MESSAGES_RESERVATION.telephoneIncomplet],
  ])("contact « %s » : %s", (saisi, message) => expect(refusContact(saisi)).toBe(message));
});

describe("liste (E3.9)", () => {
  const maintenant = new Date("2026-12-10T09:00:00Z");
  const r = (statut: string, debut: string) => ({ statut: statut as never, debut: new Date(debut) });
  it("filtres", () => {
    expect(filtrer("traiter", r("demandee", "2026-12-12T09:00:00Z"), maintenant)).toBe(true);
    expect(filtrer("avenir", r("confirmee", "2026-12-12T09:00:00Z"), maintenant)).toBe(true);
    expect(filtrer("avenir", r("annulee_cave", "2026-12-12T09:00:00Z"), maintenant)).toBe(false);
    expect(filtrer("passees", r("venue", "2026-12-01T09:00:00Z"), maintenant)).toBe(true);
    expect(filtrer("annulees", r("annulee_visiteur", "2026-12-01T09:00:00Z"), maintenant)).toBe(true);
    expect(filtrer("toutes", r("annulee_visiteur", "2026-12-01T09:00:00Z"), maintenant)).toBe(true);
  });
  it("un paiement en ligne : « en cours » pendant son délai, puis rangé avec les annulées", () => {
    const paiement = (tenue: string) => ({ ...r("a_payer", "2026-12-12T09:00:00Z"), tenueJusquAu: new Date(tenue) });
    const enCours = paiement("2026-12-10T09:05:00Z");
    const abandonne = paiement("2026-12-10T08:55:00Z");
    expect([filtrer("avenir", enCours, maintenant), filtrer("annulees", enCours, maintenant), libelleStatut(enCours, maintenant)]).toEqual([true, false, "Paiement en cours"]);
    expect([filtrer("avenir", abandonne, maintenant), filtrer("annulees", abandonne, maintenant), libelleStatut(abandonne, maintenant)]).toEqual([false, true, "Paiement non terminé"]);
    // Une demande sans réponse dans les 48 heures garde ses places : seul un paiement les rend.
    expect(filtrer("avenir", { ...r("demandee", "2026-12-12T09:00:00Z"), tenueJusquAu: new Date("2026-12-09T09:00:00Z") }, maintenant)).toBe(true);
  });
});

describe("historique", () => {
  it("dit qui a fait quoi", () => {
    expect(libelleHistorique("creee", { forcee: true })).toBe("Réservation créée (inscrite quand même)");
    expect(libelleHistorique("annulee", { motif: "Météo" })).toBe("Annulée. Motif : météo");
    expect(libelleHistorique("modifiee", { changements: ["passée de 4 à 6 personnes"] })).toBe("Passée de 4 à 6 personnes");
    expect(libelleHistorique("devis_envoye", { prixCentimes: 5800 })).toMatch(/Prix envoyé : 58/);
  });
});

describe("heure retenue à la saisie (E3.1, campagne métier du 3.12.2026)", () => {
  const creneaux = [
    { heure: "10:00", etat: "occupe" as const, restantes: 10 },
    { heure: "15:00", etat: "ouvert" as const, restantes: 2 },
  ];
  it("garde l'heure choisie même quand le groupe dépasse les places libres", () => {
    expect(heureRetenue(creneaux, "15:00", 4)).toBe("15:00");
  });
  it("sans choix, propose la première heure ouverte qui a la place", () => {
    expect(heureRetenue(creneaux, "", 2)).toBe("15:00");
  });
  it("une heure qui n'existe pas ce jour-là n'est pas gardée", () => {
    expect(heureRetenue(creneaux, "17:00", 2)).toBe("15:00");
  });
  it("aucun créneau : pas d'heure", () => {
    expect(heureRetenue([], "15:00", 2)).toBe("");
  });
});

describe("recherche sans accents (E3.9)", () => {
  it("Müller, Zürcher, Hélène deviennent muller, zurcher, helene", () => {
    expect(["Müller", "ZÜRCHER", "Hélène", "Françoise"].map(sansAccents)).toEqual(["muller", "zurcher", "helene", "francoise"]);
  });
});

describe("5.6 — la saisie sépare les offres courantes des offres sur devis et des événements ponctuels", () => {
  const o = (id: string, mode: "reguliers" | "dates" | "sur_demande", modePrix: "par_personne" | "sur_devis" | "gratuit" = "par_personne") => ({ id, mode, modePrix });
  it("les offres à horaires réguliers, au prix connu, sont courantes", () => {
    const r = separerOffres([o("degustation", "reguliers"), o("visite", "reguliers", "gratuit")]);
    expect(r.courantes.map((x) => x.id)).toEqual(["degustation", "visite"]);
    expect(r.ponctuelles).toEqual([]);
  });
  it("une sortie d'entreprise (sur demande, sur devis) et une soirée à dates précises sont à part, dans l'ordre d'origine", () => {
    const r = separerOffres([o("a", "reguliers"), o("sortie", "sur_demande", "sur_devis"), o("raclette", "dates"), o("b", "reguliers"), o("groupe-reguliers", "reguliers", "sur_devis")]);
    expect(r.courantes.map((x) => x.id)).toEqual(["a", "b"]);
    expect(r.ponctuelles.map((x) => x.id)).toEqual(["sortie", "raclette", "groupe-reguliers"]);
  });
});

describe("5.7 — glisser une réservation : l'écran dit tout de suite si le créneau visé peut la prendre", () => {
  it("assez de place : pas de refus", () => {
    expect(refusDeplacement({ existe: true, restantes: 12, etat: "ouvert" }, 3)).toBeNull();
    expect(refusDeplacement({ existe: true, restantes: 3, etat: "ouvert" }, 3)).toBeNull();
  });
  it("pas assez de place : le vrai nombre de places est dit (jamais « plus assez » sans chiffres)", () => {
    expect(refusDeplacement({ existe: true, restantes: 1, etat: "ouvert" }, 3)).toBe("Il reste 1 place à cette heure, pas 3.");
    expect(refusDeplacement({ existe: true, restantes: 0, etat: "complet" }, 3)).toBe("Il reste 0 place à cette heure, pas 3.");
  });
  it("créneau bloqué, fermé, occupé ou passé : son motif", () => {
    expect(refusDeplacement({ existe: true, restantes: 12, etat: "bloque" }, 2)).toBe(MESSAGES_RESERVATION.bloque);
    expect(refusDeplacement({ existe: true, restantes: 12, etat: "externe" }, 2)).toBe(MESSAGES_RESERVATION.externe);
    expect(refusDeplacement({ existe: true, restantes: 12, etat: "passe" }, 2)).toBe(MESSAGES_RESERVATION.passe);
  });
  it("pas de créneau de cette offre à cette heure : permis (heure libre), le serveur contrôle ; jamais un jour fermé", () => {
    expect(refusDeplacement({ existe: false, restantes: 0, etat: "" }, 2)).toBeNull();
    expect(refusDeplacement({ existe: false, restantes: 0, etat: "ferme" }, 2)).toBe(MESSAGES_RESERVATION.ferme);
  });
  it("créneau qu'on ne peut pas vérifier (vue mois) : on laisse le serveur décider", () => {
    expect(refusDeplacement(null, 2)).toBeNull();
  });
});

describe("E3.1 — le nom tapé et celui de la fiche", () => {
  it.each([
    ["Jean Rey", "Jean Rey", false],
    [" rey  JEAN ", "Jean Rey", false],
    ["Rey", "Jean Rey", false],
    ["Muller", "Anna Müller", false],
    ["Marie Rey", "Jean Rey", true],
    ["Jean Rey", "Rey", true],
    ["", "Jean Rey", false],
  ])("« %s » pour « %s » : autre nom %s", (tape, fiche, attendu) => {
    expect(autreNom(tape, fiche)).toBe(attendu);
  });
});
