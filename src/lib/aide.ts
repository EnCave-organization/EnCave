import { emailValide } from "@/domaine/connexion/email";
import { normaliserContact, refusContact } from "@/domaine/reservations/regles";

type Moyen = { texte: string; lien: string } | null;
export type Aide = { telephone: Moyen; whatsapp: Moyen; email: Moyen; delai: string | null };

const CHIFFRES_MAX = 15; // norme E.164

/** Le numéro au format international (« +4127… »), ou rien s'il est mal formé. */
function numero(texte: string): string | null {
  if (!/^\+?[\d\s().\/-]+$/.test(texte) || refusContact(texte)) return null;
  const { telephone } = normaliserContact(texte);
  return telephone && telephone.length <= CHIFFRES_MAX + 1 ? telephone : null;
}

/** « Un souci ? » — Qui la cave peut joindre, d'après la configuration (docs/technique/infrastructure.md). Rien de valable : `null`, et rien ne s'affiche. */
export function lireAide(env: Record<string, string | undefined> = process.env): Aide | null {
  const lire = (cle: string) => env[cle]?.trim() ?? "";
  const moyen = (texte: string, lien: string | null | false): Moyen => (lien ? { texte, lien } : null);
  const tel = lire("ENCAVE_AIDE_TELEPHONE");
  const wa = lire("ENCAVE_AIDE_WHATSAPP");
  const mail = lire("NEXT_PUBLIC_CONTACT_EMAIL");
  const telephone = moyen(tel, numero(tel) && `tel:${numero(tel)}`);
  const whatsapp = moyen(wa, numero(wa) && `https://wa.me/${numero(wa)!.slice(1)}`);
  const email = moyen(mail, emailValide(mail) && `mailto:${mail}`);
  return telephone || whatsapp || email ? { telephone, whatsapp, email, delai: lire("ENCAVE_AIDE_DELAI") || null } : null;
}
