/** E2.4 — Prévenir les visiteurs d'une fermeture : à qui, dans quelle langue, avec quels mots, avant l'envoi (maquette `prevenir-fermeture`). */
import { ChevronLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lirePrevenir } from "@/db/prevenir-fermeture";
import { libellePlage } from "@/domaine/calendrier/format";
import { dateLocale } from "@/domaine/calendrier/heure";
import { caveOu404 } from "../../../../donnees";
import { peutPrevenir } from "../../../../reservations/envoi";
import { prevenir } from "../../actions";
import { PrevenirFormulaire } from "./prevenir-formulaire";

export default async function PagePrevenir({ params }: PageProps<"/cave/[slug]/agenda/fermetures/[id]/prevenir">) {
  const { slug, id } = await params;
  const cave = await caveOu404(slug, "gerer_reservations");
  const maintenant = new Date();
  const lu = await lirePrevenir(cave, id, (email) => peutPrevenir(cave, email), maintenant);
  if (!lu) notFound();
  const { fermeture, visiteurs } = lu;
  // Tout est déjà fait (retour en arrière après l'envoi) : la liste dit où en est chacun.
  if (!visiteurs.length) redirect(`/cave/${slug}/agenda/fermetures`);
  const aPrevenir = visiteurs.filter((v) => v.etat === "a_prevenir").length;
  const plage = libellePlage(fermeture.du, fermeture.au);
  return (
    <div className="pv">
      <Lien className="backlink" href={`/cave/${slug}/agenda/fermetures`}>
        <Icone icone={ChevronLeft} />
        Fermetures
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{(aPrevenir || visiteurs.length) > 1 ? "Prévenir les visiteurs" : "Prévenir le visiteur"}</h1>
          <p className="sum">
            {fermeture.motif}, {plage.charAt(0).toLowerCase() + plage.slice(1)}
          </p>
        </div>
      </div>
      {aPrevenir > 0 && (
        <div className="banner banner--info">
          <span className="t">
            <b>L&apos;envoi n&apos;annule et ne rembourse rien</b>
            Chaque réservation reste dans l&apos;agenda jusqu&apos;à ce que tu la déplaces ou l&apos;annules.
          </span>
        </div>
      )}
      <PrevenirFormulaire action={prevenir.bind(null, slug, id)} visiteurs={visiteurs} aujourdhui={dateLocale(maintenant)} />
    </div>
  );
}
