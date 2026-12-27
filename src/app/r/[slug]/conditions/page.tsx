import type { Metadata } from "next";
import { offresDesConditions } from "@/db/en-ligne";
import { sectionsConditions, titreConditions } from "@/domaine/module/conditions";
import { PageTexte } from "../page-texte";

export const metadata: Metadata = { title: "Conditions", referrer: "strict-origin-when-cross-origin" };

/**
 * TWINT (Stripe) — Mentions légales et conditions de réservation de la cave, publiques, dans la langue du visiteur.
 * C'est la page que Stripe lit pour valider TWINT : nom légal, forme, adresse, contact, prix en CHF, conditions.
 */
export default async function PageConditions({ params, searchParams }: PageProps<"/r/[slug]/conditions">) {
  return PageTexte({
    slug: (await params).slug,
    q: await searchParams,
    page: "conditions",
    titre: titreConditions,
    sections: async (cave, langue) => sectionsConditions(cave, await offresDesConditions(cave, langue), langue),
  });
}
