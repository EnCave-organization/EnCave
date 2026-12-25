import Image from "next/image";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { ChevronRight, ImageOff, Mic, Plus } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import type { OffreEnBase } from "@/db/offres";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import { dateLocale, type DateLocale } from "@/domaine/calendrier/heure";
import { resumerCalendrier, type ResumeCalendrier } from "@/domaine/calendrier/regles";
import { libelleJourRelatif } from "@/domaine/calendrier/format";
import { Jauge } from "../calendrier-ui";
import { LANGUES, LIBELLES_CONFIRMATION, LIBELLES_TYPE } from "@/domaine/offres/choix";
import { formaterDate, libelleDuree, libellePersonnes, libellePrix } from "@/domaine/offres/format";
import { groupeCatalogue, languesARelire, messageLanguesAjoutees, titreOffre, type EtatOffre } from "@/domaine/offres/regles";
import { TEXTES_ATTENTE } from "@/domaine/inscription/choix";
import { caveOu404 } from "../donnees";
import { restaurer } from "./actions";
import { MenuOffre } from "./menu-offre";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Offres · EnCave" };

/** Pourquoi une offre attend la cave (design system : l'action à côté du problème). */
const RAISONS: Partial<Record<EtatOffre, string>> = {
  brouillon: "Brouillon : visible seulement par la cave. Relis-le avant de publier.",
  sans_creneau: "Publiée, sans créneau à venir : personne ne peut encore la réserver.",
};

const MESSAGES: Record<string, string> = {
  archivee: "L'offre est archivée. Ses réservations sont conservées.",
  restauree: "L'offre est de nouveau dans tes offres.",
  enregistree: "Offre enregistrée.",
  brouillon: "Brouillon enregistré. Il n'est visible que par la cave.",
  publiee: "Offre publiée : les visiteurs peuvent la réserver.",
  "brouillon-sans-photo": "Brouillon enregistré, mais la photo n'a pas pu être ajoutée. Ajoute-la sur la fiche de l'offre.",
  "publiee-sans-photo": "Offre publiée, mais la photo n'a pas pu être ajoutée. Ajoute-la sur la fiche de l'offre.",
};

/** S11 — Cave pas encore vérifiée : rien n'est réservable, les messages le disent. */
const MESSAGES_ATTENTE: Record<string, string> = { ...MESSAGES, publiee: TEXTES_ATTENTE.offre, "publiee-sans-photo": TEXTES_ATTENTE.offreSansPhoto };

/** Après « Publier » sans créneau à venir, le message le dit. */
const PUBLIEE_SANS_CRENEAU = "Offre publiée. Elle sera réservable dès qu'elle aura un créneau à venir.";

function Ligne({ o, slug, etat, resume, aujourdhui }: { o: OffreEnBase; slug: string; etat: EtatOffre; resume?: ResumeCalendrier; aujourdhui: DateLocale }) {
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
        {groupe === "reservables" && o.modeDisponibilite === "sur_demande" && <b className="c-strong">Sur demande</b>}
        {groupe === "reservables" && resume?.prochain && (
          <>
            <b className="c-strong">
              {libelleJourRelatif(resume.prochain.date, aujourdhui)}, {resume.prochain.heure}
            </b>{" "}
            <Jauge prises={resume.prochain.prises} capacite={resume.prochain.capacite} />
            <div className="c-sub">
              {resume.nbAVenir} {resume.nbAVenir > 1 ? "créneaux à venir" : "créneau à venir"}
            </div>
          </>
        )}
        {groupe === "archivees" && (
          <span className="muted">Archivée le {formaterDate(o.archiveeLe!)}</span>
        )}
      </div>
      <div className={`c-conf${groupe === "a_regler" ? " lift" : " c-hide"}`}>
        {groupe === "a_regler" && o.statut === "brouillon" ? (
          <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/offres/${o.id}`}>
            Relire le brouillon
          </Lien>
        ) : etat === "sans_creneau" ? (
          <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/offres/${o.id}/disponibilites`}>
            Ajouter des créneaux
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
  const { fait, offre, plus } = await searchParams;
  const cave = await caveOu404(slug, "offres");
  const { offres, dispo } = await chargerCalendrier(cave.id);
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const resumes = resumerCalendrier(offres, dispo, contexteDe(cave, maintenant), aujourdhui, cave.horizonJours);
  const avecEtat = offres.map((o) => ({ o, etat: resumes.get(o.id)!.etat }));
  const groupe = (g: string) => avecEtat.filter((x) => groupeCatalogue(x.etat) === g);
  const aRegler = groupe("a_regler");
  const reservables = groupe("reservables");
  const archivees = groupe("archivees");
  const offreTouchee = typeof offre === "string" ? avecEtat.find((x) => x.o.id === offre) : undefined;
  const ajoutees = typeof plus === "string" ? LANGUES.filter((l) => plus.split(",").includes(l)) : [];
  const verifiee = cave.validation === "validee";
  const message =
    fait === "publiee" && offreTouchee?.etat === "sans_creneau"
      ? verifiee ? PUBLIEE_SANS_CRENEAU : TEXTES_ATTENTE.offreSansCreneau
      : ((fait === "enregistree" && offreTouchee && messageLanguesAjoutees(ajoutees, offreTouchee.etat, verifiee)) || messageDe(verifiee ? MESSAGES : MESSAGES_ATTENTE, fait));

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Offres</h1>
          <p className="sum">
            <b>
              {reservables.length} {reservables.length > 1 ? "offres" : "offre"} {verifiee ? "réservable" : "prête"}{reservables.length > 1 && "s"}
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
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} resume={resumes.get(o.id)} aujourdhui={aujourdhui} />
                ))}
              </ul>
            </section>
          )}
          <section className="grp" aria-labelledby="g-reservables">
            <h2 className="ec-group-title" id="g-reservables">
              <span className="ec-dot ec-dot--ok" />
              {verifiee ? "Réservables" : "Prêtes"} <span>{reservables.length}</span>
            </h2>
            {reservables.length ? (
              <ul className="ec-list cards">
                {reservables.map(({ o, etat }) => (
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} resume={resumes.get(o.id)} aujourdhui={aujourdhui} />
                ))}
              </ul>
            ) : (
              <p className="quiet grp-vide">
                Aucune offre {verifiee ? "réservable" : "prête"} : une offre publiée le devient dès qu&apos;elle a un créneau à venir.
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
                  <Ligne key={o.id} o={o} slug={slug} etat={etat} resume={resumes.get(o.id)} aujourdhui={aujourdhui} />
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      <p className="foot">
        Prix en CHF, TVA incluse. Une offre est réservable quand {verifiee ? "" : "ta cave est vérifiée, qu'"}elle est publiée et qu&apos;elle a au
        moins un créneau à venir.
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
            ) : offreTouchee && fait !== "restauree" ? (
              <Lien href={`/cave/${slug}/offres/${offreTouchee.o.id}`}>{typeof fait === "string" && fait.startsWith("brouillon") ? "Reprendre" : "Voir"}</Lien>
            ) : undefined
          }
        />
      )}
    </>
  );
}
