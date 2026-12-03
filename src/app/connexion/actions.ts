"use server";
/**
 * Se connecter avec un code reçu par e-mail, et se déconnecter (D-075).
 */
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { demanderCode, fermerSession, verifierCode, type Acces } from "@/db/connexion";
import {
  CODE_VALIDITE_MINUTES,
  COOKIE_CONNEXION,
  COOKIE_SESSION,
  SESSION_JOURS,
  emailValide,
  nettoyerCode,
  normaliserEmail,
  pageDeDepart,
  suiteSure,
} from "@/domaine/connexion/regles";
import { envoyerCode } from "./envoi";
import { lireAttente, type Attente } from "./attente";

const securise = process.env.NODE_ENV === "production";

function avecSuite(chemin: string, suite: string | null, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ ...extra, ...(suite ? { suite } : {}) });
  const q = p.toString();
  return q ? `${chemin}?${q}` : chemin;
}

export async function demanderCodeAction(fd: FormData) {
  const suite = suiteSure(String(fd.get("suite") ?? ""));
  const email = normaliserEmail(String(fd.get("email") ?? ""));
  if (!emailValide(email)) redirect(avecSuite("/connexion", suite, { erreur: "email" }));
  const r = await demanderCode(email);
  if (r.etat === "trop_de_codes") redirect(avecSuite("/connexion", suite, { erreur: "trop" }));
  const attente: Attente = { email };
  if (r.etat === "envoye") {
    const envoi = await envoyerCode(email, r.code);
    if (envoi === "echec") redirect(avecSuite("/connexion", suite, { erreur: "envoi" }));
    // Cave fictive seulement : aucun e-mail ne part en mode essai, le code s'affiche (aucune vraie donnée derrière).
    if (r.acces.every((a) => a.demonstration)) attente.demo = r.code;
    else if (envoi === "retenu") attente.retenu = true;
  }
  // Adresse inconnue : même écran, pour ne pas dire qui a un accès.
  (await cookies()).set(COOKIE_CONNEXION, JSON.stringify(attente), {
    httpOnly: true,
    secure: securise,
    sameSite: "lax",
    path: "/",
    maxAge: CODE_VALIDITE_MINUTES * 60,
  });
  redirect(avecSuite("/connexion", suite, { etape: "code" }));
}

function destination(acces: Acces[], suite: string | null): string {
  if (suite && acces.some((a) => suite.startsWith(`/cave/${a.slug}/`) || suite === `/cave/${a.slug}`)) return suite;
  if (acces.length === 1) return pageDeDepart(acces[0].slug, acces[0].role);
  return "/connexion/caves";
}

export async function verifierCodeAction(fd: FormData) {
  const suite = suiteSure(String(fd.get("suite") ?? ""));
  const pot = await cookies();
  const attente = lireAttente(pot.get(COOKIE_CONNEXION)?.value);
  if (!attente) redirect(avecSuite("/connexion", suite, { erreur: "expire" }));
  const r = await verifierCode(attente.email, nettoyerCode(String(fd.get("code") ?? "")));
  if (r.etat === "faux") redirect(avecSuite("/connexion", suite, { etape: "code", erreur: "faux", restants: String(r.essaisRestants) }));
  if (r.etat === "expire") {
    pot.delete(COOKIE_CONNEXION);
    redirect(avecSuite("/connexion", suite, { erreur: "expire" }));
  }
  pot.delete(COOKIE_CONNEXION);
  pot.set(COOKIE_SESSION, r.jeton, { httpOnly: true, secure: securise, sameSite: "lax", path: "/", maxAge: SESSION_JOURS * 86_400 });
  redirect(destination(r.session.acces, suite));
}

export async function seDeconnecter() {
  const pot = await cookies();
  const jeton = pot.get(COOKIE_SESSION)?.value;
  if (jeton) await fermerSession(jeton);
  pot.delete(COOKIE_SESSION);
  redirect("/connexion?fait=deconnecte");
}
