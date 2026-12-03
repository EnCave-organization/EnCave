import type { Metadata } from "next";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { notFound } from "next/navigation";
import { CalendarPlus, Lock, Phone } from "lucide-react";
import { Icone } from "@/composants/icones";
import { trouverCave } from "@/db/offres";
import { lireParJeton } from "@/db/lien-personnel";
import { jourEnLangue } from "@/domaine/notifications/regles";
import { LIBELLES, TEXTES_LIEN, TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";
import { formaterChf } from "@/domaine/offres/format";
import { accepterPrix, annulerVisite, changerHeure } from "./actions";

// Un lien personnel ne doit ni être indexé ni fuiter par l'en-tête Referer.
export const metadata: Metadata = { title: "EnCave", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** E4.3 — La page du lien personnel, entièrement dans la langue du visiteur (maquette : v/gerer). */
export default async function PageLienPersonnel({ params, searchParams }: PageProps<"/v/[slug]/[jeton]">) {
  const { slug, jeton } = await params;
  const q = await searchParams;
  const cave = await trouverCave(slug);
  if (!cave) notFound();
  const r = await lireParJeton(cave, jeton, new Date());
  if (!r) notFound();
  const l = r.langue;
  const T = TEXTES_LIEN[l];
  const L = LIBELLES[l];
  const titre = r.offreTitre ?? TYPE_OFFRE_PAR_LANGUE[l][r.typeOffre];
  const jour = jourEnLangue(r.date, l);
  const confirmer = q.annuler === "1";
  const fait = q.fait === "annulee" ? T.annuleeOk : q.fait === "heure" ? T.heureChangee : q.fait === "accepte" ? T.accepte : null;

  return (
    <main className="visiteur" lang={l}>
      <header className="visiteur-cave">
        <b>{cave.nom}</b>
        <span>{cave.adresse}</span>
      </header>
      <section className="ec-card visiteur-carte">
        <h1 className="title-page">
          {T.titre} · <span className="num">{r.numero}</span>
        </h1>
        {fait && (
          <div className="banner banner--ok" role="status">
            <span className="t">{fait}</span>
          </div>
        )}
        {q.erreur && (
          <div className="banner banner--attention" role="alert">
            <span className="t">{T.erreur}</span>
          </div>
        )}
        <dl className="visiteur-details">
          <dt>{L.offre}</dt>
          <dd>{titre}</dd>
          <dt>{L.date}</dt>
          <dd>
            {jour.charAt(0).toUpperCase() + jour.slice(1)}, {L.heure(r.heure)}
          </dd>
          <dt>{L.qui}</dt>
          <dd>{L.personnes(r.personnes)}</dd>
          <dt>{L.lieu}</dt>
          <dd>{r.lieu}</dd>
          {r.etat === "devis" && r.prixDevisCentimes && r.montantCentimes ? (
            <>
              <dt>{T.prixPropose}</dt>
              <dd>{L.prixPropose(formaterChf(r.prixDevisCentimes), formaterChf(r.montantCentimes))}</dd>
            </>
          ) : r.montantCentimes !== null && r.etat !== "annulee" ? (
            <>
              <dt>{L.montant}</dt>
              <dd>
                {r.montantCentimes === 0
                  ? L.gratuit
                  : r.paye.centimes > 0
                    ? // E8 — Ce qui est payé en ligne, et le solde éventuel (campagne secrétaire E6 à E8).
                      `${L.paye(formaterChf(r.paye.centimes), r.paye.moyen ? L.moyens[r.paye.moyen] : "")}${r.montantCentimes > r.paye.centimes ? `, ${L.solde(formaterChf(r.montantCentimes - r.paye.centimes))}` : ""}`
                    : L.surPlace(formaterChf(r.montantCentimes))}
              </dd>
            </>
          ) : null}
        </dl>
        {r.statut === "a_payer" && (
          <a className="ec-btn ec-btn--primary" href={`/r/${slug}/payer/${jeton}?lang=${l}`}>
            {TEXTES_MODULE[l].paiementTitre}
          </a>
        )}

        {r.etat === "annulee" && <p className="muted">{T.annulee}</p>}
        {r.etat === "passee" && <p className="muted">{T.passee}</p>}
        {r.etat === "attente" && <p className="muted">{T.attenteCave}</p>}
        {r.etat === "trop_tard" && (
          <p className="visiteur-tard">
            <Icone icone={Phone} />
            {cave.telephone ? T.tropTard(cave.telephone) : T.tropTardSansTel}
          </p>
        )}

        {r.etat === "devis" && (
          <form action={accepterPrix.bind(null, slug, jeton)}>
            <button type="submit" className="ec-btn ec-btn--primary">
              {T.accepter}
            </button>
          </form>
        )}

        {(r.etat === "modifiable" || r.etat === "trop_tard") && (
          <a className="ec-btn" href={`/v/${slug}/${jeton}/agenda.ics`}>
            <Icone icone={CalendarPlus} />
            {T.agenda}
          </a>
        )}

        {r.etat === "modifiable" && (
          <>
            <p className="quiet">{T.annulationGratuite(r.annulationGratuiteHeures)}</p>
            {r.autresHeures.length > 0 && (
              <form action={changerHeure.bind(null, slug, jeton)} className="visiteur-heures">
                <h2 className="ec-label">{T.autresHeures}</h2>
                <div className="chips">
                  {r.autresHeures.map((h) => (
                    <button key={h.heure} type="submit" name="heure" value={h.heure} className="ec-chip">
                      <span className="num">{L.heure(h.heure)}</span>
                      <small>{T.places(h.restantes)}</small>
                    </button>
                  ))}
                </div>
              </form>
            )}
          </>
        )}

        {(r.etat === "modifiable" || r.etat === "attente" || r.etat === "devis") &&
          (confirmer ? (
            <form action={annulerVisite.bind(null, slug, jeton)} className="visiteur-annuler">
              <button type="submit" className="ec-btn ec-btn--danger">
                {T.confirmerAnnulation}
              </button>
            </form>
          ) : (
            <a className="ec-btn ec-btn--quiet" href={`/v/${slug}/${jeton}?annuler=1`}>
              {T.annuler}
            </a>
          ))}
      </section>
      <p className="visiteur-securite">
        <Icone icone={Lock} />
        {T.securite}
      </p>
    </main>
  );
}
