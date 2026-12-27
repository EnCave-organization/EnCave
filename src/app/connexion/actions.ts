"use server";
/**
 * Se connecter avec un code reçu par e-mail, et se déconnecter (D-075).
 */
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { confirmerEnvoiCode, demanderCode, fermerSession, verifierCode, type Acces } from "@/db/connexion";
import {
  CODE_VALIDITE_MINUTES,
  COOKIE_CONNEXION,
  COOKIE_SESSION,
  PAGE_VALIDER,
  SESSION_JOURS,
  codeAffiche,
  emailValide,
  nettoyerCode,
  normaliserEmail,
  pageDeDepart,
  suiteSure,
} from "@/domaine/connexion/regles";
import { adresseIp } from "@/domaine/module/regles";
import { envoyerCode } from "./envoi";
import { attenteDe, lireAttente } from "./attente";
import { cheminDe } from "./textes";

const securise = process.env.NODE_ENV === "production";

function avecSuite(chemin: string, suite: string | null, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ ...extra, ...(suite ? { suite } : {}) });
  const q = p.toString();
  return q ? `${chemin}?${q}` : chemin;
}

export async function demanderCodeAction(fd: FormData) {
  const suite = suiteSure(String(fd.get("suite") ?? ""));
  const chemin = cheminDe(String(fd.get("depuis") ?? ""));
  const email = normaliserEmail(String(fd.get("email") ?? ""));
  if (!emailValide(email)) redirect(avecSuite(chemin, suite, { erreur: "email" }));
  const r = await demanderCode(email, { ip: adresseIp(await headers()) });
  // Sans code à l'écran, une adresse en « .example » n'a aucune boîte : l'e-mail finirait chez Sam (mode test) ou rebondirait.
  if (r.etat === "sans_boite") redirect(avecSuite(chemin, suite, { erreur: "email" }));
  if (r.etat === "trop_de_codes") redirect(avecSuite(chemin, suite, { erreur: "trop" }));
  const affiche = codeAffiche(r.acces, email, process.env);
  const envoi = affiche ? "retenu" : await envoyerCode(email, r.code);
  if (envoi === "envoye") await confirmerEnvoiCode(r.id);
  if (envoi === "echec") redirect(avecSuite(chemin, suite, { erreur: "envoi" }));
  // D-099 : un seul écran pour une adresse connue et une inconnue. Seul le code d'une cave fictive
  // (ou d'une adresse d'essai en mode essai) s'affiche ; le cookie a la même forme dans tous les autres cas.
  (await cookies()).set(COOKIE_CONNEXION, JSON.stringify(attenteDe(email, r, envoi)), {
    httpOnly: true,
    secure: securise,
    sameSite: "lax",
    path: "/",
    maxAge: CODE_VALIDITE_MINUTES * 60,
  });
  redirect(avecSuite(chemin, suite, { etape: "code" }));
}

function destination(acces: Acces[], suite: string | null): string {
  if (suite && acces.some((a) => suite.startsWith(`/cave/${a.slug}/`) || suite === `/cave/${a.slug}`)) return suite;
  if (acces.length === 1) return pageDeDepart(acces[0].slug);
  return "/connexion/caves";
}

export async function verifierCodeAction(fd: FormData) {
  const suite = suiteSure(String(fd.get("suite") ?? ""));
  const chemin = cheminDe(String(fd.get("depuis") ?? ""));
  const pot = await cookies();
  const attente = lireAttente(pot.get(COOKIE_CONNEXION)?.value);
  if (!attente) redirect(avecSuite(chemin, suite, { erreur: "expire" }));
  const r = await verifierCode(attente.email, nettoyerCode(String(fd.get("code") ?? "")));
  if (r.etat === "faux") redirect(avecSuite(chemin, suite, { etape: "code", erreur: "faux", restants: String(r.essaisRestants) }));
  if (r.etat === "expire") {
    pot.delete(COOKIE_CONNEXION);
    redirect(avecSuite(chemin, suite, { erreur: "expire" }));
  }
  pot.delete(COOKIE_CONNEXION);
  pot.set(COOKIE_SESSION, r.jeton, { httpOnly: true, secure: securise, sameSite: "lax", path: "/", maxAge: SESSION_JOURS * 86_400 });
  // EnCave n'a pas forcément de cave à elle. La page vérifie elle-même le droit.
  if (suite === PAGE_VALIDER) redirect(suite);
  // Adresse confirmée sans aucune cave : « Ouvrir ma cave » (D-099).
  if (!r.session.acces.length) redirect("/inscription/cave");
  redirect(destination(r.session.acces, suite));
}

export async function seDeconnecter() {
  const pot = await cookies();
  const jeton = pot.get(COOKIE_SESSION)?.value;
  if (jeton) await fermerSession(jeton);
  pot.delete(COOKIE_SESSION);
  redirect("/connexion?fait=deconnecte");
}
