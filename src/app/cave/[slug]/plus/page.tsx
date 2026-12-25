import { ChevronRight, LifeBuoy, UserRound } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireAide } from "@/lib/aide";
import { caveOu404 } from "../donnees";
import { ONGLETS_TELEPHONE, sectionsDe } from "../sections";

export const metadata = { title: "Plus · EnCave" };

/** Sur téléphone, tout ce qui n'a pas d'onglet (maquette : plus). */
export default async function PagePlus({ params }: PageProps<"/cave/[slug]/plus">) {
  const { slug } = await params;
  const cave = await caveOu404(slug, "agenda");
  const { sections, bas } = sectionsDe(cave, cave.acces.role);
  const reste = [...sections.slice(ONGLETS_TELEPHONE), ...bas];
  const lignes = [
    ...reste.map((s) => ({ href: `/cave/${slug}/${s.chemin}`, libelle: s.libelle, icone: s.icone })),
    { href: `/cave/${slug}/compte`, libelle: "Mon compte", icone: UserRound },
    ...(lireAide(cave) ? [{ href: `/cave/${slug}/aide`, libelle: "Un souci ?", icone: LifeBuoy }] : []),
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
