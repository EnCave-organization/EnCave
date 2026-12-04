import { after } from "next/server";
import { envoyerPourCaveId } from "@/db/notifications";
import { executerRemboursements } from "@/db/paiements";

/**
 * E4.1 — « La confirmation arrive en moins d'une minute » : les messages préparés par une action
 * partent juste après la réponse à la cave (`after`), sans la ralentir (D-057). Si l'envoi est
 * interrompu, la tâche du soir le reprend. Le garde-fou D-064 s'applique dans `envoyerPourCave`.
 */
export function envoyerBientot(caveId: string) {
  after(async () => {
    // E8.3, E8.4 — Les remboursements Stripe notés par l'action partent d'abord (D-083) ; la simulation n'en laisse aucun.
    await executerRemboursements(caveId, new Date()).catch((e) => console.error("Remboursements : échec, la tâche du soir reprendra.", e));
    try {
      await envoyerPourCaveId(caveId, { maintenant: new Date() });
    } catch (e) {
      console.error("Envoi des messages : échec, la tâche du soir reprendra.", e);
    }
  });
}
