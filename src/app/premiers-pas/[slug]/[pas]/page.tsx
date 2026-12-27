import { notFound } from "next/navigation";
import { exigerAcces } from "@/app/acces";
import { estPas } from "@/domaine/inscription/premiers-pas";
import { PasCave } from "./pas-cave";
import { PasHoraires } from "./pas-horaires";
import { PasLien } from "./pas-lien";
import { PasOffre } from "./pas-offre";
import { Logo } from "@/composants/logo";

export const metadata = { title: "Premiers pas · EnCave", robots: { index: false } };

/**
 * Durée maximale de l'action « dicter » du deuxième pas : deux appels à l'IA de 60 s au plus, plus une marge
 * (comme la dictée de la fiche des offres). Next.js exige ici un nombre écrit tel quel.
 */
export const maxDuration = 150;

const texte = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** D-099 — Les quatre premiers pas de la cave, hors de l'application : propriétaire seulement, sans barre latérale. */
export default async function PagePas({ params, searchParams }: PageProps<"/premiers-pas/[slug]/[pas]">) {
  const { slug, pas } = await params;
  if (!estPas(pas)) notFound();
  const q = await searchParams;
  const cave = await exigerAcces(slug, "module");
  return (
    <main className="connexion inscription inscription--pas">
      <div className="connexion-boite">
        <p className="mark"><Logo complet /></p>
        {pas === "cave" && <PasCave cave={cave} />}
        {pas === "offre" && <PasOffre cave={cave} offreDemandee={texte(q.offre)} dictee={q.dicte === "1"} />}
        {pas === "horaires" && <PasHoraires cave={cave} offreDemandee={texte(q.offre)} erreur={q.erreur === "horaires"} refaire={q.refaire === "1"} />}
        {pas === "lien" && <PasLien cave={cave} />}
      </div>
    </main>
  );
}
