import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Lien } from "@/composants/attente";
import { trouverCavePublique } from "@/db/offres";
import { offresDesConditions } from "@/db/en-ligne";
import { langueDuModule } from "@/domaine/module/regles";
import { sectionsConditions, titreConditions } from "@/domaine/module/conditions";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { Coquille } from "../commun";

export const metadata: Metadata = { title: "Conditions", referrer: "strict-origin-when-cross-origin" };

/**
 * TWINT (Stripe) — Mentions légales et conditions de réservation de la cave, publiques, dans la langue du visiteur.
 * C'est la page que Stripe lit pour valider TWINT : nom légal, forme, adresse, contact, prix en CHF, conditions.
 */
export default async function PageConditions({ params, searchParams }: PageProps<"/r/[slug]/conditions">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await trouverCavePublique(slug);
  if (!cave) notFound();
  const lang = typeof q.lang === "string" ? q.lang : undefined;
  const cadre = q.cadre === "1" ? "1" : undefined;
  const langue = langueDuModule(lang, (await headers()).get("accept-language"), cave.langues);
  const T = TEXTES_MODULE[langue];
  const sections = sectionsConditions(cave, await offresDesConditions(cave, langue), langue);
  const retour = `/r/${slug}?${new URLSearchParams({ lang: langue, ...(cadre && { cadre }) })}`;
  return (
    <Coquille cave={cave} langue={langue} T={T} etat={{ lang: langue, cadre }} slug={slug} etape={null} chemin={`/r/${slug}/conditions`}>
      <Lien className="mod-retour" href={retour}>
        <Icone icone={ChevronLeft} taille={16} />
        {T.reserver}
      </Lien>
      <h1 className="mod-titre">{titreConditions(langue)}</h1>
      <div className="mod-conditions">
        {sections.map((s) => (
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
