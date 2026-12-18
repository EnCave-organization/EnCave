/**
 * E6.1 — Le WhatsApp de la cave relié à EnCave (D-112) : relier, délier, retrouver la cave d'un message,
 * lire le jeton (chiffré), et noter quand la cave a répondu elle-même depuis son téléphone.
 */
import { and, eq, inArray } from "drizzle-orm";
import { avecCave, sansCave, type Base, type Transaction } from "./client";
import { caves, demandes, journal, whatsappJetons } from "./schema";
import type { Cave } from "./offres";
import { ETATS_A_TRAITER } from "@/domaine/demandes/regles";
import { chiffrer, dechiffrer } from "@/domaine/whatsapp/regles";

export class NumeroDejaRelie extends Error {}

export async function relierWhatsApp(caveId: string, r: { numeroId: string; numero: string; compte: string; jeton: string; cle: Buffer }, b?: Base): Promise<void> {
  const [autre] = await sansCave((tx) => tx.select({ id: caves.id }).from(caves).where(eq(caves.whatsappNumeroId, r.numeroId)), b);
  if (autre && autre.id !== caveId) throw new NumeroDejaRelie("Ce numéro WhatsApp est déjà relié à une autre cave.");
  await avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ whatsappNumeroId: r.numeroId, whatsappNumero: r.numero, whatsappCompte: r.compte }).where(eq(caves.id, caveId));
      const jeton = chiffrer(r.jeton, r.cle);
      await tx.insert(whatsappJetons).values({ caveId, jeton }).onConflictDoUpdate({ target: whatsappJetons.caveId, set: { jeton, creeLe: new Date() } });
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "whatsapp_relie", details: { numero: r.numero } });
    },
    b,
  );
}

/** La cave reprend son WhatsApp : EnCave oublie le numéro et le jeton. (Chez Meta, elle se retire dans son application.) */
export async function delierWhatsApp(caveId: string, b?: Base): Promise<void> {
  await avecCave(
    caveId,
    async (tx) => {
      await tx.update(caves).set({ whatsappNumeroId: null, whatsappNumero: null, whatsappCompte: null }).where(eq(caves.id, caveId));
      await tx.delete(whatsappJetons).where(eq(whatsappJetons.caveId, caveId));
      await tx.insert(journal).values({ caveId, objet: "cave", objetId: caveId, action: "whatsapp_delie", details: {} });
    },
    b,
  );
}

/** La cave à qui appartient ce numéro (l'identifiant Meta reçu avec chaque message). */
export async function caveDuNumero(numeroId: string, b?: Base): Promise<Cave | null> {
  const [c] = await sansCave((tx) => tx.select().from(caves).where(eq(caves.whatsappNumeroId, numeroId)), b);
  return c ?? null;
}

/** Le jeton en clair, lu dans la transaction de la cave. `null` : pas relié, ou la clé a changé. */
export async function jetonWhatsApp(tx: Transaction, cle: Buffer | null): Promise<string | null> {
  if (!cle) return null;
  const [j] = await tx.select({ jeton: whatsappJetons.jeton }).from(whatsappJetons);
  if (!j) return null;
  try {
    return dechiffrer(j.jeton, cle);
  } catch {
    return null;
  }
}

export function lireJetonWhatsApp(caveId: string, cle: Buffer | null, b?: Base): Promise<string | null> {
  return avecCave(caveId, (tx) => jetonWhatsApp(tx, cle), b);
}

/** Meta renvoie parfois le même message : déjà reçu, on ne relit pas (ni ne paie l'IA) une seconde fois. */
export async function dejaRecu(caveId: string, idExterne: string, b?: Base): Promise<boolean> {
  const [d] = await avecCave(caveId, (tx) => tx.select({ id: demandes.id }).from(demandes).where(eq(demandes.idExterne, idExterne)).limit(1), b);
  return !!d;
}

/**
 * Coexistence : la cave a écrit au visiteur depuis son application WhatsApp. Ses demandes WhatsApp encore à traiter
 * passent à « Répondu » : l'assistant ne lui propose plus d'y répondre une seconde fois.
 */
export async function noterReponseDuTelephone(caveId: string, numero: string, b?: Base): Promise<number> {
  return avecCave(
    caveId,
    async (tx) => {
      const faites = await tx
        .update(demandes)
        .set({ etat: "repondue", valideePar: "son téléphone", modifieeLe: new Date() })
        .where(and(eq(demandes.canal, "whatsapp"), eq(demandes.expediteurContact, numero), inArray(demandes.etat, [...ETATS_A_TRAITER])))
        .returning({ id: demandes.id });
      if (faites.length)
        await tx.insert(journal).values(faites.map((d) => ({ caveId, objet: "demande", objetId: d.id, action: "repondue_telephone", details: {} })));
      return faites.length;
    },
    b,
  );
}
