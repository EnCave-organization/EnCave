import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { apercuModele, lireModeles } from "@/db/notifications";
import { LANGUES, LIBELLES_LANGUE, type Langue } from "@/domaine/offres/choix";
import { LIBELLES_MESSAGE, TYPES_MESSAGE, type TypeMessage } from "@/domaine/reservations/choix";
import { caveOu404 } from "../../../../donnees";
import { enregistrerModeleAction, retablirModeleAction } from "../../../actions";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Modèle de message · EnCave" };

const TOASTS: Record<string, string> = { modele: "Modèle enregistré.", retabli: "Texte de départ rétabli." };

/** E4.6 — Réécrire un message, dans une langue, avec l'aperçu sur une vraie réservation de la cave. */
export default async function PageModele({ params, searchParams }: PageProps<"/cave/[slug]/reglages/messages/[type]/[langue]">) {
  const { slug, type, langue } = await params;
  const q = await searchParams;
  if (!(TYPES_MESSAGE as readonly string[]).includes(type) || !(LANGUES as readonly string[]).includes(langue)) notFound();
  const t = type as TypeMessage;
  const l = langue as Langue;
  const cave = await caveOu404(slug, "messages");
  const { modeles } = await lireModeles(cave.id);
  const m = modeles.find((x) => x.type === t && x.langue === l)!;
  const apercu = await apercuModele(cave, t, l, m, new Date());
  const toast = messageDe(TOASTS, q.fait);

  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/reglages/messages`}>
        <Icone icone={ChevronLeft} />
        Messages
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{LIBELLES_MESSAGE[t]}</h1>
          <p className="sum">
            En {LIBELLES_LANGUE[l].toLowerCase()} · {m.perso ? "texte de la cave" : "texte de départ"}
          </p>
        </div>
        <div className="acts chips">
          {LANGUES.map((x) => (
            <Lien key={x} className="ec-chip" href={`/cave/${slug}/reglages/messages/${t}/${x}`} aria-current={x === l ? "page" : undefined}>
              {LIBELLES_LANGUE[x]}
            </Lien>
          ))}
        </div>
      </div>
      {q.erreur === "vide" && (
        <div className="banner banner--attention" role="alert">
          <span className="t">Le sujet et le texte ne peuvent pas être vides.</span>
        </div>
      )}
      <div className="detail">
        <section className="ec-card apercu-message">
          <h2 className="ec-card-title">Aperçu</h2>
          {apercu ? (
            <iframe title={`Aperçu : ${apercu.sujet}`} srcDoc={apercu.html} sandbox="" className="apercu-cadre" />
          ) : (
            <p className="muted">L&apos;aperçu apparaît dès la première réservation de la cave.</p>
          )}
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Texte</h2>
            <form key={`${m.sujet}\n${m.texte}`} action={enregistrerModeleAction.bind(null, slug, t, l)} className="form">
              <label className="ec-field">
                <span className="ec-label">Sujet</span>
                <input className="ec-input" name="sujet" defaultValue={m.sujet} required lang={l} />
              </label>
              <label className="ec-field">
                <span className="ec-label">Texte</span>
                <textarea className="ec-input" name="texte" rows={5} defaultValue={m.texte} required lang={l} />
                <span className="ec-help">
                  Écris dans la langue du visiteur. {"{offre}"}, {"{date}"} et {"{cave}"} sont remplacés tout seuls. L&apos;heure, le lieu, le montant et le lien
                  personnel sont ajoutés sous le texte.
                </span>
              </label>
              <div className="sh-foot" style={{ marginTop: 0 }}>
                <button type="submit" className="ec-btn ec-btn--primary">
                  Enregistrer
                </button>
                <AttenteEnvoi />
              </div>
            </form>
            {m.perso && (
              <form action={retablirModeleAction.bind(null, slug, t, l)} style={{ marginTop: 12 }}>
                <button type="submit" className="ec-btn ec-btn--quiet">
                  Revenir au texte de départ
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>
      {toast && <Toast key={String(q.fait)} texte={toast} />}
    </>
  );
}
