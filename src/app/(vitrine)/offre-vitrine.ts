import { FORMULES, placesFondatricesRestantes, prixFondateur, type Formule } from "@/lib/offre-commerciale";

export function offreFondatrice() {
  const n = placesFondatricesRestantes();
  if (n <= 0) return "Les places fondatrices sont toutes prises.";
  return `Moitié prix à vie. Encore ${n} ${n === 1 ? "place fondatrice" : "places fondatrices"}.`;
}

// Les tarifs viennent de l'offre commerciale. La vitrine précise ce qui est déjà ouvert.
const details: Partial<Record<Formule["id"], Formule["caracteristiques"]>> = {
  cave: [
    { texte: "Tout ce qu'il y a dans Essentiel", reprise: true },
    { texte: "L'assistant qui prépare vos réponses (e-mail et WhatsApp reliés : bientôt)" },
    { texte: "Paiement en ligne par carte et acompte après validation de votre cave par Stripe. Stripe valide TWINT cave par cave." },
    { texte: "Équipe sans limite" },
  ],
  domaine: [
    { texte: "Tout ce qu'il y a dans Cave", reprise: true },
    { texte: "Plus tard, vous pourrez publier vos offres sur votre fiche Google" },
    { texte: "Portails du tourisme (valais.ch…) à venir" },
    { texte: "GetYourGuide et Winalist à venir" },
  ],
};

export const formules = FORMULES.map((f) => ({
  ...f,
  prixFondateur: prixFondateur(f.prix),
  caracteristiques: details[f.id] ?? f.caracteristiques,
}));
