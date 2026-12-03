import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { analyseurOpenRouter } from "@/connecteurs/openrouter/assistant";
import { DemandeRefusee, expedierReponses, recevoirDemande } from "@/db/demandes";
import { trouverCave } from "@/db/offres";
import { CANAUX_DEMANDE } from "@/domaine/demandes/choix";

/**
 * E6.1 — La porte d'entrée des messages, prête pour la boîte e-mail et WhatsApp reliées (transfert d'e-mails,
 * webhook de Meta, via un service qui poste ici). Dormante tant que `ENCAVE_SECRET_ENTRANT` n'est pas réglé.
 */
export const maxDuration = 60;

/** Comparer le secret en temps constant (empreintes de même longueur). */
const memeTexte = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

const schema = z.object({
  cave: z.string().min(1).max(100),
  canal: z.enum(CANAUX_DEMANDE),
  nom: z.string().max(200).default(""),
  contact: z.string().min(3).max(200),
  sujet: z.string().max(500).default(""),
  texte: z.string().min(1).max(20_000),
});

export async function POST(req: Request) {
  const secret = process.env.ENCAVE_SECRET_ENTRANT;
  if (!secret || !memeTexte(req.headers.get("authorization") ?? "", `Bearer ${secret}`)) return new Response("Non autorisé.", { status: 401 });
  const lu = schema.safeParse(await req.json().catch(() => null));
  if (!lu.success) return new Response("Message incomplet.", { status: 400 });
  const cave = await trouverCave(lu.data.cave);
  if (!cave) return new Response("Cave inconnue.", { status: 404 });
  try {
    const r = await recevoirDemande(cave, { canal: lu.data.canal, expediteurNom: lu.data.nom, expediteurContact: lu.data.contact, sujet: lu.data.sujet, texte: lu.data.texte }, { analyseur: analyseurOpenRouter });
    if (!r.ignoree && r.envoiAuto) await expedierReponses(cave.id);
    return Response.json(r.ignoree ? { ignoree: true } : { id: r.id, etat: r.etat });
  } catch (e) {
    if (e instanceof DemandeRefusee) return new Response(e.message, { status: 400 });
    throw e;
  }
}
