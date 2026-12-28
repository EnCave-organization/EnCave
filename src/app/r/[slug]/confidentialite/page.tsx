import { sectionsConfidentialite, titreConfidentialite } from "@/domaine/module/confidentialite";
import { metadonneesTexte, PageTexte } from "../page-texte";

export async function generateMetadata({ params, searchParams }: PageProps<"/r/[slug]/confidentialite">) {
  return metadonneesTexte((await params).slug, await searchParams, titreConfidentialite);
}

/** Ce que deviennent les données d'un visiteur qui réserve dans cette cave, dans sa langue. */
export default async function PageConfidentialite({ params, searchParams }: PageProps<"/r/[slug]/confidentialite">) {
  return PageTexte({ slug: (await params).slug, q: await searchParams, page: "confidentialite", titre: titreConfidentialite, sections: sectionsConfidentialite });
}
