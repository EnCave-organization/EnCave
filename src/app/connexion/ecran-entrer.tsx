import { VeilleBrouillons } from "../cave/[slug]/reservations/brouillons";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Logo } from "@/composants/logo";
import { SaisieCode } from "@/composants/saisie-code";
import { emailConnecte, sessionCourante } from "@/app/acces";
import { CODE_CHIFFRES, CODE_VALIDITE_MINUTES, COOKIE_CONNEXION, SESSION_JOURS, pageDeDepart, suiteSure } from "@/domaine/connexion/regles";
import { demanderCodeAction, verifierCodeAction } from "./actions";
import { lireAttente } from "./attente";
import { cheminDe, ERREURS, type Depuis } from "./textes";
import { phraseInscription } from "@/lib/offre-commerciale";
import { messageDe } from "@/lib/message";

type Parametres = Record<string, string | string[] | undefined>;

/**
 * L'écran « Entrer » (D-099) : une adresse e-mail, puis le code. Le même pour se connecter et pour ouvrir sa cave :
 * une adresse sans cave continue vers « Ouvrir ma cave » après le code, sans que l'écran ait dit si elle est connue.
 */
export async function EcranEntrer({ depuis, q }: { depuis: Depuis; q: Parametres }) {
  const chemin = cheminDe(depuis);
  const suite = suiteSure(typeof q.suite === "string" ? q.suite : null);
  const session = await sessionCourante();
  if (session && q.etape !== "code") {
    if (session.acces.length === 1) redirect(suite ?? pageDeDepart(session.acces[0].slug));
    redirect("/connexion/caves");
  }
  // Adresse déjà confirmée mais sans cave : on reprend à « Ouvrir ma cave » (sauf si elle veut changer d'adresse).
  if (!session && !q.etape && !q.changer && !q.email && (await emailConnecte())) redirect("/inscription/cave");
  const attente = q.etape === "code" ? lireAttente((await cookies()).get(COOKIE_CONNEXION)?.value) : null;
  const erreur = messageDe(ERREURS, q.erreur);
  const restants = typeof q.restants === "string" ? Number(q.restants) : null;
  const faux = q.erreur === "faux" ? `Ce n'est pas le bon code.${restants ? ` Encore ${restants} essai${restants > 1 ? "s" : ""}.` : ""}` : undefined;

  return (
    <main className="connexion inscription">
      <div className="connexion-boite">
        <p className="mark"><Logo complet /></p>
        {attente ? (
          <>
            <p className="eyebrow">Code par e-mail</p>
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
                Un code de {CODE_CHIFFRES} chiffres vient de partir pour <b>{attente.email}</b>. Il est valable {CODE_VALIDITE_MINUTES} minutes.
              </p>
            )}
            <form action={verifierCodeAction} className="form">
              {suite && <input type="hidden" name="suite" value={suite} />}
              <input type="hidden" name="depuis" value={depuis} />
              <SaisieCode key={faux ?? "neuf"} erreur={faux} />
              <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
                Entrer
                <Icone icone={ArrowRight} />
              </button>
              <AttenteEnvoi />
            </form>
            <p className="muted">
              <a className="ec-btn ec-btn--quiet" href={`${chemin}?${new URLSearchParams({ ...(suite && { suite }), email: attente.email })}`}>
                Changer d&apos;adresse ou recevoir un nouveau code
              </a>
            </p>
          </>
        ) : (
          <>
            <p className="eyebrow">Se connecter ou ouvrir sa cave</p>
            <h1 className="title-page">{depuis === "inscription" ? "Ouvre ta cave" : "Entre dans ta cave"}</h1>
            <p className="sum">Sans mot de passe : tu reçois un code de {CODE_CHIFFRES} chiffres par e-mail.</p>
            {q.fait === "deconnecte" && (
              <div className="banner banner--info" role="status">
                <VeilleBrouillons deconnexion />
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
              <input type="hidden" name="depuis" value={depuis} />
              <label className="ec-field">
                <span className="ec-label">Adresse e-mail</span>
                <input
                  className="ec-input"
                  type="email"
                  name="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="toi@ta-cave.ch"
                  required
                  autoFocus
                  defaultValue={typeof q.email === "string" ? q.email : undefined}
                />
              </label>
              <button type="submit" className="ec-btn ec-btn--primary ec-btn--block">
                Recevoir mon code
                <Icone icone={ArrowRight} />
              </button>
              <AttenteEnvoi />
            </form>
            <p className="quiet">
              Tu as déjà une cave ou tu veux en ouvrir une : le chemin est le même. Tu restes connecté {SESSION_JOURS} jours sur cet appareil. {phraseInscription()}
            </p>
          </>
        )}
      </div>
    </main>
  );
}
