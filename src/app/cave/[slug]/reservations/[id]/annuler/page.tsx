import { peutPrevenir } from "../../envoi";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireReservation } from "@/db/reservations";
import { libelleJour } from "@/domaine/calendrier/format";
import { LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { MOTIFS_ANNULATION, MOTIFS_REFUS } from "@/domaine/reservations/regles";
import { caveOu404 } from "../../../donnees";
import { FormulaireAnnulation } from "./formulaire";
import { retourValide } from "../../../retour";
import { instantDepuis } from "@/domaine/calendrier/heure";
import { formaterChf } from "@/domaine/offres/format";
import { payeNet, remboursementPrevu } from "@/domaine/paiement/regles";

export const metadata = { title: "Annuler la réservation · EnCave" };

/** E3.7 — Annuler (ou refuser une demande) avec un motif ; le visiteur est prévenu. */
export default async function PageAnnuler({ params, searchParams }: PageProps<"/cave/[slug]/reservations/[id]/annuler">) {
  const { slug, id } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "gerer_reservations");
  const r = await lireReservation(cave.id, id);
  if (!r) notFound();
  const refus = r.statut === "demandee";
  const v = r.visiteur;
  const prevenu = r.statut !== "a_payer" && peutPrevenir(cave.validation, v.email) ? `${v.nom} sera prévenu en ${LIBELLES_LANGUE[r.langue].toLowerCase()}.` : "";
  const de = retourValide(slug, q.de);
  const fiche = `/cave/${slug}/reservations/${id}${de ? `?de=${encodeURIComponent(de)}` : ""}`;
  // E8.3 — Ce qui sera rendu, dit avant de confirmer (campagne vigneron E6 à E8).
  const paye = payeNet(r.paiements);
  const maintenant = new Date();
  const heuresAvant = ((instantDepuis(r.date, r.heure) ?? maintenant).getTime() - maintenant.getTime()) / 3_600_000;
  const parVisiteur = remboursementPrevu({ paye, par: "visiteur", heuresAvant, annulationGratuiteHeures: r.annulationGratuiteHeures });
  return (
    <>
      <Lien className="backlink" href={fiche}>
        <Icone icone={ChevronLeft} />
        {v.nom}
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{refus ? "Refuser la demande" : "Annuler la réservation"}</h1>
          <p className="sum">
            {v.nom} · {libelleJour(r.date)}, {r.heure} · {r.adultes + r.enfants} pers.
          </p>
        </div>
      </div>
      {paye > 0 && (
        <div className="banner banner--info">
          <span className="t">
            <b>Payé en ligne : {formaterChf(paye)}</b>
            Si la cave annule, {formaterChf(paye)} sont remboursés au visiteur, automatiquement. Si c&apos;est le visiteur qui annule,{" "}
            {parVisiteur > 0 ? `il est dans le délai d'annulation gratuite : ${formaterChf(parVisiteur)} remboursés.` : "le délai d'annulation gratuite est passé : rien n'est remboursé (tu pourras rembourser à la main depuis la fiche)."}
          </span>
        </div>
      )}
      <FormulaireAnnulation key={r.modifieeLe.toISOString()} version={r.modifieeLe.toISOString()} telephone={v.telephone} slug={slug} id={id} motifs={refus ? MOTIFS_REFUS : MOTIFS_ANNULATION} refus={refus} prevenu={prevenu} retour={fiche} de={de} />
    </>
  );
}
