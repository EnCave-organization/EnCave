import { and, eq, inArray, sql } from "drizzle-orm";
import { avecCave, sansCave, type Base } from "./client";
import { trouverCave } from "./offres";
import { caves, journal, messagesVisiteur, reservations } from "./schema";

/** Une suspension garde la fiche. Seul un refus, définitif, la libère. */
export async function deciderInscription(slug: string, validation: "validee" | "refusee" | "en_attente", b: Base, maintenant = new Date()) {
  const cave = await trouverCave(slug, b);
  if (!cave) return false;
  const suspendre = validation === "en_attente";
  if (suspendre && cave.demonstration) throw new Error("Impossible de suspendre une cave de démonstration.");
  return avecCave(cave.id, async (tx) => {
    const [modifiee] = await tx.update(caves)
      .set({ validation, ...(validation === "refusee" ? { registreSlug: null } : {}) })
      .where(and(eq(caves.id, cave.id), eq(caves.validation, suspendre ? "validee" : "en_attente"), eq(caves.demonstration, false)))
      .returning({ id: caves.id });
    if (!modifiee) return false;
    if (validation === "validee") {
      const passees = tx.select({ id: reservations.id }).from(reservations)
        .where(sql`(${reservations.date} + ${reservations.heure}::time) at time zone 'Europe/Zurich' <= ${maintenant.toISOString()}::timestamptz`);
      const clos = await tx.update(messagesVisiteur)
        .set({ etat: "bloque", erreur: "Non envoyé : visite passée avant la validation de ta cave." })
        .where(and(eq(messagesVisiteur.etat, "a_envoyer"), inArray(messagesVisiteur.type, ["rappel", "confirmation", "remerciement"]),
          inArray(messagesVisiteur.reservationId, passees)))
        .returning({ id: messagesVisiteur.id, reservationId: messagesVisiteur.reservationId });
      if (clos.length) await tx.insert(journal).values(clos.map(m => ({
        caveId: cave.id, objet: "reservation", objetId: m.reservationId, action: "message_perime", details: { messageId: m.id },
      })));
    }
    await tx.insert(journal).values({ caveId: cave.id, objet: "cave", objetId: cave.id, action: suspendre ? "suspendue" : validation, details: { registre: cave.registreSlug } });
    return true;
  }, b);
}

export function inscriptionsEnAttente(b: Base) {
  return sansCave(tx => tx.select({ slug: caves.slug, nom: caves.nom, registre: caves.registreSlug, depuis: caves.creeeLe })
    .from(caves).where(eq(caves.validation, "en_attente")).orderBy(caves.creeeLe), b);
}
