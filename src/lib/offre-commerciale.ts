/**
 * L'offre commerciale d'EnCave : une seule source pour les prix, les formules et les places fondatrices
 * (D-092, D-093). La landing, et plus tard l'inscription et la facturation, lisent ici.
 * Aucun accès à la base : les places restantes viendront de la base dans un autre thread.
 */

/** Les 5 premières caves paient la moitié du prix de leur formule, à vie (D-093). */
export const REDUCTION_FONDATEUR = 0.5;

/** Nombre de places fondatrices (les caves pilotes). */
export const PLACES_FONDATRICES_TOTAL = 5;

/** Places fondatrices encore libres. Constante en attendant le comptage en base (hors périmètre de la landing). */
export function placesFondatricesRestantes(): number {
  return PLACES_FONDATRICES_TOTAL;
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
      { texte: "Messages au visiteur dans sa langue, rappel de la veille" },
      { texte: "Module, lien et QR code pour votre site" },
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
      { texte: "L'assistant e-mail et WhatsApp, avec réponse automatique en option" },
      { texte: "Paiement en ligne avec TWINT et acompte" },
      { texte: "Équipe sans limite" },
    ],
  },
  {
    id: "domaine",
    nom: "Domaine",
    pour: "« Je suis visible partout »",
    prix: 390,
    statut: "bientot",
    caracteristiques: [{ texte: "Fiche Google" }, { texte: "Portails" }, { texte: "GetYourGuide" }],
  },
];
