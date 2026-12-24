/**
 * Les règles pures des demandes (E6) : que faire d'un message lu par l'IA, quels créneaux proposer,
 * et la réponse au visiteur. La réponse est écrite par EnCave, pas par l'IA : elle ne contient que
 * des faits d'EnCave (offre, créneaux libres, prix). L'assistant ne promet jamais rien d'autre (section 11).
 */
import { ajouterJours, minutesDe, type DateLocale } from "@/domaine/calendrier/heure";
import type { Creneau } from "@/domaine/calendrier/regles";
import { formaterChf } from "@/domaine/offres/format";
import type { Langue, ModePrix } from "@/domaine/offres/choix";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { issueEnLigne } from "@/domaine/module/regles";
import { montantEnLigne } from "@/domaine/paiement/regles";
import { montantReservation } from "@/domaine/reservations/regles";
import type { ModePaiement } from "@/domaine/paiement/choix";
import type { Analyse } from "./analyse";
import { LIBELLES_CATEGORIE, REGLAGES_ASSISTANT, TOUJOURS_DEMANDER, type EtatDemande } from "./choix";

export * from "./choix";

/** Ce qu'il faut savoir d'une offre pour décider. */
export type OffreDemande = {
  id: string;
  titre: string;
  modePrix: ModePrix;
  prixCentimes: number | null;
  prixEnfantCentimes: number | null;
  personnesMin: number;
  personnesMax: number;
  confirmation: "immediate" | "par_la_cave";
  surDemande: boolean;
};

export type CreneauPropose = { date: DateLocale; heure: string; restantes: number };

export type DecisionTraitee = {
      etat: Exclude<EtatDemande, "envoyee" | "inscrite" | "repondue" | "classee">;
      /** Pourquoi la cave doit s'en occuper (« La date manque. »). */
      raison: string | null;
      offreId: string | null;
      personnes: { adultes: number; enfants: number } | null;
      creneaux: CreneauPropose[];
      /** Le jour demandé n'a pas de place : les créneaux sont d'autres jours. */
      alternatives: boolean;
      /** Section 11, « automatique simple » : la cave l'a activé et la réponse est sans risque. */
      envoiAuto: boolean;
    };
export type Decision = { etat: "ignorer" } | DecisionTraitee;

export type ContexteDecision = {
  assistantActif: boolean;
  assistantAutomatique: boolean;
  /** Les offres publiées et non archivées. */
  offres: OffreDemande[];
  aujourdhui: DateLocale;
  dernierJour: DateLocale;
  /** Les créneaux calculés comme l'agenda (E2), avec les places prises. */
  creneauxDu: (offreId: string, date: DateLocale) => Creneau[];
};

const aLaMain = (raison: string, extra: Partial<DecisionTraitee> = {}): DecisionTraitee => ({
  etat: "a_la_main",
  raison,
  offreId: null,
  personnes: null,
  creneaux: [],
  alternatives: false,
  envoiAuto: false,
  ...extra,
});

/** Les créneaux libres d'un jour pour ce nombre de personnes, les plus proches de l'heure voulue d'abord. */
export function creneauxLibres(liste: Creneau[], personnes: number, heure: string | null): CreneauPropose[] {
  const libres = liste.filter((c) => c.etat === "ouvert" && !c.horsGrille && c.restantes >= personnes);
  const voulue = heure ? minutesDe(heure) : null;
  const tri = voulue === null ? libres : [...libres].sort((a, b) => Math.abs(minutesDe(a.heure) - voulue) - Math.abs(minutesDe(b.heure) - voulue));
  return tri.slice(0, REGLAGES_ASSISTANT.creneauxProposes).map((c) => ({ date: c.date, heure: c.heure, restantes: c.restantes }));
}

/** E6.2 à E6.4 et section 11 — Que faire d'un message lu par l'IA. */
export function decider(a: Analyse, ctx: ContexteDecision): Decision {
  if (a.categorie === "hors_sujet") return { etat: "ignorer" };
  if (!ctx.assistantActif) return aLaMain("L'assistant est coupé : réponds toi-même.");
  if (a.categorie === "groupe") return aLaMain("Demande de groupe : à toi de chiffrer.", { etat: "a_chiffrer", offreId: offreVisee(a, ctx)?.id ?? null });
  if (TOUJOURS_DEMANDER.includes(a.categorie)) return aLaMain(`${LIBELLES_CATEGORIE[a.categorie]} : l'assistant ne répond pas à ta place.`);

  const offre = offreVisee(a, ctx);
  if (!offre) return aLaMain("L'assistant ne sait pas quelle offre le visiteur veut.");
  if (a.adultes === null || a.adultes + (a.enfants ?? 0) === 0) return aLaMain("Le nombre de personnes manque.", { offreId: offre.id });
  const personnes = { adultes: a.adultes, enfants: a.enfants ?? 0 };
  const n = personnes.adultes + personnes.enfants;
  const base = { offreId: offre.id, personnes };
  if (!a.date) return aLaMain(a.doutes[0] ?? "La date manque.", base);
  if (a.doutes.length) return aLaMain(a.doutes.join(" "), base);
  if (offre.modePrix === "sur_devis" || n > offre.personnesMax) return aLaMain("Demande de groupe : à toi de chiffrer.", { ...base, etat: "a_chiffrer" });
  if (n < offre.personnesMin) return aLaMain(`Moins de ${offre.personnesMin} personnes, le minimum de l'offre.`, base);
  if (a.date < ctx.aujourdhui) return aLaMain("La date demandée est passée.", base);
  if (a.date > ctx.dernierJour) return aLaMain("La date demandée est plus loin que l'agenda ouvert.", base);
  if (offre.surDemande) return aLaMain("Offre sur demande : à toi de proposer une heure.", base);

  let creneaux = creneauxLibres(ctx.creneauxDu(offre.id, a.date), n, a.heure);
  let alternatives = false;
  if (!creneaux.length) {
    alternatives = true;
    for (let i = 1; i <= REGLAGES_ASSISTANT.joursAlternatives && creneaux.length < REGLAGES_ASSISTANT.creneauxProposes; i++) {
      const jour = ajouterJours(a.date, i);
      if (jour > ctx.dernierJour) break;
      const [premier] = creneauxLibres(ctx.creneauxDu(offre.id, jour), n, a.heure);
      if (premier) creneaux.push(premier);
    }
  }
  if (!creneaux.length) return aLaMain(`Aucun créneau libre pour ${n} personnes dans les ${REGLAGES_ASSISTANT.joursAlternatives} jours qui suivent.`, base);

  // Section 11 : en automatique, seulement le cas sans risque — l'heure exacte demandée est libre, sur une offre à confirmation immédiate.
  const exact = !alternatives && a.heure !== null && creneaux[0].heure === a.heure;
  const envoiAuto = ctx.assistantAutomatique && exact && offre.confirmation === "immediate";
  if (exact) creneaux = creneaux.slice(0, 1);
  return { etat: "brouillon", raison: null, ...base, creneaux, alternatives, envoiAuto };
}

function offreVisee(a: Analyse, ctx: ContexteDecision): OffreDemande | undefined {
  if (a.offreId) return ctx.offres.find((o) => o.id === a.offreId);
  return ctx.offres.length === 1 ? ctx.offres[0] : undefined;
}

/* ---------- La réponse au visiteur ---------- */

type Mots = {
  bonjour: (nom: string | null) => string;
  merci: (offre: string, jour: string) => string;
  complet: (offre: string, jour: string) => string;
  libres: (n: number) => string;
  ligne: (jour: string, heure: string, restantes: number) => string;
  prix: { par_personne: (unitaire: string, total: string, n: number) => string; forfait_groupe: (total: string) => string; gratuit: string; sur_devis: string };
  siOption: (phrase: string) => string;
  paiement: Record<ModePaiement, string>;
  reserver: string;
  ouRepondre: string;
  salut: string;
  sujet: (offre: string) => string;
};

/** Les phrases de la réponse, dans chaque langue. Aucune ne promet ce qui n'est pas dans EnCave. */
export const MOTS_REPONSE: Record<Langue, Mots> = {
  fr: {
    bonjour: (nom) => (nom ? `Bonjour ${nom},` : "Bonjour,"),
    merci: (offre, jour) => `Merci pour votre message. Pour « ${offre} » le ${jour}, nous pouvons vous accueillir :`,
    complet: (offre, jour) => `Merci pour votre message. Nous sommes complets le ${jour} pour « ${offre} ». Voici les autres dates possibles :`,
    libres: (n) => `${n} ${n > 1 ? "places libres" : "place libre"}`,
    ligne: (jour, heure, r) => `- ${jour} à ${heure} (${MOTS_REPONSE.fr.libres(r)})`,
    prix: {
      par_personne: (u, t, n) => `Prix : ${u} par personne, soit ${t} pour ${n} ${n === 1 ? "personne" : "personnes"}.`,
      forfait_groupe: (t) => `Prix : ${t} pour le groupe.`,
      gratuit: "La visite est gratuite.",
      sur_devis: "",
    },
    siOption: (phrase) => "Si vous choisissez une option payante, " + phrase[0].toLowerCase() + phrase.slice(1),
    paiement: {
      aucun: "", sur_place: "Vous pourrez régler sur place.",
      acompte: "Vous versez un acompte en ligne à la réservation et le solde sur place.",
      complet: "Vous réglez en totalité en ligne à la réservation.",
    },
    reserver: "Pour réserver, choisissez votre heure ici :",
    ouRepondre: "Vous pouvez aussi simplement répondre à ce message.",
    salut: "Avec nos meilleures salutations,",
    sujet: (offre) => `Votre demande : ${offre}`,
  },
  de: {
    bonjour: (nom) => (nom ? `Guten Tag ${nom},` : "Guten Tag,"),
    merci: (offre, jour) => `Vielen Dank für Ihre Nachricht. Für «${offre}» haben wir am ${jour} noch folgende Termine frei:`,
    complet: (offre, jour) => `Vielen Dank für Ihre Nachricht. «${offre}» ist am ${jour} ausgebucht. Wir können Ihnen anbieten:`,
    libres: (n) => `${n} ${n > 1 ? "freie Plätze" : "freier Platz"}`,
    ligne: (jour, heure, r) => `- ${jour} um ${heure} Uhr (${MOTS_REPONSE.de.libres(r)})`,
    prix: {
      par_personne: (u, t, n) => `Preis: ${u} pro Person, also ${t} für ${n} ${n === 1 ? "Person" : "Personen"}.`,
      forfait_groupe: (t) => `Preis: ${t} für die Gruppe.`,
      gratuit: "Der Besuch ist kostenlos.",
      sur_devis: "",
    },
    siOption: (phrase) => "Falls Sie eine kostenpflichtige Option wählen, gilt Folgendes. " + phrase,
    paiement: {
      aucun: "", sur_place: "Sie können vor Ort bezahlen.",
      acompte: "Bei der Buchung leisten Sie online eine Anzahlung. Den Rest bezahlen Sie vor Ort.",
      complet: "Sie bezahlen den gesamten Betrag online bei der Buchung.",
    },
    reserver: "Zum Buchen wählen Sie Ihre Uhrzeit hier:",
    ouRepondre: "Sie können auch einfach auf diese Nachricht antworten.",
    salut: "Freundliche Grüsse",
    sujet: (offre) => `Ihre Anfrage: ${offre}`,
  },
  en: {
    bonjour: (nom) => (nom ? `Dear ${nom},` : "Hello,"),
    merci: (offre, jour) => `Thank you for your message. We have space for "${offre}" on ${jour} at the following times:`,
    complet: (offre, jour) => `Thank you for your message. "${offre}" is fully booked on ${jour}. We can offer you:`,
    libres: (n) => `${n} ${n > 1 ? "places left" : "place left"}`,
    ligne: (jour, heure, r) => `- ${jour} at ${heure} (${MOTS_REPONSE.en.libres(r)})`,
    prix: {
      par_personne: (u, t, n) => `Price: ${u} per person, ${t} for ${n} ${n === 1 ? "person" : "people"}.`,
      forfait_groupe: (t) => `Price: ${t} for the group.`,
      gratuit: "The visit is free of charge.",
      sur_devis: "",
    },
    siOption: (phrase) => "If you choose a paid option, " + phrase[0].toLowerCase() + phrase.slice(1),
    paiement: {
      aucun: "", sur_place: "You can pay when you arrive.",
      acompte: "You pay a deposit online when you book and the balance on arrival.",
      complet: "You pay in full online when you book.",
    },
    reserver: "To book, choose your time here:",
    ouRepondre: "You can also simply reply to this message.",
    salut: "Kind regards,",
    sujet: (offre) => `Your request: ${offre}`,
  },
};

export type ReponseComposee = { sujet: string; texte: string };

/** E6.4 — La réponse au visiteur, dans sa langue, avec les créneaux vérifiés et un lien pour réserver (E5). */
export function composerReponse(p: {
  langue: Langue;
  nom: string | null;
  offre: Pick<OffreDemande, "titre" | "confirmation" | "modePrix" | "prixCentimes" | "prixEnfantCentimes"> & {
    modeDisponibilite: string;
    acomptePourcent: number | null;
    options?: { prixCentimes: number }[];
  };
  enLigneDisponible: boolean;
  dateVoulue: DateLocale;
  personnes: { adultes: number; enfants: number };
  creneaux: CreneauPropose[];
  alternatives: boolean;
  lien: string;
  signature: string;
  modePaiement: ModePaiement;
}): ReponseComposee {
  const M = MOTS_REPONSE[p.langue];
  const jour = (d: DateLocale) => jourEnLangue(d, p.langue, { annee: false });
  const n = p.personnes.adultes + p.personnes.enfants;
  const total = montantReservation(p.offre, p.personnes.adultes, p.personnes.enfants, []);
  // La demande ne contient pas encore de quantités. Seule la règle de paiement est conditionnelle.
  const option = total === 0 && p.offre.options?.find((o) => o.prixCentimes > 0);
  const montant = option ? option.prixCentimes : total;
  const aPayer = montantEnLigne(issueEnLigne(p.offre).type, p.enLigneDisponible, { modePaiement: p.modePaiement, acomptePourcent: p.offre.acomptePourcent }, montant);
  const modalite = !montant || p.modePaiement === "aucun" ? "" : M.paiement[aPayer > 0 ? p.modePaiement : "sur_place"];
  const paiement = option && modalite ? M.siOption(modalite) : modalite;
  const prix =
    p.offre.modePrix === "par_personne"
      ? M.prix.par_personne(formaterChf(p.offre.prixCentimes ?? 0), formaterChf(total ?? 0), n)
      : p.offre.modePrix === "forfait_groupe"
        ? M.prix.forfait_groupe(formaterChf(p.offre.prixCentimes ?? 0))
        : M.prix[p.offre.modePrix];
  const lignes = [
    M.bonjour(p.nom),
    "",
    (p.alternatives ? M.complet : M.merci)(p.offre.titre, jour(p.dateVoulue)),
    ...p.creneaux.map((c) => M.ligne(jour(c.date), c.heure, c.restantes)),
    "",
    [prix, paiement].filter(Boolean).join(" "),
    "",
    `${M.reserver} ${p.lien}`,
    M.ouRepondre,
    "",
    M.salut,
    p.signature,
  ];
  const dates = [...new Set(p.creneaux.map((c) => c.date))];
  const horaire = dates.length === 1 ? `, ${p.creneaux.map((c) => c.heure).join(" / ")}${p.langue === "de" ? " Uhr" : ""}` : "";
  const sujet = `${M.sujet(p.offre.titre)} · ${jour(dates.length === 1 ? dates[0] : p.dateVoulue)}${horaire}`;
  return { sujet, texte: lignes.join("\n").replace(/\n{3,}/g, "\n\n").trim() };
}

// Le texte peut citer chaque proposition. En retirer une du JSON ne corrige pas le message.
export function propositionsIndisponibles(
  d: { offreId: string | null; adultes: number | null; enfants: number | null; creneaux: CreneauPropose[] },
  ctx: ContexteDecision,
): number {
  const n = (d.adultes ?? 0) + (d.enfants ?? 0);
  const offre = ctx.offres.find(o => o.id === d.offreId);
  return d.creneaux.filter(c =>
    !offre || c.date < ctx.aujourdhui || c.date > ctx.dernierJour ||
    !ctx.creneauxDu(offre.id, c.date).some(x => x.heure === c.heure && !x.horsGrille && x.etat === "ouvert" && x.restantes >= n)
  ).length;
}
