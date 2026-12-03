import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AttenteEnvoi } from "@/composants/attente";
import { sessionCourante } from "@/app/acces";
import { CODE_CHIFFRES, CODE_VALIDITE_MINUTES, COOKIE_CONNEXION, SESSION_JOURS, pageDeDepart, suiteSure } from "@/domaine/connexion/regles";
import { demanderCodeAction, verifierCodeAction } from "./actions";
import { lireAttente } from "./attente";

export const metadata = { title: "Se connecter · EnCave" };

const ERREURS: Record<string, string> = {
  email: "Cette adresse e-mail n'est pas valable.",
  trop: "Trop de codes demandés pour cette adresse. Réessaie dans une heure.",
  envoi: "L'e-mail n'a pas pu partir. Réessaie dans un instant.",
  expire: `Ce code n'est plus valable : trop d'essais, ou plus de ${CODE_VALIDITE_MINUTES} minutes. Demande-en un nouveau.`,
};

/** Se connecter : une adresse e-mail, puis le code reçu. Pas de mot de passe à retenir (D-075). */
export default async function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  const q = await searchParams;
  const suite = suiteSure(typeof q.suite === "string" ? q.suite : null);
  const session = await sessionCourante();
  if (session && q.etape !== "code") {
    if (session.acces.length === 1) redirect(suite ?? pageDeDepart(session.acces[0].slug, session.acces[0].role));
    redirect("/connexion/caves");
  }
  const attente = q.etape === "code" ? lireAttente((await cookies()).get(COOKIE_CONNEXION)?.value) : null;
  const erreur = typeof q.erreur === "string" ? ERREURS[q.erreur] : undefined;
  const restants = typeof q.restants === "string" ? Number(q.restants) : null;

  return (
    <main className="connexion">
      <div className="connexion-boite">
        <p className="mark">EnCave</p>
        {attente ? (
          <>
            <h1 className="title-page">Ton code</h1>
            {attente.demo ? (
              <div className="banner banner--info" role="status">
                <span className="t">
                  <b>Cave de démonstration : ton code est {attente.demo.slice(0, 3)} {attente.demo.slice(3)}</b>
                  Pour une vraie cave, il arrive par e-mail.
                </span>
              </div>
            ) : attente.retenu ? (
              <div className="banner banner--attention" role="status">
                <span className="t">
                  <b>Mode essai : aucun e-mail ne part.</b>
                  Le code n&apos;arrivera pas tant que les envois ne sont pas ouverts.
                </span>
              </div>
            ) : (
              <p className="sum">
                Si <b>{attente.email}</b> a un accès, un code de {CODE_CHIFFRES} chiffres vient de partir. Il est valable {CODE_VALIDITE_MINUTES} minutes.
              </p>
            )}
            {q.erreur === "faux" && (
              <div className="banner banner--attention" role="alert">
                <span className="t">
                  Ce n&apos;est pas le bon code.{restants ? ` Encore ${restants} essai${restants > 1 ? "s" : ""}.` : ""}
                </span>
              </div>
            )}
            <form action={verifierCodeAction} className="form">
              {suite && <input type="hidden" name="suite" value={suite} />}
              <label className="ec-field">
                <span className="ec-label">Code reçu</span>
                <input
                  className="ec-input code-saisie"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9 ]*"
                  maxLength={CODE_CHIFFRES + 1}
                  required
                  autoFocus
                />
              </label>
              <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
                Entrer
              </button>
              <AttenteEnvoi />
            </form>
            <p className="muted">
              <a className="ec-btn ec-btn--quiet" href={`/connexion?${new URLSearchParams({ ...(suite && { suite }), email: attente.email })}`}>
                Changer d&apos;adresse ou recevoir un nouveau code
              </a>
            </p>
          </>
        ) : (
          <>
            <h1 className="title-page">Se connecter</h1>
            <p className="sum">Entre ton adresse e-mail : tu reçois un code, sans mot de passe à retenir.</p>
            {q.fait === "deconnecte" && (
              <div className="banner banner--info" role="status">
                <span className="t">Tu es déconnecté.</span>
              </div>
            )}
            {erreur && (
              <div className="banner banner--attention" role="alert">
                <span className="t">{erreur}</span>
              </div>
            )}
            <form action={demanderCodeAction} className="form">
              {suite && <input type="hidden" name="suite" value={suite} />}
              <label className="ec-field">
                <span className="ec-label">Adresse e-mail</span>
                <input className="ec-input" type="email" name="email" autoComplete="email" inputMode="email" required autoFocus defaultValue={typeof q.email === "string" ? q.email : undefined} />
              </label>
              <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
                Recevoir un code
              </button>
              <AttenteEnvoi />
            </form>
            <p className="quiet">Tu restes connecté {SESSION_JOURS} jours sur cet appareil. Sur un ordinateur partagé, déconnecte-toi en partant (Mon compte).</p>
          </>
        )}
      </div>
    </main>
  );
}
