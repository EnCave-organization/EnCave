/**
 * Refonte (retours de Sam, 4.12.2026) : après une action, on revient à l'écran d'où l'on vient.
 * L'écran de départ passe dans l'adresse (`?de=/cave/<slug>/aujourdhui`) ; seul un écran de la même cave est accepté.
 */
export function retourValide(slug: string, v: unknown): string | null {
  if (typeof v !== "string") return null;
  if (!v.startsWith(`/cave/${slug}/`) || v.includes("//") || v.includes("..") || v.includes("\\")) return null;
  return v;
}

/** Le nom de l'écran de retour, pour le lien « ← … ». */
export function libelleRetour(chemin: string): string {
  if (/^\/cave\/[^/]+\/agenda\/fermetures/.test(chemin)) return "Fermetures";
  const ecran = chemin.split("?")[0].split("/")[3] ?? "";
  return (
    { aujourdhui: "Aujourd'hui", agenda: "Agenda", offres: "Disponibilités", demandes: "Demandes", visiteurs: "Visiteurs", paiements: "Paiements" } as Record<string, string>
  )[ecran] ?? "Réservations";
}

/** L'adresse d'une fiche de réservation, avec l'écran de départ. */
export const ficheDepuis = (slug: string, id: string, de: string) => `/cave/${slug}/reservations/${id}?de=${encodeURIComponent(de)}`;
