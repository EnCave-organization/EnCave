import { compteDuMode, peutRelierStripe } from "@/connecteurs/paiement/prestataire";
import { creerCompte, lienInscription } from "@/connecteurs/paiement/stripe";
import { comptesAbandonnes, garderCompte } from "@/db/compte-paiement";
import { adresseApp } from "@/db/notifications";
import type { CaveConnectee } from "@/app/acces";

/**
 * E8.6 — L'adresse de l'inscription hébergée chez Stripe pour la cave (D-083). Le compte est créé une seule fois
 * (clé d'idempotence par cave), puis gardé : un second passage reprend l'inscription là où elle s'est arrêtée.
 * Renvoie la clé d'une erreur à afficher plutôt que de lever : la cave voit ce qui bloque.
 */
export async function adresseInscription(cave: CaveConnectee): Promise<{ url: string } | { erreur: "config" | "stripe" }> {
  if (!peutRelierStripe(cave)) return { erreur: "config" };
  const ici = `${adresseApp()}/cave/${cave.slug}/reglages/paiement`;
  try {
    let compte = compteDuMode(cave);
    if (!compte) {
      compte = await creerCompte({ id: cave.id, nom: cave.nom, email: cave.email, site: `${adresseApp()}/r/${cave.slug}` }, await comptesAbandonnes(cave.id));
      await garderCompte(cave.id, compte);
    }
    return { url: await lienInscription(compte, `${ici}?retour=1`, `${ici}/relier`) };
  } catch (e) {
    console.error("Stripe : inscription de la cave impossible.", e instanceof Error ? e.message : e);
    return { erreur: "stripe" };
  }
}
