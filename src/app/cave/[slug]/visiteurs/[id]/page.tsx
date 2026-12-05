import { notFound } from "next/navigation";
import { ChevronLeft, NotebookPen, Plus } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { lireVisiteur } from "@/db/reservations";
import { libelleJour } from "@/domaine/calendrier/format";
import { dateLocale } from "@/domaine/calendrier/heure";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { caveOu404 } from "../../donnees";
import { enregistrerVisiteur } from "../../reservations/actions";
import { ErreurReservation, Montant, Statut } from "../../reservations/ui";

export const metadata = { title: "Visiteur · EnCave" };

/** E3.5 — La fiche d'un visiteur : coordonnées, langue, historique de ses réservations. */
export default async function PageVisiteur({ params, searchParams }: PageProps<"/cave/[slug]/visiteurs/[id]">) {
  const { slug, id } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "visiteurs");
  const v = await lireVisiteur(cave.id, id);
  if (!v) notFound();
  const venues = v.reservations.filter((r) => r.statut === "venue").length;
  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/visiteurs`}>
        <Icone icone={ChevronLeft} />
        Visiteurs
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{v.nom}</h1>
          <p className="sum">
            {v.reservations.length} {v.reservations.length > 1 ? "réservations" : "réservation"}, {venues} {venues > 1 ? "visites" : "visite"} · parle{" "}
            {LIBELLES_LANGUE[v.langue].toLowerCase()}
          </p>
        </div>
        <div className="acts">
          <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/reservations/nouvelle?v=${v.id}`}>
            <Icone icone={Plus} />
            Nouvelle réservation
          </Lien>
        </div>
      </div>
      <ErreurReservation erreur={q.erreur} />
      <div className="detail">
        <section>
          <h2 className="ec-group-title">
            Réservations <span>{v.reservations.length}</span>
          </h2>
          <ul className="ec-list cards">
            {v.reservations.map((r) => (
              <li key={r.id} className="ec-row tr" style={{ "--cols": "120px minmax(0,1fr) 190px 90px" } as React.CSSProperties}>
                <div className="c-strong num">{libelleJour(r.date)}</div>
                <div className="c-main">
                  <Lien className="cover" href={`/cave/${slug}/reservations/${r.id}`}>
                    {r.titreOffre}
                  </Lien>
                  <div className="ec-row-sub">
                    {r.heure} · {r.adultes + r.enfants} pers.
                  </div>
                  {r.noteApres && (
                    <div className="g-note g-after">
                      <Icone icone={NotebookPen} />
                      {r.noteApres}
                    </div>
                  )}
                </div>
                <div>
                  <Statut statut={r.statut} devis={r.devis} />
                </div>
                <div className="num c-end">
                  <Montant centimes={r.montantCentimes} />
                </div>
              </li>
            ))}
          </ul>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Coordonnées</h2>
            <form action={enregistrerVisiteur.bind(null, slug, v.id)} className="form">
              <label className="ec-field">
                <span className="ec-label">Nom</span>
                <input className="ec-input" name="nom" defaultValue={v.nom} required />
              </label>
              <label className="ec-field">
                <span className="ec-label">E-mail</span>
                <input className="ec-input" name="email" type="email" defaultValue={v.email ?? ""} />
              </label>
              <label className="ec-field">
                <span className="ec-label">Téléphone</span>
                <input className="ec-input" name="telephone" type="tel" defaultValue={v.telephone ?? ""} />
              </label>
              <label className="ec-field">
                <span className="ec-label">Langue</span>
                <select className="ec-input" name="langue" defaultValue={v.langue}>
                  {LANGUES.map((l) => (
                    <option key={l} value={l}>
                      {LIBELLES_LANGUE[l]}
                    </option>
                  ))}
                </select>
              </label>
              <div className="sh-foot" style={{ marginTop: 0 }}>
                <button type="submit" className="ec-btn">
                  Enregistrer
                </button>
                <AttenteEnvoi />
              </div>
            </form>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Nouvelles de la cave</h2>
            {v.accord ? (
              <p>
                <b>D&apos;accord pour recevoir des nouvelles</b>, depuis le {libelleJour(dateLocale(v.accord.le))} (réservation en ligne).
              </p>
            ) : (
              <p className="muted">Pas d&apos;accord donné : ne pas lui écrire pour des nouvelles.</p>
            )}
          </section>
        </aside>
      </div>
      {q.fait === "visiteur" && <Toast texte="Coordonnées enregistrées." />}
    </>
  );
}
