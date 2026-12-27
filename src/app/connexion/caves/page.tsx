import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { sessionCourante } from "@/app/acces";
import { LIBELLES_ROLE, pageDeDepart } from "@/domaine/connexion/regles";
import { Logo } from "@/composants/logo";

export const metadata = { title: "Choisir la cave · EnCave" };

/** Une adresse qui sert plusieurs caves choisit laquelle ouvrir. */
export default async function PageChoixCave() {
  const session = await sessionCourante();
  if (!session) redirect("/connexion");
  return (
    <main className="connexion">
      <div className="connexion-boite">
        <p className="mark"><Logo complet /></p>
        <h1 className="title-page">Quelle cave ?</h1>
        <div className="ec-card">
          {session.acces.map((a) => (
            <Lien key={a.slug} className="line" href={pageDeDepart(a.slug)}>
              <span className="t">
                <b>{a.caveNom}</b>
                <span>{LIBELLES_ROLE[a.role]}</span>
              </span>
              <Icone icone={ChevronRight} />
            </Lien>
          ))}
        </div>
      </div>
    </main>
  );
}
