import Image from "next/image";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { ChevronRight, ImageOff, Mic, Plus } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { listerOffres, type OffreEnBase } from "@/db/offres";
import { LIBELLES_CONFIRMATION, LIBELLES_TYPE } from "@/domaine/offres/choix";
import { formaterDate, libelleDuree, libellePersonnes, libellePrix } from "@/domaine/offres/format";
import { etatOffre, groupeCatalogue, languesARelire, titreOffre, type EtatOffre } from "@/domaine/offres/regles";
import { caveOu404 } from "../donnees";
import { restaurer } from "./actions";
import { MenuOffre } from "./menu-offre";

export const metadata = { title: "Offres · EnCave" };

/** Les créneaux arrivent avec E2 (calendrier) : d'ici là, aucune offre n'a de créneau à venir. */
function creneauxAVenir(): Map<string, number> {
  return new Map();
}

/** Pourquoi une offre attend la cave (design system : l'action à côté du problème). */
const RAISONS: Partial<Record<EtatOffre, string>> = {
  brouillon: "Brouillon : visible seulement par la cave. Relis-le avant de publier.",
  sans_creneau: "Publiée, sans créneau à venir : personne ne peut encore la réserver.",
};

const MESSAGES: Record<string, string> = {
  archivee: "L'offre est archivée. Ses réservations sont conservées.",
  restauree: "L'offre est de nouveau dans tes offres.",
};

function Ligne({ o, slug, etat }: { o: OffreEnBase; slug: string; etat: EtatOffre }) {
  const titre = titreOffre(o) || "Sans titre";
  const [montant, base] = libellePrix(o);
  const aRelire = languesARelire(o);
  const groupe = groupeCatalogue(etat);
  return (
    <li className="ec-row tr" style={{ "--cols": "var(--ocols)" } as React.CSSProperties}>
      <div className="c-main ec-row-main">
        {o.photos[0] ? (
          <span className="ec-thumb" aria-hidden="true">
            <Image src={o.photos[0].url} alt="" width={56} height={56} unoptimized />
          </span>
        ) : (
          <span className="ec-thumb ec-thumb--empty" aria-hidden="true">
            <Icone icone={ImageOff} />
          </span>
        )}
        <div>
          <div className="ec-row-title">
            <Lien className="cover" href={`/cave/${slug}/offres/${o.id}`}>
              {titre}
            </Lien>
            {o.statut === "brouillon" && <span className="ec-pill ec-pill--draft">Brouillon</span>}
          </div>
          <div className="ec-row-sub">
            {LIBELLES_TYPE[o.type]} · {libelleDuree(o.dureeMinutes)} · {libellePersonnes(o.personnesMin, o.personnesMax)}
          </div>
        </div>
      </div>
      <div className="num">
        <b className="c-strong">{montant}</b> <span className="c-sub">{base}</span>
        {o.prixEnfantCentimes === 0 && <div className="c-sub">enfant gratuit</div>}
      </div>
      <div className="c-langs">
        {o.languesPubliees.map((l) => (
          <span key={l} className={`ec-tag${aRelire.includes(l) ? " ec-tag--todo" : ""}`}>
            {l.toUpperCase()}
            {aRelire.includes(l) ? " ?" : ""}
          </span>
        ))}
      </div>
      <div className={`c-when${groupe === "a_regler" ? " is-wide" : ""}`}>
        {groupe === "a_regler" && <span className="ec-reason">{RAISONS[etat]}</span>}
        {groupe === "archivees" && (
          <span className="muted">Archivée le {formaterDate(o.archiveeLe!)}</span>
        )}
      </div>
      <div className={`c-conf${groupe === "a_regler" ? " lift" : " c-hide"}`}>
        {groupe === "a_regler" && o.statut === "brouillon" ? (
          <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/offres/${o.id}`}>
            Relire le brouillon
          </Lien>
        ) : (
          <span className="muted">{LIBELLES_CONFIRMATION[o.confirmation]}</span>
        )}
      </div>
      <MenuOffre slug={slug} id={o.id} titre={titre} archivee={groupe === "archivees"} />
    </li>
  );
}

export default async function PageOffres({ params, searchParams }: PageProps<"/cave/[slug]/offres">) {
  const { slug } = await params;
  const { fait, offre } = await searchParams;
  const cave = await caveOu404(slug);
  const offres = await listerOffres(cave.id);
  const creneaux = creneauxAVenir();
  const avecEtat = offres.map((o) => ({ o, etat: etatOffre(o, creneaux.get(o.id) ?? 0) }));
  const groupe = (g: string) => avecEtat.filter((x) => groupeCatalogue(x.etat) === g);
  const aRegler = groupe("a_regler");
  const reservables = groupe("reservables");
  const archivees = groupe("archivees");
  const message = typeof fait === "string" ? MESSAGES[fait] : undefined;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Offres</h1>
          <p className="sum">
            <b>
              {reservables.length} {reservables.length > 1 ? "offres réservables" : "offre réservable"}
            </b>
            {aRegler.length > 0 && ` · ${aRegler.length} à régler`}
          </p>
        </div>
        <div className="acts">
          <Lien className="ec-btn" href={`/cave/${slug}/offres/dicter`}>
            <Icone icone={Mic} />
            Dicter
          </Lien>
          <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/offres/nouvelle`}>
            <Icone icone={Plus} />
            Nouvelle offre
          </Lien>
        </div>
      </div>

      {offres.length === 0 ? (
        <div className="empty">
          <b>Aucune offre pour l&apos;instant</b>
          <p>Tes dégustations, visites et événements apparaîtront ici. Une dégustation standard suffit pour commencer.</p>
          <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/offres/nouvelle`}>
            Créer ma première offre
          </Lien>
        </div>
      ) : (
        <>
          <div className="cols" style={{ "--cols": "var(--ocols)" } as React.CSSProperties} aria-hidden="true">
            <span>Offre</span>
            <span>Prix</span>
            <span>Langues</span>
            <span>Prochain créneau</span>
            <span>Confirmation</span>
            <span />
          </div>
          {aRegler.length > 0 && (
            <section className="grp" aria-labelledby="g-regler">
              <h2 className="ec-group-title" id="g-regler">
                <span className="ec-dot ec-dot--attention" />À régler <span>{aRegler.length}</span>
              </h2>
              <ul className="ec-list ec-list--attention cards">
                {aRegler.map(({ o, etat }) => (
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} />
                ))}
              </ul>
            </section>
          )}
          <section className="grp" aria-labelledby="g-reservables">
            <h2 className="ec-group-title" id="g-reservables">
              <span className="ec-dot ec-dot--ok" />
              Réservables <span>{reservables.length}</span>
            </h2>
            {reservables.length ? (
              <ul className="ec-list cards">
                {reservables.map(({ o, etat }) => (
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} />
                ))}
              </ul>
            ) : (
              <p className="quiet grp-vide">
                Aucune offre réservable : une offre publiée le devient dès qu&apos;elle a un créneau à venir.
              </p>
            )}
          </section>
          {archivees.length > 0 && (
            <details className="grp" open={fait === "archivee"}>
              <summary className="ec-group-title">
                <Icone icone={ChevronRight} />
                Archivées <span>{archivees.length}</span>
              </summary>
              <ul className="ec-list cards">
                {archivees.map(({ o, etat }) => (
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p className="foot">
        Prix en CHF, TVA incluse. Une offre est réservable quand elle est publiée et qu&apos;elle a au moins un créneau
        à venir.
      </p>

      {message && (
        <Toast
          key={`${fait}-${offre}`}
          texte={message}
          annuler={
            fait === "archivee" && typeof offre === "string" ? (
              <form action={restaurer.bind(null, slug, offre)}>
                <button type="submit">Annuler</button>
                <AttenteEnvoi />
              </form>
            ) : undefined
          }
        />
      )}
    </>
  );
}
