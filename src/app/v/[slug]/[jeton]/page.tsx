import { initiales } from "@/domaine/caves/initiales";
import type { Metadata } from "next";
import { PageVisiteur } from "@/app/memoire-visiteur";
import { InfosPratiques, Lieu, styleCave } from "@/app/r/[slug]/commun";
import { TEXTES_MODULE } from "@/domaine/module/textes";
import { notFound } from "next/navigation";
import { trouverCavePublique } from "@/db/offres";
import { langueDuLien, lireParJeton } from "@/db/lien-personnel";
import { dateLocale } from "@/domaine/calendrier/heure";
import { jourEnLangue, listeOptions, montantVisiteur } from "@/domaine/notifications/regles";
import { LIBELLES, MODELES_DEPART, phraseSansVisite, TEXTES_LIEN, TYPE_OFFRE_PAR_LANGUE } from "@/domaine/notifications/textes";
import { formaterChf } from "@/domaine/offres/format";
import { numeroComposable } from "@/domaine/reservations/regles";
import { accepterPrix, annulerVisite, changerHeure } from "./actions";

// Un lien personnel ne doit ni être indexé ni fuiter par l'en-tête Referer.
export const metadata: Metadata = { title: "EnCave", robots: { index: false, follow: false }, referrer: "no-referrer" };

/** E4.3 — La page du lien personnel, entièrement dans la langue du visiteur (maquette : v/gerer). */
export default async function PageLienPersonnel({ params, searchParams }: PageProps<"/v/[slug]/[jeton]">) {
  const { slug, jeton } = await params;
  const q = await searchParams;
  const cave = await trouverCavePublique(slug);
  if (!cave) {
    const langue = await langueDuLien(slug, jeton);
    if (!langue) notFound();
    const message = {
      fr: "Cette réservation n’est pas disponible pour le moment. Contactez directement la cave.",
      de: "Diese Reservierung ist zurzeit nicht verfügbar. Kontaktieren Sie das Weingut direkt.",
      en: "This booking is currently unavailable. Contact the winery directly.",
    };
    return <PageVisiteur className="visiteur" lang={langue}><p>{message[langue]}</p></PageVisiteur>;
  }
  const r = await lireParJeton(cave, jeton, new Date());
  if (!r) notFound();
  const l = r.langue;
  const T = TEXTES_LIEN[l];
  const L = LIBELLES[l];
  const titre = r.offreTitre ?? TYPE_OFFRE_PAR_LANGUE[l][r.typeOffre];
  const jour = jourEnLangue(r.date, l);
  // Tant que la cave n'a pas dit oui, c'est une demande : elle se retire, elle ne s'annule pas.
  const demande = r.statut === "demandee" || r.jamaisConfirmee;
  const confirmer = q.annuler === "1";
  // Retour de Sam (5.12.2026) : toucher une heure ne l'enregistre pas, il faut la valider. Seule une heure proposée compte.
  const heureVisee = typeof q.heure === "string" && r.etat === "modifiable" ? r.autresHeures.find((h) => h.heure === q.heure) : undefined;
  const fait = q.fait === "annulee" ? (r.jamaisConfirmee ? T.demandeRetireeOk : T.annuleeOk) : q.fait === "heure" ? T.heureChangee : q.fait === "accepte" ? T.accepte : null;

  const montant =
    r.etat === "devis" && r.prixDevisCentimes && r.montantCentimes
      ? L.prixPropose(formaterChf(r.prixDevisCentimes), formaterChf(r.montantCentimes))
      : r.montantCentimes !== null && r.etat !== "annulee"
        ? // E8 — Ce qui est payé en ligne, et le solde éventuel (campagne secrétaire E6 à E8).
          montantVisiteur(r.montantCentimes, r.paye, l)
        : null;
  const telephone = cave.telephone && numeroComposable(cave.telephone);
  const jourMaj = jour.charAt(0).toUpperCase() + jour.slice(1);
  const page = `/v/${slug}/${jeton}`;
  // Une réservation vivante porte une pastille courte ; une réservation annulée ou passée se dit en une phrase, plus bas.
  // Le jour même, l'heure passée ne veut pas dire que la visite a eu lieu : le client est peut-être en retard ou perdu.
  const aujourdhui = dateLocale(new Date());
  const pratique = r.etat !== "annulee" && r.date >= aujourdhui;
  const vivante = r.etat === "passee" ? pratique && r.statut === "confirmee" : r.etat !== "annulee";
  const terminee = r.etat === "passee" && (!pratique || r.statut === "venue");
  const ton = r.etat === "attente" || r.etat === "devis" || r.statut === "a_payer" || r.prevenuFerme ? "attente" : "ok";
  const etat = r.etat === "attente" ? T.attenteCave : r.etat === "devis" ? T.prixPropose : r.statut === "a_payer" ? TEXTES_MODULE[l].paiementTitre : r.prevenuFerme ? MODELES_DEPART.fermeture[l].sujet : T.confirmee;

  return (
    <PageVisiteur className="visiteur" lang={l} style={styleCave(cave)}>
      <header className="visiteur-cave">
        <span className="m-logo" aria-hidden="true">
          {initiales(cave.nom)}
        </span>
        <div>
          <b>{cave.nom}</b>
          <span>{cave.adresse}</span>
        </div>
      </header>
      <section className="visiteur-carte">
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
        <div className="visiteur-hero">
          <p className="visiteur-surtitre">
            {demande ? T.titreDemande : T.titre} · <span className="num">{r.numero}</span>
          </p>
          <h1 className="visiteur-titre">{titre}</h1>
          <p className="visiteur-quand">
            {jourMaj}, <b className="num">{L.heure(r.heure)}</b>
          </p>
          {vivante && <p className={`visiteur-etat visiteur-etat--${ton}`}>{etat}</p>}
        </div>
        <dl className="visiteur-infos">
          <div>
            <dt>{L.qui}</dt>
            <dd>{L.personnes(r.personnes)}</dd>
          </div>
          {r.lieu && (
            <div>
              <dt>{L.lieu}</dt>
              <dd><Lieu visite={r} mention={TEXTES_MODULE[l].enFrancais} /></dd>
            </div>
          )}
          {pratique && r.infosPratiques && (
            <div>
              <dt>{L.infos}</dt>
              <dd><InfosPratiques texte={r.infosPratiques} langue={l} /></dd>
            </div>
          )}
          {pratique && cave.telephone && (
            <div>
              <dt>{T.telephone}</dt>
              <dd>{telephone ? <a className="visiteur-tel" href={`tel:${telephone}`}>{cave.telephone}</a> : cave.telephone}</dd>
            </div>
          )}
          {r.options.length > 0 && r.etat !== "annulee" && (
            <div>
              <dt>{L.options}</dt>
              <dd>{listeOptions(r.options)}</dd>
            </div>
          )}
          {montant && (
            <div>
              <dt>{r.etat === "devis" ? T.prixPropose : L.montant}</dt>
              <dd>{montant}</dd>
            </div>
          )}
        </dl>
        {r.etat === "annulee" && <p className="visiteur-note">{phraseSansVisite(l, r)}</p>}
        {/* Une demande restée sans réponse n'a pas eu de visite : on ne remercie pas d'être venu. */}
        {/* Prévenu que la cave ferme : la visite n'a pas eu lieu, sauf si la cave l'a notée venue. */}
        {terminee && <p className="visiteur-note">{demande ? T.demandeInactive : r.prevenuFerme && r.statut !== "venue" ? MODELES_DEPART.fermeture[l].sujet : T.passee}</p>}
        {r.statut === "a_payer" && (
          <a className="ec-btn ec-btn--primary visiteur-bouton" href={`/r/${slug}/payer/${jeton}?lang=${l}`}>
            {TEXTES_MODULE[l].paiementTitre}
          </a>
        )}

        {r.etat === "trop_tard" && (
          <p className="visiteur-tard">
            {cave.telephone ? T.tropTard(cave.telephone) : T.tropTardSansTel}
          </p>
        )}

        {r.etat === "devis" && (
          <form action={accepterPrix.bind(null, slug, jeton)}>
            <button type="submit" className="ec-btn ec-btn--primary visiteur-bouton">
              {T.accepter}
            </button>
          </form>
        )}

        {(r.etat === "modifiable" || r.etat === "trop_tard") && !r.prevenuFerme && (
          <a className="ec-btn visiteur-bouton" href={`${page}/agenda.ics`}>
            {T.agenda}
          </a>
        )}

        {r.etat === "modifiable" && (
          <>
            <p className="quiet">{T.annulationGratuite(r.annulationGratuiteHeures)}</p>
            {heureVisee ? (
              <form action={changerHeure.bind(null, slug, jeton)} className="visiteur-validation" aria-labelledby="visiteur-question">
                <h2 id="visiteur-question" className="visiteur-validation-q">
                  {T.questionHeure(L.heure(r.heure), L.heure(heureVisee.heure))}
                </h2>
                <input type="hidden" name="heure" value={heureVisee.heure} />
                <div className="visiteur-validation-actions">
                  <button type="submit" className="ec-btn ec-btn--primary">
                    {T.confirmerHeure}
                  </button>
                  <a className="ec-btn ec-btn--quiet" href={page}>
                    {T.garderHeure}
                  </a>
                </div>
              </form>
            ) : (
              r.autresHeures.length > 0 && (
                <div className="visiteur-heures">
                  <h2 className="ec-label">{T.autresHeures}</h2>
                  <div className="chips">
                    {r.autresHeures.map((h) => (
                      <a key={h.heure} href={`${page}?heure=${encodeURIComponent(h.heure)}`} className="ec-chip">
                        <span className="num">{L.heure(h.heure)}</span>
                        <small>{T.places(h.restantes)}</small>
                      </a>
                    ))}
                  </div>
                </div>
              )
            )}
          </>
        )}

        {(r.etat === "modifiable" || r.etat === "attente" || r.etat === "devis") &&
          (confirmer ? (
            <form action={annulerVisite.bind(null, slug, jeton)} className="visiteur-annuler">
              <button type="submit" className="ec-btn ec-btn--danger visiteur-bouton">
                {demande ? T.confirmerRetrait : T.confirmerAnnulation}
              </button>
            </form>
          ) : (
            <a className="ec-btn ec-btn--quiet visiteur-bouton" href={`${page}?annuler=1`}>
              {demande ? T.retirer : T.annuler}
            </a>
          ))}
      </section>
      <p className="visiteur-securite">{T.securite}</p>
    </PageVisiteur>
  );
}
