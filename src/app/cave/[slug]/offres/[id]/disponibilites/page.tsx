import { notFound } from "next/navigation";
import { Calendar, Check, ChevronLeft, Info, Plus, Trash2 } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { ChampDate } from "@/composants/selecteur-date";
import { ChampHeure } from "@/composants/selecteur-heure";
import { Toast } from "@/composants/toast";
import { chargerCalendrier, contexteDe } from "@/db/calendrier";
import { LIBELLES_MODE_DISPONIBILITE, MODES_DISPONIBILITE } from "@/domaine/calendrier/choix";
import { libelleEtatCreneau, libelleJour, libelleJourRelatif } from "@/domaine/calendrier/format";
import { dateLocale } from "@/domaine/calendrier/heure";
import { phraseRendezVous } from "@/domaine/calendrier/phrase-rendez-vous";
import { creneauxAVenir, etatOffreCalendrier, JOURS_SEMAINE, messageFermeture } from "@/domaine/calendrier/regles";
import { libelleDuree, libellePersonnes } from "@/domaine/offres/format";
import { TEXTES_ATTENTE } from "@/domaine/inscription/choix";
import { titreOffre } from "@/domaine/offres/regles";
import { caveOu404 } from "../../../donnees";
import { ToastRetour } from "../../../toast-retour";
import { avecEtats, ToastPrevenir } from "../../../fermetures-touchees";
import { CarteFermetures, ErreurCalendrier, Jauge } from "../../../calendrier-ui";
import { ajouterDate, ajouterHeure, basculer, choisirMode, enregistrerIncompatibles, retirerDate } from "../../../calendrier-actions";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Disponibilités · EnCave" };

/** Combien de créneaux à venir la colonne de droite montre. */
const PROCHAINS_MONTRES = 8;

const MESSAGES: Record<string, string> = {
  mode: "Mode enregistré.",
  horaire: "Horaires enregistrés.",
  heure: "Heure ajoutée.",
  date: "Date ajoutée.",
  "date-retiree": "Date retirée.",
  incompatibles: "Offres incompatibles enregistrées.",
  "fermeture-retiree": "Fermeture retirée.",
};

/** E2.1 à E2.4 — Quand une offre peut se réserver (maquette : offres/:id/disponibilites). */
export default async function PageDisponibilites({ params, searchParams }: PageProps<"/cave/[slug]/offres/[id]/disponibilites">) {
  const { slug, id } = await params;
  const q = await searchParams;
  const { fait, erreur, avant, rf } = q;
  const cave = await caveOu404(slug, "offres");
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const { offres, dispo, fermees } = await chargerCalendrier(cave.id, undefined, { fermeesDes: maintenant });
  const offre = offres.find((o) => o.id === id);
  if (!offre) notFound();

  const ctx = contexteDe(cave, maintenant);
  const aVenir = creneauxAVenir(offre, offres, dispo, ctx, aujourdhui, cave.horizonJours);
  const etat = etatOffreCalendrier(offre, aVenir.length);
  const devenueReservable = typeof avant === "string" && avant !== "reservable" && etat === "reservable" && offre.statut === "publiee";
  const message = devenueReservable ? cave.validation !== "validee" ? TEXTES_ATTENTE.creneau(titreOffre(offre)) : `« ${titreOffre(offre)} » est maintenant réservable.` : fait === "fermeture" ? messageFermeture(Number(rf) || 0) : messageDe(MESSAGES, fait);

  const retour = `/cave/${slug}/offres/${id}/disponibilites`;
  const touchees = avecEtats(cave, fermees);
  const horaires = dispo.horaires.filter((h) => h.offreId === id);
  const heures = [...new Set(horaires.map((h) => h.heure))].sort();
  const joursAvecHoraire = new Set(horaires.map((h) => h.jour));
  const dates = dispo.dates.filter((d) => d.offreId === id);
  const phrase = phraseRendezVous({ mode: offre.modeDisponibilite, horaires, dates, capacite: offre.personnesMax }, aujourdhui);
  const autres = offres.filter((o) => o.id !== id && !o.archiveeLe);
  const incompatibles = new Set(dispo.incompatibles.flatMap(([a, b]) => (a === id ? [b] : b === id ? [a] : [])));
  const titre = titreOffre(offre) || "Sans titre";
  const cache = <input type="hidden" name="retour" value={retour} />;
  const avantChamp = <input type="hidden" name="avant" value={etat} />;

  return (
    <>
      <Lien className="backlink" href={`/cave/${slug}/offres/${id}`}>
        <Icone icone={ChevronLeft} />
        {titre}
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">Disponibilités</h1>
          <p className="sum">
            {titre} · {libelleDuree(offre.dureeMinutes)} · {libellePersonnes(offre.personnesMin, offre.personnesMax)}
          </p>
        </div>
      </div>
      <ErreurCalendrier erreur={erreur} />
      {offre.statut === "publiee" && !offre.archiveeLe && etat === "sans_creneau" && (
        <div className="banner banner--attention">
          <Icone icone={Info} />
          <span className="t">
            <b>Personne ne peut la réserver</b>Elle est publiée, mais elle n&apos;a aucun créneau à venir.
          </span>
        </div>
      )}

      <div className="detail">
        <div className="stack">
          <section className="ec-card" aria-labelledby="t-quand">
            <h2 className="ec-card-title" id="t-quand">
              Quand peut-on la réserver
            </h2>
            <div className="form">
              <form action={choisirMode.bind(null, slug, id)} className="ec-seg" role="group" aria-label="Mode de réservation">
                {cache}
                {avantChamp}
                {MODES_DISPONIBILITE.map((m) => (
                  <button key={m} type="submit" name="mode" value={m} aria-pressed={offre.modeDisponibilite === m}>
                    {LIBELLES_MODE_DISPONIBILITE[m]}
                  </button>
                ))}
                <AttenteEnvoi />
              </form>

              {offre.modeDisponibilite === "reguliers" && (
                <>
                  <p className="quiet">Coche les heures de chaque jour.</p>
                  {heures.length > 0 ? (
                    <form action={basculer.bind(null, slug, id)} className="week">
                      {cache}
                      {avantChamp}
                      <table>
                        <thead>
                          <tr>
                            <th />
                            {heures.map((h) => (
                              <th key={h} className="num" scope="col">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {JOURS_SEMAINE.map((j) => (
                            <tr key={j.jour}>
                              <th scope="row">{j.nom}</th>
                              {heures.map((h) => {
                                const coche = horaires.some((x) => x.jour === j.jour && x.heure === h);
                                return (
                                  <td key={h}>
                                    <button type="submit" className="wk" name="cle" value={`${j.jour}|${h}`} aria-pressed={coche} aria-label={`${j.nom} ${h}`}>
                                      {coche && <Icone icone={Check} />}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <AttenteEnvoi />
                    </form>
                  ) : (
                    <p className="quiet">Aucune heure pour l&apos;instant. Ajoute la première ci-dessous.</p>
                  )}
                  {phrase && <p className="ec-well">{phrase}</p>}
                  <form action={ajouterHeure.bind(null, slug, id)} className="form" aria-label="Ajouter une heure">
                    {cache}
                    {avantChamp}
                    <fieldset className="ec-field">
                      <legend className="ec-label">Jours</legend>
                      <div className="jours">
                        {JOURS_SEMAINE.map((j) => (
                          <label key={j.jour} className="ec-chip">
                            <input type="checkbox" name="jours" value={j.jour} defaultChecked={joursAvecHoraire.has(j.jour)} />
                            {j.court}
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <div className="optadd">
                      <ChampHeure nom="heure" libelle="Heure" requis />
                      <button type="submit" className="ec-btn">
                        <Icone icone={Plus} />
                        Ajouter cette heure
                      </button>
                    </div>
                    <AttenteEnvoi />
                  </form>
                </>
              )}

              {offre.modeDisponibilite === "dates" && (
                <>
                  <p className="quiet">Pour un événement : une ou plusieurs dates, sans répétition.</p>
                  <div>
                    {dates.length ? (
                      dates.map((d) => (
                        <div className="line" key={d.id}>
                          <span className="t">
                            <b>
                              {libelleJour(d.date)}, {d.heure}
                            </b>
                            <span>{d.date < aujourdhui ? "Passée" : `${offre.personnesMax} places`}</span>
                          </span>
                          <form action={retirerDate.bind(null, slug, id, d.id)}>
                            {cache}
                            {avantChamp}
                            <button type="submit" className="ec-btn ec-btn--icon" aria-label={`Retirer le ${libelleJour(d.date)}, ${d.heure}`}>
                              <Icone icone={Trash2} />
                            </button>
                            <AttenteEnvoi />
                          </form>
                        </div>
                      ))
                    ) : (
                      <p className="quiet">Aucune date pour l&apos;instant.</p>
                    )}
                  </div>
                  {phrase && <p className="ec-well">{phrase}</p>}
                  <form action={ajouterDate.bind(null, slug, id)} className="optadd" aria-label="Ajouter une date">
                    {cache}
                    {avantChamp}
                    <ChampDate nom="date" libelle="Date" vide="Choisir la date" aujourdhui={aujourdhui} min={aujourdhui} requis />
                    <ChampHeure nom="heure" libelle="Heure" requis />
                    <button type="submit" className="ec-btn">
                      <Icone icone={Plus} />
                      Ajouter la date
                    </button>
                    <AttenteEnvoi />
                  </form>
                </>
              )}

              {offre.modeDisponibilite === "sur_demande" && (
                <div className="banner">
                  <Icone icone={Info} />
                  <span className="t">
                    <b>Pas de créneau fixe</b>Le visiteur propose une date et un nombre de personnes. La demande arrive « à
                    valider » ou « à chiffrer », et tu réponds.
                  </span>
                </div>
              )}
            </div>
          </section>

          <section className="ec-card" aria-labelledby="t-incompatibles">
            <h2 className="ec-card-title" id="t-incompatibles">
              Ne peut pas avoir lieu en même temps que
            </h2>
            {autres.length ? (
              <form action={enregistrerIncompatibles.bind(null, slug, id)} className="form">
                {cache}
                <input type="hidden" name="affichees" value={autres.filter((o) => incompatibles.has(o.id)).map((o) => o.id).join(",")} />
                <div className="jours">
                  {autres.map((o) => (
                    <label key={o.id} className="ec-chip">
                      <input type="checkbox" name="incompatibles" value={o.id} defaultChecked={incompatibles.has(o.id)} />
                      {titreOffre(o) || "Sans titre"}
                    </label>
                  ))}
                </div>
                <p className="quiet">
                  Un seul caveau, une seule personne pour accueillir : quand l&apos;une est réservée, l&apos;autre n&apos;est plus
                  proposée à la même heure.
                </p>
                <p>
                  <button type="submit" className="ec-btn">
                    Enregistrer
                  </button>
                </p>
                <AttenteEnvoi />
              </form>
            ) : (
              <p className="quiet">Aucune autre offre pour l&apos;instant.</p>
            )}
          </section>

          <CarteFermetures slug={slug} fermetures={dispo.fermetures} touchees={touchees} retour={retour} aujourdhui={aujourdhui} ouverte={q.f} />
        </div>

        <aside className="stack">
          <section className="ec-card" aria-labelledby="t-prochains">
            <h2 className="ec-card-title" id="t-prochains">
              Prochains créneaux
            </h2>
            {offre.modeDisponibilite === "sur_demande" ? (
              <p className="quiet">Sur demande : pas de créneau fixe.</p>
            ) : aVenir.length ? (
              <div>
                {aVenir.slice(0, PROCHAINS_MONTRES).map((c) => {
                  const etatTexte = libelleEtatCreneau(c);
                  return (
                    <div className="line" key={`${c.date}-${c.heure}`}>
                      <span className="t">
                        <b>
                          {libelleJourRelatif(c.date, aujourdhui)}, {c.heure}
                        </b>
                        {etatTexte && <span>{etatTexte}</span>}
                      </span>
                      <Jauge prises={c.prises} capacite={c.capacite} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="quiet">Aucun créneau à venir. Tant qu&apos;il n&apos;y en a pas, personne ne peut réserver cette offre.</p>
            )}
          </section>
          <section className="ec-card">
            <p className="muted">Toutes les heures sont en heure suisse.</p>
            <p style={{ marginTop: 8 }}>
              <Lien className="lnk" href={`/cave/${slug}/agenda`}>
                <Icone icone={Calendar} /> Voir dans l&apos;agenda
              </Lien>
            </p>
          </section>
        </aside>
      </div>
      {message && <Toast key={`${fait}-${avant}`} texte={message} />}
      <ToastPrevenir slug={slug} q={q} touchees={touchees} retour={retour} />
      <ToastRetour slug={slug} q={q} />
    </>
  );
}
