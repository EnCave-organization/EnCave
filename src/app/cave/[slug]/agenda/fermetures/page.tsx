import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { chargerCalendrier } from "@/db/calendrier";
import { dateLocale } from "@/domaine/calendrier/heure";
import { messageFermeture } from "@/domaine/calendrier/regles";
import { caveOu404 } from "../../donnees";
import { CarteFermetures, ErreurCalendrier } from "../../calendrier-ui";
import { ToastRetour } from "../../toast-retour";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Fermetures · EnCave" };

const MESSAGES: Record<string, string> = {
  "fermeture-retiree": "Fermeture retirée.",
};

/** E2.4 — Les fermetures de la cave (vendanges, vacances, jours fériés). */
export default async function PageFermetures({ params, searchParams }: PageProps<"/cave/[slug]/agenda/fermetures">) {
  const { slug } = await params;
  const q = await searchParams;
  const { fait, erreur, rf } = q;
  const cave = await caveOu404(slug, "gerer_reservations");
  const maintenant = new Date();
  const { dispo, fermees } = await chargerCalendrier(cave.id, undefined, { fermeesDes: maintenant });
  const message = fait === "fermeture" ? messageFermeture(Number(rf) || 0) : messageDe(MESSAGES, fait);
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
        <CarteFermetures slug={slug} fermetures={dispo.fermetures} touchees={fermees} retour={`/cave/${slug}/agenda/fermetures`} aujourdhui={dateLocale(maintenant)} />
      </div>
      {message && <Toast key={fait as string} texte={message} />}
      <ToastRetour slug={slug} q={q} />
    </>
  );
}
