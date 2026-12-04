import { AlertTriangle, Ban, ChevronLeft, ChevronRight, Lock, Plus, Undo2, X } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { MESSAGE_REFUS_ROLE } from "@/domaine/connexion/regles";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import { libelleEtatCreneau, libelleJour, libelleMois, libellePlage, libelleSemaine } from "@/domaine/calendrier/format";
import { ajouterJours, ajouterMois, dateLocale, debutDuMois, estDateLocale, lundiDe, type DateLocale } from "@/domaine/calendrier/heure";
import { creneauxSurPlage, fermetureDu, JOURS_SEMAINE, messageFermeture, type Creneau } from "@/domaine/calendrier/regles";
import { titreOffre } from "@/domaine/offres/regles";
import { libelleDuree } from "@/domaine/offres/format";
import type { OffreEnBase } from "@/db/offres";
import { peutAcceder } from "@/domaine/connexion/regles";
import { caveOu404 } from "../donnees";
import { ErreurCalendrier, Jauge } from "../calendrier-ui";
import { bloquer, debloquer } from "../calendrier-actions";
import { GlisserCreneaux, GlisserPlage, GlisserReservations } from "./glisser";
import { ErreurReservation, Statut } from "../reservations/ui";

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
  "date-deplacee": "Créneau déplacé.",
  "reservation-deplacee": "Réservation déplacée. Le message au visiteur est prêt.",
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
  const cave = await caveOu404(slug, "agenda");
  // L'accueil regarde l'agenda ; réserver, bloquer, glisser et fermer restent au bureau et au propriétaire (section 9).
  const gere = peutAcceder(cave.acces.role, "gerer_reservations");
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const vue: Vue = VUES.some(([v]) => v === q.v) ? (q.v as Vue) : "jour";
  const jour = typeof q.d === "string" && estDateLocale(q.d) ? q.d : aujourdhui;
  // Vue mois : le jour agrandi à côté de la grille.
  const choisi = vue === "mois" && typeof q.j === "string" && estDateLocale(q.j) ? q.j : null;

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

  // Les réservations une à une : le jour détaillé (vue jour, jour agrandi du mois) ou les 7 jours de la semaine,
  // où on les glisse d'un jour à l'autre sur ordinateur (retour de Sam, 4.12.2026).
  const detaille = vue === "jour" ? jour : choisi;
  const joursDetailles = vue === "semaine" ? Array.from({ length: 7 }, (_, i) => ajouterJours(du, i)) : detaille ? [detaille] : [];
  const { offres, dispo, reservations } = await chargerCalendrier(cave.id, undefined, { reservationsDes: joursDetailles });
  // Le planning montre ce que les visiteurs peuvent réserver : les offres publiées et en service.
  // Une offre sortie du service garde ses réservations visibles, sans ses créneaux (traitée comme « sur demande »).
  const visibles = offres.flatMap((o) =>
    o.statut === "publiee" && !o.archiveeLe ? [o] : dispo.reservations.some((r) => r.offreId === o.id) ? [{ ...o, modeDisponibilite: "sur_demande" as const }] : [],
  );
  const ctx = contexteDe(cave, maintenant);
  const creneaux = creneauxSurPlage(visibles, du, au, dispo, ctx);
  const duChoisi = choisi ? creneauxSurPlage(visibles, choisi, choisi, dispo, ctx) : [];
  const offreDe = (id: string) => visibles.find((o) => o.id === id)!;
  const dansCreneau = (c: Creneau) => reservations.filter((r) => r.offreId === c.offreId && r.date === c.date && r.heure === c.heure);
  const duJour = (d: DateLocale) => creneaux.filter((c) => c.date === d);
  const lien = (v: Vue, d: DateLocale) => `/cave/${slug}/agenda?v=${v}&d=${d}`;
  const lienMois = (j: DateLocale) => `${lien("mois", jour)}&j=${j}#jour-choisi`;
  const retour = choisi ? `${lien(vue, jour)}&j=${choisi}` : lien(vue, jour);
  // Un créneau d'événement à venir se déplace en le glissant vers un autre jour (vue semaine).
  const dateDeplacable = (c: Creneau) =>
    offreDe(c.offreId).modeDisponibilite === "dates" && c.etat !== "passe" && c.etat !== "ferme"
      ? dispo.dates.find((x) => x.offreId === c.offreId && x.date === c.date && x.heure === c.heure)?.id
      : undefined;
  const message = q.fait === "fermeture" ? messageFermeture(Number(q.rf) || 0) : typeof q.fait === "string" ? MESSAGES[q.fait] : undefined;

  const tuile = (c: Creneau) => {
    const o = offreDe(c.offreId);
    const dateId = vue === "semaine" ? dateDeplacable(c) : undefined;
    const lienTuile = `${lien("jour", c.date)}#${ancre(c)}`;
    const classes = `ec-slot ag-slot${classeTuile(c, o)}${c.etat === "passe" ? " is-past" : ""}`;
    const contenu = (
      <>
        <b>
          <span className="num">{c.heure}</span> {titreOffre(o)}
        </b>
        <span className="num">{ligneTuile(c)}</span>
      </>
    );
    if (vue !== "semaine") {
      return (
        <Lien key={ancre(c)} className={classes} href={lienTuile} draggable={false}>
          {contenu}
        </Lien>
      );
    }
    // Semaine : la tuile montre qui vient ; chaque nom se glisse vers un autre créneau ou un autre jour.
    const qui = dansCreneau(c);
    return (
      <div
        key={ancre(c)}
        className={`${classes} ag-slot--semaine`}
        data-c-offre={c.offreId}
        data-c-date={c.date}
        data-c-heure={c.heure}
        {...(dateId ? { "data-deplacer": dateId, "data-offre": c.offreId, "data-date": c.date, "data-prises": c.prises, title: "Glisse-le vers un autre jour pour le déplacer" } : {})}
      >
        <Lien className="ag-slot-lien" href={lienTuile} draggable={false}>
          {contenu}
        </Lien>
        {qui.length > 0 && (
          <ul className="ag-slot-qui" aria-label="Réservations">
            {qui.map((r) => (
              <li
                key={r.id}
                {...(gere && c.etat !== "passe" ? { "data-reservation": r.id, "data-r-offre": r.offreId, "data-r-date": r.date, "data-r-heure": r.heure, "data-r-nom": r.nom, title: "Glisse-la vers un autre créneau pour la déplacer" } : {})}
              >
                <Lien href={`/cave/${slug}/reservations/${r.id}`} draggable={false}>
                  {r.nom}
                </Lien>
                <span className="num">{r.personnes}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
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
            <section key={d} className={`ag-day${d === aujourdhui ? " is-today" : ""}`} aria-label={libelleJour(d)} data-jour={d}>
              <h3>
                <Lien href={lien("jour", d)}>
                  <span>{j.court}</span> <b className="num">{Number(d.slice(8))}</b>
                </Lien>
                {personnes > 0 && <span className="quiet num">{personnes} pers.</span>}
              </h3>
              <div className="ag-items">
                {fermeture ? (
                  <>
                    <span className="ec-slot ec-slot--closed">
                      <b>Fermé</b>
                      {fermeture.motif}
                    </span>
                    {/* Une fermeture n'annule rien : les réservations déjà prises restent visibles. */}
                    {liste.filter((c) => c.prises > 0).map(tuile)}
                  </>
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
            const attendues = fermeture ? duJour(d).reduce((n, c) => n + c.prises, 0) : 0;
            const capacite = ouverts.reduce((n, c) => n + c.capacite, 0);
            const complets = ouverts.filter((c) => c.etat === "complet").length;
            const part = capacite ? personnes / capacite : 0;
            const classes = `ag-cell${d.slice(0, 7) !== mois ? " is-out" : ""}${d === aujourdhui ? " is-today" : ""}${fermeture || !ouverts.length ? " is-closed" : ""}`;
            return (
              <Lien key={d} className={`${classes}${d === choisi ? " is-choisi" : ""}`} href={lienMois(d)} draggable={false} data-date={d} aria-current={d === choisi ? "date" : undefined} aria-label={`${libelleJour(d)}${fermeture ? `, fermé${attendues ? `, ${attendues} personnes réservées quand même` : ""}` : `, ${ouverts.length} créneaux, ${personnes} personnes`}`}>
                <b className="num">{Number(d.slice(8))}</b>
                {fermeture ? (
                  <>
                    <span className="ag-cl">Fermé</span>
                    {attendues > 0 && <span className="ag-full ag-alerte">{attendues} pers.</span>}
                  </>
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
    if (!gere) return cartesDuJour(jour, duJour(jour));
    return (
      <GlisserReservations key={retour} slug={slug} retour={retour} aujourdhui={aujourdhui}>
        {cartesDuJour(jour, duJour(jour))}
      </GlisserReservations>
    );
  }

  /** Le détail d'un jour : la vue jour, et le jour agrandi dans le mois. */
  function cartesDuJour(date: DateLocale, liste: Creneau[]) {
    const fermeture = fermetureDu(date, dispo.fermetures);
    const reservees = liste.filter((c) => c.prises > 0);
    if (fermeture && reservees.length) {
      // Une fermeture n'annule rien : la cave voit qui vient quand même, pour le prévenir ou le déplacer.
      const n = reservees.reduce((t, c) => t + Math.max(1, dansCreneau(c).length), 0);
      const personnes = reservees.reduce((t, c) => t + c.prises, 0);
      return (
        <>
          <div className="banner banner--warn" role="alert">
            <Icone icone={AlertTriangle} />
            <span className="t">
              <b>Fermé : {fermeture.motif}, mais {personnes} {personnes > 1 ? "personnes sont réservées" : "personne est réservée"}</b>
              {libellePlage(fermeture.du, fermeture.au)}. La fermeture n&apos;annule pas {n > 1 ? "ces réservations" : "cette réservation"} :
              préviens {n > 1 ? "les visiteurs" : "le visiteur"}, déplace ou annule depuis la fiche.
            </span>
            <Lien className="lnk" href={`/cave/${slug}/agenda/fermetures`}>
              Voir les fermetures
            </Lien>
          </div>
          <div className="ag-daylist">{reservees.map(carte)}</div>
        </>
      );
    }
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
    return <div className="ag-daylist">{liste.map(carte)}</div>;
  }

  /** Un créneau du jour détaillé : qui vient, réserver, bloquer. */
  function carte(c: Creneau) {
    const o = offreDe(c.offreId);
    const etat = libelleEtatCreneau(c);
    const peutBloquer = c.etat !== "passe" && c.etat !== "bloque" && c.etat !== "ferme";
    return (
      <section
        key={ancre(c)}
        id={ancre(c)}
        className="ec-card ag-card"
        aria-label={`${c.heure}, ${titreOffre(o)}`}
        data-c-offre={c.offreId}
        data-c-date={c.date}
        data-c-heure={c.heure}
      >
        <h3 className="slot-h">
          <span className="num slot-time">{c.heure}</span>
          <span className="slot-name">
            {titreOffre(o)} <span className="quiet">· {libelleDuree(o.dureeMinutes)}</span>
          </span>
          <Jauge prises={c.prises} capacite={c.capacite} />
          {etat && <span className={`ec-pill ${c.etat === "complet" ? "ec-pill--cancel" : "ec-pill--neutral"}`}>{etat}</span>}
        </h3>
        {dansCreneau(c).length ? (
          <ul className="ag-resa" aria-label="Réservations">
            {dansCreneau(c).map((r) => (
              <li
                key={r.id}
                {...(c.etat !== "passe" ? { "data-reservation": r.id, "data-r-offre": r.offreId, "data-r-date": r.date, "data-r-heure": r.heure, "data-r-nom": r.nom, title: "Glisse-la vers un autre créneau pour la déplacer" } : {})}
              >
                <Lien href={`/cave/${slug}/reservations/${r.id}`} draggable={false}>
                  {r.nom}
                </Lien>
                <span className="num quiet">{r.personnes} pers.</span>
                <Statut statut={r.statut} devis={r.devis} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="slot-none">Personne pour l&apos;instant.</p>
        )}
        {gere && <div className="ag-card-acts">
          {c.etat !== "passe" && c.etat !== "ferme" && (
            <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations/nouvelle?o=${c.offreId}&d=${c.date}&h=${c.heure}`}>
              <Icone icone={Plus} />
              Réserver
            </Lien>
          )}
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
                {/* Le bouton dit l'heure et l'offre : on ne bloque pas le créneau du voisin par erreur. */}
                <button type="submit" className="ec-btn ec-btn--sm" aria-label={`Bloquer ${c.heure}, ${titreOffre(o)}`}>
                  <Icone icone={Ban} />
                  Bloquer {c.heure}
                </button>
                <AttenteEnvoi />
              </form>
            )
          )}
        </div>}
      </section>
    );
  }

  function vueMoisAvecJour() {
    if (!choisi) return vueMois();
    return (
      <div className="ag-mois-jour">
        {vueMois()}
        <section className="ag-panneau" id="jour-choisi" aria-label={`Détail du ${libelleJour(choisi, { debutDePhrase: false })}`}>
          <div className="ag-panneau-tete">
            <h2 className="ag-title">{libelleJour(choisi)}</h2>
            <Lien className="lnk" href={lien("jour", choisi)}>
              Ouvrir la journée
            </Lien>
            <Lien className="ec-btn ec-btn--icon" href={lien("mois", jour)} aria-label="Fermer le détail du jour" scroll={false}>
              <Icone icone={X} />
            </Lien>
          </div>
          {cartesDuJour(choisi, duChoisi)}
        </section>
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
        {gere && (
          <div className="acts">
            <Lien className="ec-btn" href={`/cave/${slug}/agenda/fermetures`}>
              <Icone icone={Lock} />
              Fermetures
            </Lien>
          </div>
        )}
      </div>
      {String(q.erreur ?? "").startsWith("r-") ? <ErreurReservation erreur={q.erreur} /> : <ErreurCalendrier erreur={q.erreur} />}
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
      {vue === "jour" ? (
        vueJour()
      ) : !gere ? (
        vue === "mois" ? vueMoisAvecJour() : vueSemaine()
      ) : vue === "mois" ? (
        <GlisserPlage key={retour} slug={slug} retour={retour} aujourdhui={aujourdhui}>
          <GlisserReservations slug={slug} retour={retour} aujourdhui={aujourdhui}>
            {vueMoisAvecJour()}
          </GlisserReservations>
        </GlisserPlage>
      ) : (
        <GlisserCreneaux key={retour} slug={slug} retour={retour} aujourdhui={aujourdhui}>
          <GlisserReservations slug={slug} retour={retour} aujourdhui={aujourdhui}>
            {vueSemaine()}
          </GlisserReservations>
        </GlisserCreneaux>
      )}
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
      <p className="foot">
        {vue === "mois"
          ? "Touche un jour pour l'agrandir. Glisse sur plusieurs jours pour les fermer (au doigt : appui long, puis glisse)."
          : vue === "semaine"
            ? "Touche un créneau pour voir qui vient ou le bloquer. Glisse un nom vers un autre créneau ou un autre jour pour déplacer la réservation, ou un événement vers un autre jour."
            : "Glisse une réservation vers un autre créneau pour la déplacer (au doigt : appui long, puis glisse). Le visiteur est prévenu."}
      </p>
      {message && <Toast key={`${q.fait}-${q.co}-${q.cd}-${q.ch}`} texte={message} annuler={annulerBlocage} />}
      {q.refus === "role" && <Toast texte={MESSAGE_REFUS_ROLE} />}
    </>
  );
}
