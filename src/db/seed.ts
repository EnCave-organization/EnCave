/**
 * Données de démonstration : la cave fictive « Cave des Trois Murets » (Fully),
 * reprise de la maquette (docs/maquettes/app/data.js). Rien de ceci n'est lu par
 * le code des écrans : tout passe par la base.
 *
 * `pnpm db:seed` : crée la cave si elle n'existe pas (sans rien toucher sinon).
 * Ne fait rien si la variable ENCAVE_DEMO n'est pas à « oui » (réglée en dev et en CI), sauf démo privée :
 * ENCAVE_DEMO_SLUG et ENCAVE_DEMO_EMAIL créent la même cave à une adresse secrète, avec cette personne pour seul membre.
 * `pnpm db:seed --reset` : efface ses offres et les recrée.
 */
import { and, eq, notInArray } from "drizzle-orm";
import { environnement } from "@/lib/environnement";
import { avecCave, base, connecter, sansCave, type Base, type Transaction } from "./client";
import { recevoirDemande, type Entrant } from "./demandes";
import { ajouterJours, dateLocale, jourDeSemaine } from "@/domaine/calendrier/heure";
import type { Analyse } from "@/domaine/demandes/analyse";
import { colonnesOffre } from "./offres";
import { caves, demandes, demandesIgnorees, modelesMessages, numerosReservation, messagesCave, tentativesEnLigne, paiements, membres, creneauxBloques, journal, messagesVisiteur, reservations, visiteurs, fermetures, offreDates, offreHoraires, offreOptions, offresIncompatibles, offreTextes, offres } from "./schema";
import { paireOrdonnee } from "@/domaine/calendrier/regles";
import { modeDisponibiliteParDefaut } from "@/domaine/calendrier/choix";
import { nouvelleOffre, type Offre } from "@/domaine/offres/regles";
import { montantReservation } from "@/domaine/reservations/regles";
import { referenceSimulee } from "@/connecteurs/paiement/prestataire";
import type { Langue } from "@/domaine/offres/choix";
import { emailValide, normaliserEmail } from "@/domaine/connexion/email";
import type { Role } from "@/domaine/connexion/choix";

const CAVE = {
  slug: "trois-murets",
  nom: "Cave des Trois Murets",
  adresse: "À la cave, Chemin des Murets 3, 1926 Fully",
  langues: ["fr", "de", "en"] as Langue[],
  offreTypeDefaut: "degustation" as const,
  offreModePrixDefaut: "par_personne" as const,
  offreDureeMinutesDefaut: 60,
  offrePersonnesMinDefaut: 2,
  offrePersonnesMaxDefaut: 12,
  offreConfirmationDefaut: "immediate" as const,
  offreDelaiMinHeuresDefaut: 2,
  offreAnnulationHeuresDefaut: 24,
  ageMaxEnfant: 15,
  horizonJours: 180,
  joursOuverture: [2, 3, 4, 5, 6],
  demandeDelaiHeures: 48,
  // E4 : domaine réservé « .example », qui ne reçoit jamais d'e-mail (RFC 2606).
  email: "bonjour@trois-murets.example",
  telephone: "027 555 01 20",
  signature: "Pierre & Claire",
  // D-075 : cave fictive, son code de connexion s'affiche à l'écran.
  demonstration: true,
  // D-116 : la page de la cave, fictive elle aussi (aucune vraie cave ne s'appelle ainsi).
  histoire: {
    fr: "Trois murets de pierre sèche, trois générations. Pierre et Claire cultivent quatre hectares en terrasses au-dessus de Fully, à la main.\n\nOn vous reçoit à la cave, au milieu des barriques, pour goûter ce que donne la Petite Arvine sur le granit.",
    de: "Drei Trockenmauern, drei Generationen. Pierre und Claire bewirtschaften vier Hektar Terrassen oberhalb von Fully, von Hand.\n\nWir empfangen Sie im Weinkeller, zwischen den Fässern, um zu probieren, was die Petite Arvine auf Granit ergibt.",
    en: "Three dry-stone walls, three generations. Pierre and Claire tend four hectares of terraces above Fully, by hand.\n\nWe welcome you in the cellar, among the barrels, to taste what Petite Arvine gives on granite.",
  },
  cepages: ["Petite Arvine", "Cornalin", "Humagne rouge", "Chasselas"],
  gare: "Fully",
  gareMinutes: 12,
  parkingPlaces: 6,
  accueilCars: false,
  liens: [] as string[],
  photos: [] as string[],
};

/** D-075 — L'équipe de démonstration : un compte par rôle (adresses « .example », qui ne reçoivent rien). */
export const EQUIPE_DEMO = [
  { email: "claire@trois-murets.example", nom: "Claire", role: "proprietaire" as const },
  { email: "pierre@trois-murets.example", nom: "Pierre", role: "bureau" as const },
  { email: "lea@trois-murets.example", nom: "Léa", role: "accueil" as const },
];

type Demo = { slug: string; equipe: { email: string; nom: string; role: Role }[] };

/** Où vit la cave fictive et qui y entre. Une erreur ne répète jamais l'adresse secrète ni l'e-mail. */
export function demoReglee(env: Record<string, string | undefined> = process.env): Demo {
  const slug = env.ENCAVE_DEMO_SLUG?.trim() ?? "";
  const email = normaliserEmail(env.ENCAVE_DEMO_EMAIL ?? "");
  if (!slug && !email) return { slug: CAVE.slug, equipe: EQUIPE_DEMO };
  if (!slug || !email) throw new Error(`Démo privée : ${slug ? "ENCAVE_DEMO_EMAIL" : "ENCAVE_DEMO_SLUG"} manque. Pose les deux réglages, ou aucun.`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || slug.length < 12 || slug.length > 60 || slug === CAVE.slug) {
    throw new Error("ENCAVE_DEMO_SLUG refusée : 12 à 60 caractères, en minuscules, chiffres et tirets, et pas « trois-murets ». Prends une suite au hasard.");
  }
  if (!emailValide(email)) throw new Error("ENCAVE_DEMO_EMAIL n'est pas une adresse e-mail valable.");
  return { slug, equipe: [{ email, nom: "Propriétaire", role: "proprietaire" }] };
}

/** L'équipe de la cave fictive, rejouable : ajoute ce qui manque. Dans la démo privée, retire aussi les autres : changer l'e-mail réglé ferme l'ancien accès. */
async function semerEquipe(b: Base, caveId: string, { slug, equipe }: Demo) {
  await avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ demonstration: true }).where(eq(caves.id, caveId));
      if (slug !== CAVE.slug) await tx.delete(membres).where(and(eq(membres.caveId, caveId), notInArray(membres.email, equipe.map((m) => m.email))));
      await tx
        .insert(membres)
        .values(equipe.map((m) => ({ ...m, caveId })))
        .onConflictDoNothing();
      // Seul membre, il garde toujours tous ses droits, même s'il avait changé son rôle dans l'équipe.
      if (slug !== CAVE.slug) await tx.update(membres).set({ role: "proprietaire" }).where(eq(membres.caveId, caveId));
    },
    b,
  );
}

const PRATIQUE =
  "Parking gratuit devant la cave (6 places). À 12 minutes à pied de la gare de Charrat-Fully. La cave est de plain-pied.";

type Textes = Partial<Record<Langue, [string, string, "relu" | "a_relire"]>>;

/**
 * D-201 — Sam : « dit pas caveau ici, on dit carnotzet où cave ». Les textes que le semis écrivait avant, et leur nouvelle
 * version, pour les démos déjà créées. Un texte que quelqu'un a réécrit ne contient plus ces phrases : il ne bouge pas.
 */
const ANCIENS_MOTS: [string, string][] = [
  ["Au caveau, Chemin des Murets 3", "À la cave, Chemin des Murets 3"],
  ["On vous reçoit au caveau, au milieu des barriques", "On vous reçoit à la cave, au milieu des barriques"],
  ["Parking gratuit devant le caveau (6 places)", "Parking gratuit devant la cave (6 places)"],
  ["Le caveau est de plain-pied", "La cave est de plain-pied"],
  ["commentés au caveau par le vigneron", "commentés à la cave par le vigneron"],
  ["Une grande tablée au caveau", "Une grande tablée au carnotzet"],
  ["Apéro du vendredi au caveau", "Apéro du vendredi au carnotzet"],
];
const motsDuValais = (texte: string) => ANCIENS_MOTS.reduce((t, [avant, apres]) => t.replaceAll(avant, apres), texte);

/** Le lieu de rendez-vous traduit (E4.1) : le visiteur allemand ou anglais ne lit pas de français. */
const LIEUX_TRADUITS: Record<string, Partial<Record<Langue, string>>> = {
  [CAVE.adresse]: { de: "Im Weinkeller, Chemin des Murets 3, 1926 Fully", en: "In the cellar, Chemin des Murets 3, 1926 Fully" },
  "Gare de Charrat-Fully, devant le kiosque": { de: "Bahnhof Charrat-Fully, vor dem Kiosk", en: "Charrat-Fully station, in front of the kiosk" },
};
/** D-091 — Les options de la démo, traduites et relues comme le reste de la fiche. */
const OPTIONS_TRADUITES: Record<string, Partial<Record<Langue, string>>> = {
  "Planchette valaisanne": { de: "Walliser Plättli", en: "Valais platter" },
  "Une bouteille à emporter": { de: "Eine Flasche zum Mitnehmen", en: "A bottle to take home" },
  "Transport depuis la gare de Martigny": { de: "Transfer ab Bahnhof Martigny", en: "Transfer from Martigny station" },
};
type Exemple = Partial<Offre> & { t: Textes };

const EXEMPLES: Exemple[] = [
  {
    type: "degustation", statut: "publiee", dureeMinutes: 60, personnesMin: 2, personnesMax: 12,
    modePrix: "par_personne", prixCentimes: 2500, prixEnfantCentimes: 0, languesPubliees: ["fr", "de", "en"],
    options: [{ nom: "Planchette valaisanne", prixCentimes: 1800 }, { nom: "Une bouteille à emporter", prixCentimes: 2400 }],
    t: {
      fr: ["Dégustation des cépages autochtones", "Cinq vins de nos cépages valaisans, de la Petite Arvine au Cornalin, commentés à la cave par le vigneron. Une heure pour comprendre ce qui pousse sur les coteaux de Fully.", "relu"],
      de: ["Degustation der einheimischen Rebsorten", "Fünf Weine aus unseren Walliser Rebsorten, von der Petite Arvine bis zum Cornalin, im Weinkeller vom Winzer vorgestellt. Eine Stunde, um zu verstehen, was an den Hängen von Fully wächst.", "relu"],
      en: ["Tasting of native grape varieties", "Five wines from our Valais grape varieties, from Petite Arvine to Cornalin, presented in the cellar by the winemaker. One hour to understand what grows on the slopes of Fully.", "relu"],
    },
  },
  {
    type: "visite", statut: "publiee", dureeMinutes: 120, personnesMin: 4, personnesMax: 10,
    modePrix: "par_personne", prixCentimes: 4500, prixEnfantCentimes: 2000, languesPubliees: ["fr", "de"],
    confirmation: "par_la_cave", delaiMinHeures: 24, annulationGratuiteHeures: 48,
    options: [{ nom: "Planchette valaisanne", prixCentimes: 1800 }],
    t: {
      fr: ["Visite des vignes en terrasses", "Deux heures de marche facile entre les murs en pierres sèches, puis trois vins dégustés face à la plaine du Rhône. Bonnes chaussures conseillées.", "relu"],
      de: ["Führung durch die Rebterrassen", "Zwei Stunden leichte Wanderung zwischen den Trockensteinmauern, danach drei Weine mit Blick auf die Rhoneebene. Gutes Schuhwerk empfohlen.", "relu"],
    },
  },
  {
    type: "evenement", statut: "publiee", dureeMinutes: 180, personnesMin: 2, personnesMax: 40,
    modePrix: "par_personne", prixCentimes: 6500, prixEnfantCentimes: 3000, languesPubliees: ["fr", "de"],
    delaiMinHeures: 24, annulationGratuiteHeures: 48,
    // E8 : un événement à places limitées se paie en entier à la réservation (en mode essai, simulé).
    modePaiement: "complet",
    t: {
      fr: ["Soirée raclette et Cornalin", "Raclette au feu de bois, trois fromages d'alpage et nos Cornalins de trois millésimes. Une grande tablée au carnotzet.", "relu"],
      de: ["Raclette-Abend mit Cornalin", "Raclette vom Holzfeuer, drei Alpkäse und unser Cornalin aus drei Jahrgängen. Eine grosse Tafel im Weinkeller.", "relu"],
    },
  },
  {
    type: "groupe", statut: "publiee", dureeMinutes: null, personnesMin: 10, personnesMax: 40,
    modePrix: "sur_devis", prixCentimes: null, languesPubliees: ["fr", "de", "en"],
    confirmation: "par_la_cave", delaiMinHeures: 72, annulationGratuiteHeures: 168,
    t: {
      fr: ["Sortie d'entreprise", "Une visite et une dégustation composées pour votre équipe, de 10 à 40 personnes. Dites-nous la date et vos envies, nous vous envoyons un prix.", "relu"],
      de: ["Firmenausflug", "Eine Führung und Degustation für Ihr Team, von 10 bis 40 Personen. Nennen Sie uns Datum und Wünsche, wir senden Ihnen einen Preis.", "relu"],
      en: ["Company outing", "A tour and tasting designed for your team, from 10 to 40 people. Tell us the date and your wishes and we will send you a price.", "relu"],
    },
  },
  {
    type: "forfait", statut: "publiee", dureeMinutes: 360, personnesMin: 4, personnesMax: 8,
    modePrix: "forfait_groupe", prixCentimes: 48000, languesPubliees: ["fr", "de"],
    confirmation: "par_la_cave", delaiMinHeures: 72, annulationGratuiteHeures: 72,
    lieu: "Gare de Charrat-Fully, devant le kiosque",
    options: [{ nom: "Transport depuis la gare de Martigny", prixCentimes: 6000 }],
    t: {
      fr: ["Journée découverte de Fully", "Une journée entière : les vignes le matin, un repas chez un artisan du village, la cave en fin de journée.", "relu"],
      de: ["Entdeckungstag in Fully", "Ein ganzer Tag: am Morgen die Reben, Mittagessen bei einem Handwerker im Dorf, am Ende der Weinkeller.", "relu"],
    },
  },
  {
    type: "degustation", statut: "brouillon", dureeMinutes: 90, personnesMin: 6, personnesMax: 16,
    modePrix: "par_personne", prixCentimes: 3500, languesPubliees: ["fr", "de"], delaiMinHeures: 4,
    options: [{ nom: "Planchette valaisanne", prixCentimes: 1800 }],
    t: {
      fr: ["Apéro du vendredi au carnotzet", "Le vendredi en fin de journée, trois vins et une planchette pour bien finir la semaine.", "relu"],
      de: ["Freitags-Apéro im Weinkeller", "Am Freitagabend drei Weine und ein Walliser Plättli zum Wochenausklang.", "a_relire"],
    },
  },
  {
    type: "evenement", statut: "publiee", archiveeLe: new Date("2026-10-15T12:00:00+02:00"), dureeMinutes: 240,
    personnesMin: 10, personnesMax: 30, modePrix: "gratuit", prixCentimes: null, languesPubliees: ["fr", "de"],
    t: {
      fr: ["Vendanges participatives 2026", "Une matinée de vendanges avec nous, puis le repas des vendangeurs.", "relu"],
      de: ["Weinlese zum Mitmachen 2026", "Ein Vormittag Weinlese mit uns, danach das Winzeressen.", "relu"],
    },
  },
];


/**
 * E2 — Le calendrier de démonstration, repris de la maquette (data.js). Les offres sont
 * retrouvées par leur titre français. Ajouté une seule fois : rien n'est fait si la cave
 * a déjà un horaire, une date ou une fermeture.
 */
const MARDI_SAMEDI = [2, 3, 4, 5, 6];
const CALENDRIER = {
  horaires: [
    ...MARDI_SAMEDI.flatMap((jour) => ["10:00", "15:00"].map((heure) => ({ titre: "Dégustation des cépages autochtones", jour, heure }))),
    ...[5, 6].map((jour) => ({ titre: "Dégustation des cépages autochtones", jour, heure: "17:00" })),
    ...MARDI_SAMEDI.map((jour) => ({ titre: "Visite des vignes en terrasses", jour, heure: "13:00" })),
    { titre: "Apéro du vendredi au carnotzet", jour: 5, heure: "17:30" },
  ],
  // Les soirées suivent le jour du semis (démo fraîche pour chaque présentation) : deux vendredis à venir.
  dates: [
    { titre: "Soirée raclette et Cornalin", ecart: 14, heure: "19:00" },
    { titre: "Soirée raclette et Cornalin", ecart: 42, heure: "19:00" },
  ],
  fermetures: [
    { du: "2026-12-24", au: "2027-01-04", motif: "Fêtes de fin d'année" },
    { du: "2027-02-15", au: "2027-02-21", motif: "Vacances de carnaval" },
  ],
  blocages: [{ titre: "Dégustation des cépages autochtones", date: "2026-12-16", heure: "10:00", motif: "Livraison de bouteilles" }],
  incompatibles: [
    ["Dégustation des cépages autochtones", "Apéro du vendredi au carnotzet"],
    ["Visite des vignes en terrasses", "Journée découverte de Fully"],
    ["Soirée raclette et Cornalin", "Dégustation des cépages autochtones"],
  ],
};

export async function semerCalendrier(b: Base, caveId: string) {
  await avecCave(
    caveId,
    async (tx) => {
      const deja = [
        await tx.select({ id: offreHoraires.id }).from(offreHoraires).limit(1),
        await tx.select({ id: offreDates.id }).from(offreDates).limit(1),
        await tx.select({ id: fermetures.id }).from(fermetures).limit(1),
      ];
      if (deja.some((x) => x.length)) return;
      const titres = await tx
        .select({ id: offreTextes.offreId, titre: offreTextes.titre })
        .from(offreTextes)
        .where(eq(offreTextes.langue, "fr"));
      const id = (titre: string) => titres.find((t) => t.titre === titre)?.id;
      const avec = <T extends { titre: string }>(l: T[]) =>
        l.flatMap(({ titre, ...reste }) => (id(titre) ? [{ ...reste, offreId: id(titre)!, caveId }] : []));
      const horaires = avec(CALENDRIER.horaires);
      if (horaires.length) await tx.insert(offreHoraires).values(horaires);
      const aujourdhui = dateLocale(new Date());
      const dates = avec(CALENDRIER.dates.map(({ ecart, ...d }) => ({ ...d, date: vendrediDemo(aujourdhui, ecart) })));
      if (dates.length) await tx.insert(offreDates).values(dates);
      await tx.insert(fermetures).values(fermeturesDemo(aujourdhui).map((f) => ({ ...f, caveId })));
      const blocages = avec(CALENDRIER.blocages);
      if (blocages.length) await tx.insert(creneauxBloques).values(blocages);
      const paires = CALENDRIER.incompatibles.flatMap(([a, c]) => {
        const [x, y] = [id(a), id(c)];
        if (!x || !y) return [];
        const [offreA, offreB] = paireOrdonnee(x, y);
        return [{ caveId, offreA, offreB }];
      });
      if (paires.length) await tx.insert(offresIncompatibles).values(paires);
      console.log(`Seed : calendrier de démonstration ajouté (${horaires.length} horaires, ${dates.length} dates).`);
    },
    b,
  );
}

/**
 * E3 — Visiteurs et réservations de démonstration (maquette, data.js), autour du jour du semis.
 * Ajoutés une seule fois : rien n'est fait si la cave a déjà une réservation.
 */
const VISITEURS = [
  { nom: "Anna Müller", email: "anna.mueller@example.com", telephone: null, langue: "de" as const },
  { nom: "Claire Rochat", email: null, telephone: "+41791234567", langue: "fr" as const },
  { nom: "James Carter", email: "j.carter@example.com", telephone: null, langue: "en" as const },
  { nom: "Fiduciaire Morand", email: "secretariat@morand.example.com", telephone: null, langue: "fr" as const },
  { nom: "Famille Vouilloz", email: null, telephone: "+41792223344", langue: "fr" as const },
];
type ReservationDemo = {
  /** Un écart en jours depuis le semis, « AUJOURDHUI », ou « RACLETTE » (la prochaine soirée). */
  visiteur: string; titre: string; date: number | "AUJOURDHUI" | "RACLETTE"; heure: string; adultes: number; enfants?: number;
  statut: "demandee" | "confirmee" | "venue" | "absente" | "annulee_visiteur"; canal: "telephone" | "email" | "sur_place" | "whatsapp";
  remarques?: string; devis?: "a_chiffrer"; motif?: string;
};
/** Les fermetures de la démo, sauf celle en cours : une cave fermée où des clients arrivent perd la personne qui l'essaie. */
export const fermeturesDemo = (aujourdhui: string) => CALENDRIER.fermetures.filter((f) => aujourdhui < f.du || aujourdhui > f.au);

/**
 * Une date de démonstration, relative au jour du semis (retour du 18.12.2026 : la démo des entretiens doit vivre au présent).
 * Le jour visé, ou le plus proche dans le même sens, où la cave reçoit (mardi à samedi) et n'est pas fermée.
 */
export function jourDemo(aujourdhui: string, ecart: number): string {
  const pas = ecart < 0 ? -1 : 1;
  let d = ajouterJours(aujourdhui, ecart);
  const ferme = (x: string) => fermeturesDemo(aujourdhui).some((f) => x >= f.du && x <= f.au);
  while (!MARDI_SAMEDI.includes(jourDeSemaine(d)) || ferme(d) || (ecart !== 0 && d === aujourdhui)) d = ajouterJours(d, pas);
  return d;
}

/** Le premier vendredi ouvert à partir de l'écart (les soirées raclette). */
export function vendrediDemo(aujourdhui: string, ecart: number): string {
  let d = jourDemo(aujourdhui, ecart);
  while (jourDeSemaine(d) !== 5) d = jourDemo(d, 1);
  return d;
}

/** Les réservations de démonstration, aux dates relatives au jour du semis, plus deux visites le jour même. */
function reservationsDemo(aujourdhui: string): (Omit<ReservationDemo, "date"> & { date: string })[] {
  const date = (r: ReservationDemo) => (r.date === "AUJOURDHUI" ? aujourdhui : r.date === "RACLETTE" ? vendrediDemo(aujourdhui, 14) : jourDemo(aujourdhui, r.date));
  const toutes = RESERVATIONS.map((r) => ({ ...r, date: date(r) }));
  // Une visite déjà prévue ce jour-là à la même heure n'est pas doublée.
  return toutes.filter((r, i) => !toutes.some((x, j) => j < i && x.visiteur === r.visiteur && x.date === r.date && x.heure === r.heure));
}
const RESERVATIONS: ReservationDemo[] = [
  { visiteur: "Claire Rochat", titre: "Dégustation des cépages autochtones", date: -3, heure: "15:00", adultes: 3, statut: "venue", canal: "telephone" },
  { visiteur: "James Carter", titre: "Dégustation des cépages autochtones", date: -1, heure: "10:00", adultes: 2, statut: "confirmee", canal: "email" },
  { visiteur: "Anna Müller", titre: "Dégustation des cépages autochtones", date: 2, heure: "10:00", adultes: 4, enfants: 2, statut: "confirmee", canal: "telephone", remarques: "Anniversaire de mariage" },
  { visiteur: "Famille Vouilloz", titre: "Visite des vignes en terrasses", date: 2, heure: "13:00", adultes: 4, statut: "demandee", canal: "whatsapp" },
  { visiteur: "Claire Rochat", titre: "Dégustation des cépages autochtones", date: 9, heure: "10:00", adultes: 2, statut: "annulee_visiteur", canal: "telephone", motif: "À la demande du visiteur" },
  { visiteur: "Fiduciaire Morand", titre: "Sortie d'entreprise", date: 13, heure: "16:00", adultes: 14, statut: "demandee", canal: "email", devis: "a_chiffrer", remarques: "Budget d'environ 60 CHF par personne" },
  { visiteur: "Anna Müller", titre: "Soirée raclette et Cornalin", date: "RACLETTE", heure: "19:00", adultes: 8, statut: "confirmee", canal: "email" },
  // E7 — La page du jour : deux visites le jour du semis (base neuve des tests, ou démo fraîche).
  { visiteur: "James Carter", titre: "Dégustation des cépages autochtones", date: "AUJOURDHUI", heure: "10:00", adultes: 2, statut: "confirmee", canal: "email" },
  { visiteur: "Claire Rochat", titre: "Dégustation des cépages autochtones", date: "AUJOURDHUI", heure: "15:00", adultes: 3, enfants: 1, statut: "confirmee", canal: "telephone", remarques: "Allergie aux noix" },
];

export async function semerReservations(b: Base, caveId: string) {
  await avecCave(
    caveId,
    async (tx) => {
      if ((await tx.select({ id: reservations.id }).from(reservations).limit(1)).length) return;
      const titres = await tx.select({ id: offreTextes.offreId, titre: offreTextes.titre }).from(offreTextes).where(eq(offreTextes.langue, "fr"));
      const prix = await tx.select({ id: offres.id, annulationGratuiteHeures: offres.annulationGratuiteHeures, modePaiement: offres.modePaiement, modePrix: offres.modePrix, prixCentimes: offres.prixCentimes, prixEnfantCentimes: offres.prixEnfantCentimes }).from(offres);
      const v = await tx.insert(visiteurs).values(VISITEURS.map((x) => ({ ...x, caveId }))).returning();
      const lignes = reservationsDemo(dateLocale(new Date())).flatMap((r) => {
        const offreId = titres.find((t) => t.titre === r.titre)?.id;
        const visiteur = v.find((x) => x.nom === r.visiteur)!;
        const o = prix.find((p) => p.id === offreId);
        if (!offreId || !o) return [];
        const enfants = r.enfants ?? 0;
        return [{
          caveId, offreId, annulationGratuiteHeures: o.annulationGratuiteHeures, visiteurId: visiteur.id, date: r.date, heure: r.heure, adultes: r.adultes, enfants,
          langue: visiteur.langue, canal: r.canal, statut: r.statut, remarques: r.remarques ?? "", devis: r.devis ?? null,
          montantCentimes: montantReservation(o, r.adultes, enfants, []), motifAnnulation: r.motif ?? null,
          tenueJusquAu: r.statut === "demandee" ? new Date(Date.now() + CAVE.demandeDelaiHeures * 3_600_000) : null,
        }];
      });
      if (!lignes.length) return;
      const faites = await tx.insert(reservations).values(lignes).returning();
      await tx.insert(journal).values(faites.map((r) => ({ caveId, objet: "reservation", objetId: r.id, action: r.devis ? "demande_creee" : "creee", details: { canal: r.canal, par: "cave" } })));
      // E8 — Une soirée qui se paie en entier à la réservation a déjà son paiement en ligne : la démo montre « Payé en ligne »,
      // et le remboursement, l'annulation et le relevé se testent sans refaire une réservation (retour de Sam, 5.12.2026).
      const payees = faites.filter((r) => r.statut === "confirmee" && prix.find((p) => p.id === r.offreId)?.modePaiement === "complet" && r.montantCentimes);
      if (payees.length) {
        await tx.insert(paiements).values(
          payees.map((r) => ({ caveId, reservationId: r.id, sens: "encaissement" as const, etat: "reussi" as const, montantCentimes: r.montantCentimes!, moyen: "carte" as const, fournisseur: "simulation" as const, reference: referenceSimulee("sim"), regleLe: new Date() })),
        );
      }
      const confirmees = faites.filter((r) => r.statut !== "demandee");
      if (confirmees.length) {
        await tx.insert(messagesVisiteur).values(confirmees.map((r) => ({ caveId, reservationId: r.id, type: "confirmation" as const, langue: r.langue })));
      }
      console.log(`Seed : ${faites.length} réservations de démonstration ajoutées.`);
    },
    b,
  );
}

/**
 * E6 — Quatre messages reçus, pour voir la boîte des demandes sans IA : les analyses sont écrites ici
 * (ce que l'IA aurait lu), puis EnCave décide et rédige comme pour un vrai message. Dates relatives à aujourd'hui.
 */
export async function semerDemandes(b: Base, caveId: string) {
  const deja = await avecCave(caveId, (tx) => tx.select({ id: demandes.id }).from(demandes).limit(1), b);
  if (deja.length) return;
  const [cave] = await sansCave((tx) => tx.select().from(caves).where(eq(caves.id, caveId)), b);
  const titres = await avecCave(caveId, (tx) => tx.select({ id: offreTextes.offreId, titre: offreTextes.titre }).from(offreTextes).where(eq(offreTextes.langue, "fr")), b);
  const offre = (t: string) => titres.find((x) => x.titre === t)?.id ?? null;
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const samedi = ajouterJours(aujourdhui, ((6 - jourDeSemaine(aujourdhui) + 7) % 7) || 7);
  const vide = { nom: null, offreId: null, date: null, heure: null, adultes: null, enfants: null, remarques: "", enFrancais: "", doutes: [] };
  const messages: { e: Entrant; a: Analyse }[] = [
    {
      e: { canal: "email", expediteurNom: "Anna Müller", expediteurContact: "anna.mueller@example.com", sujet: "Degustation am Samstag", texte: "Guten Tag,\nwir sind am Samstag in Fully und würden gerne um 15 Uhr zu sechst an einer Weindegustation teilnehmen. Ist das möglich?\nFreundliche Grüsse\nAnna Müller" },
      a: { ...vide, categorie: "reservation", langue: "de", nom: "Anna Müller", offreId: offre("Dégustation des cépages autochtones"), date: samedi, heure: "15:00", adultes: 6, enfants: 0, enFrancais: "Bonjour, nous sommes à Fully samedi et aimerions participer à une dégustation à 15 h, à six. Est-ce possible ? Meilleures salutations, Anna Müller" },
    },
    {
      e: { canal: "email", expediteurNom: "Tom Baker", expediteurContact: "tom.baker@example.com", sujet: "Team outing in spring", texte: "Hello,\nWe are a team of 25 from Geneva and would like to organise a wine tasting and a vineyard walk in April. Could you send us a quote?\nBest regards,\nTom" },
      a: { ...vide, categorie: "groupe", langue: "en", nom: "Tom Baker", offreId: offre("Sortie d'entreprise"), adultes: 25, enfants: 0, remarques: "Dégustation et balade dans les vignes, en avril.", enFrancais: "Bonjour, nous sommes une équipe de 25 personnes de Genève et aimerions organiser une dégustation et une balade dans les vignes en avril. Pouvez-vous nous envoyer un devis ?", doutes: ["Le jour d'avril n'est pas donné."] },
    },
    {
      e: { canal: "whatsapp", expediteurNom: "Luc Carron", expediteurContact: "+41791234567", sujet: "", texte: "Salut, on vient en camping-car samedi, il y a de la place pour se garer devant la cave ?" },
      a: { ...vide, categorie: "question", langue: "fr", nom: "Luc Carron", remarques: "Parking pour un camping-car." },
    },
    {
      e: { canal: "email", expediteurNom: "Imprimerie du Rhône", expediteurContact: "offres@example.net", sujet: "Promotion étiquettes", texte: "Profitez de -20 % sur vos étiquettes de vin jusqu'à la fin du mois." },
      a: { ...vide, categorie: "hors_sujet", langue: "fr" },
    },
  ];
  for (const m of messages) await recevoirDemande(cave, m.e, { analyseur: async () => m.a, source: "recue", maintenant, b });
  console.log(`Seed : ${messages.length} messages reçus de démonstration.`);
}

/**
 * Les offres de démonstration créées avant la traduction du lieu (D-070) gardent un lieu traduit vide :
 * on le remplit, sans toucher à un lieu que la cave a déjà écrit. Rejouable.
 */
async function semerLieux(b: Base, caveId: string) {
  await avecCave(
    caveId,
    async (tx) => {
      const lignes = await tx
        .select({ offreId: offreTextes.offreId, langue: offreTextes.langue, lieuTraduit: offreTextes.lieu, lieu: offres.lieu })
        .from(offreTextes)
        .innerJoin(offres, eq(offres.id, offreTextes.offreId))
        .where(eq(offreTextes.caveId, caveId));
      let faits = 0;
      for (const l of lignes) {
        const traduit = LIEUX_TRADUITS[l.lieu]?.[l.langue as Langue];
        if (!traduit || l.lieuTraduit.trim()) continue;
        await tx
          .update(offreTextes)
          .set({ lieu: traduit })
          .where(and(eq(offreTextes.offreId, l.offreId), eq(offreTextes.langue, l.langue), eq(offreTextes.lieu, "")));
        faits++;
      }
      if (faits) console.log(`Seed : ${faits} lieux traduits ajoutés.`);
    },
    b,
  );
}

/** D-201 — Une démo déjà créée perd « caveau » sans être remise à zéro : ses réservations et ses essais restent. Rejouable. */
async function semerVocabulaire(b: Base, caveId: string) {
  await avecCave(
    caveId,
    async (tx) => {
      const [c] = await tx.select({ adresse: caves.adresse, histoire: caves.histoire }).from(caves).where(eq(caves.id, caveId));
      const adresse = motsDuValais(c.adresse);
      const fr = c.histoire.fr && motsDuValais(c.histoire.fr);
      if (adresse !== c.adresse || fr !== c.histoire.fr) await tx.update(caves).set({ adresse, histoire: { ...c.histoire, fr } }).where(eq(caves.id, caveId));
      for (const o of await tx.select({ id: offres.id, lieu: offres.lieu, infosPratiques: offres.infosPratiques }).from(offres).where(eq(offres.caveId, caveId))) {
        const [lieu, infosPratiques] = [motsDuValais(o.lieu), motsDuValais(o.infosPratiques)];
        if (lieu !== o.lieu || infosPratiques !== o.infosPratiques) await tx.update(offres).set({ lieu, infosPratiques }).where(eq(offres.id, o.id));
      }
      const textes = await tx
        .select({ offreId: offreTextes.offreId, titre: offreTextes.titre, description: offreTextes.description })
        .from(offreTextes)
        .where(and(eq(offreTextes.caveId, caveId), eq(offreTextes.langue, "fr")));
      for (const t of textes) {
        const [titre, description] = [motsDuValais(t.titre), motsDuValais(t.description)];
        if (titre !== t.titre || description !== t.description)
          await tx.update(offreTextes).set({ titre, description }).where(and(eq(offreTextes.offreId, t.offreId), eq(offreTextes.langue, "fr")));
      }
    },
    b,
  );
}

/**
 * Efface tout ce que la cave de démonstration a reçu depuis le semis : offres, calendrier, visiteurs,
 * réservations, messages, paiements, demandes, modèles réécrits, personnes ajoutées à l'équipe.
 * Le journal reste (personne ne l'efface, migration 0001) : ses lignes ne pointent plus sur rien d'affiché.
 */
async function viderDemo(tx: Transaction, id: string, { slug, equipe }: Demo) {
  // Le même ordre qu'une réservation (`offreVerrouillee`) : une visite réservée au même moment passe avant ou après, sans blocage croisé.
  await tx.select({ id: offres.id }).from(offres).where(eq(offres.caveId, id)).orderBy(offres.id).for("update");
  await tx.select({ id: caves.id }).from(caves).where(eq(caves.id, id)).for("no key update");
  await tx.delete(demandes).where(eq(demandes.caveId, id));
  await tx.delete(demandesIgnorees).where(eq(demandesIgnorees.caveId, id));
  await tx.delete(paiements).where(eq(paiements.caveId, id));
  await tx.delete(messagesCave).where(eq(messagesCave.caveId, id));
  await tx.delete(reservations).where(eq(reservations.caveId, id));
  await tx.delete(numerosReservation).where(eq(numerosReservation.caveId, id));
  await tx.delete(visiteurs).where(eq(visiteurs.caveId, id));
  await tx.delete(offres).where(eq(offres.caveId, id));
  await tx.delete(fermetures).where(eq(fermetures.caveId, id));
  await tx.delete(modelesMessages).where(eq(modelesMessages.caveId, id));
  await tx.delete(tentativesEnLigne).where(eq(tentativesEnLigne.caveId, id));
  await tx.delete(membres).where(and(eq(membres.caveId, id), notInArray(membres.email, equipe.map((m) => m.email))));
  // Les réglages reviennent à ceux du semis. Le compte Stripe de test reste relié (paiementCompte, paiementPret, paiementTwint) :
  // il se relie depuis Stripe, pas depuis le semis.
  await tx
    .update(caves)
    .set({
      ...CAVE,
      slug,
      alertes: ["nouvelle", "modification", "annulation", "demande", "resume"],
      bilanDuMois: true,
      couleur: "#8a1c2c", logoUrl: null,
      moduleDelaiMinSecondes: 3, moduleDelaiMaxMinutes: 120, moduleMaxParVisiteur: 3, moduleMaxParAdresse: 20, moduleFenetreMinutes: 60,
      ageMinimum: 18, assistantActif: true, assistantAutomatique: false, lienAvisGoogle: "",
      // Le compte Stripe de test relié reste relié (D-083) : il vit chez Stripe, la remise à zéro ne le recrée pas.
    })
    .where(eq(caves.id, id));
}

/** Refus : seule la cave fictive de démonstration se remet à zéro. */
export class RemiseRefusee extends Error {}

/**
 * La cave de démonstration revient à son état de départ, pour qu'une personne la teste sans les traces
 * des essais précédents. Refusé pour toute autre cave : une vraie cave ne perd jamais ses données.
 */
export async function remettreDemoAZero(caveId: string, b: Base = base()) {
  const [cave] = await avecCave(caveId, (tx) => tx.select({ slug: caves.slug, demonstration: caves.demonstration }).from(caves).where(eq(caves.id, caveId)), b);
  if (!cave?.demonstration || cave.slug !== demoReglee().slug) throw new RemiseRefusee("Seule la cave de démonstration se remet à zéro.");
  await semer(b, { reset: true });
}

/** La démo privée change d'adresse secrète : la même cave déménage, l'ancienne adresse ne répond plus. En production seulement, où elle est la seule démo. */
async function demenagerDemo(b: Base, slug: string) {
  const [ancienne] = await b.select({ id: caves.id }).from(caves).where(eq(caves.demonstration, true));
  if (ancienne) await avecCave(ancienne.id, (tx) => tx.update(caves).set({ slug }).where(eq(caves.id, ancienne.id)), b);
}

export async function semer(b: Base, { reset = false } = {}) {
  const demo = demoReglee();
  const chercher = () => b.select().from(caves).where(eq(caves.slug, demo.slug));
  let [existante] = await chercher();
  if (!existante && environnement() === "production") {
    await demenagerDemo(b, demo.slug);
    [existante] = await chercher();
  }
  if (existante && !existante.demonstration && demo.slug !== CAVE.slug) throw new Error("ENCAVE_DEMO_SLUG est l'adresse d'une vraie cave : prends-en une autre.");
  if (existante && !reset) {
    console.log(`Seed : « ${CAVE.nom} » existe déjà.`);
    await semerEquipe(b, existante.id, demo);
    await semerVocabulaire(b, existante.id);
    await semerLieux(b, existante.id);
    await semerCalendrier(b, existante.id);
    await semerReservations(b, existante.id);
    await semerDemandes(b, existante.id);
    return existante.id;
  }
  const id = existante?.id ?? crypto.randomUUID();
  await avecCave(
    id,
    async (tx) => {
      if (existante) {
        await viderDemo(tx, id, demo);
      } else {
        await tx.insert(caves).values({ id, ...CAVE, slug: demo.slug });
      }
      const depart = { ...nouvelleOffre(CAVE), infosPratiques: PRATIQUE };
      for (const { t, options = [], ...reste } of EXEMPLES) {
        const o: Offre = { ...depart, ...reste, options };
        o.modeDisponibilite = modeDisponibiliteParDefaut(o.type);
        const [{ id: offreId }] = await tx
          .insert(offres)
          .values({ ...colonnesOffre(o), caveId: id })
          .returning({ id: offres.id });
        const textes = Object.entries(t).map(([langue, [titre, description, etat]]) => ({
          offreId, caveId: id, langue: langue as Langue, titre, description, etat,
          lieu: LIEUX_TRADUITS[o.lieu]?.[langue as Langue] ?? "",
          options: langue === "fr" ? [] : options.map((op) => OPTIONS_TRADUITES[op.nom]?.[langue as Langue] ?? ""),
        }));
        await tx.insert(offreTextes).values(textes);
        if (options.length) {
          await tx.insert(offreOptions).values(options.map((op, position) => ({ offreId, caveId: id, nom: op.nom, prixCentimes: op.prixCentimes, position })));
        }
      }
    },
    b,
  );
  console.log(`Seed : « ${CAVE.nom} » prête, ${EXEMPLES.length} offres.`);
  await semerEquipe(b, id, demo);
  await semerCalendrier(b, id);
  await semerReservations(b, id);
  await semerDemandes(b, id);
  return id;
}

if (process.argv[1]?.endsWith("seed.ts")) {
  const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!url) {
    console.log("Seed : aucune base configurée, rien à faire.");
  } else if (process.env.ENCAVE_DEMO !== "oui" && !process.env.ENCAVE_DEMO_SLUG?.trim() && !process.env.ENCAVE_DEMO_EMAIL?.trim()) {
    console.log("Seed : ENCAVE_DEMO n'est pas à « oui », pas de cave de démonstration.");
  } else {
    const b = connecter(url);
    semer(b, { reset: process.argv.includes("--reset") })
      .then(() => b.$client.end())
      .catch((e) => {
        // Le message de Postgres, pas l'erreur de Drizzle : elle répète ses paramètres, dont l'adresse secrète et l'e-mail.
        console.error("Seed : échec.", e.cause?.message ?? e.message);
        process.exit(1);
      });
  }
}
