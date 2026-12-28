/**
 * E6.7 et E6.8 — Les outils de l'assistant (D-143) : chacun lit EnCave ou prépare une fiche, aucun n'écrit.
 * Les droits du rôle sont vérifiés à chaque appel, et ce que l'IA envoie est relu par un schéma.
 */
import { paiementVisible } from "@/connecteurs/paiement/prestataire";
import { listerDemandes, placesEntre } from "@/db/demandes";
import { listerOffres, type Cave } from "@/db/offres";
import { lireReleve } from "@/db/paiements";
import { listerVisiteurs, reservationsEntre, type LigneReservation } from "@/db/reservations";
import { contactConnu, nomConnu, nomDuJour, outilConnu, outilPermis, OUTILS, REGLAGES_CONVERSATION, type Arguments, type Ecran, type NomOutil } from "@/domaine/assistant/conversation";
import { ajouterJours, dateLocale } from "@/domaine/calendrier/heure";
import { libelleEtatCreneau, libelleJour } from "@/domaine/calendrier/format";
import { peutAcceder, type Partie, type Role } from "@/domaine/connexion/regles";
import { ETATS_A_TRAITER, LIBELLES_ETAT_DEMANDE } from "@/domaine/demandes/choix";
import { LANGUE_DE_SAISIE } from "@/domaine/offres/choix";
import { formaterChf, libelleDuree, libellePrix } from "@/domaine/offres/format";
import { texteDans } from "@/domaine/offres/regles";
import { LIBELLES_CANAL, compteEncore, libelleStatut, normaliserContact, personnes, refusContact, refusDuCreneau } from "@/domaine/reservations/regles";
import { memeFiche, type Carte, type LienAssistant } from "./types";

/** Ce qu'une question accumule : les fiches et les liens à montrer, et tout ce qui a été dit ou lu. */
export type Atelier = { cave: Cave; role: Role; maintenant: Date; cartes: Carte[]; liens: LienAssistant[]; lus: string[]; fichesEnAttente: { numero: number; type: Carte["type"] }[]; offres: { id: string; titre: string }[] };

const { lignesMax, joursPlacesMax, joursReservationsMax } = REGLAGES_CONVERSATION;

const ECRANS: Record<Ecran, { chemin: string; libelle: string; partie: Partie }> = {
  agenda: { chemin: "agenda", libelle: "Ouvrir l'agenda", partie: "agenda" },
  fermetures: { chemin: "agenda/fermetures", libelle: "Fermer des jours", partie: "gerer_reservations" },
  reservations: { chemin: "reservations", libelle: "Voir les réservations", partie: "reservations" },
  demandes: { chemin: "demandes", libelle: "Ouvrir les demandes", partie: "demandes" },
  offres: { chemin: "offres", libelle: "Voir les offres", partie: "offres" },
  visiteurs: { chemin: "visiteurs", libelle: "Voir les visiteurs", partie: "visiteurs" },
  paiements: { chemin: "paiements", libelle: "Voir les paiements", partie: "paiements" },
  messages: { chemin: "reglages/messages", libelle: "Régler les messages", partie: "messages" },
};

const jourDate = (d: string) => `${nomDuJour(d)} ${d}`;
const bornes = (du: string, au: string, joursMax: number) =>
  au < du ? "La date de fin est avant la date de début." : au > ajouterJours(du, joursMax) ? `Période trop longue : ${joursMax} jours au plus.` : null;

const enReservation = (r: LigneReservation, maintenant: Date) => ({
  numero: r.numero,
  jour: jourDate(r.date),
  heure: r.heure,
  offre: r.titreOffre,
  nom: r.nom,
  adultes: r.adultes,
  enfants: r.enfants,
  statut: libelleStatut(r, maintenant),
  langue: r.langue,
  venue_par: LIBELLES_CANAL[r.canal],
  ...(r.remarques && { remarques: r.remarques.slice(0, 300) }),
  ...(r.montantCentimes !== null && { montant: formaterChf(r.montantCentimes), paye_en_ligne: formaterChf(r.payeCentimes) }),
});

/** Un numéro écrit « 079 123 45 67 » est gardé « +41791234567 » en base. */
const enBase = (recherche: string) => (/^[+()\d ./-]{9,}$/.test(recherche) && normaliserContact(recherche).telephone) || recherche;

type Executeurs = { [N in NomOutil]: (a: Atelier, x: Arguments<N>) => Promise<unknown> };

const EXECUTEURS: Executeurs = {
  async chercher_reservations(a, x) {
    const refus = bornes(x.du, x.au, joursReservationsMax);
    if (refus) return { erreur: refus };
    const lignes = await reservationsEntre(a.cave.id, { du: x.du, au: x.au, q: x.recherche ?? "", annulees: x.avec_annulees ?? false });
    const tenues = lignes.filter((r) => compteEncore(r, a.maintenant));
    return {
      nombre: lignes.length,
      personnes_au_total: tenues.reduce((s, r) => s + personnes(r), 0),
      a_confirmer_par_la_cave: lignes.filter((r) => r.statut === "demandee").length,
      reservations: lignes.slice(0, lignesMax).map((r) => enReservation(r, a.maintenant)),
      ...(lignes.length > lignesMax && { attention: `Seules les ${lignesMax} premières sont listées ; les totaux comptent tout.` }),
    };
  },

  async chercher_places(a, x) {
    const refus = bornes(x.du, x.au, joursPlacesMax);
    if (refus) return { erreur: refus };
    const { fermes, creneaux } = await placesEntre(a.cave, x.du, x.au, a.maintenant);
    if (x.offre_id && ![...a.offres.map((o) => o.id), ...creneaux.map((c) => c.offreId)].includes(x.offre_id)) return { erreur: "Aucune offre ne porte cet identifiant.", offres: a.offres };
    const vus = creneaux.filter((c) => !x.offre_id || c.offreId === x.offre_id);
    return {
      jours_fermes: fermes.map((f) => ({ jour: jourDate(f.date), motif: f.motif })),
      creneaux: vus.map((c) => ({
        jour: jourDate(c.date),
        heure: c.heure,
        offre: c.offre,
        offre_id: c.offreId,
        places_libres: refusDuCreneau(c.etat) ? 0 : c.restantes,
        capacite: c.capacite,
        etat: c.etat === "ouvert" ? "ouvert" : (libelleEtatCreneau(c) ?? c.etat).replace(/ : $/, ""),
      })),
      ...(!vus.length && { attention: "Aucun créneau prévu sur cette période." }),
    };
  },

  async lire_offres(a) {
    const offres = (await listerOffres(a.cave.id)).filter((o) => !o.archiveeLe);
    return offres.map((o) => ({
      offre_id: o.id,
      titre: texteDans(o, LANGUE_DE_SAISIE)?.titre ?? "",
      description: (texteDans(o, LANGUE_DE_SAISIE)?.description ?? "").slice(0, 600),
      publiee: o.statut === "publiee",
      prix: libellePrix(o).filter(Boolean).join(" "),
      ...(o.prixEnfantCentimes !== null && { prix_enfant: formaterChf(o.prixEnfantCentimes) }),
      duree: libelleDuree(o.dureeMinutes),
      personnes_min: o.personnesMin,
      personnes_max: o.personnesMax,
      options: o.options.map((p) => `${p.nom} : ${formaterChf(p.prixCentimes)}`),
      lieu: o.lieu,
      infos_pratiques: o.infosPratiques,
      annulation_gratuite_jusqu_a_heures_avant: o.annulationGratuiteHeures,
      reservation_au_plus_tard_heures_avant: o.delaiMinHeures,
    }));
  },

  async chercher_visiteur(a, x) {
    const liste = await listerVisiteurs(a.cave.id, enBase(x.recherche));
    return {
      nombre: liste.length,
      visiteurs: liste.slice(0, 10).map((v) => ({ nom: v.nom, email: v.email, telephone: v.telephone, langue: v.langue, reservations_annulees_comprises: v.nbReservations, derniere_date_reservee_passee_ou_a_venir: v.derniere && jourDate(v.derniere) })),
    };
  },

  async lire_demandes(a) {
    // « Coupé » dans les réglages : les messages des visiteurs ne partent plus à l'IA, ici non plus.
    if (!a.cave.assistantActif) return { erreur: "La cave a coupé la lecture des messages de visiteurs par l'assistant. Dis-le et donne le lien vers les demandes." };
    const { liste, aTraiter } = await listerDemandes(a.cave.id, "traiter", a.maintenant);
    // Celles qui attendent la cave d'abord, même anciennes : la liste est coupée, elles ne doivent pas disparaître.
    const attend = (d: (typeof liste)[number]) => ETATS_A_TRAITER.includes(d.etat);
    const triees = [...liste.filter(attend), ...liste.filter((d) => !attend(d))];
    return {
      attendent_la_cave: aTraiter,
      demandes: triees.slice(0, 20).map((d) => ({ de: d.expediteurNom, recue: jourDate(dateLocale(d.recueLe)), par: d.canal, etat: LIBELLES_ETAT_DEMANDE[d.etat], pour_le: d.date && jourDate(d.date), message: d.texte.slice(0, 400) })),
    };
  },

  async lire_encaissements(a, x) {
    const lignes = await lireReleve(a.cave.id, x.mois);
    const somme = (sens: string) => lignes.filter((l) => l.sens === sens).reduce((s, l) => s + l.montantCentimes, 0);
    const recu = somme("encaissement");
    const rendu = somme("remboursement");
    return { paye_en_ligne: formaterChf(recu), rembourse: formaterChf(rendu), reste: formaterChf(recu - rendu), mouvements: lignes.length, attention: "Seulement les paiements en ligne ; l'argent reçu sur place n'est pas dans EnCave." };
  },

  async preparer_inscription(a, x) {
    if (x.adultes + x.enfants < 1) return { erreur: "Il faut au moins une personne." };
    if (!nomConnu(x.nom, a.lus)) return { erreur: `Personne n'a dit « ${x.nom} ». Recopie le nom exactement comme la cave l'a écrit, retrouve-le avec une recherche, ou demande-le.` };
    const depassee = refusDeCorriger(a, "inscrire", x.corrige_fiche);
    if (depassee) return depassee;
    const contact = x.contact ? normaliserContact(x.contact) : null;
    if (contact && !contact.email && !contact.telephone) return { erreur: "Ce contact n'est ni un e-mail ni un téléphone. Demande-le, ou laisse null." };
    const contactRefuse = refusContact(x.contact ?? "");
    if (contactRefuse) return { erreur: `${contactRefuse} Demande-le à la cave, ou laisse null.` };
    if (x.contact && !contactConnu(x.contact, a.lus)) return { erreur: "Personne n'a donné ce contact. Recopie-le exactement, retrouve-le avec une recherche, ou laisse null." };
    const c = await creneauVise(a, x);
    if ("erreur" in c) return c;
    const refus = refusDuCreneau(c.etat);
    if (refus) return { erreur: refus };
    const n = x.adultes + x.enfants;
    const carte: Carte = {
      type: "inscrire", offreId: c.offreId, offre: c.offre, date: x.date, jour: libelleJour(x.date), heure: x.heure, adultes: x.adultes, enfants: x.enfants,
      nom: x.nom, contact: x.contact ?? "", langue: x.langue ?? LANGUE_DE_SAISIE, restantes: c.restantes, peutForcer: c.restantes < n, remarques: x.remarques ?? "", corrige: x.corrige_fiche ?? null,
    };
    ajouterCarte(a, carte);
    return {
      fiche: "affichée sous ta réponse, à valider par la cave",
      places_libres_avant: c.restantes,
      ...(carte.peutForcer && { attention: `Il manque ${n - c.restantes} place(s). La cave peut inscrire quand même : dis-le-lui.` }),
    };
  },

  async preparer_blocage(a, x) {
    const depassee = refusDeCorriger(a, "bloquer", x.corrige_fiche);
    if (depassee) return depassee;
    const c = await creneauVise(a, x);
    if ("erreur" in c) return c;
    if (c.etat === "bloque") return { erreur: "Ce créneau est déjà bloqué." };
    const inscrits = c.capacite - c.restantes;
    ajouterCarte(a, { type: "bloquer", offreId: c.offreId, offre: c.offre, date: x.date, jour: libelleJour(x.date), heure: x.heure, inscrits, corrige: x.corrige_fiche ?? null });
    return { fiche: "affichée sous ta réponse, à valider par la cave", personnes_deja_inscrites: inscrits };
  },

  async montrer_lien(a, x) {
    if (x.reservation_numero) {
      const [r] = await reservationsEntre(a.cave.id, { numero: x.reservation_numero, annulees: true });
      if (!r) return { erreur: "Aucune réservation ne porte ce numéro." };
      ajouterLien(a, { href: `/cave/${a.cave.slug}/reservations/${r.id}`, libelle: `Ouvrir la réservation de ${r.nom}` });
      return { ok: true };
    }
    if (!x.ecran) return { erreur: "Donne un numéro de réservation ou un écran." };
    const e = ECRANS[x.ecran];
    if (!peutAcceder(a.role, e.partie)) return { erreur: "Le rôle de ton interlocuteur n'ouvre pas cet écran." };
    if (e.partie === "paiements" && !paiementVisible(a.cave)) return { erreur: "Cette cave n'encaisse pas en ligne : l'écran serait vide. Le montant d'une réservation est sur sa fiche." };
    ajouterLien(a, { href: `/cave/${a.cave.slug}/${e.chemin}`, libelle: e.libelle });
    return { ok: true };
  },
};

async function creneauVise(a: Atelier, x: { offre_id: string; date: string; heure: string }) {
  const { fermes, creneaux } = await placesEntre(a.cave, x.date, x.date, a.maintenant);
  if (fermes.length) return { erreur: `La cave est fermée ce jour-là${fermes[0].motif ? ` (${fermes[0].motif})` : ""}.` };
  const c = creneaux.find((p) => p.offreId === x.offre_id && p.heure === x.heure);
  if (c) return c;
  return { erreur: "Cette offre n'a pas de créneau à venir à cette heure-là.", creneaux_du_jour: creneaux.map((p) => ({ offre: p.offre, offre_id: p.offreId, heure: p.heure, places_libres: refusDuCreneau(p.etat) ? 0 : p.restantes })) };
}

/** La même fiche préparée deux fois dans une réponse n'en fait qu'une, la dernière. Deux corrections de deux fiches restent deux fiches. */
function ajouterCarte(a: Atelier, carte: Carte) {
  // Sans numéro d'un côté, deux fiches identiques sont une reprise de l'IA : on garde une fiche, et son numéro.
  const deja = a.cartes.filter((c) => (c.corrige && carte.corrige ? c.corrige === carte.corrige : memeFiche(c, carte)));
  a.cartes = [...a.cartes.filter((c) => !deja.includes(c)), { ...carte, corrige: carte.corrige ?? deja.find((c) => c.corrige)?.corrige ?? null }];
}

/** Une correction vise une fiche qui attend encore ; sinon, la raison. */
function refusDeCorriger(a: Atelier, type: Carte["type"], numero: number | null | undefined) {
  if (!numero) return null;
  const visee = a.fichesEnAttente.find((f) => f.numero === numero);
  if (visee?.type === type) return null;
  if (visee) return { erreur: `La fiche n° ${numero} est ${visee.type === "inscrire" ? "une inscription" : "un blocage"} : celle-ci ne la remplace pas. Prépare-la avec « corrige_fiche » à null.` };
  return { erreur: "Cette fiche n'attend plus. Si elle est validée, c'est déjà fait : cherche la réservation ou le créneau et donne le lien. Sinon, prépare la fiche avec « corrige_fiche » à null." };
}

function ajouterLien(a: Atelier, lien: LienAssistant) {
  if (!a.liens.some((l) => l.href === lien.href)) a.liens.push(lien);
}

/** Lance un outil demandé par l'IA. Une erreur de sa part lui revient en texte : elle se corrige ou pose une question. */
export async function executerOutil(a: Atelier, nom: string, brut: string): Promise<string> {
  if (!outilConnu(nom) || !outilPermis(nom, a.role)) return JSON.stringify({ erreur: "Cet outil n'existe pas pour ce rôle." });
  let donnees: unknown;
  try {
    donnees = JSON.parse(brut || "{}");
  } catch {
    return JSON.stringify({ erreur: "Paramètres illisibles." });
  }
  const lu = OUTILS[nom].schema.safeParse(donnees);
  if (!lu.success) return JSON.stringify({ erreur: lu.error.issues.map((i) => `${i.path.join(".")} : ${i.message}`).join(" ; ") });
  const resultat = JSON.stringify(await (EXECUTEURS[nom] as (a: Atelier, x: unknown) => Promise<unknown>)(a, lu.data));
  // Seules les recherches font foi pour un nom : le refus d'une fiche répète le nom inventé.
  if (!nom.startsWith("preparer_")) a.lus.push(resultat);
  return resultat;
}
