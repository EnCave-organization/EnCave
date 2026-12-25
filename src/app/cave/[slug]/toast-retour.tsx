import { Lien } from "@/composants/attente";
import { Toast } from "@/composants/toast";
import { messageDe } from "@/lib/message";

/** Les messages d'une action faite sur une fiche de réservation, montrés sur l'écran où l'on revient. */
export const MESSAGES_RETOUR: Record<string, string> = {
  confirmee: "Réservation confirmée. Un message part au visiteur.",
  "confirmee-sans-message": "Réservation confirmée. Aucun message n'est envoyé au visiteur.",
  acceptee: "Prix accepté : la réservation est confirmée.",
  refusee: "Demande refusée. Un message part au visiteur.",
  "refusee-sans-message": "Demande refusée. Aucun message n'est envoyé au visiteur.",
  annulee: "Réservation annulée. Un message part au visiteur.",
  "annulee-sans-message": "Réservation annulée. Aucun message n'est envoyé au visiteur.",
};

/** Le message, avec « Voir » pour rouvrir la fiche. Rien si l'adresse ne porte pas un de ces messages. */
export function ToastRetour({ slug, q }: { slug: string; q: Record<string, string | string[] | undefined> }) {
  const texte = messageDe(MESSAGES_RETOUR, q.fait);
  if (!texte) return null;
  const id = typeof q.r === "string" && /^[0-9a-f-]{36}$/.test(q.r) ? q.r : null;
  return <Toast key={`${q.fait}-${id}`} texte={texte} annuler={id ? <Lien href={`/cave/${slug}/reservations/${id}`}>Voir</Lien> : undefined} />;
}
