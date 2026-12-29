// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq, sql } from "drizzle-orm";
import { avecCave, type Base } from "./client";
import { creerBaseDeTest } from "./base-de-test";
import { agendasExternes, caves, evenementsExternes, journal, reservations } from "./schema";
import { creerOffre, publierOffre, trouverCave, type Cave } from "./offres";
import { ajouterHoraires, chargerCalendrier, changerModeDisponibilite } from "./calendrier";
import { creerReservation, SaisieReservationRefusee, type NouvelleReservation } from "./reservations";
import { lireParJeton } from "./lien-personnel";
import { lireModule, reserverEnLigne, type DemandeEnLigne } from "./en-ligne";
import { actualiserAgendas, synchroniserAgendas, jetonFlux, listerAgendas, regenererJetonFlux, relierAgenda, retirerAgenda } from "./agendas";
import { schemaSaisieOffre } from "@/domaine/offres/saisie";
import { signerFormulaire } from "@/domaine/module/regles";
import { AGENDAS_MAX } from "@/domaine/agendas/choix";

let b: Base;
let fermer: () => Promise<void>;
let serveur: Server;
let base: string;
let caveA: Cave;
let caveB: Cave;
let offreA: string;
// Mardi 1er décembre 2026, 09:00 en Suisse.
const MAINT = new Date("2026-12-01T08:00:00Z");
const apres = (minutes: number, depuis = MAINT) => new Date(depuis.getTime() + minutes * 60_000);
const SECRET = "secret-de-l-agenda";

/** Un agenda de source, que les tests modifient : ce que Google ou Outlook répondrait. */
type Source = { statut: number; corps: string; attenteMs: number; coups: number };
const sources = new Map<string, Source>();
function source(chemin: string, corps = ics()): Source {
  const s: Source = { statut: 200, corps, attenteMs: 0, coups: 0 };
  sources.set(chemin, s);
  return s;
}
const adresse = (chemin: string) => `${base}${chemin}?cle=${SECRET}`;

const vevent = (uid: string, debut: string, fin: string, ...plus: string[]) => ["BEGIN:VEVENT", `UID:${uid}`, `DTSTART:${debut}`, `DTEND:${fin}`, ...plus, "END:VEVENT"].join("\r\n");
/** Mardi 8.12.2026, 10:00 à 11:00 en Suisse = 09:00 à 10:00 UTC. */
const MARDI_10H = vevent("rdv-1", "20261208T090000Z", "20261208T100000Z", "SUMMARY:Médecin");
function ics(...evenements: string[]) {
  return ["BEGIN:VCALENDAR", "VERSION:2.0", ...evenements, "END:VCALENDAR", ""].join("\r\n");
}

async function nouvelleCave(slug: string, horizonJours = 60): Promise<Cave> {
  const id = crypto.randomUUID();
  await avecCave(
    id,
    (tx) =>
      tx.insert(caves).values({
        id, slug, nom: slug, adresse: "Au caveau", langues: ["fr"], offreTypeDefaut: "degustation",
        offreModePrixDefaut: "par_personne", offreDureeMinutesDefaut: 60, offrePersonnesMinDefaut: 1,
        offrePersonnesMaxDefaut: 12, offreConfirmationDefaut: "immediate", offreDelaiMinHeuresDefaut: 0,
        offreAnnulationHeuresDefaut: 24, ageMaxEnfant: 12, horizonJours, demandeDelaiHeures: 48, email: `${slug}@example.com`,
      }),
    b,
  );
  return (await trouverCave(slug, b))!;
}

async function offre(cave: Cave, m: Record<string, unknown> = {}) {
  const s = schemaSaisieOffre.parse({
    type: "degustation", titre: "Dégustation", description: "Cinq vins", modePrix: "par_personne", prix: "25", prixEnfant: "0",
    duree: "60", personnesMin: "1", personnesMax: "6", languesParlees: ["fr"], confirmation: "immediate",
    delaiMinHeures: "0", annulationGratuiteHeures: "24", lieu: "Au caveau", infosPratiques: "", options: [], ...m,
  });
  const id = await creerOffre(cave, s, b);
  expect(await publierOffre(cave, id, [], b)).toEqual({ ok: true });
  return id;
}

const agendas = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(agendasExternes), b);
const evenements = (cave: Cave) => avecCave(cave.id, (tx) => tx.select().from(evenementsExternes).orderBy(evenementsExternes.debut), b);

async function relier(cave: Cave, chemin: string, nom = "Claire", maintenant = MAINT) {
  const r = await relierAgenda(cave, { nom, adresse: adresse(chemin) }, maintenant, b);
  expect(r).toMatchObject({ ok: true });
  return (r as { ok: true; id: string }).id;
}

beforeAll(async () => {
  process.env.E2E_AGENDAS_LOCAL = "1";
  delete process.env.VERCEL;
  serveur = createServer((q, r) => {
    const s = sources.get((q.url ?? "").split("?")[0]);
    if (!s) return void r.writeHead(404).end();
    s.coups++;
    setTimeout(() => r.writeHead(s.statut, { "Content-Type": "text/calendar" }).end(s.corps), s.attenteMs);
  });
  await new Promise<void>((ok) => serveur.listen(0, "127.0.0.1", ok));
  base = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}`;
  ({ b, fermer } = await creerBaseDeTest());
  caveA = await nouvelleCave("agendas-a");
  caveB = await nouvelleCave("agendas-b");
  offreA = await offre(caveA);
  await ajouterHoraires(caveA.id, offreA, [2], "10:00", b);
  await ajouterHoraires(caveA.id, offreA, [2], "15:00", b);
});
afterAll(async () => {
  delete process.env.E2E_AGENDAS_LOCAL;
  serveur.closeAllConnections();
  serveur.close();
  await fermer();
});

describe("E2.6 relier un agenda", () => {
  it("lit l'agenda d'essai, l'enregistre avec ses rendez-vous, et le note sans l'adresse", async () => {
    source("/relier.ics", ics(MARDI_10H, vevent("rdv-2", "20261215T090000Z", "20261215T100000Z", "CLASS:PRIVATE", "SUMMARY:Perso")));
    const r = await relierAgenda(caveA, { nom: "  Claire  ", adresse: adresse("/relier.ics") }, MAINT, b);
    expect(r).toMatchObject({ ok: true, nbEvenements: 2, tronque: false });
    const [a] = (await agendas(caveA)).filter((x) => x.nom === "Claire");
    expect(a).toMatchObject({ nbEvenements: 2, tronque: false, derniereErreur: null });
    expect(a.derniereLectureOk).toEqual(MAINT);
    expect(a.derniereTentative).toEqual(MAINT);
    const evts = (await evenements(caveA)).filter((e) => e.agendaId === a.id);
    expect(evts.map((e) => [e.uid, e.titre])).toEqual([["rdv-1", "Médecin"], ["rdv-2", null]]);
    const lignes = await avecCave(caveA.id, (tx) => tx.select().from(journal).where(eq(journal.action, "relie")), b);
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({ objet: "agenda", objetId: a.id });
    expect(JSON.stringify(lignes)).not.toContain(SECRET);
    expect(JSON.stringify(lignes)).not.toContain("127.0.0.1");
  });
  it("une adresse webcal:// d'un hôte qui n'existe pas n'est pas enregistrée", async () => {
    const r = await relierAgenda(caveA, { nom: "Webcal", adresse: "webcal://exemple.invalid/a.ics" }, MAINT, b);
    expect(r).toMatchObject({ ok: false });
  });
  it("une adresse illisible n'enregistre rien et dit pourquoi", async () => {
    const avant = (await agendas(caveA)).length;
    const mort = source("/mort.ics");
    mort.statut = 404;
    expect(await relierAgenda(caveA, { nom: "Mort", adresse: adresse("/mort.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "introuvable" });
    const html = source("/html.ics", "<html>Connexion</html>");
    expect(html.statut).toBe(200);
    expect(await relierAgenda(caveA, { nom: "Html", adresse: adresse("/html.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "pas_un_agenda" });
    const refus = source("/refus.ics");
    refus.statut = 403;
    expect(await relierAgenda(caveA, { nom: "Refus", adresse: adresse("/refus.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "refusee" });
    expect(await relierAgenda(caveA, { nom: "Mauvais", adresse: "ftp://exemple.ch/a.ics" }, MAINT, b)).toEqual({ ok: false, erreur: "adresse" });
    expect((await agendas(caveA)).length).toBe(avant);
  });
  it("refuse un nom vide", async () => {
    source("/nom.ics");
    expect(await relierAgenda(caveA, { nom: "   ", adresse: adresse("/nom.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "nom" });
  });
  it("une source trop lente est refusée (lecture d'essai de 6 s)", async () => {
    const lente = source("/lente.ics");
    lente.attenteMs = 400;
    const r = await relierAgenda(caveA, { nom: "Lente", adresse: adresse("/lente.ics") }, MAINT, b, { delaiMs: 150 });
    expect(r).toEqual({ ok: false, erreur: "trop_lent" });
  });
  it("refuse la même adresse deux fois", async () => {
    source("/doublon.ics");
    await relier(caveA, "/doublon.ics", "Premier");
    expect(await relierAgenda(caveA, { nom: "Second", adresse: adresse("/doublon.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "doublon" });
  });
  it("la même adresse dans une autre cave est permise", async () => {
    source("/commune.ics");
    await relier(caveA, "/commune.ics", "A");
    await relier(caveB, "/commune.ics", "B");
  });
  it("refuse le sixième agenda", async () => {
    const cave = await nouvelleCave("agendas-six");
    for (let i = 0; i < AGENDAS_MAX; i++) {
      source(`/six${i}.ics`);
      await relier(cave, `/six${i}.ics`, `Agenda ${i}`);
    }
    source("/six-de-trop.ics");
    expect(await relierAgenda(cave, { nom: "Trop", adresse: adresse("/six-de-trop.ics") }, MAINT, b)).toEqual({ ok: false, erreur: "limite" });
    expect(await agendas(cave)).toHaveLength(AGENDAS_MAX);
  });
  it("ne garde que les rendez-vous de la fenêtre (de la veille aux deux ans où la cave peut noter une visite)", async () => {
    const cave = await nouvelleCave("agendas-fenetre", 10);
    source("/fenetre.ics", ics(vevent("hier", "20261130T100000Z", "20261130T110000Z"), vevent("avant", "20261120T100000Z", "20261120T110000Z"), vevent("dans-10j", "20261211T100000Z", "20261211T110000Z"), vevent("dans-300j", "20270927T100000Z", "20270927T110000Z"), vevent("apres", "20281215T100000Z", "20281215T110000Z")));
    await relier(cave, "/fenetre.ics");
    expect((await evenements(cave)).map((e) => e.uid)).toEqual(["hier", "dans-10j", "dans-300j"]);
  });
});

describe("E2.6 lister, retirer", () => {
  it("liste l'état des agendas sans jamais rendre l'adresse", async () => {
    const cave = await nouvelleCave("agendas-liste");
    source("/liste.ics", ics(MARDI_10H));
    const id = await relier(cave, "/liste.ics", "Claire");
    const liste = await listerAgendas(cave.id, b);
    expect(liste).toEqual([
      expect.objectContaining({ id, nom: "Claire", source: "autre", hote: "127.0.0.1", nbEvenements: 1, tronque: false, derniereErreur: null, derniereLectureOk: MAINT }),
    ]);
    expect(JSON.stringify(liste)).not.toContain(SECRET);
    expect(JSON.stringify(liste)).not.toContain("liste.ics");
  });
  it("retirer supprime l'agenda et ses rendez-vous, et le note", async () => {
    const cave = await nouvelleCave("agendas-retrait");
    source("/retrait.ics", ics(MARDI_10H));
    const id = await relier(cave, "/retrait.ics");
    expect(await evenements(cave)).toHaveLength(1);
    expect(await retirerAgenda(cave.id, id, b)).toBe(true);
    expect(await agendas(cave)).toHaveLength(0);
    expect(await evenements(cave)).toHaveLength(0);
    const lignes = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.action, "retire")), b);
    expect(lignes).toHaveLength(1);
    expect(JSON.stringify(lignes)).not.toContain(SECRET);
  });
  it("retirer un agenda qui n'existe pas rend false", async () => {
    expect(await retirerAgenda(caveA.id, crypto.randomUUID(), b)).toBe(false);
    expect(await retirerAgenda(caveA.id, "pas-un-uuid", b)).toBe(false);
  });
});

describe("E2.6 relire : fraîcheur, remplacement, échec, verrou", () => {
  it("ne relit pas avant 5 minutes, relit après (4 min / 6 min)", async () => {
    const cave = await nouvelleCave("agendas-fraicheur");
    const s = source("/fraicheur.ics", ics(MARDI_10H));
    await relier(cave, "/fraicheur.ics");
    expect(s.coups).toBe(1);
    await actualiserAgendas(cave, apres(4), 2000, b);
    expect(s.coups).toBe(1);
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect(s.coups).toBe(2);
    // Une relecture réussie remet le compteur à zéro : 4 minutes plus tard, rien.
    await actualiserAgendas(cave, apres(10), 2000, b);
    expect(s.coups).toBe(2);
  });
  it("relit à 5 minutes pile, et tout de suite un agenda jamais lu", async () => {
    const cave = await nouvelleCave("agendas-limite");
    const s = source("/limite.ics", ics(MARDI_10H));
    await relier(cave, "/limite.ics");
    await actualiserAgendas(cave, apres(5), 2000, b);
    expect(s.coups).toBe(2);
    await b.update(agendasExternes).set({ derniereTentative: null }).where(eq(agendasExternes.caveId, cave.id));
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect(s.coups).toBe(3);
  });
  it("remplace les rendez-vous d'un coup : les nouveaux arrivent, les anciens partent", async () => {
    const cave = await nouvelleCave("agendas-remplace");
    const s = source("/remplace.ics", ics(MARDI_10H));
    await relier(cave, "/remplace.ics");
    s.corps = ics(vevent("rdv-9", "20261209T090000Z", "20261209T100000Z", "SUMMARY:Nouveau"));
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect((await evenements(cave)).map((e) => e.uid)).toEqual(["rdv-9"]);
    const [a] = await agendas(cave);
    expect(a).toMatchObject({ nbEvenements: 1, derniereErreur: null });
    expect(a.derniereLectureOk).toEqual(apres(6));
  });
  it("un rendez-vous ajouté dans l'agenda est vu après 6 minutes sans action", async () => {
    const cave = await nouvelleCave("agendas-ajout");
    const s = source("/ajout.ics", ics());
    await relier(cave, "/ajout.ics");
    expect(await evenements(cave)).toHaveLength(0);
    s.corps = ics(MARDI_10H);
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect(await evenements(cave)).toHaveLength(1);
  });
  it("un échec garde les derniers rendez-vous connus et le dit", async () => {
    const cave = await nouvelleCave("agendas-echec");
    const s = source("/echec.ics", ics(MARDI_10H));
    await relier(cave, "/echec.ics");
    s.statut = 500;
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect(await evenements(cave)).toHaveLength(1);
    const [a] = await agendas(cave);
    expect(a.derniereErreur).toBe("indisponible");
    expect(a.derniereTentative).toEqual(apres(6));
    expect(a.derniereLectureOk).toEqual(MAINT);
    // Le contenu cassé (HTML) n'efface rien non plus.
    s.statut = 200;
    s.corps = "<html>Connexion</html>";
    await actualiserAgendas(cave, apres(12), 2000, b);
    expect(await evenements(cave)).toHaveLength(1);
    expect((await agendas(cave))[0].derniereErreur).toBe("pas_un_agenda");
  });
  it("un retour à la normale efface l'erreur", async () => {
    const cave = await nouvelleCave("agendas-retour");
    const s = source("/retour.ics", ics(MARDI_10H));
    await relier(cave, "/retour.ics");
    s.statut = 500;
    await actualiserAgendas(cave, apres(6), 2000, b);
    s.statut = 200;
    await actualiserAgendas(cave, apres(12), 2000, b);
    expect((await agendas(cave))[0].derniereErreur).toBeNull();
  });
  it("une source lente n'attend pas plus que le délai : on garde les derniers rendez-vous connus", async () => {
    const cave = await nouvelleCave("agendas-lent");
    const s = source("/lent.ics", ics(MARDI_10H));
    await relier(cave, "/lent.ics");
    s.attenteMs = 1500;
    const t0 = Date.now();
    await actualiserAgendas(cave, apres(6), 200, b);
    expect(Date.now() - t0).toBeLessThan(1200);
    expect(await evenements(cave)).toHaveLength(1);
    expect((await agendas(cave))[0].derniereErreur).toBe("trop_lent");
  });
  it("une seule lecture à la fois par agenda (verrou)", async () => {
    const cave = await nouvelleCave("agendas-verrou");
    const s = source("/verrou.ics", ics(MARDI_10H));
    await relier(cave, "/verrou.ics");
    s.attenteMs = 300;
    await Promise.all([actualiserAgendas(cave, apres(6), 2000, b), actualiserAgendas(cave, apres(6), 2000, b), actualiserAgendas(cave, apres(6), 2000, b)]);
    expect(s.coups).toBe(2); // la lecture d'essai + une seule relecture
  });
  it("un verrou resté en place (lecture interrompue) expire après 30 secondes", async () => {
    const cave = await nouvelleCave("agendas-verrou-expire");
    const s = source("/expire.ics", ics(MARDI_10H));
    await relier(cave, "/expire.ics");
    await avecCave(cave.id, (tx) => tx.update(agendasExternes).set({ verrouJusqua: new Date(apres(6).getTime() + 30_000) }), b);
    await actualiserAgendas(cave, apres(6), 2000, b);
    expect(s.coups).toBe(1);
    await actualiserAgendas(cave, new Date(apres(6).getTime() + 31_000), 2000, b);
    expect(s.coups).toBe(2);
  });
  it("ne lit que les agendas périmés, chacun pour sa cave", async () => {
    const cave = await nouvelleCave("agendas-sel");
    const frais = source("/frais.ics");
    const vieux = source("/vieux.ics");
    await relier(cave, "/vieux.ics", "Vieux", apres(-10));
    await relier(cave, "/frais.ics", "Frais", apres(-1));
    const a0 = frais.coups;
    const v0 = vieux.coups;
    await actualiserAgendas(cave, apres(0), 2000, b);
    expect(frais.coups).toBe(a0);
    expect(vieux.coups).toBe(v0 + 1);
  });
  it("ne plante jamais : une cave sans agenda ou une base indisponible laissent passer", async () => {
    await expect(actualiserAgendas(caveB, apres(6), 100, b)).resolves.toBeUndefined();
    const morte = { ...caveB, id: "pas-un-uuid" };
    await expect(actualiserAgendas(morte, apres(6), 100, b)).resolves.toBeUndefined();
  });
});

describe("4.4 Synchroniser maintenant", () => {
  it("relit tout de suite, sans attendre les 5 minutes, et rend ce qui a été lu", async () => {
    const cave = await nouvelleCave("agendas-sync");
    const s = source("/sync.ics", ics());
    await relier(cave, "/sync.ics");
    s.corps = ics(MARDI_10H, vevent("rdv-2", "20261209T090000Z", "20261209T100000Z"));
    // 10 secondes plus tard : actualiserAgendas ne relirait pas, la synchronisation si.
    await actualiserAgendas(cave, apres(0.2), 2000, b);
    expect(await evenements(cave)).toHaveLength(0);
    const r = await synchroniserAgendas(cave, apres(0.2), 2000, b);
    expect(r).toEqual({ agendas: 1, lus: 1, enErreur: 0, dejaEnCours: 0, evenements: 2 });
    expect(await evenements(cave)).toHaveLength(2);
  });
  it("dit combien d'agendas n'ont pas pu être lus et garde les derniers rendez-vous connus", async () => {
    const cave = await nouvelleCave("agendas-sync-echec");
    const s = source("/sync-echec.ics", ics(MARDI_10H));
    await relier(cave, "/sync-echec.ics");
    s.statut = 500;
    const r = await synchroniserAgendas(cave, apres(0.2), 2000, b);
    expect(r).toMatchObject({ agendas: 1, lus: 0, enErreur: 1 });
    expect(await evenements(cave)).toHaveLength(1);
  });
  it("ne double pas une lecture déjà en cours", async () => {
    const cave = await nouvelleCave("agendas-sync-verrou");
    const s = source("/sync-verrou.ics", ics(MARDI_10H));
    await relier(cave, "/sync-verrou.ics");
    s.attenteMs = 300;
    const [x, y] = await Promise.all([synchroniserAgendas(cave, apres(1), 2000, b), synchroniserAgendas(cave, apres(1), 2000, b)]);
    expect(s.coups).toBe(2); // essai + une seule relecture
    expect(x.dejaEnCours + y.dejaEnCours).toBe(1);
  });
  it("sans agenda relié, il n'y a rien à lire", async () => {
    expect(await synchroniserAgendas(await nouvelleCave("agendas-sync-vide"), apres(1), 2000, b)).toEqual({ agendas: 0, lus: 0, enErreur: 0, dejaEnCours: 0, evenements: 0 });
  });
  it("un rendez-vous de 10:15 à 11:30 bloque la dégustation de 10:00 dès la synchronisation", async () => {
    const cave = await nouvelleCave("agendas-sync-bloque");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [2], "10:00", b);
    const s = source("/sync-bloque.ics", ics());
    await relier(cave, "/sync-bloque.ics");
    s.corps = ics(vevent("rdv-3", "20261208T091500Z", "20261208T103000Z", "SUMMARY:Dentiste"));
    await synchroniserAgendas(cave, apres(0.2), 2000, b);
    const { dispo } = await chargerCalendrier(cave.id, b, { avecAgendas: true });
    expect(dispo.externes.map((e) => e.uid)).toEqual(["rdv-3"]);
  });
});

describe("E2.6 les rendez-vous bloquent les créneaux, partout où le visiteur entre", () => {
  const MARDI = "2026-12-08";
  const demande = (cave: Cave, offreId: string, heure: string): DemandeEnLigne => ({
    offreId, date: MARDI, heure, adultes: 2, enfants: 0, options: [], nom: "Anna", email: `anna${Math.random()}@example.com`, telephone: "",
    remarques: "", accord: false, cleSoumission: crypto.randomUUID(), langue: "fr", jetonFormulaire: signerFormulaire(new Date(MAINT.getTime() - 10_000), "cle"), piege: "",
  });
  const ctx = (maintenant: Date) => ({ maintenant, adresseIp: `203.0.113.${Math.floor(Math.random() * 250)}`, cle: "cle" });

  it("un créneau refusé compte et le plafond évite une nouvelle lecture externe", async () => {
    const cave = { ...await nouvelleCave("agendas-plafond"), moduleMaxParVisiteur: 1 };
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [2], "10:00", b);
    const s = source("/plafond.ics", ics(MARDI_10H));
    await relier(cave, "/plafond.ics");
    const d = demande(cave, o, "10:00");
    expect(await reserverEnLigne(cave, d, ctx(MAINT), b)).toEqual({ ok: false, refus: "indisponible" });
    expect(await reserverEnLigne(cave, { ...d, cleSoumission: crypto.randomUUID() }, ctx(apres(6)), b)).toEqual({ ok: false, refus: "limite" });
    expect(s.coups).toBe(1);
  });

  it("un rendez-vous lu rend le créneau externe : le visiteur ne peut pas réserver, la cave peut forcer", async () => {
    const cave = await nouvelleCave("agendas-bloc");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [2], "10:00", b);
    await ajouterHoraires(cave.id, o, [2], "15:00", b);
    const s = source("/bloc.ics", ics());
    await relier(cave, "/bloc.ics");
    // Le rendez-vous apparaît dans l'agenda de la cave ; le visiteur arrive 6 minutes plus tard, sans aucune action de la cave.
    s.corps = ics(MARDI_10H);
    const tard = apres(6);
    const refus = await reserverEnLigne(cave, demande(cave, o, "10:00"), ctx(tard), b);
    expect(refus).toEqual({ ok: false, refus: "indisponible" });
    expect(s.coups).toBe(2);
    // L'autre créneau reste ouvert.
    expect(await reserverEnLigne(cave, demande(cave, o, "15:00"), ctx(tard), b)).toMatchObject({ ok: true });
    // La cave, elle, peut forcer ; sans forcer, elle est refusée.
    const saisie: NouvelleReservation = { offreId: o, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Famille Dupont", contact: "", langue: "fr", canal: "telephone", options: [], forcer: false, remarques: "" };
    await expect(creerReservation(cave, saisie, tard, b)).rejects.toBeInstanceOf(SaisieReservationRefusee);
    const forcee = await creerReservation(cave, { ...saisie, forcer: true }, tard, b);
    const [r] = await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, forcee.id)), b);
    expect(r.forcee).toBe(true);
  });
  it("la page du module (lireModule) relit un agenda périmé et n'offre plus le jour bloqué", async () => {
    const cave = await nouvelleCave("agendas-module");
    const o = await offre(cave);
    await ajouterHoraires(cave.id, o, [2], "10:00", b);
    const s = source("/module.ics", ics());
    await relier(cave, "/module.ics");
    const avant = await lireModule(cave, "fr", apres(1), { offreId: o, mois: "2026-12" }, b);
    expect(avant.jours.find((j) => j.date === MARDI)?.creneaux).toEqual([{ heure: "10:00", restantes: 6 }]);
    s.corps = ics(MARDI_10H);
    const apresLecture = await lireModule(cave, "fr", apres(7), { offreId: o, mois: "2026-12" }, b);
    expect(apresLecture.jours.find((j) => j.date === MARDI)).toBeUndefined();
    expect(s.coups).toBe(2);
  });
  it("dernier jour de l'horizon : une visite qui passe minuit voit le rendez-vous du lendemain", async () => {
    const cave = await nouvelleCave("agendas-minuit", 7);
    const o = await offre(cave, { duree: "180" });
    for (const heure of ["18:00", "22:00"]) await ajouterHoraires(cave.id, o, [2], heure, b);
    source("/minuit.ics", ics(vevent("nuit", "20261208T233000Z", "20261209T003000Z")));
    await relier(cave, "/minuit.ics");
    const m = await lireModule(cave, "fr", apres(1), { offreId: o, mois: "2026-12" }, b);
    expect(m.dernierJour).toBe(MARDI);
    expect(m.jours.find((j) => j.date === MARDI)?.creneaux.map((c) => c.heure)).toEqual(["18:00"]);
  });
  it("lien personnel : une heure qui passe minuit n'est pas proposée si le lendemain est occupé", async () => {
    const cave = await nouvelleCave("agendas-minuit-lien");
    const o = await offre(cave, { duree: "180" });
    for (const heure of ["10:00", "18:00", "22:00"]) await ajouterHoraires(cave.id, o, [2], heure, b);
    const { id } = await creerReservation(cave, { offreId: o, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Famille Dupont", contact: "", langue: "fr", canal: "telephone", options: [], forcer: false, remarques: "" }, MAINT, b);
    source("/minuit-lien.ics", ics(vevent("nuit", "20261208T233000Z", "20261209T003000Z")));
    await relier(cave, "/minuit-lien.ics");
    const [{ jeton }] = await avecCave(cave.id, (tx) => tx.select().from(reservations).where(eq(reservations.id, id)), b);
    expect((await lireParJeton(cave, jeton, MAINT, b))!.autresHeures.map((h) => h.heure)).toEqual(["18:00"]);
  });
  it("une offre sur demande n'est pas bloquée par un rendez-vous", async () => {
    const cave = await nouvelleCave("agendas-demande");
    const o = await offre(cave, { modePrix: "gratuit", prix: "", prixEnfant: "" });
    await changerModeDisponibilite(cave.id, o, "sur_demande", b);
    source("/demande.ics", ics(MARDI_10H));
    await relier(cave, "/demande.ics");
    const saisie: NouvelleReservation = { offreId: o, date: MARDI, heure: "10:00", adultes: 2, enfants: 0, nom: "Groupe", contact: "", langue: "fr", canal: "telephone", options: [], forcer: false, remarques: "" };
    await expect(creerReservation(cave, saisie, apres(6), b)).resolves.toMatchObject({ id: expect.any(String) });
  });
  it("lireDisponibilites rend les rendez-vous externes de la cave seulement", async () => {
    const cave = await nouvelleCave("agendas-dispo");
    source("/dispo.ics", ics(MARDI_10H));
    await relier(cave, "/dispo.ics");
    const { dispo } = await chargerCalendrier(cave.id, b);
    expect(dispo.externes).toEqual([expect.objectContaining({ uid: "rdv-1", titre: "Médecin", journeeEntiere: false })]);
    expect(dispo.externes[0].debut).toEqual(new Date("2026-12-08T09:00:00Z"));
    expect((await chargerCalendrier(caveB.id, b)).dispo.externes.map((e) => e.uid)).not.toContain("rdv-1");
  });
});

describe("E2.6 cloisonnement", () => {
  it("une cave ne voit, ne retire ni ne lit les agendas d'une autre", async () => {
    const c1 = await nouvelleCave("agendas-c1");
    const c2 = await nouvelleCave("agendas-c2");
    source("/cloison.ics", ics(MARDI_10H));
    const id = await relier(c1, "/cloison.ics");
    expect(await listerAgendas(c2.id, b)).toEqual([]);
    expect(await retirerAgenda(c2.id, id, b)).toBe(false);
    expect(await agendas(c1)).toHaveLength(1);
    expect(await evenements(c2)).toEqual([]);
  });
  it("la base refuse d'écrire pour une autre cave et ne la montre pas sans cave déclarée", async () => {
    const c1 = await nouvelleCave("agendas-rls1");
    const c2 = await nouvelleCave("agendas-rls2");
    await expect(
      avecCave(c1.id, (tx) => tx.insert(agendasExternes).values({ caveId: c2.id, nom: "Intrus", url: "https://exemple.ch/a.ics" }), b),
    ).rejects.toThrow();
    source("/rls.ics", ics(MARDI_10H));
    await relier(c1, "/rls.ics");
    const sans = await b.transaction(async (tx) => {
      await tx.execute(sql`set local role encave_app`);
      return tx.select().from(agendasExternes);
    });
    expect(sans).toEqual([]);
    const ev = await b.transaction(async (tx) => {
      await tx.execute(sql`set local role encave_app`);
      return tx.select().from(evenementsExternes);
    });
    expect(ev).toEqual([]);
  });
});

describe("E2.6 le jeton du flux", () => {
  it("chaque cave a le sien : 64 caractères au hasard, différents", async () => {
    const a = await jetonFlux(caveA.id, b);
    const bb = await jetonFlux(caveB.id, b);
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(bb).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toBe(bb);
  });
  it("la régénération change le jeton de cette cave seulement, et le note sans le jeton", async () => {
    const cave = await nouvelleCave("agendas-flux");
    const autre = await nouvelleCave("agendas-flux-autre");
    const avant = await jetonFlux(cave.id, b);
    const autreAvant = await jetonFlux(autre.id, b);
    const nouveau = await regenererJetonFlux(cave.id, b);
    expect(nouveau).toMatch(/^[0-9a-f]{64}$/);
    expect(nouveau).not.toBe(avant);
    expect(await jetonFlux(cave.id, b)).toBe(nouveau);
    expect(await jetonFlux(autre.id, b)).toBe(autreAvant);
    const lignes = await avecCave(cave.id, (tx) => tx.select().from(journal).where(eq(journal.action, "flux_regenere")), b);
    expect(lignes).toHaveLength(1);
    expect(lignes[0]).toMatchObject({ objet: "agenda", objetId: cave.id });
    expect(JSON.stringify(lignes)).not.toContain(nouveau);
    expect(JSON.stringify(lignes)).not.toContain(avant);
  });
});
