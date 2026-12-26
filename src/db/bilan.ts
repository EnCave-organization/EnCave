/** E4.8 et D-152 — Ce que le bilan du mois lit, en une transaction de la cave. Les règles sont dans `src/domaine/bilan/regles.ts`. */
import { and, asc, eq, inArray, like } from "drizzle-orm";
import { calculerBilan, refusMois, texteBilan, type Bilan, type DemandeBilan, type DonneesBilan, type GenreReponse } from "@/domaine/bilan/regles";
import { avecCave, type Base, type Transaction } from "./client";
import { trouverCave, type Cave } from "./offres";
import { demandes, journal, reservations } from "./schema";

type DetailsDemande = { source?: "collee" | "recue"; brouillon?: boolean; origine?: "main" | "assistant"; modifiee?: boolean };
type LigneDemande = { le: Date; details: DetailsDemande };

function reponseDe(d: Pick<typeof demandes.$inferSelect, "reponduLe" | "envoi" | "valideePar">, traces: Map<string, LigneDemande> | undefined): DemandeBilan["reponse"] {
  // Sans état d'envoi, la réponse a été retirée avant de partir (créneau rempli entre-temps).
  if (d.reponduLe && d.envoi && d.envoi !== "echec") {
    const v = traces?.get("reponse_validee")?.details;
    let genre: GenreReponse = "inconnue";
    if (d.valideePar === "automatique") genre = "automatique";
    else if (v?.origine === "main") genre = "a_la_main";
    else if (v?.origine === "assistant") genre = v.modifiee ? "corrigee" : "telle_quelle";
    return { le: d.reponduLe, genre };
  }
  // La cave a répondu depuis son WhatsApp : EnCave le sait par le journal seulement.
  const telephone = traces?.get("repondue_telephone");
  return telephone ? { le: telephone.le, genre: "a_la_main" } : null;
}

async function lire(tx: Transaction, cave: Cave): Promise<DonneesBilan> {
  const lignes = await tx
    .select({
      id: reservations.id, date: reservations.date, adultes: reservations.adultes, enfants: reservations.enfants, langue: reservations.langue,
      canal: reservations.canal, statut: reservations.statut, creeeLe: reservations.creeeLe, vueLe: reservations.vueLe,
    })
    .from(reservations);
  const creations = await tx
    .select({ id: journal.objetId, details: journal.details })
    .from(journal)
    .where(and(eq(journal.objet, "reservation"), inArray(journal.action, ["creee", "demande_creee"])));
  const marques = new Map(creations.map((c) => [c.id, (c.details as { marque?: "assistant" | "reprise" }).marque]));

  const recues = await tx
    .select({ id: demandes.id, recueLe: demandes.recueLe, reponduLe: demandes.reponduLe, envoi: demandes.envoi, valideePar: demandes.valideePar })
    .from(demandes);
  const traces = await tx
    .select({ id: journal.objetId, action: journal.action, details: journal.details, le: journal.le })
    .from(journal)
    .where(and(eq(journal.objet, "demande"), inArray(journal.action, ["recue", "reponse_validee", "repondue_telephone"])))
    .orderBy(asc(journal.le));
  // Par demande et par action, la dernière ligne l'emporte : une réponse validée deux fois compte une fois.
  const parDemande = new Map<string, Map<string, LigneDemande>>();
  for (const t of traces) {
    if (!parDemande.has(t.id)) parDemande.set(t.id, new Map());
    parDemande.get(t.id)!.set(t.action, { le: t.le, details: t.details as DetailsDemande });
  }

  const questions = await tx.select({ le: journal.le }).from(journal).where(and(eq(journal.objet, "cave"), eq(journal.action, "assistant_question")));
  // L'auteur d'une personne de l'équipe s'écrit « Nom <adresse> » (src/app/acces.ts). Une adresse seule est quelqu'un d'une autre cave.
  const gestes = await tx.select({ le: journal.le }).from(journal).where(like(journal.auteur, "% <%>"));

  return {
    ouverteLe: cave.creeeLe,
    reservations: lignes.map(({ id, ...r }) => ({ ...r, marque: marques.get(id) ?? null })),
    demandes: recues.map((d) => {
      const siennes = parDemande.get(d.id);
      const recue = siennes?.get("recue")?.details;
      return { recueLe: d.recueLe, source: recue?.source ?? null, brouillon: recue?.brouillon ?? null, reponse: reponseDe(d, siennes) };
    }),
    questions: questions.map((q) => q.le),
    gestes: gestes.map((g) => g.le),
  };
}

export async function bilanDuMois(slug: string, mois: string, { b, maintenant = new Date() }: { b?: Base; maintenant?: Date } = {}): Promise<{ bilan: Bilan; texte: string }> {
  const cave = await trouverCave(slug, b);
  if (!cave) throw new Error(`Cave inconnue : ${slug}`);
  const refus = refusMois(mois, cave.creeeLe, maintenant);
  if (refus) throw new Error(refus);
  const bilan = calculerBilan(await avecCave(cave.id, (tx) => lire(tx, cave), b), mois, maintenant);
  return { bilan, texte: texteBilan(cave.nom, bilan) };
}
