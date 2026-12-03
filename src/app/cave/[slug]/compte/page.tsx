import { Lien } from "@/composants/attente";
import { sessionCourante } from "@/app/acces";
import { LIBELLES_ROLE, DESCRIPTIONS_ROLE, pageDeDepart } from "@/domaine/connexion/regles";
import { seDeconnecter } from "@/app/connexion/actions";
import { caveOu404 } from "../donnees";

export const metadata = { title: "Mon compte · EnCave" };

/** Qui est connecté, son rôle, ses autres caves ; se déconnecter (D-075). Ouvert à tous les rôles. */
export default async function PageCompte({ params }: PageProps<"/cave/[slug]/compte">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const session = await sessionCourante();
  const autres = session?.acces.filter((a) => a.slug !== slug) ?? [];

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Mon compte</h1>
          <p className="sum">{cave.nom}</p>
        </div>
      </div>
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <div className="line">
              <span className="t">
                <b>{cave.acces.nom}</b>
                <span>{session?.email}</span>
              </span>
            </div>
            <div className="line">
              <span className="t">
                <b>{LIBELLES_ROLE[cave.acces.role]}</b>
                <span>{DESCRIPTIONS_ROLE[cave.acces.role]}</span>
              </span>
            </div>
          </section>
          {autres.length > 0 && (
            <section className="ec-card">
              <h2 className="ec-card-title">Mes autres caves</h2>
              {autres.map((a) => (
                <Lien key={a.slug} className="line" href={pageDeDepart(a.slug, a.role)}>
                  <span className="t">
                    <b>{a.caveNom}</b>
                    <span>{LIBELLES_ROLE[a.role]}</span>
                  </span>
                </Lien>
              ))}
            </section>
          )}
          <form action={seDeconnecter}>
            <button type="submit" className="ec-btn ec-btn--block">
              Se déconnecter
            </button>
          </form>
        </section>
      </div>
    </>
  );
}
