import QRCode from "qrcode";
import { ArrowRight, MapPin } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { listerOffres } from "@/db/offres";
import { adresseApp } from "@/db/notifications";
import type { CaveConnectee } from "@/app/acces";
import { TITRES_PAS } from "@/domaine/inscription/choix";
import { pasPrecedent } from "@/domaine/inscription/premiers-pas";
import { Barre } from "./barre";
import { BoutonsLien } from "./copier-lien";

/** Pas 4 : le lien de réservation en clair, son code QR, « Copier le lien » et « Partager ». */
export async function PasLien({ cave }: { cave: CaveConnectee }) {
  const publiee = cave.validation === "validee";
  const url = `${adresseApp()}/r/${cave.slug}`;
  const [qr, offres] = await Promise.all([QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M" }), listerOffres(cave.id)]);
  // Une offre sur demande n'a pas d'horaires : on revient au pas de l'offre, pas à celui des horaires.
  const surDemande = offres.find((o) => o.statut === "publiee" && !o.archiveeLe)?.modeDisponibilite === "sur_demande";
  const avant = surDemande ? "offre" : pasPrecedent("lien")!;
  return (
    <>
      <Barre pas="lien" retour={`/premiers-pas/${cave.slug}/${avant}`} />
      <h1 className="title-page">{publiee ? TITRES_PAS.lien.titre : "Ton lien est en attente"}</h1>
      <p className="sum">{publiee ? TITRES_PAS.lien.phrase : "Tu peux préparer ton lien et ton code QR. Attends la validation d’EnCave avant de les partager."}</p>
      <div className="pas-lien">
        <Icone icone={MapPin} />
        <span>{url.replace(/^https?:\/\//, "")}</span>
      </div>
      <div className="pas-qr">
        <div className="pas-qr-cadre" role="img" aria-label="Code QR de ta page de réservation" dangerouslySetInnerHTML={{ __html: qr }} />
      </div>
      {publiee && (
        <>
          <p className="help pas-aide-qr">Le visiteur le scanne avec son téléphone et arrive sur ta page.</p>
          <BoutonsLien slug={cave.slug} url={url} />
        </>
      )}
      <div className="pas-pied">
        <Lien className="ec-btn ec-btn--primary ec-btn--block" href={`/cave/${cave.slug}/aujourdhui`}>
          Aller à Aujourd&apos;hui
          <Icone icone={ArrowRight} />
        </Lien>
      </div>
    </>
  );
}
