import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { chargerCalendrier } from "@/db/calendrier";
import { dateLocale } from "@/domaine/calendrier/heure";
import { caveOu404 } from "../../donnees";
import { CarteFermetures, ErreurCalendrier } from "../../calendrier-ui";

export const metadata = { title: "Fermetures · EnCave" };

const MESSAGES: Record<string, string> = {
  fermeture: "Fermeture ajoutée.",
  "fermeture-retiree": "Fermeture retirée.",
};

/** E2.4 — Les fermetures de la cave (vendanges, vacances, jours fériés). */
export default async function PageFermetures({ params, searchParams }: PageProps<"/cave/[slug]/agenda/fermetures">) {
  const { slug } = await params;
  const { fait, erreur } = await searchParams;
  const cave = await caveOu404(slug);
  const { dispo } = await chargerCalendrier(cave.id);
  const message = typeof fait === "string" ? MESSAGES[fait] : undefined;
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/agenda`}>
        <Icone icone={ChevronLeft} />
        Agenda
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Fermetures</h1>
          <p className="sum">Aucune offre n&apos;est proposée pendant ces jours.</p>
        </div>
      </div>
      <ErreurCalendrier erreur={erreur} />
      <div style={{ marginTop: "var(--space-6)", maxWidth: 640 }}>
        <CarteFermetures slug={slug} fermetures={dispo.fermetures} retour={`/cave/${slug}/agenda/fermetures`} aujourdhui={dateLocale(new Date())} />
      </div>
      {message && <Toast key={fait as string} texte={message} />}
    </>
  );
}
