import { AttenteEnvoi, Lien } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";
import { Copier } from "@/composants/copier";
import { adresseApp } from "@/db/notifications";
import { Toast } from "@/composants/toast";
import { listerMembres } from "@/db/connexion";
import { DESCRIPTIONS_ROLE, LIBELLES_ROLE, MESSAGES_EQUIPE, ROLE_PAR_DEFAUT, ROLES } from "@/domaine/connexion/regles";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { ajouterMembreAction, changerRoleAction, retirerMembreAction } from "./actions";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Équipe · Réglages · EnCave" };

const FAITS: Record<string, string> = { ajoute: "Personne ajoutée.", role: "Rôle changé.", retire: "Personne retirée." };

/** Section 9 — Réglages, Équipe : propriétaire, bureau, accueil. Chacun se connecte avec son adresse e-mail. */
export default async function PageEquipe({ params, searchParams }: PageProps<"/cave/[slug]/reglages/equipe">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "equipe");
  const membres = await listerMembres(cave.id);
  const erreur = messageDe<string>(MESSAGES_EQUIPE, q.erreur);
  const fait = messageDe(FAITS, q.fait);
  const connexion = `${adresseApp()}/connexion`;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Équipe</h1>
          <p className="sum">Chacun se connecte avec son adresse e-mail et voit ce que son rôle permet.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="equipe" role={cave.acces.role} />
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Qui entre dans la cave</h2>
            <div>
              {membres.map((m) => (
                <div className="line" key={m.id}>
                  <span className="t">
                    <b>
                      {m.nom}
                      {m.id === cave.acces.membreId ? " (toi)" : ""}
                    </b>
                    <span>{m.email}</span>
                    <form action={changerRoleAction.bind(null, slug, m.id)} className="equipe-role">
                      <label className="sr-only" htmlFor={`role-${m.id}`}>
                        Rôle de {m.nom}
                      </label>
                      <select id={`role-${m.id}`} name="role" defaultValue={m.role} className="ec-input" style={{ width: "auto" }}>
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {LIBELLES_ROLE[r]}
                          </option>
                        ))}
                      </select>
                      <button type="submit" className="ec-btn">
                        Changer le rôle
                      </button>
                    </form>
                  </span>
                  {m.id !== cave.acces.membreId &&
                    (q.retirer === m.id ? (
                      <form action={retirerMembreAction.bind(null, slug, m.id)} className="acts-ligne">
                        <Lien className="ec-btn" href={`/cave/${slug}/reglages/equipe`} replace scroll={false}>
                          Garder
                        </Lien>
                        <button type="submit" className="ec-btn ec-btn--danger">
                          Oui, retirer {m.nom}
                        </button>
                      </form>
                    ) : (
                      <Lien className="ec-btn" href={`/cave/${slug}/reglages/equipe?retirer=${m.id}`} replace scroll={false} aria-label={`Retirer ${m.nom}`}>
                        Retirer
                      </Lien>
                    ))}
                </div>
              ))}
            </div>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">L&apos;adresse à donner</h2>
            <div className="snippet">
              <code>{connexion}</code>
              <Copier texte={connexion} libelle="Copier l'adresse de connexion" />
            </div>
            <span className="ec-help">La même pour toute l&apos;équipe, à ouvrir sur le téléphone ou l&apos;ordinateur.</span>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Ajouter une personne</h2>
            <FormulaireGarde dedans action={ajouterMembreAction.bind(null, slug)} className="form equipe-ajout">
              <label className="ec-field">
                <span className="ec-label">Nom</span>
                <input className="ec-input" name="nom" required autoComplete="off" />
              </label>
              <label className="ec-field">
                <span className="ec-label">Adresse e-mail</span>
                <input className="ec-input" type="email" name="email" required autoComplete="off" />
              </label>
              {/* Retour de Sam (4.12.2026) : les boutons radio n'étaient pas clairs. Une carte par rôle,
                  qui dit ce qu'il permet ; « Accueil », le moins large, est choisi d'avance. */}
              <fieldset className="ec-field ec-choices-champ">
                <legend className="ec-label">Rôle</legend>
                <div className="ec-choices">
                  {ROLES.map((r) => (
                    <label key={r} className="ec-choice">
                      <input type="radio" name="role" value={r} defaultChecked={r === ROLE_PAR_DEFAUT} />
                      <b>{LIBELLES_ROLE[r]}</b>
                      <span>{DESCRIPTIONS_ROLE[r]}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="ec-btn ec-btn--primary">
                Ajouter
              </button>
              <AttenteEnvoi />
              <span className="ec-help">Puis donne-lui l&apos;adresse ci-dessous : elle y entre son e-mail et reçoit un code.</span>
            </FormulaireGarde>
          </section>
        </aside>
      </div>
      {fait && <Toast texte={fait} />}
    </>
  );
}
