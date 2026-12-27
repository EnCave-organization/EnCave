import { compteDuMode, paiementVisible } from "@/connecteurs/paiement/prestataire";
import { Check, ChevronRight, Coins, Hourglass, Inbox, MailWarning, MessageSquareText, NotebookPen, Plus } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { ToastRetour } from "../toast-retour";
import { ficheDepuis } from "../retour";
import { lireJournee, type InviteDuJour } from "@/db/jour";
import { lireOuverture } from "@/db/premiers-pas";
import { adresseApp } from "@/db/notifications";
import { contexteDe } from "@/db/calendrier";
import { libelleJour, libelleJourRelatif } from "@/domaine/calendrier/format";
import { dateLocale, heureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { creneauxSurPlage, fermetureDu, resumerCalendrier, type Creneau } from "@/domaine/calendrier/regles";
import { MESSAGE_REFUS_ROLE, peutAcceder } from "@/domaine/connexion/regles";
import { messageRefusJour, retardEnJours, REGLES_SUIVI } from "@/domaine/jour/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { titreOffre } from "@/domaine/offres/regles";
import { libelleDuree } from "@/domaine/offres/format";
import { Jauge } from "../calendrier-ui";
import { caveOu404 } from "../donnees";
import { ActionsDemande, Montant, Nouvelle, Statut } from "../reservations/ui";
import { etatEncaissement } from "@/domaine/paiement/regles";
import { entreesDeLaListe, etatOuverture, listeVisible, offreTraduite } from "@/domaine/inscription/premiers-pas";
import { messageRegle, noteDuJour, presenceDuJour, sansReservationDuJour } from "./actions";
import { CarteOuverture, ListePlusLoin } from "./ouverture";
import { NoteApres } from "./note";
import { messageDe } from "@/lib/message";
import { LIBELLES_NON_PARTI } from "@/domaine/reservations/choix";

export const metadata = { title: "Aujourd'hui · EnCave" };

const MESSAGES: Record<string, string> = {
  venue: "Arrivée cochée.",
  absente: "Marqué absent. Aucun message de suivi ne lui sera envoyé.",
  note: "Note enregistrée dans la fiche.",
  "message-regle": "C'est noté : ce message ne partira plus.",
  passage: "Visiteurs ajoutés, arrivée cochée.",
};

/** Un groupe de la liste du jour : un créneau de l'agenda, ou une heure réservée hors grille (offre sur demande). */
type Groupe = { cle: string; offreId: string; heure: string; creneau: Creneau | null; invites: InviteDuJour[] };

const pluriel = (n: number, un: string, plusieurs: string) => `${n} ${n > 1 ? plusieurs : un}`;
const personnes = (i: Pick<InviteDuJour, "adultes" | "enfants">) => i.adultes + i.enfants;

/** E7.1 à E7.3, E7.6 — La page du jour : qui vient d’abord, puis ce qui attend la cave. */
export default async function PageAujourdhui({ params, searchParams }: PageProps<"/cave/[slug]/aujourdhui">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "agenda");
  const role = cave.acces.role;
  const coche = peutAcceder(role, "arrivees");
  const gere = peutAcceder(role, "gerer_reservations");
  const maintenant = new Date();
  const jour = dateLocale(maintenant);
  // D-099 : le premier jour guidé, seulement pour une cave inscrite seule, et seulement pour son propriétaire.
  const premierJour = cave.origine === "inscription" && role === "proprietaire";
  const [j, ouverture] = await Promise.all([lireJournee(cave.id, jour, undefined, maintenant), premierJour ? lireOuverture(cave.id) : null]);

  // Comme l'agenda : les offres en service, et celles sorties du service qui gardent des réservations.
  const visibles = j.offres.flatMap((o) =>
    o.statut === "publiee" && !o.archiveeLe ? [o] : j.invites.some((i) => i.offreId === o.id) ? [{ ...o, modeDisponibilite: "sur_demande" as const }] : [],
  );
  const offreDe = (id: string) => j.offres.find((o) => o.id === id);
  const creneaux = creneauxSurPlage(visibles, jour, jour, j.dispo, contexteDe(cave, maintenant));
  const groupes: Groupe[] = creneaux
    .filter((c) => c.etat !== "ferme" || c.prises > 0)
    .map((c) => ({ cle: `${c.offreId}-${c.heure}`, offreId: c.offreId, heure: c.heure, creneau: c, invites: j.invites.filter((i) => i.offreId === c.offreId && i.heure === c.heure) }));
  for (const i of j.invites) {
    if (groupes.some((g) => g.invites.includes(i))) continue;
    const cle = `${i.offreId}-${i.heure}`;
    const g = groupes.find((x) => x.cle === cle);
    if (g) g.invites.push(i);
    else groupes.push({ cle, offreId: i.offreId, heure: i.heure, creneau: null, invites: [i] });
  }
  groupes.sort((a, b) => a.heure.localeCompare(b.heure));

  let carte: ReturnType<typeof etatOuverture> = "masquee";
  let liste: ReturnType<typeof entreesDeLaListe> = [];
  if (ouverture) {
    const publiees = j.offres.filter((o) => o.statut === "publiee" && !o.archiveeLe);
    const resume = resumerCalendrier(publiees, j.dispo, contexteDe(cave, maintenant), jour, cave.horizonJours);
    carte = etatOuverture({
      offresPubliees: publiees.length,
      offresReservables: [...resume.values()].filter((r) => r.etat === "reservable").length,
      reservations: ouverture.reservations,
    });
    if (carte === "ouverte" && cave.validation !== "validee") carte = "masquee";
    liste = entreesDeLaListe({
      offrePubliee: publiees.length > 0,
      paiementVisible: paiementVisible(cave),
      paiementPret: cave.paiementPret && !!compteDuMode(cave),
      membres: ouverture.membres,
      pasOuverts: cave.pasOuverts,
      languesCave: cave.langues,
      offreTraduite: publiees.some((o) => offreTraduite(o, cave.langues)),
    });
  }

  const attendues = j.invites.reduce((n, i) => n + personnes(i), 0);
  const la = j.invites.filter((i) => i.statut === "venue").reduce((n, i) => n + personnes(i), 0);
  const fermeture = fermetureDu(jour, j.dispo.fermetures);
  const heure = heureLocale(maintenant);
  const accueils = groupes.flatMap((g) => g.invites).filter((i) => {
    if (i.statut !== "confirmee") return false;
    if (i.heure >= heure) return true;
    const debut = instantDepuis(jour, i.heure);
    const duree = offreDe(i.offreId)?.dureeMinutes ?? 0;
    return debut !== null && debut.getTime() + duree * 60_000 > maintenant.getTime();
  });
  // Afficher toutes les visites en cours et la première heure d’arrivée à venir.
  const suivante = accueils.find((i) => i.heure >= heure)?.heure;
  const heuresAccueil = [...new Set(accueils.map((i) => i.heure))].filter((h) => h < heure || h === suivante);

  function resumeAccueil(h: string) {
    const ensemble = accueils.filter((i) => i.heure === h);
    const noms = ensemble.map((i) => {
      const offre = offreDe(i.offreId);
      return `${i.nom} · ${personnes(i)} pers. · ${offre ? titreOffre(offre) : "Offre retirée"}`;
    });
    return (
      <span key={h} className="block">
        <b>
          {h < heure ? "Visite en cours" : "Prochain accueil"} · {h}
          {ensemble.length > 1 && ` · ${ensemble.length} groupes · ${ensemble.reduce((n, i) => n + personnes(i), 0)} personnes`}
        </b>
        {" · "}{noms.join(" / ")}
      </span>
    );
  }

  const fermeSansVisite = fermeture && !groupes.length;
  const voitDemandes = peutAcceder(role, "demandes");
  const aFaire = gere ? j.aTraiter : [];
  const nonPartis = gere ? j.nonPartis : [];

  const erreur = messageRefusJour(typeof q.erreur === "string" ? q.erreur : undefined);
  const message = q.refus === "role" ? MESSAGE_REFUS_ROLE : messageDe(MESSAGES, q.fait);

  const taches = [
    voitDemandes && j.demandes > 0 && (
      <li key="demandes" className="ec-row todo-row">
        <Icone icone={Inbox} />
        <span className="t">
          <b>{pluriel(j.demandes, "demande reçue", "demandes reçues")}</b>
          <span>L&apos;assistant a lu les messages. À relire avant envoi.</span>
        </span>
        <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/demandes`}>
          Ouvrir
        </Lien>
      </li>
    ),
    ...nonPartis.map((m) => (
      <li key={m.id} className="ec-row todo-row">
        <Icone icone={MailWarning} />
        <span className="t">
          <b>
            {LIBELLES_NON_PARTI[m.type]} · {m.nom}
          </b>
          <span>
            Visite {libelleJourRelatif(m.date, jour).toLowerCase()}, {m.heure}. Vérifie son e-mail ou appelle.
          </span>
        </span>
        <div className="b-acts">
          <Lien className="ec-btn ec-btn--sm" href={ficheDepuis(slug, m.reservationId, `/cave/${slug}/aujourdhui`)}>
            Ouvrir
          </Lien>
          <form action={messageRegle.bind(null, slug, m.id)}>
            <button type="submit" className="ec-btn ec-btn--sm">
              <AttenteEnvoi />
              C&apos;est réglé
            </button>
          </form>
        </div>
      </li>
    )),
    ...aFaire.map((r) => (
      <li key={r.id} className="ec-row todo-row">
        <Icone icone={r.devis ? Coins : Hourglass} />
        <span className="t">
          <b>
            <Lien href={ficheDepuis(slug, r.id, `/cave/${slug}/aujourdhui`)}>{r.nom}</Lien> · {r.personnes} pers. <Nouvelle r={r} />
          </b>
          <span>
            {r.date < jour ? "Visite du" : r.devis === "a_chiffrer" ? "Groupe à chiffrer pour" : r.devis === "envoye" ? "Prix envoyé, en attente du visiteur pour" : "À valider pour"}{" "}
            {libelleJourRelatif(r.date, jour).toLowerCase()}, {r.heure}
            {r.date < jour && " · date passée"}
            {r.tenueJusquAu && r.tenueJusquAu < maintenant && ` · ${retardEnJours(r.tenueJusquAu, maintenant)}`}
          </span>
        </span>
        {r.date < jour || r.devis ? (
          <Lien className={r.date < jour ? "ec-btn" : "ec-btn ec-btn--sm"} href={ficheDepuis(slug, r.id, `/cave/${slug}/aujourdhui`)}>
            {r.date < jour ? "Ouvrir" : r.devis === "a_chiffrer" ? "Chiffrer" : "Voir"}
          </Lien>
        ) : (
          // Retour des testeurs (D-091) : une demande simple se confirme ou se refuse d'ici.
          <ActionsDemande slug={slug} id={r.id} version={r.modifieeLe?.toISOString()} de={`/cave/${slug}/aujourdhui`} />
        )}
      </li>
    )),
  ].filter(Boolean);

  function Invite({ i }: { i: InviteDuJour }) {
    const o = offreDe(i.offreId);
    const fait = i.statut === "venue" || i.statut === "absente";
    const options = i.options.map((x) => `${x.quantite} × ${x.nom.toLowerCase()}`).join(", ");
    return (
      <li id={`r-${i.id}`} className={`ec-row guest${fait ? " is-done" : ""}`}>
        <div className="g-main">
          <div className="ec-row-title">
            <Lien className="cover" href={ficheDepuis(slug, i.id, `/cave/${slug}/aujourdhui`)}>
              {i.nom}
            </Lien>
            <span className="ec-tag" title={LIBELLES_LANGUE[i.langue]}>
              {i.langue.toUpperCase()}
            </span>
            <Nouvelle r={i} />
            {(i.statut === "demandee" || i.statut === "a_payer" || fait) && <Statut statut={i.statut} devis={i.devis} />}
          </div>
          <div className="ec-row-sub">
            <b className="num">{personnes(i)} pers.</b>
            {i.enfants > 0 && `, dont ${pluriel(i.enfants, "enfant", "enfants")}`}
            {options && ` · ${options}`}
            {o?.modePrix !== "gratuit" && (
              <>
                {" · "}
                <Montant centimes={i.montantCentimes} />
                {i.paye > 0 && <span className="g-paye"> · {etatEncaissement({ mode: o?.modePaiement ?? "sur_place", montantCentimes: i.montantCentimes, paye: i.paye, rembourse: i.rembourse, annulee: false, aPayer: false }).libelle.replace(/^./, (c) => c.toLowerCase())}</span>}
              </>
            )}
          </div>
          {i.remarques && (
            <div className="g-note">
              <Icone icone={MessageSquareText} />
              {i.remarques}
            </div>
          )}
          {i.noteApres && (
            <div className="g-note g-after">
              <Icone icone={NotebookPen} />
              {i.noteApres}
            </div>
          )}
        </div>
        {coche && (
          <div className="g-act">
            {i.statut === "confirmee" ? (
              <>
                <form action={presenceDuJour.bind(null, slug, i.id, "venue", i.modifieeLe?.toISOString())} className="g-yes-f">
                  <button type="submit" className="ec-btn g-yes">
                    <AttenteEnvoi />
                    <Icone icone={Check} />
                    Arrivé
                  </button>
                </form>
                <form action={presenceDuJour.bind(null, slug, i.id, "absente", i.modifieeLe?.toISOString())} className="g-no-f">
                  <button type="submit" className="ec-btn g-no">
                    <AttenteEnvoi />
                    Absent
                  </button>
                </form>
              </>
            ) : fait ? (
              <>
                {/* Retour des testeurs : la correction d'un geste se voit sans ouvrir la note. */}
                <form action={presenceDuJour.bind(null, slug, i.id, i.statut === "venue" ? "absente" : "venue", i.modifieeLe?.toISOString())} className="g-corriger">
                  <button type="submit" className="lnk">
                    <AttenteEnvoi />
                    {i.statut === "venue" ? "Corriger : en fait absent" : "Corriger : en fait arrivé"}
                  </button>
                </form>
                <details className="g-plus" key={`${i.statut}-${i.noteApres}`}>
                  <summary className="ec-btn ec-btn--sm ec-btn--quiet">{i.noteApres ? "Modifier la note" : "Ajouter une note"}</summary>
                  <NoteApres action={noteDuJour.bind(null, slug, i.id, "jour")} note={i.noteApres} mentions={REGLES_SUIVI.mentionsNote} max={REGLES_SUIVI.noteMax} />
                </details>
              </>
            ) : (
              <Lien className="ec-btn ec-btn--sm" href={ficheDepuis(slug, i.id, `/cave/${slug}/aujourdhui`)}>
                Ouvrir
              </Lien>
            )}
          </div>
        )}
      </li>
    );
  }

  function Bloc({ g }: { g: Groupe }) {
    const o = offreDe(g.offreId);
    const c = g.creneau;
    const titre = o ? titreOffre(o) : "Offre retirée";
    return (
      <section className="ec-card ag-card slot" aria-label={`${g.heure}, ${titre}`}>
        <h3 className="slot-h">
          <span className="num slot-time">{g.heure}</span>
          <span className="slot-name">
            {titre}
            {o && <span className="quiet"> · {libelleDuree(o.dureeMinutes)}</span>}
          </span>
          {c && c.etat === "bloque" ? <span className="ec-pill ec-pill--neutral">Bloqué</span> : c ? <Jauge prises={c.prises} capacite={c.capacite} /> : null}
          {c?.etat === "complet" && <span className="ec-pill ec-pill--cancel">Complet</span>}
        </h3>
        {g.invites.length ? (
          <ul className="ec-list guests">
            {g.invites.map((i) => (
              <Invite key={i.id} i={i} />
            ))}
          </ul>
        ) : (
          <p className="slot-none">Personne pour l&apos;instant{c ? `. ${pluriel(c.restantes, "place libre", "places libres")}.` : "."}</p>
        )}
        {coche && o && o.statut === "publiee" && !o.archiveeLe && (
          <details className="slot-walkin">
            <summary className="lnk slot-add">
              <Icone icone={Plus} />
              Ajouter des visiteurs sans réservation
            </summary>
            <form action={sansReservationDuJour.bind(null, slug, g.offreId, g.heure)} className="form stack-sm">
              <label className="ec-field">
                <span className="ec-label">Combien de personnes</span>
                <input className="ec-input num" name="personnes" type="number" inputMode="numeric" min={REGLES_SUIVI.sansReservationMin} max={REGLES_SUIVI.sansReservationMax} defaultValue={2} required />
              </label>
              <label className="ec-field">
                <span className="ec-label">Nom (facultatif)</span>
                <input className="ec-input" name="nom" autoComplete="off" maxLength={REGLES_SUIVI.nomMax} placeholder="Ex. : couple de Berne" />
              </label>
              <fieldset className="ec-field">
                <legend className="ec-label">Langue</legend>
                <div className="chips">
                  {LANGUES.map((l) => (
                    <label key={l} className="ec-chip">
                      <input type="radio" name="langue" value={l} defaultChecked={l === LANGUES[0]} />
                      {LIBELLES_LANGUE[l]}
                    </label>
                  ))}
                </div>
              </fieldset>
              {c && c.restantes < 2 && <p className="quiet">Ce créneau est presque plein. Tu peux quand même les ajouter : c&apos;est toi qui accueilles.</p>}
              <div>
                <button type="submit" className="ec-btn ec-btn--primary">
                  <AttenteEnvoi />
                  Ajouter et cocher l&apos;arrivée
                </button>
              </div>
            </form>
          </details>
        )}
      </section>
    );
  }

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">{libelleJour(jour)}</h1>
          {j.prochaine && (
            <p className="sum">
              <Lien className="lnk jour-prochaine" href={ficheDepuis(slug, j.prochaine.id, `/cave/${slug}/aujourdhui`)}>
                Prochaine visite : {libelleJour(j.prochaine.date, { debutDePhrase: false })}, {j.prochaine.heure}, {gere && `${j.prochaine.nom}, `}{pluriel(j.prochaine.personnes, "personne", "personnes")}
              </Lien>
            </p>
          )}
          <p className="sum jour-resume">
            {heuresAccueil.length ? heuresAccueil.map(resumeAccueil) : fermeSansVisite ? (
              <>Cave fermée jusqu’au {libelleJour(fermeture.au, { debutDePhrase: false })} inclus.</>
            ) : (
              <>{attendues ? pluriel(attendues, "personne attendue", "personnes attendues") : "Personne d'attendu pour l'instant"} · il est {heure}</>
            )}
          </p>
        </div>
        {gere && (
          <div className="acts">
            <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/reservations/nouvelle`}>
              <Icone icone={Plus} />
              Nouvelle réservation
            </Lien>
          </div>
        )}
      </div>
      {erreur && (
        <div className="banner banner--warn" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}

      <div className="stack">
        {carte !== "masquee" && <CarteOuverture publiee={cave.validation === "validee"} slug={slug} etat={carte} url={`${adresseApp()}/r/${slug}`} />}
        <div className="journee">
          {!fermeSansVisite && (
            <section aria-labelledby="liste-du-jour">
              <h2 className="ec-group-title" id="liste-du-jour">
                Liste du jour <span>{attendues} pers.{la > 0 && ` · ${la} déjà là`}</span>
              </h2>
              {fermeture && <p className="quiet jour-ferme">Fermé : {fermeture.motif}.</p>}
              {groupes.length ? (
                <div className="slots">
                  {groupes.map((g) => (
                    <Bloc key={g.cle} g={g} />
                  ))}
                </div>
              ) : (
                <div className="empty">
                  <b>Rien de prévu aujourd&apos;hui</b>
                  <p>Les réservations du jour apparaîtront ici, créneau par créneau.</p>
                  <Lien className="lnk" href={`/cave/${slug}/agenda`}>
                    Voir l&apos;agenda
                    <Icone icone={ChevronRight} />
                  </Lien>
                </div>
              )}
            </section>
          )}
          {taches.length > 0 && (
            <section aria-labelledby="a-faire">
              <h2 className="ec-group-title" id="a-faire">
                À faire <span>{taches.length}</span>
              </h2>
              <ul className="ec-list ec-list--attention">
                {taches.slice(0, 3)}
              </ul>
              {taches.length > 3 && (
                <details>
                  <summary className="lnk">Voir les autres tâches ({taches.length - 3})</summary>
                  <ul className="ec-list ec-list--attention">{taches.slice(3)}</ul>
                </details>
              )}
            </section>
          )}
        </div>
        {ouverture && listeVisible(liste, cave.listeMasqueeLe) && <ListePlusLoin publiee={cave.validation === "validee"} slug={slug} liste={liste} />}
      </div>
      {message && <Toast texte={message} />}
      <ToastRetour slug={slug} q={q} />
    </>
  );
}
