import { and, eq, gte, ne, notInArray } from "drizzle-orm";
import { TENTATIVES_MAX } from "@/domaine/notifications/regles";
import { sansCave, type Base, type Transaction } from "./client";
import { caves, demandes, messagesCave, messagesVisiteur, paiements } from "./schema";
import type { Cave } from "./offres";

export type Bilan = { fait: number; echec: number; alertes: string[] };

/** Les caves fermées sont sautées : elles n'ont plus rien. Une cave en erreur ne doit ni disparaître du bilan ni arrêter les suivantes. */
export async function pourChaqueCave(traiter: (cave: Cave, bilan: Bilan) => Promise<number>, b?: Base): Promise<Bilan> {
  const bilan: Bilan = { fait: 0, echec: 0, alertes: [] };
  const toutes = await sansCave((tx) => tx.select().from(caves).where(ne(caves.validation, "fermee")), b);
  for (const cave of toutes) {
    try {
      bilan.fait += await traiter(cave, bilan);
    } catch (e) {
      // La cause reste dans les journaux du serveur : l'alerte ne porte que le nom de la cave.
      console.error("Tâche du soir : traitement interrompu pour la cave " + cave.slug + ".", e);
      bilan.echec++;
      bilan.alertes.push(cave.nom + " — traitement interrompu");
    }
  }
  return bilan;
}

/**
 * Un vieil échec ne revient pas chaque soir, mais il survit à un soir manqué : d'un passage à l'autre, il s'écoule 23 à 25 heures,
 * et l'alerte part par le même service d'e-mail que l'envoi raté. Deux passages, donc.
 */
const FENETRE_ECHECS_HEURES = 50;

/** La dernière passe lit les incidents persistants sous le rôle de la cave, avec la requête existante. */
export async function caveAvecBilan(tx: Transaction, caveId: string, bilan: Bilan, maintenant: Date): Promise<Cave> {
  const depuis = new Date(maintenant.getTime() - FENETRE_ECHECS_HEURES * 3_600_000);
  const definitifs = (t: typeof messagesCave | typeof messagesVisiteur) =>
    tx.$count(t, and(eq(t.etat, "echec"), gte(t.tentatives, TENTATIVES_MAX), gte(t.tenteLe, depuis)));
  const [ligne] = await tx.select({
    cave: caves,
    visiteursEnEchec: definitifs(messagesVisiteur),
    caveEnEchec: definitifs(messagesCave),
    // Classer ou inscrire une demande change aussi `modifieeLe` : la cave s'en est occupée, ce n'est pas un nouvel échec.
    reponsesEnEchec: tx.$count(demandes, and(eq(demandes.envoi, "echec"), gte(demandes.modifieeLe, depuis), notInArray(demandes.etat, ["inscrite", "classee"]))),
    enAttente: tx.$count(paiements, and(eq(paiements.sens, "remboursement"), eq(paiements.etat, "en_attente"))),
    echoues: tx.$count(paiements, and(eq(paiements.sens, "remboursement"), eq(paiements.etat, "echoue"))),
  }).from(caves).where(eq(caves.id, caveId));
  const { cave, enAttente, echoues } = ligne;
  const echecs = ligne.visiteursEnEchec + ligne.caveEnEchec + ligne.reponsesEnEchec;
  if (echecs) bilan.alertes.push(cave.nom + " — envois en échec définitif depuis deux jours : " + echecs);
  if (enAttente) bilan.alertes.push(cave.nom + " — remboursements en attente : " + enAttente);
  if (echoues) bilan.alertes.push(cave.nom + " — remboursements échoués : " + echoues);
  return cave;
}
