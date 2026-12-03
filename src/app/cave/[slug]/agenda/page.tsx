import { Ban, ChevronLeft, ChevronRight, Lock, Undo2 } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import { libelleEtatCreneau, libelleJour, libelleMois, libellePlage, libelleSemaine } from "@/domaine/calendrier/format";
import { ajouterJours, ajouterMois, dateLocale, debutDuMois, estDateLocale, lundiDe, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxSurPlage, fermetureDu, JOURS_SEMAINE, type Creneau } from "@/domaine/calendrier/regles";
import { titreOffre } from "@/domaine/offres/regles";
import { libelleDuree } from "@/domaine/offres/format";
import type { OffreEnBase } from "@/db/offres";
import { caveOu404 } from "../donnees";
import { ErreurCalendrier, Jauge } from "../calendrier-ui";
import { bloquer, debloquer } from "../calendrier-actions";

export const metadata = { title: "Agenda · EnCave" };

const VUES = [
  ["jour", "Jour"],
  ["semaine", "Semaine"],
  ["mois", "Mois"],
] as const;
type Vue = (typeof VUES)[number][0];

/** Seuil de la jauge d'un jour dans la vue mois (maquette : 75 %). */
const PART_HAUTE = 0.75;

const MESSAGES: Record<string, string> = {
  bloque: "Créneau bloqué. Personne ne peut plus le réserver.",
  debloque: "Créneau de nouveau réservable.",
};

const ancre = (c: Pick<Creneau, "offreId" | "heure">) => `c-${c.offreId}-${c.heure.replace(":", "")}`;

function classeTuile(c: Creneau, offre: OffreEnBase): string {
  if (c.etat === "ferme" || c.etat === "bloque" || c.etat === "occupe") return " ec-slot--closed";
  if (c.etat === "complet") return " ec-slot--full";
  return offre.type === "visite" ? " ec-slot--visit" : "";
}

function ligneTuile(c: Creneau): string {
  if (c.etat === "bloque") return "Bloqué";
  if (c.etat === "occupe") return "Pas proposé";
  if (c.etat === "complet") return `Complet · ${c.prises} / ${c.capacite}`;
  return `${c.prises} / ${c.capacite}`;
}

/** E2.5 et E2.7 — L'agenda de la cave : jour, semaine, mois ; bloquer un créneau d'un geste. */
export default async function PageAgenda({ params, searchParams }: PageProps<"/cave/[slug]/agenda">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug);
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const vue: Vue = VUES.some(([v]) => v === q.v) ? (q.v as Vue) : "jour";
  const jour = typeof q.d === "string" && estDateLocale(q.d) ? q.d : aujourdhui;

  let du: DateLocale, au: DateLocale, titre: string, avant: DateLocale, apres: DateLocale;
  if (vue === "mois") {
    du = lundiDe(debutDuMois(jour));
    au = ajouterJours(du, 41);
    titre = libelleMois(jour);
    avant = ajouterMois(jour, -1);
    apres = ajouterMois(jour, 1);
  } else if (vue === "semaine") {
    du = lundiDe(jour);
    au = ajouterJours(du, 6);
    titre = libelleSemaine(du);
    avant = ajouterJours(jour, -7);
    apres = ajouterJours(jour, 7);
  } else {
    du = au = jour;
    titre = libelleJour(jour);
    avant = ajouterJours(jour, -1);
    apres = ajouterJours(jour, 1);
  }

  const { offres, dispo } = await chargerCalendrier(cave.id);
  // Le planning montre ce que les visiteurs peuvent réserver : les offres publiées et en service.
  const enService = offres.filter((o) => o.statut === "publiee" && !o.archiveeLe);
  const creneaux = creneauxSurPlage(enService, du, au, dispo, contexteDe(cave, maintenant));
  const offreDe = (id: string) => enService.find((o) => o.id === id)!;
  const duJour = (d: DateLocale) => creneaux.filter((c) => c.date === d);
  const lien = (v: Vue, d: DateLocale) => `/cave/${slug}/agenda?v=${v}&d=${d}`;
  const retour = lien(vue, jour);
  const message = typeof q.fait === "string" ? MESSAGES[q.fait] : undefined;

  const tuile = (c: Creneau) => {
    const o = offreDe(c.offreId);
    return (
      <Lien
        key={ancre(c)}
        className={`ec-slot ag-slot${classeTuile(c, o)}${c.etat === "passe" ? " is-past" : ""}`}
        href={`${lien("jour", c.date)}#${ancre(c)}`}
      >
        <b>
          <span className="num">{c.heure}</span> {titreOffre(o)}
        </b>
        <span className="num">{ligneTuile(c)}</span>
      </Lien>
    );
  };

  function vueSemaine() {
    return (
      <div className="ag-week">
        {JOURS_SEMAINE.map((j, i) => {
          const d = ajouterJours(du, i);
          const fermeture = fermetureDu(d, dispo.fermetures);
          const liste = duJour(d);
          const personnes = liste.reduce((n, c) => n + c.prises, 0);
          return (
            <section key={d} className={`ag-day${d === aujourdhui ? " is-today" : ""}`} aria-label={libelleJour(d)}>
              <h3>
                <Lien href={lien("jour", d)}>
                  <span>{j.court}</span> <b className="num">{Number(d.slice(8))}</b>
                </Lien>
                {personnes > 0 && <span className="quiet num">{personnes} pers.</span>}
              </h3>
              <div className="ag-items">
                {fermeture ? (
                  <span className="ec-slot ec-slot--closed">
                    <b>Fermé</b>
                    {fermeture.motif}
                  </span>
                ) : liste.length ? (
                  liste.map(tuile)
                ) : (
                  <span className="ag-none">Aucun créneau</span>
                )}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  function vueMois() {
    const mois = jour.slice(0, 7);
    return (
      <div className="ag-month">
        <div className="ag-mhead" aria-hidden="true">
          {JOURS_SEMAINE.map((j) => (
            <span key={j.jour}>{j.court}</span>
          ))}
        </div>
        <div className="ag-mgrid">
          {Array.from({ length: 42 }, (_, i) => {
            const d = ajouterJours(du, i);
            const fermeture = fermetureDu(d, dispo.fermetures);
            const ouverts = duJour(d).filter((c) => c.etat !== "ferme" && c.etat !== "bloque");
            const personnes = ouverts.reduce((n, c) => n + c.prises, 0);
            const capacite = ouverts.reduce((n, c) => n + c.capacite, 0);
            const complets = ouverts.filter((c) => c.etat === "complet").length;
            const part = capacite ? personnes / capacite : 0;
            const classes = `ag-cell${d.slice(0, 7) !== mois ? " is-out" : ""}${d === aujourdhui ? " is-today" : ""}${fermeture || !ouverts.length ? " is-closed" : ""}`;
            return (
              <Lien key={d} className={classes} href={lien("jour", d)} aria-label={`${libelleJour(d)}${fermeture ? ", fermé" : `, ${ouverts.length} créneaux, ${personnes} personnes`}`}>
                <b className="num">{Number(d.slice(8))}</b>
                {fermeture ? (
                  <span className="ag-cl">Fermé</span>
                ) : ouverts.length ? (
                  <>
                    <span className="num ag-p">{personnes > 0 ? personnes : ""}</span>
                    <span className={`ec-meter${part >= PART_HAUTE ? " is-high" : ""}`}>
                      <span style={{ width: `${Math.round(part * 100)}%` }} />
                    </span>
                    {complets > 0 && <span className="ag-full">{complets > 1 ? `${complets} complets` : "1 complet"}</span>}
                  </>
                ) : null}
              </Lien>
            );
          })}
        </div>
      </div>
    );
  }

  function vueJour() {
    const fermeture = fermetureDu(jour, dispo.fermetures);
    const liste = duJour(jour);
    if (fermeture) {
      return (
        <div className="empty">
          <Icone icone={Lock} />
          <b>Fermé : {fermeture.motif}</b>
          <p>
            {libellePlage(fermeture.du, fermeture.au)}. Aucune offre
            n&apos;est proposée ce jour-là.
          </p>
          <Lien className="lnk" href={`/cave/${slug}/agenda/fermetures`}>
            Voir les fermetures
          </Lien>
        </div>
      );
    }
    if (!liste.length) {
      return (
        <div className="empty">
          <b>Aucun créneau ce jour-là</b>
          <p>Tu peux ajouter des créneaux depuis les disponibilités d&apos;une offre.</p>
          <Lien className="ec-btn" href={`/cave/${slug}/offres`}>
            Voir les offres
          </Lien>
        </div>
      );
    }
    return (
      <div className="ag-daylist">
        {liste.map((c) => {
          const o = offreDe(c.offreId);
          const etat = libelleEtatCreneau(c);
          const peutBloquer = c.etat !== "passe" && c.etat !== "bloque";
          return (
            <section key={ancre(c)} id={ancre(c)} className="ec-card ag-card" aria-label={`${c.heure}, ${titreOffre(o)}`}>
              <h3 className="slot-h">
                <span className="num slot-time">{c.heure}</span>
                <span className="slot-name">
                  {titreOffre(o)} <span className="quiet">· {libelleDuree(o.dureeMinutes)}</span>
                </span>
                <Jauge prises={c.prises} capacite={c.capacite} />
                {etat && <span className={`ec-pill ${c.etat === "complet" ? "ec-pill--cancel" : "ec-pill--neutral"}`}>{etat}</span>}
              </h3>
              <p className="slot-none">Personne pour l&apos;instant.</p>
              <div className="ag-card-acts">
                {c.etat === "bloque" ? (
                  <form action={debloquer.bind(null, slug, c.offreId, c.date, c.heure)}>
                    <input type="hidden" name="retour" value={retour} />
                    <button type="submit" className="ec-btn ec-btn--sm">
                      <Icone icone={Undo2} />
                      Débloquer
                    </button>
                    <AttenteEnvoi />
                  </form>
                ) : (
                  peutBloquer && (
                    <form action={bloquer.bind(null, slug, c.offreId, c.date, c.heure)}>
                      <input type="hidden" name="retour" value={retour} />
                      <button type="submit" className="ec-btn ec-btn--sm">
                        <Icone icone={Ban} />
                        Bloquer
                      </button>
                      <AttenteEnvoi />
                    </form>
                  )
                )}
              </div>
            </section>
          );
        })}
      </div>
    );
  }

  const annulerBlocage =
    q.fait === "bloque" && typeof q.co === "string" && typeof q.cd === "string" && typeof q.ch === "string" ? (
      <form action={debloquer.bind(null, slug, q.co, q.cd, q.ch)}>
        <input type="hidden" name="retour" value={retour} />
        <button type="submit">Annuler</button>
        <AttenteEnvoi />
      </form>
    ) : undefined;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Agenda</h1>
          <p className="sum">Toutes les heures sont en heure suisse.</p>
        </div>
        <div className="acts">
          <Lien className="ec-btn" href={`/cave/${slug}/agenda/fermetures`}>
            <Icone icone={Lock} />
            Fermetures
          </Lien>
        </div>
      </div>
      <ErreurCalendrier erreur={q.erreur} />
      <div className="ag-bar">
        <div className="ag-nav">
          <Lien className="ec-btn ec-btn--icon" href={lien(vue, avant)} aria-label="Précédent">
            <Icone icone={ChevronLeft} />
          </Lien>
          <Lien className="ec-btn ec-btn--icon" href={lien(vue, apres)} aria-label="Suivant">
            <Icone icone={ChevronRight} />
          </Lien>
          <h2 className="ag-title">{titre}</h2>
          {jour !== aujourdhui && (
            <Lien className="ec-btn ec-btn--sm" href={lien(vue, aujourdhui)}>
              Aujourd&apos;hui
            </Lien>
          )}
        </div>
        <nav className="ec-seg" aria-label="Vue">
          {VUES.map(([v, libelle]) => (
            <Lien key={v} href={lien(v, jour)} aria-current={v === vue ? "true" : undefined}>
              {libelle}
            </Lien>
          ))}
        </nav>
      </div>
      {vue === "jour" ? vueJour() : vue === "mois" ? vueMois() : vueSemaine()}
      {vue !== "jour" && (
        <div className="ag-legend" aria-label="Légende">
          <span>
            <i className="ec-slot" />
            Dégustation, événement
          </span>
          <span>
            <i className="ec-slot ec-slot--visit" />
            Visite
          </span>
          <span>
            <i className="ec-slot ec-slot--full" />
            Complet
          </span>
          <span>
            <i className="ec-slot ec-slot--closed" />
            Bloqué ou fermé
          </span>
        </div>
      )}
      <p className="foot">Touche un créneau pour voir qui vient ou le bloquer.</p>
      {message && <Toast key={`${q.fait}-${q.co}-${q.cd}-${q.ch}`} texte={message} annuler={annulerBlocage} />}
    </>
  );
}
