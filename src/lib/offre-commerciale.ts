/**
 * L'offre commerciale d'EnCave : une seule source pour les prix, les formules et les places fondatrices
 * (D-092, D-093). La landing, et plus tard l'inscription et la facturation, lisent ici.
 * Aucun accès à la base : les places restantes viendront de la base dans un autre thread.
 */

/** Les 5 premières caves paient la moitié du prix de leur formule, à vie (D-093). */
export const REDUCTION_FONDATEUR = 0.5;

/** Nombre de places fondatrices (les caves pilotes). */
export const PLACES_FONDATRICES_TOTAL = 5;

/** Places fondatrices encore libres. Constante, à baisser à la main à chaque cave signée ; à 0, la landing et l'inscription passent seules à l'essai et au prix normal (D-193). */
export function placesFondatricesRestantes(): number {
  return PLACES_FONDATRICES_TOTAL;
}

/** Durée de l'essai des caves qui arrivent après les places fondatrices. */
export const ESSAI_JOURS = 30;

/** Les conditions disent toujours les deux durées : les cinq premières caves y restent liées quand leurs places sont prises. */
export const GRATUITE_CONDITIONS = `Trois mois gratuits au moins pour les cinq premières caves, ${ESSAI_JOURS} jours pour les suivantes. Sans carte.`;

/** À l'inscription, on ne sait pas encore si la cave est l'une des cinq premières. Plus de place : seul l'essai est annoncé. */
export function phraseInscription(restantes: number = placesFondatricesRestantes()): string {
  return restantes > 0 ? GRATUITE_CONDITIONS : `${ESSAI_JOURS} jours gratuits, sans carte.`;
}

/**
 * La phrase de l'offre fondatrice, écrite ici une seule fois, pour llms.txt.
 * Plus aucune place : on le dit, sans promettre ce qui n'existe plus.
 */
export function phraseOffreFondatrice(restantes: number = placesFondatricesRestantes()): string {
  if (restantes <= 0) return "Les places fondatrices sont toutes prises.";
  const places = restantes === 1 ? "1 place fondatrice" : `${restantes} places fondatrices`;
  return `Gratuit pendant trois mois au moins, puis moitié prix à vie si vous continuez sans interruption. Encore ${places}.`;
}

/** L'essai, dit après l'offre fondatrice. */
export function phraseEssai(): string {
  return `Pour les caves suivantes : ${ESSAI_JOURS} jours d'essai, sans carte.`;
}

/** Prix fondateur, en francs entiers : le prix normal moins la réduction. */
export function prixFondateur(prix: number): number {
  return Math.round(prix * (1 - REDUCTION_FONDATEUR));
}

export type Formule = {
  id: "essentiel" | "cave" | "domaine";
  nom: string;
  /** La phrase du vigneron, entre guillemets. */
  pour: string;
  /** Prix normal, CHF par mois. */
  prix: number;
  /** « bientot » : affichée mais pas encore ouverte. */
  statut: "ouverte" | "bientot";
  recommandee?: boolean;
  caracteristiques: { texte: string; reprise?: boolean }[];
};

export const FORMULES: Formule[] = [
  {
    id: "essentiel",
    nom: "Essentiel",
    pour: "« Je suis organisé »",
    prix: 90,
    statut: "ouverte",
    caracteristiques: [
      { texte: "Offres traduites par l'IA" },
      { texte: "Agenda relié à Google et Outlook" },
      { texte: "Réservations en ligne" },
      { texte: "E-mails prêts dans la langue du visiteur. Confirmation et rappel de la veille dès la mise en service de votre cave" },
      { texte: "Bouton de réservation pour votre site, lien et QR code" },
      { texte: "La liste du jour" },
      { texte: "Deux comptes" },
    ],
  },
  {
    id: "cave",
    nom: "Cave",
    pour: "« Mon bureau tourne sans moi »",
    prix: 190,
    statut: "ouverte",
    recommandee: true,
    caracteristiques: [
      { texte: "Tout ce qu'il y a dans Essentiel", reprise: true },
      { texte: "L'assistant qui prépare vos réponses (e-mail et WhatsApp reliés : bientôt)" },
      { texte: "Paiement en ligne par carte et acompte après validation de votre cave par Stripe. Stripe valide TWINT cave par cave." },
      { texte: "Équipe sans limite" },
    ],
  },
  {
    id: "domaine",
    nom: "Domaine",
    pour: "« Je suis visible partout »",
    prix: 390,
    statut: "bientot",
    caracteristiques: [
      { texte: "Tout ce qu'il y a dans Cave", reprise: true },
      { texte: "Plus tard, vous pourrez publier vos offres sur votre fiche Google" },
      { texte: "Portails du tourisme (valais.ch…) à venir" },
      { texte: "GetYourGuide et Winalist à venir" },
    ],
  },
];
