import type { Metadata } from "next";
import { sectionsConfidentialite, titreConfidentialite } from "@/domaine/module/confidentialite";
import { PageTexte } from "../page-texte";

export const metadata: Metadata = { title: "Confidentialité", referrer: "strict-origin-when-cross-origin" };

/** Ce que deviennent les données d'un visiteur qui réserve dans cette cave, dans sa langue. */
export default async function PageConfidentialite({ params, searchParams }: PageProps<"/r/[slug]/confidentialite">) {
  return PageTexte({ slug: (await params).slug, q: await searchParams, page: "confidentialite", titre: titreConfidentialite, sections: sectionsConfidentialite });
}
