import { AttenteEnvoi } from "@/composants/attente";
import { Toast } from "@/composants/toast";
import { listerMembres } from "@/db/connexion";
import { DESCRIPTIONS_ROLE, LIBELLES_ROLE, ROLES } from "@/domaine/connexion/regles";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { ajouterMembreAction, changerRoleAction, retirerMembreAction } from "./actions";

export const metadata = { title: "Équipe · Réglages · EnCave" };

const FAITS: Record<string, string> = { ajoute: "Personne ajoutée.", role: "Rôle changé.", retire: "Personne retirée." };

/** Section 9 — Réglages, Équipe : propriétaire, bureau, accueil. Chacun se connecte avec son adresse e-mail. */
export default async function PageEquipe({ params, searchParams }: PageProps<"/cave/[slug]/reglages/equipe">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "equipe");
  const membres = await listerMembres(cave.id);
  const erreur = typeof q.erreur === "string" ? q.erreur : undefined;
  const fait = typeof q.fait === "string" ? FAITS[q.fait] : undefined;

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
                        Changer
                      </button>
                    </form>
                  </span>
                  {m.id !== cave.acces.membreId && (
                    <form action={retirerMembreAction.bind(null, slug, m.id)}>
                      <button type="submit" className="ec-btn" aria-label={`Retirer ${m.nom}`}>
                        Retirer
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </div>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Ajouter une personne</h2>
            <form action={ajouterMembreAction.bind(null, slug)} className="form equipe-ajout">
              <label className="ec-field">
                <span className="ec-label">Nom</span>
                <input className="ec-input" name="nom" required autoComplete="off" />
              </label>
              <label className="ec-field">
                <span className="ec-label">Adresse e-mail</span>
                <input className="ec-input" type="email" name="email" required autoComplete="off" />
              </label>
              <fieldset className="ec-field">
                <legend className="ec-label">Rôle</legend>
                {ROLES.map((r) => (
                  <label key={r} className="radio-ligne">
                    <input type="radio" name="role" value={r} defaultChecked={r === "bureau"} />
                    <span>
                      <b>{LIBELLES_ROLE[r]}</b> · {DESCRIPTIONS_ROLE[r]}
                    </span>
                  </label>
                ))}
              </fieldset>
              <button type="submit" className="ec-btn ec-btn--primary">
                Ajouter
              </button>
              <AttenteEnvoi />
              <span className="ec-help">Dis-lui d&apos;ouvrir EnCave et d&apos;entrer son adresse : un code lui arrive par e-mail.</span>
            </form>
          </section>
        </aside>
      </div>
      {fait && <Toast texte={fait} />}
    </>
  );
}
