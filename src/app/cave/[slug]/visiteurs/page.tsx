import { Users } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { RechercheVive } from "@/composants/recherche-vive";
import { listerVisiteurs } from "@/db/reservations";
import { libelleJour } from "@/domaine/calendrier/format";
import { caveOu404 } from "../donnees";

export const metadata = { title: "Visiteurs · EnCave" };

/** E3.5 — Les visiteurs de la cave (maquette : visiteurs). */
export default async function PageVisiteurs({ params, searchParams }: PageProps<"/cave/[slug]/visiteurs">) {
  const { slug } = await params;
  const { q } = await searchParams;
  const texte = typeof q === "string" ? q.trim() : "";
  const cave = await caveOu404(slug, "visiteurs");
  const liste = await listerVisiteurs(cave.id, texte);
  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Visiteurs</h1>
          <p className="sum" role="status">
            <b>
              {liste.length} {liste.length > 1 ? "visiteurs" : "visiteur"}
            </b>
            {texte && ` pour « ${texte} »`}
          </p>
        </div>
      </div>
      <div className="filters">
        <RechercheVive adresse={`/cave/${slug}/visiteurs`} texte={texte} exemple="Nom, e-mail, téléphone" libelle="Chercher un visiteur" />
      </div>
      {liste.length ? (
        <>
          <div className="cols" style={{ "--cols": "var(--vcols)" } as React.CSSProperties} aria-hidden="true">
            <span>Visiteur</span>
            <span>Contact</span>
            <span>Langue</span>
            <span>Réservations</span>
            <span>Dernière ou prochaine</span>
          </div>
          <ul className="ec-list cards" style={{ marginTop: 0 }}>
            {liste.map((v) => (
              <li key={v.id} className="ec-row tr" style={{ "--cols": "var(--vcols)" } as React.CSSProperties}>
                <div className="c-main">
                  <Lien className="cover ec-row-title" href={`/cave/${slug}/visiteurs/${v.id}`}>
                    {v.nom}
                  </Lien>
                </div>
                <div className="c-sub">{v.email || v.telephone || "Aucun contact"}</div>
                <div>
                  <span className="ec-tag">{v.langue.toUpperCase()}</span>
                </div>
                <div className="num">
                  {v.nbReservations} <span className="c-sub">{v.nbReservations > 1 ? "réservations" : "réservation"}</span>
                </div>
                <div className="c-sub">{v.derniere ? libelleJour(v.derniere) : ""}</div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="empty">
          <Icone icone={Users} />
          <b>{texte ? `Aucun visiteur pour « ${texte} »` : "Aucun visiteur pour l'instant"}</b>
          <p>{texte ? "Essaie une partie du nom, l'e-mail ou le téléphone." : "Un visiteur est créé à sa première réservation."}</p>
        </div>
      )}
      <p className="foot">
        Un visiteur est créé à sa première réservation. Sa langue est mémorisée et s&apos;applique à tous ses messages. Ses
        données restent chez la cave : aucune autre cave ne les voit.
      </p>
    </>
  );
}
