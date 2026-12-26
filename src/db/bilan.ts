/** E4.8 et D-152 — Ce que le bilan du mois lit, en une transaction de la cave. Les règles sont dans `src/domaine/bilan/regles.ts`. */
import { and, asc, eq, inArray, like } from "drizzle-orm";
import { calculerBilan, refusMois, texteBilan, type Bilan, type DemandeBilan, type DonneesBilan, type GenreReponse } from "@/domaine/bilan/regles";
import { chiffresCourriel, composerBilan } from "@/domaine/bilan/courriel";
import { ajouterJours, dateLocale } from "@/domaine/calendrier/heure";
import { avecCave, type Base, type Transaction } from "./client";
import { trouverCave, type Cave } from "./offres";
import { demandes, journal, messagesCave, reservations } from "./schema";

type DetailsDemande = { source?: "collee" | "recue"; brouillon?: boolean; origine?: "main" | "assistant"; modifiee?: boolean };
type LigneDemande = { le: Date; details: DetailsDemande };

type EnvoiDemande = Pick<typeof demandes.$inferSelect, "canal" | "reponduLe" | "envoi" | "erreurEnvoi" | "valideePar">;

/**
 * La réponse est arrivée au visiteur : envoyée par EnCave (ou simulée, en mode essai), ou copiée par la cave dans son WhatsApp.
 * Une réponse automatique bloquée n'a été validée par personne : rien ne dit qu'elle est partie. Sans raison du blocage, c'est un visiteur
 * effacé, dont l'envoi avait peut-être échoué (`effacerVisiteur`) : dans le doute, elle ne compte pas.
 */
function estPartie(d: EnvoiDemande): boolean {
  if (d.envoi === "envoye" || d.envoi === "simule") return true;
  return d.envoi === "bloque" && d.canal === "whatsapp" && d.valideePar !== "automatique" && d.erreurEnvoi !== null;
}

function reponseDe(d: EnvoiDemande, traces: Map<string, LigneDemande> | undefined): DemandeBilan["reponse"] {
  if (d.reponduLe && estPartie(d)) {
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
    .select({ id: demandes.id, recueLe: demandes.recueLe, canal: demandes.canal, reponduLe: demandes.reponduLe, envoi: demandes.envoi, erreurEnvoi: demandes.erreurEnvoi, valideePar: demandes.valideePar })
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

/** Le bilan part le 1er ; une tâche du soir manquée se rattrape jusqu'à ce jour du mois. */
const DERNIER_JOUR = 3;

/**
 * E4.8 — Prépare le bilan du mois écoulé, une seule fois par cave et par mois. Rend vrai si un message attend l'envoi.
 * Les chiffres sont gardés avec le message : un nouvel essai envoie les mêmes.
 */
export async function preparerBilan(cave: Cave, maintenant: Date, b?: Base): Promise<boolean> {
  const aujourdhui = dateLocale(maintenant);
  if (Number(aujourdhui.slice(8, 10)) > DERNIER_JOUR || cave.validation !== "validee" || !cave.bilanDuMois) return false;
  const mois = ajouterJours(`${aujourdhui.slice(0, 7)}-01`, -1).slice(0, 7);
  if (refusMois(mois, cave.creeeLe, maintenant)) return false;
  const jour = `${mois}-01`;
  return avecCave(
    cave.id,
    async (tx) => {
      if (await tx.$count(messagesCave, and(eq(messagesCave.type, "bilan"), eq(messagesCave.jour, jour)))) return false;
      const details = chiffresCourriel(calculerBilan(await lire(tx, cave), mois, maintenant), { assistant: cave.assistantActif });
      if (!composerBilan(details)) return false;
      const ajout = await tx.insert(messagesCave).values({ caveId: cave.id, type: "bilan", jour, details }).onConflictDoNothing().returning({ id: messagesCave.id });
      return ajout.length > 0;
    },
    b,
  );
}
