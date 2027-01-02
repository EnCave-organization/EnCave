import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { avecCave, base, sansCave, type Base, type Transaction } from "./client";
import { dateSuisse, phrasePrecedent } from "./inscription";
import { trouverCave } from "./offres";
import { caves, journal, membres, messagesVisiteur, registreCaves, reservations } from "./schema";

/** Une suspension garde la fiche. Seul un refus, définitif, la libère (ou la fermeture du compte, D-164). */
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

/** À qui dire que sa cave est validée : la personne qui a accepté les conditions à l'ouverture, comme les alertes d'une cave en attente. */
export async function inscritDe(slug: string, b?: Base): Promise<{ caveId: string; nom: string; email: string | null } | null> {
  const cave = await trouverCave(slug, b);
  if (cave?.validation !== "validee") return null;
  const [m] = await avecCave(cave.id, (tx) => tx.select({ email: membres.email }).from(membres)
    .where(sql`${membres.conditionsAccepteesLe} is not null`).orderBy(membres.ajouteLe).limit(1), b);
  return { caveId: cave.id, nom: cave.nom, email: m?.email ?? null };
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

/** Les décisions notées au journal d'une cave, de la plus récente à la plus ancienne. Le journal se lit cave par cave (sécurité des lignes). */
async function decisionsDe(tx: Transaction, caveId: string) {
  await tx.execute(sql`select set_config('app.cave_id', ${caveId}, true)`);
  return tx.select({ action: journal.action, le: journal.le, auteur: journal.auteur, registre: sql<string | null>`${journal.details}->>'registre'` })
    .from(journal)
    .where(and(eq(journal.caveId, caveId), eq(journal.objet, "cave"), eq(journal.objetId, caveId), inArray(journal.action, ["ouverte", "refusee", "suspendue"])))
    .orderBy(desc(journal.le), desc(sql`(${journal.action} = 'refusee')`));
}

/**
 * Ce qu'EnCave lit avant de valider une cave. L'adresse montrée est celle confirmée par code à l'ouverture, lue au journal :
 * la cave peut changer `caves.email` et son équipe avant d'être vérifiée, jamais son journal.
 * Un passage par cave en attente, refusée ou fermée, donc quelques-uns : la page ne sert qu'à EnCave.
 */
export async function cavesAValider(b: Base = base()): Promise<CaveAValider[]> {
  return b.transaction(async (tx) => {
    const lignes = await tx
      .select({ id: caves.id, slug: caves.slug, nom: caves.nom, commune: caves.adresse, depuis: caves.creeeLe, validation: caves.validation,
        registreSlug: caves.registreSlug, registreNom: registreCaves.nom, registreSite: registreCaves.site })
      .from(caves)
      .leftJoin(registreCaves, eq(registreCaves.slug, caves.registreSlug))
      .where(and(inArray(caves.validation, ["en_attente", "refusee", "fermee"]), eq(caves.demonstration, false)))
      .orderBy(asc(caves.creeeLe));
    const attente = lignes.filter((l) => l.validation === "en_attente");
    // La dernière décision prise sur chaque fiche du registre, par une cave refusée ou fermée depuis.
    const precedents = new Map<string, { action: string; le: Date }>();
    if (attente.some((l) => l.registreSlug)) {
      for (const { id } of lignes.filter((l) => l.validation !== "en_attente")) {
        for (const d of await decisionsDe(tx, id)) {
          const deja = d.registre ? precedents.get(d.registre) : undefined;
          if (d.registre && d.action !== "ouverte" && (!deja || d.le > deja.le)) precedents.set(d.registre, d);
        }
      }
    }
    const r: CaveAValider[] = [];
    for (const c of attente) {
      const decisions = await decisionsDe(tx, c.id);
      const [, personne = null, email = null] = decisions.find((d) => d.action === "ouverte")?.auteur?.match(/^([\s\S]*) <([^<>]+)>$/) ?? [];
      const retrait = decisions.find((d) => d.action === "suspendue");
      const precedent = c.registreSlug ? precedents.get(c.registreSlug) : undefined;
      r.push({
        slug: c.slug, nom: c.nom, commune: c.commune, depuis: c.depuis, personne, email, registreNom: c.registreNom, registreSite: c.registreSite,
        antecedent: [retrait && `Validation retirée le ${dateSuisse(retrait.le)}`, precedent && phrasePrecedent(precedent)].filter(Boolean).join(". ") || null,
      });
    }
    return r;
  });
}
