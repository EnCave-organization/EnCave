import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Lien } from "@/composants/attente";
import { trouverCavePublique } from "@/db/offres";
import type { Section } from "@/domaine/module/conditions";
import { langueDuModule } from "@/domaine/module/regles";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import type { Langue } from "@/domaine/offres/choix";
import { Coquille } from "./commun";

type Cave = NonNullable<Awaited<ReturnType<typeof trouverCavePublique>>>;

/** Une page de texte de la cave (conditions, confidentialité), publique, dans la langue du visiteur. */
export async function PageTexte({
  slug,
  q,
  page,
  titre,
  sections,
}: {
  slug: string;
  q: Record<string, string | string[] | undefined>;
  page: "conditions" | "confidentialite";
  titre: (langue: Langue) => string;
  sections: (cave: Cave, langue: Langue) => Section[] | Promise<Section[]>;
}) {
  const cave = await trouverCavePublique(slug);
  if (!cave) notFound();
  const lang = typeof q.lang === "string" ? q.lang : undefined;
  const cadre = q.cadre === "1" ? "1" : undefined;
  const langue = langueDuModule(lang, (await headers()).get("accept-language"), cave.langues);
  const T = TEXTES_MODULE[langue];
  const retour = `/r/${slug}?${new URLSearchParams({ lang: langue, ...(cadre && { cadre }) })}`;
  return (
    <Coquille cave={cave} langue={langue} T={T} etat={{ lang: langue, cadre }} slug={slug} etape={null} chemin={`/r/${slug}/${page}`}>
      <Lien className="mod-retour" href={retour}>
        <Icone icone={ChevronLeft} taille={16} />
        {T.reserver}
      </Lien>
      <h1 className="mod-titre">{titre(langue)}</h1>
      <div className="mod-conditions">
        {(await sections(cave, langue)).map((s) => (
          <section key={s.titre}>
            <h2>{s.titre}</h2>
            {s.lignes.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </section>
        ))}
      </div>
    </Coquille>
  );
}
