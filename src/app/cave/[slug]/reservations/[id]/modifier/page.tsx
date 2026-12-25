import { peutPrevenir } from "../../envoi";
import type { OptionReservee } from "@/domaine/reservations/regles";
import { payeNet, remboursePar } from "@/domaine/paiement/regles";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { lireReservation } from "@/db/reservations";
import { caveOu404 } from "../../../donnees";
import { Saisie } from "../../saisie";
import { donneesSaisie } from "../../saisie-donnees";

export const metadata = { title: "Modifier la réservation · EnCave" };

/** E3.6 — Modifier la date, l'heure, le nombre de personnes, avec contrôle des places. */
export default async function PageModifier({ params, searchParams }: PageProps<"/cave/[slug]/reservations/[id]/modifier">) {
  const { slug, id } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "gerer_reservations");
  const r = await lireReservation(cave.id, id);
  if (!r) notFound();
  const date = typeof q.d === "string" ? q.d : r.date;
  const donnees = await donneesSaisie(cave, { offreId: r.offreId, date, exclure: r.id });
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/reservations/${id}`}>
        <Icone icone={ChevronLeft} />
        {r.visiteur.nom}
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Modifier la réservation</h1>
          <p className="sum">
            {r.titreOffre} · <span className="num">N° {r.numero}</span>
          </p>
        </div>
      </div>
      <Saisie
        membre={cave.acces.membreId}
        reprise={typeof q.reprise === "string" ? q.reprise : undefined}
        key={r.modifieeLe.toISOString()}
        slug={slug}
        donnees={donnees}
        langueCave={r.langue}
        edition={{
          id: r.id,
          version: r.modifieeLe.toISOString(),
          date: r.date,
          heure: date === r.date ? r.heure : "",
          adultes: r.adultes,
          enfants: r.enfants,
          remarques: r.remarques,
          options: r.options as OptionReservee[],
          montantCentimes: r.montantCentimes,
          paye: payeNet(r.paiements),
          rembourse: remboursePar(r.paiements),
          prixDevisCentimes: r.prixDevisCentimes,
          nom: r.visiteur.nom,
          telephone: r.visiteur.telephone,
          envoi: r.statut === "confirmee" && peutPrevenir(cave, r.visiteur.email),
        }}
      />
    </>
  );
}
