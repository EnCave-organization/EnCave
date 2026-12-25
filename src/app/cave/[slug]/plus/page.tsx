import { ChevronRight, LifeBuoy, UserRound } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireAide } from "@/lib/aide";
import { peutAcceder } from "@/domaine/connexion/regles";
import { caveOu404 } from "../donnees";
import { BAS, ONGLETS_TELEPHONE, SECTIONS } from "../sections";

export const metadata = { title: "Plus · EnCave" };

/** Sur téléphone, tout ce qui n'a pas d'onglet (maquette : plus). */
export default async function PagePlus({ params }: PageProps<"/cave/[slug]/plus">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const role = cave.acces.role;
  const reste = [...SECTIONS.filter((s) => peutAcceder(role, s.partie)).slice(ONGLETS_TELEPHONE), ...BAS.filter((s) => peutAcceder(role, s.partie))];
  const lignes = [
    ...reste.map((s) => ({ href: `/cave/${slug}/${s.chemin}`, libelle: s.libelle, icone: s.icone })),
    { href: `/cave/${slug}/compte`, libelle: "Mon compte", icone: UserRound },
    ...(lireAide() ? [{ href: `/cave/${slug}/aide`, libelle: "Un souci ?", icone: LifeBuoy }] : []),
  ];
  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">{cave.nom}</h1>
          <p className="sum">
            {cave.acces.nom}
          </p>
        </div>
      </div>
      <ul className="ec-list" style={{ marginTop: "var(--space-4)" }}>
        {lignes.map((l) => (
          <li key={l.href} className="ec-row tr">
            <Icone icone={l.icone} />
            <Lien className="cover ec-row-title" href={l.href} style={{ flex: 1 }}>
              {l.libelle}
            </Lien>
            <Icone icone={ChevronRight} />
          </li>
        ))}
      </ul>
    </>
  );
}
