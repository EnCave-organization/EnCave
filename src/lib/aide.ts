import { emailValide } from "@/domaine/connexion/email";
import { numeroComposable } from "@/domaine/reservations/regles";

type Moyen = { texte: string; lien: string } | null;
export type Aide = { telephone: Moyen; whatsapp: Moyen; email: Moyen; delai: string | null };

/** « Un souci ? » — Qui la cave peut joindre, d'après la configuration (docs/technique/infrastructure.md). Rien de valable : `null`, et rien ne s'affiche.
 * Une cave de démonstration s'ouvre à tout le monde : elle ne montre que l'e-mail, déjà public sur la vitrine, jamais un numéro. */
export function lireAide({ demonstration }: { demonstration: boolean }, env: Record<string, string | undefined> = process.env): Aide | null {
  const lire = (cle: string) => env[cle]?.trim() ?? "";
  const moyen = (texte: string, lien: string | null | false): Moyen => (lien ? { texte, lien } : null);
  const tel = demonstration ? "" : lire("ENCAVE_AIDE_TELEPHONE");
  const wa = demonstration ? "" : lire("ENCAVE_AIDE_WHATSAPP");
  const mail = lire("NEXT_PUBLIC_CONTACT_EMAIL");
  const telephone = moyen(tel, numeroComposable(tel) && `tel:${numeroComposable(tel)}`);
  const whatsapp = moyen(wa, numeroComposable(wa) && `https://wa.me/${numeroComposable(wa)!.slice(1)}`);
  const email = moyen(mail, emailValide(mail) && `mailto:${mail}`);
  return telephone || whatsapp || email ? { telephone, whatsapp, email, delai: lire("ENCAVE_AIDE_DELAI") || null } : null;
}
