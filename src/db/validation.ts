import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { avecCave, base, sansCave, type Base } from "./client";
import { precedent } from "./inscription";
import { trouverCave } from "./offres";
import { caves, journal, membres, messagesVisiteur, registreCaves, reservations } from "./schema";

/** Une suspension garde la fiche. Seul un refus, définitif, la libère. */
export async function deciderInscription(slug: string, validation: "validee" | "refusee" | "en_attente", b: Base, maintenant = new Date(), par?: string) {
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
    await tx.insert(journal).values({ caveId: cave.id, objet: "cave", objetId: cave.id, action: suspendre ? "suspendue" : validation, details: { registre: cave.registreSlug, ...(par ? { par } : {}) } });
    return true;
  }, b);
}

export function inscriptionsEnAttente(b: Base) {
  return sansCave(tx => tx.select({ slug: caves.slug, nom: caves.nom, registre: caves.registreSlug, depuis: caves.creeeLe })
    .from(caves).where(eq(caves.validation, "en_attente")).orderBy(caves.creeeLe), b);
}

export type CaveAValider = {
  slug: string; nom: string; commune: string | null; depuis: Date;
  personne: string | null; email: string | null;
  registreNom: string | null; registreSite: string | null; antecedent: string | null;
};

/**
 * Ce qu'EnCave lit avant de valider une cave. L'adresse montrée est celle confirmée par code à l'ouverture,
 * pas `caves.email` ni un membre ajouté ensuite : la cave peut les changer avant d'être vérifiée.
 * Lue avec la connexion propriétaire, comme la connexion : aucune cave n'est déclarée.
 */
export async function cavesAValider(b: Base = base()): Promise<CaveAValider[]> {
  const lignes = await b
    .select({ id: caves.id, slug: caves.slug, nom: caves.nom, commune: caves.adresse, depuis: caves.creeeLe, registreSlug: caves.registreSlug,
      personne: membres.nom, email: membres.email, registreNom: registreCaves.nom, registreSite: registreCaves.site })
    .from(caves)
    .leftJoin(membres, and(eq(membres.caveId, caves.id), isNotNull(membres.conditionsAccepteesLe)))
    .leftJoin(registreCaves, eq(registreCaves.slug, caves.registreSlug))
    .where(and(eq(caves.validation, "en_attente"), eq(caves.demonstration, false)))
    .orderBy(asc(caves.creeeLe), asc(membres.ajouteLe));
  const uniques = lignes.filter((l, i) => lignes.findIndex((x) => x.id === l.id) === i);
  return b.transaction(async (tx) => {
    const r: CaveAValider[] = [];
    for (const c of uniques) {
      r.push({
        slug: c.slug, nom: c.nom, commune: c.commune, depuis: c.depuis, personne: c.personne, email: c.email,
        registreNom: c.registreNom, registreSite: c.registreSite,
        antecedent: c.registreSlug ? await precedent(tx, c.registreSlug) : null,
      });
    }
    return r;
  });
}
