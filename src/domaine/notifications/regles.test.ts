import { describe, expect, it } from "vitest";
import {
  configEnvoi, configPourCave,
  decisionEnvoi,
  redirigerEnTest,
  libelleEnvoi,
  etatLien,
  jourEnLangue,
  rappelDu,
  rendreAlerte,
  rendreMessageVisiteur,
  rendreResume,
  type DonneesMessage,
} from "./regles";
import { fichierAgenda } from "./ics";
import { TEXTES_LIEN } from "./textes";

const base: DonneesMessage = {
  type: "confirmation",
  langue: "de",
  cave: { nom: "Cave des Trois Murets", telephone: "027 555 01 20", signature: "Pierre und Claire", email: true },
  offreTitre: "Degustation der einheimischen Rebsorten",
  typeOffre: "degustation",
  date: "2026-12-19",
  heure: "15:00",
  personnes: 4,
  lieu: "À la cave, Chemin des Murets 3, 1926 Fully",
  modePrix: "par_personne",
  montantCentimes: 10000,
  numero: 1042,
  nom: "Katrin Weber",
  lien: "https://encave.example/v/trois-murets/abc",
  details: {},
};

/** Des mots qui trahissent du français dans un message allemand. */
const MOTS_FRANCAIS = ["Bonjour", "Votre", "réservation", "personnes", "Lieu", "Montant", "samedi", "décembre", "à régler", "Numéro", "Dégustation", "Motif", "Annuler", "Météo"];

describe("E4 — garde-fou des envois (D-064)", () => {
  it("sans réglage : mode essai, rien ne part", () => {
    expect(configEnvoi({}).mode).toBe("essai");
    expect(decisionEnvoi(configEnvoi({}), "katrin@example.ch")).toBe("simuler");
  });
  it("mode inconnu : essai", () => {
    expect(configEnvoi({ EMAILS_MODE: "tout" }).mode).toBe("essai");
  });
  it("mode test sans clé ou sans expéditeur : retombe en essai", () => {
    expect(configEnvoi({ EMAILS_MODE: "test", EMAILS_ADRESSES_TEST: "sam@test.ch" }).mode).toBe("essai");
    expect(configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k" }).mode).toBe("essai");
  });
  it("mode test sans adresse de test : retombe en essai", () => {
    expect(configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.ch" }).mode).toBe("essai");
  });
  it("mode test : tout part, mais vers la première adresse de test, sans « répondre à » (D-082)", () => {
    const c = configEnvoi({ EMAILS_MODE: "test", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.ch", EMAILS_ADRESSES_TEST: "Sam@Test.ch, autre@test.ch" });
    expect(c.mode).toBe("test");
    expect(decisionEnvoi(c, "katrin@example.ch")).toBe("envoyer");
    const e = redirigerEnTest(c, { a: { nom: "Katrin", email: "katrin@example.ch" }, repondreA: { nom: "Cave", email: "cave@example.ch" }, sujet: "Bestätigung" });
    expect(e.a).toEqual({ nom: "Katrin", email: "sam@test.ch" });
    expect(e.repondreA).toBeNull();
    expect(e.sujet).toBe("[Test · pour katrin@example.ch] Bestätigung");
    const propre = redirigerEnTest(c, { a: { nom: "Sam", email: "autre@test.ch" }, sujet: "S" });
    expect(propre.a.email).toBe("autre@test.ch");
    expect(propre.sujet).toBe("S");
  });
  it("hors mode test : l'e-mail n'est pas touché", () => {
    const e = { a: { nom: "K", email: "katrin@example.ch" }, sujet: "S" };
    expect(redirigerEnTest(configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.ch" }), e)).toBe(e);
  });
  it("mode réel : tout part ; sans adresse : rien", () => {
    const c = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "reservations@encave.ch" });
    expect(decisionEnvoi(c, "katrin@example.ch")).toBe("envoyer");
    expect(decisionEnvoi(c, null)).toBe("sans_adresse");
  });
});

describe("E4.2 — rappel de la veille", () => {
  const r = { statut: "confirmee" as const, date: "2026-12-19", heure: "15:00", creeeLe: new Date("2026-12-10T10:00:00Z") };
  it("confirmée, demain, prise longtemps avant : rappel", () => {
    expect(rappelDu(r, "2026-12-19")).toBe(true);
  });
  it("prise moins de 24 heures avant la visite : pas de rappel", () => {
    expect(rappelDu({ ...r, creeeLe: new Date("2026-12-18T15:00:00Z") }, "2026-12-19")).toBe(false);
  });
  it("pas demain, ou pas confirmée : pas de rappel", () => {
    expect(rappelDu(r, "2026-12-20")).toBe(false);
    expect(rappelDu({ ...r, statut: "annulee_cave" }, "2026-12-19")).toBe(false);
    expect(rappelDu({ ...r, statut: "demandee" }, "2026-12-19")).toBe(false);
  });
});

describe("E4.3 — lien personnel", () => {
  const r = { statut: "confirmee" as const, date: "2026-12-19", heure: "15:00", devis: null };
  it("dans le délai d'annulation gratuite : modifiable", () => {
    expect(etatLien(r, 24, new Date("2026-12-17T10:00:00Z"))).toBe("modifiable");
  });
  it("après le délai : trop tard", () => {
    expect(etatLien(r, 48, new Date("2026-12-18T10:00:00Z"))).toBe("trop_tard");
  });
  it("visite commencée : passée ; annulée : annulée", () => {
    expect(etatLien(r, 0, new Date("2026-12-19T15:00:00Z"))).toBe("passee");
    expect(etatLien({ ...r, statut: "annulee_cave" }, 24, new Date("2026-12-01T10:00:00Z"))).toBe("annulee");
  });
  it("prix envoyé : à accepter ; demande à chiffrer : en attente", () => {
    expect(etatLien({ ...r, statut: "demandee", devis: "envoye" }, 24, new Date("2026-12-01T10:00:00Z"))).toBe("devis");
    expect(etatLien({ ...r, statut: "demandee", devis: "a_chiffrer" }, 24, new Date("2026-12-01T10:00:00Z"))).toBe("attente");
  });
});

describe("E4.1 — message au visiteur", () => {
  it("en allemand : sujet, offre, date, heure, lieu, montant et lien, sans un mot de français", () => {
    const m = rendreMessageVisiteur(base);
    expect(m.sujet).toBe("Ihre Buchung ist bestätigt · Samstag, 19. Dezember 2026, 15:00 Uhr");
    expect(m.texte).toContain("Guten Tag Katrin Weber");
    expect(m.texte).toContain("Samstag, 19. Dezember 2026, 15:00 Uhr");
    expect(m.texte).toContain("4 Personen");
    expect(m.texte).toContain("100 CHF, vor Ort zu bezahlen");
    expect(m.texte).toContain("Nummer: 1042");
    expect(m.html).toContain('lang="de"');
    expect(m.html).not.toContain("${");
    expect(m.html).toContain("background:#8a1c2c;color:#ffffff");
    expect(m.html).toContain("https://encave.example/v/trois-murets/abc");
    for (const mot of MOTS_FRANCAIS) {
      expect(m.texte, mot).not.toContain(mot);
      expect(m.html, mot).not.toContain(mot);
    }
  });
  it("sans titre allemand relu : le type de l'offre en allemand, jamais le titre français", () => {
    const m = rendreMessageVisiteur({ ...base, offreTitre: null });
    expect(m.texte).toContain("Degustation");
  });
  it.each([
    ["de", "Grund: Wetter", "Nachricht des Weinkellers, auf Französisch:", "Grund, auf Französisch: Tracteur en panne"],
    ["en", "Reason: Weather", "Message from the cellar, in French:", "Reason, in French: Tracteur en panne"],
  ] as const)("S1 — %s : le mot de la cave et un motif libre partent tels quels, annoncés dans la langue du visiteur", (langue, traduit, annonce, libre) => {
    const a = rendreMessageVisiteur({ ...base, langue, type: "annulation", details: { motif: "Météo", mot: "Venez plutôt à 16 heures <b>" } });
    expect(a.texte).toContain(traduit);
    expect(a.texte).toContain(`${annonce}\n\nVenez plutôt à 16 heures <b>`);
    expect(a.html).toContain("Venez plutôt à 16 heures &lt;b&gt;");
    const b = rendreMessageVisiteur({ ...base, langue, type: "annulation", details: { motif: "Tracteur en panne" } });
    expect(b.texte).toContain(libre);
    expect(b.texte).not.toContain(annonce);
    expect(b.texte).not.toContain("Ändern oder stornieren");
  });
  it("en français : le mot de la cave est repris", () => {
    const a = rendreMessageVisiteur({ ...base, langue: "fr", offreTitre: "Dégustation", type: "annulation", details: { motif: "Météo", mot: "Désolés pour la pluie" } });
    expect(a.texte).toContain("Motif : Météo");
    expect(a.texte).toContain("Désolés pour la pluie");
    expect(a.texte).not.toContain("en français");
  });
  it("prix proposé (devis) : prix par personne, total et bouton pour accepter", () => {
    const m = rendreMessageVisiteur({ ...base, langue: "en", type: "devis", modePrix: "sur_devis", montantCentimes: null, details: { prixCentimes: 5800, montantCentimes: 81200 } });
    expect(m.texte).toContain("58 CHF per person, 812 CHF in total");
    expect(m.texte).toContain("Accept the price");
  });
  it("modèle de la cave : son sujet et son texte, avec {offre} et {date}", () => {
    const m = rendreMessageVisiteur({ ...base, modele: { sujet: "Bis bald: {offre}", texte: "Wir sehen uns am {date}." } });
    expect(m.sujet).toBe("Bis bald: Degustation der einheimischen Rebsorten");
    expect(m.texte).toContain("Wir sehen uns am Samstag, 19. Dezember 2026.");
  });
  it("échappe le HTML des données de la cave et du visiteur", () => {
    const m = rendreMessageVisiteur({ ...base, nom: "<script>x</script>" });
    expect(m.html).not.toContain("<script>");
  });
  it("gratuit : « Kostenlos »", () => {
    expect(rendreMessageVisiteur({ ...base, modePrix: "gratuit", montantCentimes: 0 }).texte).toContain("Kostenlos");
  });
});

describe("E4.4 et E4.5 — ce que reçoit la cave", () => {
  it("alerte : nouvelle réservation du visiteur, en français", () => {
    const a = rendreAlerte({ type: "annulation", caveNom: "Cave des Trois Murets", titreOffre: "Dégustation", date: "2026-12-19", heure: "15:00", personnes: 2, nom: "Katrin Weber", langue: "de", lien: "https://encave.example/cave/trois-murets/reservations/1" });
    expect(a.sujet).toBe("Annulation · samedi 19 décembre, 15:00 · 2 pers.");
    expect(a.texte).toContain("15:00");
    expect(a.texte).toContain("allemand");
  });
  it("résumé du soir : qui vient demain, et rien si personne", () => {
    const r = rendreResume({
      caveNom: "Cave des Trois Murets",
      date: "2026-12-19",
      lignes: [
        { heure: "10:00", titreOffre: "Dégustation", nom: "Laura Bianchi", personnes: 2, langue: "en", statut: "confirmee" },
        { heure: "15:00", titreOffre: "Visite", nom: "Peter Schmid", personnes: 6, langue: "de", statut: "demandee" },
      ],
      lien: "https://encave.example/cave/trois-murets/agenda",
    });
    expect(r.sujet).toBe("Demain, samedi 19 décembre : 2 personnes confirmées");
    expect(r.texte).toContain("10:00 Dégustation : Laura Bianchi, 2 pers., anglais");
    expect(r.texte).toContain("1 demande à valider");
    expect(rendreResume({ caveNom: "X", date: "2026-12-19", lignes: [], lien: "" }).sujet).toBe("Demain, samedi 19 décembre : aucune réservation confirmée");
  });
});

describe("E4.1 — fichier d'agenda", () => {
  it("un événement en heure suisse, au format iCalendar", () => {
    const ics = fichierAgenda({ uid: "r-1042@encave", debut: new Date("2026-12-19T14:00:00Z"), dureeMinutes: 60, titre: "Degustation; Cave, Fully", lieu: "Chemin des Murets 3, 1926 Fully", description: "Nr 1042", maintenant: new Date("2026-12-03T10:00:00Z") });
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("DTSTART:20261219T140000Z");
    expect(ics).toContain("DTEND:20261219T150000Z");
    expect(ics).toContain("SUMMARY:Degustation\\; Cave\\, Fully");
    expect(ics).toContain("UID:r-1042@encave");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("durée inconnue : pas d'heure de fin inventée ; lignes repliées à 75 caractères", () => {
    const ics = fichierAgenda({ uid: "u", debut: new Date("2026-12-19T14:00:00Z"), dureeMinutes: null, titre: "x".repeat(200), lieu: "", description: "", maintenant: new Date() });
    expect(ics).not.toContain("DTEND");
    for (const l of ics.split("\r\n")) expect(l.length).toBeLessThanOrEqual(75);
  });
});

describe("E4.3 — délai d'annulation dit en jours (campagne métier du 3.12.2026)", () => {
  it("168 heures deviennent 7 jours, dans chaque langue ; 36 heures restent des heures", () => {
    expect(TEXTES_LIEN.en.annulationGratuite(168)).toBe("Free cancellation up to 7 days before the visit.");
    expect(TEXTES_LIEN.de.annulationGratuite(48)).toBe("Kostenlose Stornierung bis 2 Tage vor dem Besuch.");
    expect(TEXTES_LIEN.de.annulationGratuite(24)).toBe("Kostenlose Stornierung bis 24 Stunden vor dem Besuch.");
    expect(TEXTES_LIEN.fr.annulationGratuite(36)).toBe("Annulation gratuite jusqu'à 36 heures avant la visite.");
  });
});

describe("Campagne 3 du 3.12.2026 — l'état d'un message tout juste préparé", () => {
  const h = () => "10:00";
  const pret = { etat: "a_envoyer" as const, erreur: null, envoyeLe: null };
  it("en mode essai, la fiche dit déjà que rien ne part", () => {
    expect(libelleEnvoi(pret, configEnvoi({}), "katrin@example.ch", h)).toBe("Mode essai : rien n'est parti");
  });
  it("sans e-mail, la fiche le dit tout de suite", () => {
    expect(libelleEnvoi(pret, configEnvoi({}), null, h)).toBe("Pas d’adresse e-mail pour ce visiteur");
  });
  it("en mode réel, le message est prêt à partir ; envoyé, l'heure", () => {
    const reel = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "a@b.ch" });
    expect(libelleEnvoi(pret, reel, "katrin@example.ch", h)).toBe("Prêt à partir");
    expect(libelleEnvoi({ ...pret, etat: "envoye", envoyeLe: new Date() }, reel, "katrin@example.ch", h)).toBe("Envoyé le 10:00");
  });
});

describe("Messages du pilote", () => {
  const langues = [
    ["fr", "nous vous répondrons", "reste à confirmer", "Modifier ou annuler", "contactez-nous", "Remboursement lancé", "Remboursement effectué", "Meilleures salutations"],
    ["de", "melden uns", "noch nicht bestätigt", "Ändern oder stornieren", "kontaktieren Sie uns", "Rückerstattung eingeleitet", "Rückerstattung ausgeführt", "Freundliche Grüsse"],
    ["en", "reply", "not yet confirmed", "Change or cancel", "contact us", "Refund initiated", "Refund issued", "Kind regards"],
  ] as const;
  it.each(langues)("%s : demande en attente", (langue, reponse, attente, gerer) => {
    const d = { ...base, langue };
    const demande = rendreMessageVisiteur({ ...d, type: "demande_recue" });
    for (const corps of [demande.texte, demande.html]) {
      expect(corps).toContain(reponse);
      expect(corps).toContain(attente);
      expect(corps).not.toContain(gerer);
      expect(corps).not.toContain("agenda.ics");
      expect(corps).not.toMatch(/avez réservé|gebucht haben|you booked/);
    }
  });
  it.each(langues)("%s : délai du rappel", (langue, _r, _a, gerer, contact) => {
    const rappel = { ...base, langue, type: "rappel" as const };
    expect(rendreMessageVisiteur({ ...rappel, etat: "modifiable" }).texte).toContain(gerer);
    const ferme = rendreMessageVisiteur({ ...rappel, etat: "trop_tard" });
    expect(ferme.texte).toContain(contact);
    expect(ferme.html).not.toContain(gerer);
  });
  it.each(langues)("%s : formule de politesse", (langue, _r, _a, _g, _c, _l, _f, fin) => {
    for (const type of ["annulation", "remboursement"] as const) {
      expect(rendreMessageVisiteur({ ...base, langue, type }).html).toContain(fin);
    }
  });
  it.each(langues)("%s : état du remboursement", (langue, _r, _a, _g, _c, lance, fait, fin) => {
    const d = { ...base, langue };
    for (const type of ["annulation", "remboursement"] as const) {
      const p = { ...d, type, details: { montantCentimes: 5000, rembourseCentimes: 5000 } };
      const enCours = rendreMessageVisiteur({ ...p, remboursement: "en_attente" });
      expect(enCours.texte).toContain(lance);
      expect(enCours.html).toContain(fin);
      expect(enCours.texte).not.toMatch(/À bientôt|Bis bald|See you soon|Remboursé|Refunded|Zurückerstattet/);
      expect(rendreMessageVisiteur({ ...p, remboursement: "reussi" }).texte).toContain(fait);
      expect(rendreMessageVisiteur({ ...p, remboursement: "echoue" }).texte).not.toContain(fait);
    }
  });

  it("montre seulement les valeurs modifiées au visiteur et à la cave", () => {
    const details = { de: base.date, heureAvant: "12:30", personnesAvant: 2, vers: base.date, heure: "15:00", personnes: 4 };
    const m = rendreMessageVisiteur({ ...base, type: "modification", details });
    expect(m.texte).toContain("12:30 Uhr → 15:00 Uhr");
    expect(m.html).toContain("2 Personen → 4 Personen");
    const a = rendreAlerte({ ...base, type: "modification", caveNom: "Test", titreOffre: "Visite", lien: "/", details });
    expect(a.html).toContain("12:30 → 15:00");
    expect(a.texte).toContain("2 personnes → 4 personnes");
  });

  it("message repris plus tard : aucun changement que la réservation a dépassé", () => {
    const details = { de: "2026-12-08", vers: "2026-12-09", heureAvant: "12:30", heure: base.heure, personnesAvant: 2, personnes: base.personnes + 1 };
    const m = rendreMessageVisiteur({ ...base, type: "modification", details });
    expect(m.texte.match(/→/g)).toHaveLength(1);
    expect(m.texte).toContain("12:30 Uhr → ");
  });

  it("garde la demande seule visible et exclut les paiements en cours", () => {
    const l = { heure: "10:00", titreOffre: "Visite", personnes: 3, langue: "fr" as const };
    const r = rendreResume({ caveNom: "X", date: base.date, lien: "/", lignes: [
      { ...l, nom: "Anna", statut: "demandee" }, { ...l, nom: "Paul", statut: "a_payer" },
    ] });
    expect(r.texte).toContain("Aucune réservation confirmée");
    expect(r.html).toContain("Anna");
    expect(r.html).not.toContain("Paul");
  });
});

it("ne dit pas effectué si Stripe a seulement accepté la demande", () => {
  const m = rendreMessageVisiteur({
    ...base, langue: "fr", type: "remboursement", remboursement: "reussi",
    details: { montantCentimes: 1000, remboursementDiffere: true },
  });
  expect(m.sujet).toContain("Remboursement lancé");
  expect(m.html).not.toContain("effectué");
});

it("un déplacement dans l'agenda montre les deux dates sans inventer un changement d'heure", () => {
  const m = rendreMessageVisiteur({ ...base, langue: "en", type: "modification", details: { de: "2026-12-18", vers: base.date, heure: base.heure } });
  expect(m.texte).toMatch(/Friday,? 18 December 2026 → Saturday,? 19 December 2026/);
  expect(m.texte).not.toContain("→ 15:00");
});

it("rappel encore ouvert : indique comment annuler en ligne", () => {
  const m = rendreMessageVisiteur({ ...base, langue: "fr", type: "rappel", etat: "modifiable" });
  expect(m.texte).toContain("vous pouvez encore annuler en ligne");
});

it("le devis et le merci conviennent aussi à une visite hors du caveau", () => {
  expect(rendreMessageVisiteur({ ...base, type: "devis" }).texte).toContain("Preis annehmen");
  expect(rendreMessageVisiteur({ ...base, langue: "en", type: "devis" }).texte).toContain("Accept the price");
  expect(rendreMessageVisiteur({ ...base, type: "remerciement" }).texte).not.toContain("Weinkeller");
});

it.each([
  ["fr", "Voici les détails de votre visite"],
  ["de", "Hier finden Sie die Angaben zu Ihrem Besuch"],
  ["en", "Here are your updated booking details"],
] as const)("%s : modification choisie par le visiteur", (langue, texte) => {
  const m = rendreMessageVisiteur({ ...base, langue, type: "modification" });
  expect(m.texte).toContain(texte);
  expect(m.html).toContain(texte);
});

it("pied de page allemand sans virgule parasite", () => {
  expect(rendreMessageVisiteur(base).texte).toContain("Diese Nachricht betrifft Ihren Besuch bei " + base.cave.nom);
});

it("un ancien remboursement ne promet pas un état inconnu", () => {
  for (const langue of ["fr", "de", "en"] as const) {
    const m = rendreMessageVisiteur({ ...base, langue, type: "remboursement", details: { montantCentimes: 500 } });
    expect(m.texte).toContain("5 CHF");
    expect(m.texte).not.toMatch(/l'état|den Stand|status of/);
  }
});

it("distingue la date de visite et donne une marche à suivre en cas d'échec", () => {
  for (const [langue, visite, contact] of [
    ["fr", "Visite du", "contactez-nous"],
    ["de", "Besuch am", "kontaktieren Sie uns"],
    ["en", "Visit on", "contact us"],
  ] as const) {
    const p = { ...base, langue, type: "remboursement" as const, details: { montantCentimes: 500 } };
    expect(rendreMessageVisiteur({ ...p, remboursement: "reussi" }).sujet).toContain(visite);
    for (const type of ["annulation", "remboursement"] as const) {
      const m = rendreMessageVisiteur({ ...p, type, remboursement: "echoue", details: { montantCentimes: 500, rembourseCentimes: 500 } });
      expect(m.texte).toContain(contact);
    }
  }
});

it("aperçu sur une visite passée : aucune consigne d'annulation", () => {
  const m = rendreMessageVisiteur({ ...base, langue: "fr", type: "rappel", etat: "passee" });
  expect(m.texte).not.toMatch(/délai|annuler/);
});

it("distingue les motifs de non-envoi", () => {
  const reel = configEnvoi({ EMAILS_MODE: "reel", BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "a@b.ch" });
  const etat = (erreur: string | null, config = reel) => libelleEnvoi({ etat: "bloque", erreur, envoyeLe: null }, config, "a@b.ch", () => "");
  expect(etat(null)).toBe("Non envoyé");
  expect(etat("Non envoyé : visite passée avant la validation de ta cave.")).toContain("Visite déjà passée");
  expect(etat("Pas d'adresse e-mail.")).toContain("pour ce visiteur");
  expect(etat("Envoi retenu.", configEnvoi({}))).toContain("aux vrais visiteurs");
  expect(etat("Envoi retenu.", { ...reel, mode: "test" })).toContain("aux vrais visiteurs");
  expect(etat("Envoi retenu.")).not.toContain("aux vrais visiteurs");
});

it("distingue une alerte sans adresse de cave du message au visiteur", () => {
  const m = { etat: "bloque" as const, erreur: null, envoyeLe: null };
  expect(libelleEnvoi(m, configEnvoi({}), null, () => "", "cave")).toBe("Pas d’adresse d’alerte pour la cave");
  expect(libelleEnvoi(m, configEnvoi({}), null, () => "")).toBe("Pas d’adresse e-mail pour ce visiteur");
});

describe("La semaine des testeurs (25.12.2026)", () => {
  const annulation = { ...base, type: "annulation" as const };
  it.each([
    ["fr", "Votre demande n'a pas pu être acceptée", /réservation/],
    ["de", "Ihre Anfrage konnte nicht angenommen werden", /Buchung|storniert/],
    ["en", "Your request could not be accepted", /booking|cancelled/i],
  ] as const)("S12 — %s : refuser une demande parle de la demande, pas d'une réservation annulée", (langue, sujet, interdit) => {
    const m = rendreMessageVisiteur({ ...annulation, langue, details: { motif: "Cave fermée", refus: true } });
    expect(m.sujet).toContain(`${sujet} · `);
    expect(m.texte).not.toMatch(interdit);
  });
  it.each([
    ["fr", "Votre demande est retirée", /réservation/],
    ["de", "Ihre Anfrage wurde zurückgezogen", /Buchung|storniert/],
    ["en", "Your request has been withdrawn", /booking|cancelled/i],
  ] as const)("%s : retirer sa demande n'annule pas une réservation", (langue, sujet, interdit) => {
    const m = rendreMessageVisiteur({ ...annulation, langue, details: { motif: "Demande du visiteur", retrait: true } });
    expect(m.sujet).toContain(`${sujet} · `);
    expect(m.texte).not.toMatch(interdit);
  });
  it("D-201 — un refus noté « Caveau fermé » avant le changement de mot part traduit, et sans « caveau » en français", () => {
    const texte = (langue: "fr" | "de") => rendreMessageVisiteur({ ...annulation, langue, details: { motif: "Caveau fermé", refus: true } }).texte;
    expect(texte("fr")).toContain("Motif : Cave fermée");
    expect(texte("de")).toContain("Weinkeller geschlossen");
  });
  it("S12 — le modèle de la cave garde la priorité ; un ancien message garde le texte actuel", () => {
    const depart = { sujet: "Ihre Buchung wurde storniert", texte: "Die untenstehende Buchung wurde storniert." };
    const refus = { motif: "Cave fermée", refus: true };
    expect(rendreMessageVisiteur({ ...annulation, modele: { sujet: "Leider nein", texte: "Bis ein andermal." }, details: refus }).sujet).toBe("Leider nein");
    expect(rendreMessageVisiteur({ ...annulation, modele: { ...depart, texte: "Bis ein andermal." }, details: refus }).texte).toContain("Bis ein andermal.");
    // La base rend le modèle de départ quand la cave n'a rien réécrit.
    expect(rendreMessageVisiteur({ ...annulation, modele: depart, details: refus }).sujet).toContain("Ihre Anfrage");
    expect(rendreMessageVisiteur({ ...annulation, details: { motif: "Cave fermée" } }).sujet).toContain("Ihre Buchung wurde storniert");
  });

  const options = [{ nom: "Walliser Platte <b>", quantite: 2 }, { nom: "Raclette", quantite: 1 }];
  it.each(["confirmation", "modification", "rappel", "demande_recue", "devis"] as const)("S5 — %s : les options prises, avec leur quantité", (type) => {
    const m = rendreMessageVisiteur({ ...base, type, options, details: { prixCentimes: 100, montantCentimes: 200 } });
    expect(m.texte).toContain("Zusatzangebote: 2\u00a0× Walliser Platte <b>, 1\u00a0× Raclette");
    expect(m.html).toContain("2\u00a0× Walliser Platte &lt;b&gt;");
  });
  it("S5 — pas d'options dans une annulation, un remboursement ou un merci, ni de ligne vide sans option", () => {
    for (const type of ["annulation", "remboursement", "remerciement"] as const) expect(rendreMessageVisiteur({ ...base, type, options }).texte).not.toContain("Raclette");
    expect(rendreMessageVisiteur({ ...base, options: [] }).texte).not.toContain("Zusatzangebote");
  });

  const alerte = { type: "nouvelle" as const, caveNom: "Test", titreOffre: "Visite", date: base.date, heure: "10:00", personnes: 2, nom: "Hans Keller", langue: "de" as const, lien: "/", options, telephone: "+41790000001", email: "hans@example.com" };
  it("S14 et V6 — l'alerte « Nouvelle réservation » donne les options, la remarque et le contact", () => {
    const m = rendreAlerte({ ...alerte, remarques: "Wir sprechen\nkein <i>Französisch." });
    expect(m.texte).toContain("2\u00a0× Walliser Platte <b>, 1\u00a0× Raclette");
    expect(m.texte).toContain("« Wir sprechen kein <i>Französisch. »");
    expect(m.texte).toContain("+41790000001 · hans@example.com");
    expect(m.html).toContain("kein &lt;i&gt;Französisch.");
    expect(m.html).not.toMatch(/<i>|Platte <b>/);
  });
  it("S14 — une longue remarque est coupée ; sans option, remarque ni contact, aucune ligne vide", () => {
    const m = rendreAlerte({ ...alerte, remarques: "mot ".repeat(250) });
    const ligne = m.texte.split("\n").find((l) => l.startsWith("«"))!;
    expect(ligne.length).toBeLessThan(220);
    expect(ligne).toMatch(/… »$/);
    const rien = rendreAlerte({ ...alerte, options: [], remarques: " ", telephone: null, email: null });
    expect(rien.texte.split("\n").slice(2)).toEqual(["Hans Keller", "", "Ouvrir dans EnCave : /"]);
  });
  it("S14 — le résumé du soir donne les options et la remarque", () => {
    const l = { heure: "10:00", titreOffre: "Visite", personnes: 2, langue: "fr" as const, statut: "confirmee" as const };
    const r = rendreResume({ caveNom: "X", date: base.date, lien: "/", lignes: [{ ...l, nom: "Anna", options, remarques: "Chaise roulante" }, { ...l, nom: "Paul" }] });
    expect(r.texte).toContain("10:00 Visite : Anna, 2 pers., français · 2\u00a0× Walliser Platte <b>, 1\u00a0× Raclette · « Chaise roulante »");
    expect(r.texte).toContain("Paul, 2 pers., français\n");
    expect(r.html).toContain("Platte &lt;b&gt;");
  });

  it("S16 — la date en français sans virgule ; allemand et anglais inchangés", () => {
    expect(jourEnLangue("2026-12-26", "fr")).toBe("samedi 26 décembre 2026");
    expect(jourEnLangue("2026-12-26", "de")).toBe("Samstag, 26. Dezember 2026");
    expect(jourEnLangue("2026-12-26", "en")).toMatch(/^Saturday,? 26 December 2026$/);
    expect(rendreMessageVisiteur({ ...base, langue: "fr", date: "2026-12-26" }).texte).toContain("Samedi 26 décembre 2026, 15:00");
  });
});

describe("Une cave de démonstration n'atteint jamais une vraie boîte (PR B de mvp-suite)", () => {
  const env = (m: Record<string, string>) => configEnvoi({ BREVO_API_KEY: "k", EMAILS_EXPEDITEUR: "r@encave.ch", ...m });
  const reel = env({ EMAILS_MODE: "reel" });
  const reelAvecTest = env({ EMAILS_MODE: "reel", EMAILS_ADRESSES_TEST: "sam@test.ch" });

  it("en réel sans adresse de test : simulé, et la fiche le dit", () => {
    const c = configPourCave(reel, true);
    expect(decisionEnvoi(c, "tiers@exemple.ch")).toBe("simuler");
    expect(libelleEnvoi({ etat: "a_envoyer", erreur: null, envoyeLe: null }, c, "tiers@exemple.ch", () => "")).toBe("Mode essai : rien n'est parti");
  });
  it("en réel avec une adresse de test : redirigé, sans « répondre à »", () => {
    const e = redirigerEnTest(configPourCave(reelAvecTest, true), { a: { nom: "T", email: "tiers@exemple.ch" }, repondreA: { nom: "C", email: "c@exemple.ch" }, sujet: "Bonjour" });
    expect(e).toEqual({ a: { nom: "T", email: "sam@test.ch" }, repondreA: null, sujet: "[Test · pour tiers@exemple.ch] Bonjour" });
  });
  it("une cave ordinaire n'est pas touchée, ni une démo en essai ou en test", () => {
    expect(configPourCave(reelAvecTest, false)).toBe(reelAvecTest);
    for (const c of [env({ EMAILS_MODE: "essai" }), env({ EMAILS_MODE: "test", EMAILS_ADRESSES_TEST: "sam@test.ch" })]) expect(configPourCave(c, true)).toBe(c);
  });
});

describe("S4 — les informations pratiques de l'offre (semaine jouée du 25.12.2026)", () => {
  const infosPratiques = "Parking <devant> le caveau.\r\nSonne à la porte.";
  it.each(["confirmation", "rappel", "modification"] as const)("%s : le texte de la cave part tel quel, annoncé en allemand comme du français", (type) => {
    const m = rendreMessageVisiteur({ ...base, type, infosPratiques });
    expect(m.texte).toContain("Praktische Informationen, auf Französisch:\nParking <devant> le caveau.\nSonne à la porte.");
    expect(m.html).toContain("Praktische Informationen, auf Französisch");
    expect(m.html).toContain('lang="fr">Parking &lt;devant&gt; le caveau.<br>Sonne à la porte.');
    expect(m.html).not.toContain("<devant>");
  });
  it("en français : pas d'annonce de langue ; en anglais : « in French »", () => {
    expect(rendreMessageVisiteur({ ...base, langue: "fr", infosPratiques }).texte).toContain("\nInformations pratiques :\nParking");
    expect(rendreMessageVisiteur({ ...base, langue: "en", infosPratiques }).texte).toContain("Practical information, in French:\nParking");
  });
  it.each(["annulation", "devis", "demande_recue", "remerciement", "remboursement"] as const)("%s : elles ne partent pas", (type) => {
    expect(rendreMessageVisiteur({ ...base, type, infosPratiques }).texte).not.toContain("Parking");
  });
  it("champ vide ou blanc : rien", () => {
    expect(rendreMessageVisiteur({ ...base, infosPratiques: " \n" })).toEqual(rendreMessageVisiteur(base));
  });
});

describe("E2.4 — prévenir d'une fermeture", () => {
  const ferme: DonneesMessage = {
    ...base, type: "fermeture", offreTitre: "Raclette- und Cornalin-Abend", date: "2027-01-15", heure: "19:00", personnes: 8, montantCentimes: 52000, nom: "Anna Müller",
    infosPratiques: "Parking derrière la cave", options: [{ nom: "Planchette", quantite: 2 }], paye: { centimes: 52000, verse: 52000, moyen: "twint" },
  };
  const rendu = (m: Partial<DonneesMessage> = {}) => rendreMessageVisiteur({ ...ferme, ...m });

  it("en allemand, payé : tout est en allemand, avec le montant payé, sans lien, lieu, option ni agenda", () => {
    const m = rendu();
    expect(m.sujet).toBe("Wir haben am Tag Ihres Besuchs geschlossen · Freitag, 15. Januar 2027, 19:00 Uhr");
    expect(m.texte).toBe(
      [
        "Guten Tag Anna Müller,",
        "",
        "Unser Weinkeller ist an diesem Tag geschlossen. Leider können wir Sie nicht wie geplant empfangen. Antworten Sie auf diese E-Mail, um ein anderes Datum zu wählen.",
        "",
        "Angebot: Raclette- und Cornalin-Abend",
        "Datum: Freitag, 15. Januar 2027, 19:00 Uhr",
        "Personen: 8 Personen",
        "Betrag: 520 CHF online bezahlt (TWINT)",
        "Nummer: 1042",
        "",
        "Freundliche Grüsse",
        "Pierre und Claire",
        "Cave des Trois Murets · 027 555 01 20",
        "",
        "--",
        "Diese Nachricht betrifft Ihren Besuch bei Cave des Trois Murets. Ohne Ihre Zustimmung erhalten Sie keine Werbung.",
      ].join("\n"),
    );
    for (const mot of MOTS_FRANCAIS) expect(m.texte).not.toContain(mot);
    expect(m.html).not.toMatch(/href|encave\.example/);
  });

  it("acompte : ce qui est payé, sans réclamer de solde pour un jour fermé", () => {
    expect(rendu({ paye: { centimes: 10000, verse: 10000, moyen: "carte" } }).texte).toContain("Betrag: 100 CHF online bezahlt (Karte)\n");
  });

  it.each([null, { centimes: 0, verse: 52000, moyen: "twint" as const }])("rien de payé, ou tout remboursé : aucun montant", (paye) => {
    expect(rendu({ paye }).texte).not.toMatch(/Betrag|CHF/);
  });

  it("le mot de la cave part tel quel, annoncé à un germanophone, pas à un francophone", () => {
    const mot = "Nous rouvrons le 18.\nLe mercredi vous irait ?";
    expect(rendu({ details: { mot } }).texte).toContain(`wählen.\n\nNachricht des Weinkellers, auf Französisch:\n\n${mot}\n\nAngebot`);
    expect(rendu({ details: { mot } }).html).toContain("Nous rouvrons le 18.<br>Le mercredi vous irait ?");
    expect(rendu({ langue: "fr", details: { mot } }).texte).toContain(`une autre date.\n\n${mot}\n\nOffre`);
    expect(rendu({ details: { mot: "<b>" } }).html).toContain("&lt;b&gt;");
  });

  it.each([
    ["fr", "Répondez à cet e-mail pour choisir une autre date.", "Appelez-nous au 027 555 01 20 pour choisir une autre date.", "nous en sommes désolés."],
    ["de", "Antworten Sie auf diese E-Mail, um ein anderes Datum zu wählen.", "Rufen Sie uns unter 027 555 01 20 an, um ein anderes Datum zu wählen.", "nicht wie geplant empfangen."],
    ["en", "Reply to this email to choose another date.", "Call us on 027 555 01 20 to choose another date.", "welcome you as planned."],
  ] as const)("%s : la cave n'a pas d'e-mail, le visiteur appelle ; sans téléphone non plus, la phrase disparaît", (langue, repondre, appeler, fin) => {
    const paragraphe = (cave: Partial<DonneesMessage["cave"]>) => rendu({ langue, cave: { ...base.cave, ...cave } }).texte.split("\n")[2];
    expect(paragraphe({}).endsWith(` ${repondre}`)).toBe(true);
    expect(paragraphe({ email: false }).endsWith(` ${appeler}`)).toBe(true);
    expect(paragraphe({ email: false, telephone: null }).endsWith(fin)).toBe(true);
  });
});
