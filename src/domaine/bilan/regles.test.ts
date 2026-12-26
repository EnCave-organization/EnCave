import { describe, expect, it } from "vitest";
import { STATUTS_RESERVATION } from "@/domaine/reservations/choix";
import { calculerBilan, estMois, PAS_COMPTE, refusMois, texteBilan, type DemandeBilan, type DonneesBilan, type ReservationBilan } from "./regles";

const MOIS = "2027-03";
/** Mardi 6 avril 2027 : mars est fini. */
const MAINTENANT = new Date("2027-04-06T08:00:00Z");
const OUVERTE = new Date("2027-02-10T09:00:00Z");

/** Prise un mercredi à 10 h, pour le samedi suivant. */
const resa = (m: Partial<ReservationBilan> = {}): ReservationBilan => ({
  date: "2027-03-13", adultes: 2, enfants: 0, langue: "fr", canal: "site", statut: "confirmee", creeeLe: new Date("2027-03-10T09:00:00Z"), vueLe: null, marque: null, ...m,
});
const demande = (m: Partial<DemandeBilan> = {}): DemandeBilan => ({ recueLe: new Date("2027-03-10T09:00:00Z"), source: "recue", brouillon: true, reponse: null, ...m });
const bilan = (d: Partial<DonneesBilan> = {}, mois = MOIS, maintenant = MAINTENANT) =>
  calculerBilan({ ouverteLe: OUVERTE, reservations: [], demandes: [], questions: [], gestes: [], ...d }, mois, maintenant);
const toutStatut = (m: Partial<ReservationBilan> = {}) => STATUTS_RESERVATION.map((statut) => resa({ statut, ...m }));

describe("visites du mois", () => {
  it("compte les confirmées, venues et absentes, avec les enfants ; les absences sont comprises", () => {
    expect(bilan({ reservations: toutStatut({ adultes: 3, enfants: 1 }) }).visites).toEqual({ visites: 3, personnes: 12, absences: 1 });
  });

  it("suit la date de la visite, pas celle de la réservation, et garde les lignes du carnet", () => {
    const avril = resa({ date: "2027-04-01" });
    const carnet = resa({ date: "2027-03-31", creeeLe: new Date("2027-02-11T09:00:00Z"), marque: "reprise", canal: "telephone" });
    expect(bilan({ reservations: [avril, carnet] }).visites.visites).toBe(1);
  });
});

describe("réservations prises dans le mois", () => {
  it("ne compte que celles qui tiennent, une de chaque statut", () => {
    expect(bilan({ reservations: toutStatut() }).prises.total).toBe(3);
  });

  it("par canal, sans les lignes du carnet, avec la part du site", () => {
    const b = bilan({ reservations: [resa(), resa(), resa({ canal: "telephone" }), resa({ canal: "telephone", marque: "reprise" })] });
    expect(b.prises).toEqual({ total: 3, parCanal: { telephone: 1, sur_place: 0, email: 0, whatsapp: 0, site: 2 }, partDuSite: 67 });
    expect(b.pilote).toMatchObject({ reservations: 3, recopiees: 1 });
  });

  it("le 31 à 23 h 30 en Suisse est encore ce mois ; une heure après, le suivant", () => {
    const reservations = [resa({ creeeLe: new Date("2027-03-31T21:30:00Z") }), resa({ creeeLe: new Date("2027-03-31T22:30:00Z") })];
    expect(bilan({ reservations }).prises.total).toBe(1);
    expect(bilan({ reservations }, "2027-04").prises.total).toBe(1);
  });

  it("nuit du 28 mars 2027, l'heure saute : ni trou ni doublon", () => {
    const reservations = Array.from({ length: 24 }, (_, i) => resa({ creeeLe: new Date(Date.UTC(2027, 2, 27, 22 + i, 30)) }));
    expect(bilan({ reservations }).prises.total).toBe(24);
  });
});

describe("réservations du site : le soir, le dimanche, les langues", () => {
  it.each([
    ["mercredi 17 h 59", "2027-03-10T16:59:00Z", 0],
    ["mercredi 18 h", "2027-03-10T17:00:00Z", 1],
    ["mercredi 7 h 59", "2027-03-10T06:59:00Z", 1],
    ["mercredi 8 h", "2027-03-10T07:00:00Z", 0],
    ["dimanche 12 h", "2027-03-14T11:00:00Z", 1],
    ["dimanche 28 mars, 18 h, heure d'été", "2027-03-28T16:00:00Z", 1],
    ["lundi 29 mars, 8 h, heure d'été", "2027-03-29T06:00:00Z", 0],
  ])("%s", (_, instant, attendu) => {
    expect(bilan({ reservations: [resa({ creeeLe: new Date(instant) })] }).site.soirOuDimanche).toBe(attendu);
  });

  it("compte l'allemand et l'anglais, du site seulement", () => {
    const reservations = [resa({ langue: "de" }), resa({ langue: "en" }), resa(), resa({ langue: "de", canal: "telephone" })];
    expect(bilan({ reservations }).site.autreLangue).toBe(2);
  });
});

describe("messages et réponses", () => {
  const le = new Date("2027-03-10T11:00:00Z");
  const reponse = (genre: NonNullable<DemandeBilan["reponse"]>["genre"], quand = le) => ({ le: quand, genre });

  it("sépare collés et reçus", () => {
    expect(bilan({ demandes: [demande(), demande(), demande({ source: "collee" })] }).demandes).toEqual({ total: 3, collees: 1, recues: 2 });
  });

  it("classe chaque brouillon ; une réponse à la main sans brouillon n'en remplace aucun", () => {
    const demandes = [
      demande({ reponse: reponse("telle_quelle") }),
      demande({ reponse: reponse("telle_quelle") }),
      demande({ reponse: reponse("corrigee") }),
      demande({ reponse: reponse("a_la_main") }),
      demande({ reponse: reponse("a_la_main"), brouillon: false }),
      demande({ reponse: reponse("automatique") }),
      demande(),
    ];
    expect(bilan({ demandes }).reponses).toEqual({ tellesQuelles: 2, corrigees: 1, remplacees: 1, automatiques: 1, nonClassees: 0 });
  });

  it("une réponse d'avant la mesure est mise à part, jamais « telle quelle »", () => {
    const demandes = [demande({ reponse: reponse("inconnue") }), demande({ reponse: reponse("a_la_main"), brouillon: null })];
    expect(bilan({ demandes }).reponses).toMatchObject({ tellesQuelles: 0, remplacees: 0, nonClassees: 2 });
  });

  it("délai médian : les messages reçus seulement, et le nombre de réponses mesurées", () => {
    const apres = (minutes: number) => reponse("telle_quelle", new Date(demande().recueLe.getTime() + minutes * 60_000));
    const demandes = [demande({ reponse: apres(10) }), demande({ reponse: apres(130) }), demande({ reponse: apres(5000) }), demande({ source: "collee", reponse: apres(1) })];
    expect(bilan({ demandes }).delai).toEqual({ medianMinutes: 130, mesurees: 3 });
    expect(bilan({ demandes: demandes.slice(0, 2) }).delai).toEqual({ medianMinutes: 70, mesurees: 2 });
  });

  it("une demande du 31 répondue le 1er : le message en mars, la réponse en avril", () => {
    const demandes = [demande({ recueLe: new Date("2027-03-31T20:00:00Z"), reponse: reponse("telle_quelle", new Date("2027-04-01T07:00:00Z")) })];
    const [mars, avril] = [bilan({ demandes }), bilan({ demandes }, "2027-04")];
    expect([mars.demandes.total, mars.reponses.tellesQuelles, mars.delai.mesurees]).toEqual([1, 0, 0]);
    expect([avril.demandes.total, avril.reponses.tellesQuelles, avril.delai.medianMinutes]).toEqual([0, 1, 660]);
  });
});

describe("l'assistant et les fiches ouvertes", () => {
  it("compte les questions du mois et les réservations qu'il a inscrites", () => {
    const b = bilan({ questions: [new Date("2027-03-02T09:00:00Z"), new Date("2027-04-02T09:00:00Z")], reservations: [resa({ marque: "assistant", canal: "telephone" }), resa()] });
    expect(b.assistant).toEqual({ questions: 1, reservations: 1 });
  });

  it("réservations du site ouvertes le jour même, plus tard, ou jamais", () => {
    const reservations = [
      resa({ vueLe: new Date("2027-03-10T22:30:00Z") }), // 23 h 30 le même jour
      resa({ vueLe: new Date("2027-03-10T23:30:00Z") }), // 0 h 30 le lendemain
      resa(),
      resa({ statut: "demandee" }),
      resa({ statut: "a_payer" }),
      resa({ statut: "annulee_visiteur" }),
      resa({ canal: "telephone" }),
      resa({ vueLe: resa().creeeLe }), // d'avant la mesure
    ];
    expect(bilan({ reservations }).ouvertures).toEqual({ mesurees: 4, jourMeme: 1, jamais: 2 });
  });
});

describe("critères du pilote", () => {
  it("compte les semaines du lundi au dimanche depuis l'ouverture, celle en cours comprise", () => {
    // Ouverte le mercredi 10 février ; le 6 avril est dans la 9e semaine.
    const gestes = ["2027-02-10T10:00:00Z", "2027-02-14T22:30:00Z", "2027-02-14T23:30:00Z", "2027-04-06T07:00:00Z"].map((x) => new Date(x));
    expect(bilan({ gestes }).pilote).toMatchObject({ semainesActives: 3, semaines: 9 });
  });
});

describe("0 ou « pas compté »", () => {
  it("un mois sans rien : 0 pour ce qui se mesure, « pas compté » pour le reste", () => {
    const b = bilan();
    expect(b.prises.partDuSite).toBe(PAS_COMPTE);
    expect(b.delai).toEqual({ medianMinutes: PAS_COMPTE, mesurees: 0 });
    expect([b.visites.visites, b.prises.total, b.demandes.recues, b.reponses.tellesQuelles, b.assistant.questions, b.ouvertures.jamais]).toEqual([0, 0, 0, 0, 0, 0]);
  });

  it("un mois fini avant les premières mesures ne donne jamais 0 pour elles", () => {
    const b = bilan({ ouverteLe: new Date("2026-11-01T09:00:00Z") }, "2026-11");
    expect([b.demandes.recues, b.reponses.tellesQuelles, b.reponses.automatiques, b.delai.mesurees, b.assistant.questions, b.ouvertures.mesurees]).toEqual(Array(6).fill(PAS_COMPTE));
    expect(b.visites.visites).toBe(0);
  });
});

describe("le mois demandé", () => {
  it("refuse un mois mal écrit, à venir ou d'avant l'ouverture", () => {
    for (const m of ["2027-13", "2027-3", "mars 2027", "2027-03-01", ""]) expect(estMois(m)).toBe(false);
    expect(refusMois("2027-05", OUVERTE, MAINTENANT)).toMatch(/pas commencé/);
    expect(refusMois("2027-01", OUVERTE, MAINTENANT)).toMatch(/ouvert le 10.2.2027/);
    for (const m of ["2027-02", "2027-03", "2027-04"]) expect(refusMois(m, OUVERTE, MAINTENANT)).toBeNull();
  });
});

describe("le texte", () => {
  it("se colle dans un message : jour d'ouverture, part, délai, et ce qui n'est pas compté", () => {
    const reservations = [resa(), resa({ canal: "telephone" })];
    const demandes = [demande({ reponse: { le: new Date("2027-03-10T11:10:00Z"), genre: "telle_quelle" } })];
    const texte = texteBilan("Cave des Essais", bilan({ reservations, demandes }));
    expect(texte).toContain("Cave des Essais, bilan : Mars 2027");
    expect(texte).toContain("Cave ouverte le 10.2.2027.");
    expect(texte).toContain("- Part venue du site : 50 %");
    expect(texte).toContain("aux messages reçus directement : 2 h 10");
    expect(texte).toContain("- Double réservation : pas compté");
    expect(texte).not.toMatch(/pas fini|25\.12\.2026/);
  });

  it("dit quand le mois court encore, et quand les mesures ont commencé en route", () => {
    const texte = texteBilan("X", bilan({ ouverteLe: new Date("2026-12-05T09:00:00Z") }, "2026-12", new Date("2026-12-26T08:00:00Z")));
    expect(texte).toContain("Le mois n'est pas fini");
    expect(texte).toContain("depuis le 25.12.2026");
    expect(texteBilan("X", bilan())).toContain("- Part venue du site : pas compté");
  });
});
