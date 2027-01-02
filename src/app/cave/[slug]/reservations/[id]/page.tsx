import { NoteApres } from "../../aujourdhui/note";
import { noteDuJour } from "../../aujourdhui/actions";
import { MESSAGES_JOUR, messageRefusJour, REGLES_SUIVI } from "@/domaine/jour/regles";
import { notFound } from "next/navigation";
import { Check, ChevronLeft, Hourglass, Pencil, Send, UserCheck, UserX, X } from "lucide-react";
import { FormulaireGarde } from "@/composants/coupure";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { lireReservation } from "@/db/reservations";
import { dateLocale } from "@/domaine/calendrier/heure";
import { avecAnnee, libelleJour, libelleJourRelatif } from "@/domaine/calendrier/format";
import { FORMAT_INSTANT, formaterChf, libelleDuree } from "@/domaine/offres/format";
import { LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { actionsPossibles, aMarquerVue, etatDemande, paiementNonTermine, retardDemande, LIBELLES_CANAL, LIBELLES_MESSAGE, STATUTS_ANNULES, type OptionReservee } from "@/domaine/reservations/regles";
import { phraseInscription, phraseModification } from "@/domaine/reservations/phrase";
import { peutPrevenir } from "../envoi";
import { Prevenir } from "../prevenir";
import { configEnvoi, configPourCave, libelleEnvoi, LIBELLES_MODE_ENVOI } from "@/domaine/notifications/regles";
import { peutAcceder } from "@/domaine/connexion/regles";
import { caveOu404 } from "../../donnees";
import { adresseApp, lienPersonnel } from "@/db/notifications";
import { ChiffrerPrix } from "./chiffrer-prix";
import { accepter, chiffrer, confirmer, presence, rembourser } from "../actions";
import { LIBELLES_MOYEN } from "@/domaine/paiement/choix";
import { etatEncaissement, MESSAGES_PAIEMENT, payeNet, remboursePar } from "@/domaine/paiement/regles";
import { ErreurReservation, Montant, Statut } from "../ui";
import { MarquerVue } from "./marquer-vue";
import { libelleRetour, retourValide } from "../../retour";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Réservation · EnCave" };

const MESSAGES: Record<string, string> = {
  pointage_annule: "Pointage annulé.",
  inchangee: "Rien n'a changé.",
  annulee: "Réservation annulée.",
  "annulee-sans-message": "Réservation annulée. Aucun message n'est envoyé au visiteur.",
  confirmee: "Demande confirmée.",
  chiffree: "Prix enregistré.",
  acceptee: "Prix accepté : la réservation est confirmée.",
  venue: "Arrivée cochée.",
  absente: "Marquée absente.",
  note: "Note enregistrée dans la fiche.",
  remboursee: "Remboursement fait.",
};

/** La phrase se relit en entier : le nom, l'événement, le jour, l'heure. */
const DUREE_PHRASE_MS = 7000;

/** E3.3 à E3.5, E3.8 — La fiche d'une réservation (maquette : reservations/:id). */
export default async function PageReservation({ params, searchParams }: PageProps<"/cave/[slug]/reservations/[id]">) {
  const { slug, id } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "reservations");
  const r = await lireReservation(cave.id, id, undefined, cave.adresse);
  if (!r) notFound();
  const maintenant = new Date();
  const aujourdhui = dateLocale(maintenant);
  const actions = actionsPossibles(r, aujourdhui);
  const v = r.visiteur;
  const options = (r.options as OptionReservee[]).filter((o) => o.quantite > 0);
  const demande = r.statut === "demandee" && r.tenueJusquAu ? etatDemande(r.tenueJusquAu, maintenant) : null;
  const envois = configPourCave(configEnvoi(process.env), cave.demonstration);
  const prevenu = peutPrevenir(cave, v.email);
  const inscription = { nom: v.nom, titre: r.titreOffre, date: r.date, heure: r.heure, adultes: r.adultes, enfants: r.enfants };
  // La phrase vient de la réservation lue, jamais de l'adresse.
  const phrase = q.fait === "creee" || q.fait === "creee-connu"
    ? phraseInscription(inscription, aujourdhui, r.statut === "demandee" ? "demande" : "inscrit").map((s) => s.texte).join("")
    : undefined;
  const modification = q.fait === "modifiee" || q.fait === "a_prevenir"
    ? phraseModification(inscription, aujourdhui, q.fait === "modifiee" ? "aucun" : prevenu ? "part" : v.email && cave.validation === "en_attente" ? "attend" : "a_la_main")
    : undefined;
  const message = phrase ?? modification ?? (q.fait === "remboursee" && prevenu
    ? "Remboursement fait. Un message part au visiteur."
    : messageDe(MESSAGES, q.fait));
  const version = r.modifieeLe?.toISOString();
  // Section 9 : l'accueil coche les arrivées ; le reste appartient au bureau et au propriétaire.
  const gere = peutAcceder(cave.acces.role, "gerer_reservations");
  const paye = payeNet(r.paiements);
  const tropPercu = r.montantCentimes != null && r.montantCentimes >= 0 ? Math.max(0, paye - r.montantCentimes) : 0;
  const annulee = (STATUTS_ANNULES as readonly string[]).includes(r.statut);
  const encaissement = etatEncaissement({ mode: r.offre.modePaiement, montantCentimes: r.montantCentimes, paye, rembourse: remboursePar(r.paiements), annulee, aPayer: r.statut === "a_payer", nonTermine: paiementNonTermine(r, maintenant) });
  const mouvements = r.paiements.filter((p) => p.etat === "reussi");
  const erreurPaiement = typeof q.erreur === "string" && q.erreur.startsWith("p-") ? messageDe<string>(MESSAGES_PAIEMENT, q.erreur.slice(2)) : undefined;
  // L'écran d'où l'on vient (Aujourd'hui, agenda…) : le lien de retour y mène, et « Confirmer » ou « Refuser » y ramènent.
  const de = retourValide(slug, q.de);
  const champDe = de ? <input type="hidden" name="de" value={de} /> : null;
  const bouton = (act: (typeof actions)[number]) => actions.includes(act) && (gere || act === "venue" || act === "absente");

  const presenceVisite = (
    <>
      {r.date === aujourdhui && (r.statut === "venue" || r.statut === "absente") && (
        <form action={presence.bind(null, slug, id, "confirmee", version)}>
          <button type="submit" className="ec-btn">Annuler le pointage</button>
          <AttenteEnvoi />
        </form>
      )}
      {bouton("absente") && r.statut !== "venue" && (
        <form action={presence.bind(null, slug, id, "absente", version)}>
          <button type="submit" className="ec-btn">
            <Icone icone={UserX} />
            Absent
          </button>
          <AttenteEnvoi />
        </form>
      )}
      {bouton("venue") && (
        <form action={presence.bind(null, slug, id, "venue", version)}>
          <button type="submit" className={r.date === aujourdhui ? "ec-btn ec-btn--primary" : "ec-btn"}>
            <Icone icone={UserCheck} />
            Cocher l&apos;arrivée
          </button>
          <AttenteEnvoi />
        </form>
      )}
      {r.statut === "venue" && (
        <form action={presence.bind(null, slug, id, "absente", version)}>
          <button type="submit" className="ec-btn">
            Marquer absent
          </button>
          <AttenteEnvoi />
        </form>
      )}
    </>
  );

  return (
    <>
      {aMarquerVue(r) && <MarquerVue slug={slug} id={r.id} />}
      <Lien className="backlink" href={de ?? `/cave/${slug}/reservations`}>
        <Icone icone={ChevronLeft} />
        {de ? libelleRetour(de) : "Réservations"}
      </Lien>
      <div className="head">
        <div>
          <h1 className="title-page">{v.nom}</h1>
          <p className="sum">
            <Statut statut={r.statut} devis={r.devis} tenueJusquAu={r.tenueJusquAu} />{" "}
            <span>
              {r.titreOffre} · {libelleJourRelatif(r.date, aujourdhui)}, {r.heure} · <span className="num">N° {r.numero}</span>
            </span>
          </p>
        </div>
        <div className="acts">
          {(bouton("refuser") || bouton("annuler")) && (
            <Lien className="ec-btn" href={`/cave/${slug}/reservations/${id}/annuler?${new URLSearchParams({ ...(bouton("refuser") && { refus: "1" }), ...(de && { de }) })}`}>
              <Icone icone={X} />
              {bouton("refuser") ? "Refuser" : "Annuler"}
            </Lien>
          )}
          {gere && (bouton("modifier") || r.statut === "demandee") && (
            <Lien className="ec-btn" href={`/cave/${slug}/reservations/${id}/modifier?v=${version}`}>
              <Icone icone={Pencil} />
              Modifier
            </Lien>
          )}
          {bouton("confirmer") && (
            <form action={confirmer.bind(null, slug, id)}>
              <input type="hidden" name="version" value={version} />
              {champDe}
              <button type="submit" className="ec-btn ec-btn--primary">
                <Icone icone={Check} />
                Confirmer la réservation
              </button>
              <AttenteEnvoi />
            </form>
          )}
          {bouton("accepter") && (
            <form action={accepter.bind(null, slug, id)}>
              <input type="hidden" name="version" value={version} />
              {champDe}
              <button type="submit" className="ec-btn ec-btn--primary">
                <Icone icone={Check} />
                Le visiteur a accepté
              </button>
              <AttenteEnvoi />
            </form>
          )}
          {r.date < aujourdhui && (bouton("venue") || bouton("absente")) ? (
            <div>
              {r.statut === "confirmee" && <p className="quiet">Visite passée · arrivée non renseignée</p>}
              <details>
                <summary className="ec-btn">Corriger la présence</summary>
                <div className="acts">{presenceVisite}</div>
              </details>
            </div>
          ) : presenceVisite}
        </div>
      </div>
      <ErreurReservation erreur={q.erreur} />
      {/* Un bandeau qui reste : si la saisie a été corrigée entre les deux envois, c'est la première qui compte. */}
      {q.fait === "deja" && (
        <div className="banner banner--attention" role="status">
          <span className="t">Déjà enregistrée au premier envoi. Si tu as changé quelque chose après la coupure, ce n&apos;est pas repris : vérifie-la.</span>
        </div>
      )}
      {q.fait === "creee-connu" && (
        <div className="banner banner--attention" role="status">
          <span className="t">
            <b>Enregistrée au nom de {v.nom}</b>
            Ce téléphone ou cet e-mail est déjà le sien : le nom que tu as tapé n&apos;est pas gardé. Si quelqu&apos;un d&apos;autre vient, écris son nom dans les remarques.
          </span>
        </div>
      )}
      {typeof q.erreur === "string" && Object.hasOwn(MESSAGES_JOUR, q.erreur) && (
        <div className="banner banner--warn" role="alert">
          <span className="t">{messageRefusJour(q.erreur)}</span>
        </div>
      )}

      {erreurPaiement && (
        <div className="banner banner--warn" role="alert">
          <span className="t">{erreurPaiement}</span>
        </div>
      )}
      {demande && r.devis !== "envoye" && (
        <div className={`banner ${demande.depasse ? "banner--warn" : "banner--attention"}`}>
          <Icone icone={Hourglass} />
          <span className="t">
            <b>
              {demande.depasse
                ? `${retardDemande(demande.heures)} : les places restent tenues`
                : `À ${r.devis ? "chiffrer" : "valider"} : les places sont tenues encore ${demande.heures} h`}
            </b>
            Rien n&apos;est annulé sans que tu le décides.
          </span>
        </div>
      )}
      {r.devis === "envoye" && (
        <div className="banner banner--info">
          <Icone icone={Send} />
          <span className="t">
            <b>
              Prix proposé : {formaterChf(r.prixDevisCentimes!)} par personne, {formaterChf(r.montantCentimes!)} en tout
            </b>
            {prevenu ? "En attente de la réponse du visiteur." : "Communique ce prix au visiteur."} Les places restent tenues.
          </span>
        </div>
      )}

      <div className="detail">
        <div className="stack">
          {bouton("chiffrer") && (
            <section className="ec-card">
              <h2 className="ec-card-title">{r.devis === "envoye" ? "Changer le prix" : "Chiffrer la demande"}</h2>
              <FormulaireGarde key={version} action={chiffrer.bind(null, slug, id)} className="form">
                <input type="hidden" name="version" value={version} />
                {!prevenu && <p className="quiet"><Prevenir telephone={v.telephone} /></p>}
                {r.remarques && <p className="ec-help chiffrer-remarque">{r.remarques}</p>}
                <ChiffrerPrix
                  personnes={r.adultes + r.enfants}
                  depart={r.prixDevisCentimes ? r.prixDevisCentimes / 100 : null}
                  options={options}
                  apercu={prevenu && r.devisVisiteur ? {
                    ...r.devisVisiteur,
                    langue: r.langue,
                    cave: { nom: cave.nom, signature: cave.signature, telephone: cave.telephone, email: !!cave.email },
                    typeOffre: r.offre.type,
                    date: r.date,
                    heure: r.heure,
                    numero: r.numero,
                    nom: v.nom,
                    lien: lienPersonnel(adresseApp(), slug, r.jeton),
                  } : undefined}
                />
              </FormulaireGarde>
            </section>
          )}
          <section className="ec-card">
            <h2 className="ec-card-title">La réservation</h2>
            <dl className="ec-kv">
              <dt>Offre</dt>
              <dd>
                <Lien className="lnk" href={`/cave/${slug}/offres/${r.offreId}`}>
                  {r.titreOffre}
                </Lien>
              </dd>
              <dt>Quand</dt>
              <dd>
                {avecAnnee(libelleJour(r.date), r.date, aujourdhui)}, {r.heure}
                {r.offre.dureeMinutes ? ` (${libelleDuree(r.offre.dureeMinutes)})` : ""}
              </dd>
              <dt>Personnes</dt>
              <dd>
                {r.adultes} {r.adultes > 1 ? "adultes" : "adulte"}
                {r.enfants > 0 && `, ${r.enfants} ${r.enfants > 1 ? "enfants" : "enfant"}`}
                {r.forcee && <span className="quiet"> · inscrite quand même</span>}
              </dd>
              <dt>Langue</dt>
              <dd>{LIBELLES_LANGUE[r.langue]}</dd>
              {options.length > 0 && (
                <>
                  <dt>Options</dt>
                  <dd>{options.map((o) => `${o.quantite} × ${o.nom} (${formaterChf(o.prixCentimes * o.quantite)})`).join(", ")}</dd>
                </>
              )}
              <dt>Remarques</dt>
              <dd>{r.remarques || <span className="muted">Aucune</span>}</dd>
              {(r.statut === "venue" || r.statut === "absente") && (
                <>
                  <dt>Après la visite</dt>
                  <dd>
                    {peutAcceder(cave.acces.role, "arrivees") ? (
                      <details className="g-plus" open={!!r.noteApres}>
                        <summary className="lnk">{r.noteApres ? r.noteApres : "Ajouter une note"}</summary>
                        <NoteApres action={noteDuJour.bind(null, slug, r.id, "fiche")} note={r.noteApres} mentions={REGLES_SUIVI.mentionsNote} max={REGLES_SUIVI.noteMax} />
                      </details>
                    ) : (
                      r.noteApres || <span className="muted">Pas de note</span>
                    )}
                  </dd>
                </>
              )}
              <dt>Venue par</dt>
              <dd>{LIBELLES_CANAL[r.canal]}</dd>
              {r.motifAnnulation && (
                <>
                  <dt>Motif d&apos;annulation</dt>
                  <dd>{r.motifAnnulation}</dd>
                </>
              )}
              <dt>Montant</dt>
              <dd className="num">
                <Montant centimes={r.montantCentimes} />
              </dd>
              <dt>Lieu</dt>
              <dd>{r.offre.lieu}</dd>
            </dl>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Historique</h2>
            <ol className="timeline">
              {r.historique.map((h, i) => (
                <li key={i}>
                  <div>
                    <b>{h.libelle}</b>
                    <span>
                      {FORMAT_INSTANT.format(h.le)} · {h.par === "visiteur" ? "Le visiteur" : h.par === "assistant" ? "L'assistant" : (h.qui ?? "La cave")}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="stack">
          {(encaissement.libelle || mouvements.length > 0) && (
            <section className="ec-card pay-fiche">
              <h2 className="ec-card-title">Paiement</h2>
              {encaissement.libelle && <span className={`ec-pill ec-pill--${encaissement.ton}`}>{encaissement.libelle}</span>}
              {mouvements.map((m) => (
                <div key={m.id} className="line">
                  <span className="t">
                    <b>
                      {m.sens === "encaissement" ? "Payé" : "Remboursé"} {m.moyen ? `par ${LIBELLES_MOYEN[m.moyen]}` : ""}
                    </b>
                    <span>
                      {m.regleLe ? FORMAT_INSTANT.format(m.regleLe) : ""}
                      {m.motif ? ` · ${m.motif}` : ""}
                    </span>
                  </span>
                  <span className="num">
                    {m.sens === "remboursement" ? "− " : ""}
                    {formaterChf(m.montantCentimes)}
                  </span>
                </div>
              ))}
              {paye > 0 && peutAcceder(cave.acces.role, "paiements") && (
                <details className="pay-rembourser">
                  <summary className="lnk">Rembourser</summary>
                  <FormulaireGarde key={paye} action={rembourser.bind(null, slug, id)} className="form" dedans>
                    <input type="hidden" name="paye" value={paye} />
                    <label className="ec-field">
                      <span className="ec-label">Montant, en CHF</span>
                      <input className="ec-input" name="montant" inputMode="decimal" required defaultValue={tropPercu > 0 ? tropPercu / 100 : ""} />
                      <span className="ec-help">Au plus {formaterChf(paye)}. {prevenu ? "Le visiteur reçoit un message dans sa langue." : <Prevenir telephone={v.telephone} />}</span>
                    </label>
                    <label className="ec-field">
                      <span className="ec-label">Motif</span>
                      <input className="ec-input" name="motif" maxLength={200} placeholder="Geste commercial, annulation…" />
                    </label>
                    <button type="submit" className="ec-btn">
                      Confirmer le remboursement
                    </button>
                    <AttenteEnvoi />
                  </FormulaireGarde>
                </details>
              )}
            </section>
          )}
          <section className="ec-card">
            <h2 className="ec-card-title">Visiteur</h2>
            <dl className="ec-kv">
              <dt>Nom</dt>
              <dd>
                {peutAcceder(cave.acces.role, "visiteurs") ? (
                  <Lien className="lnk" href={`/cave/${slug}/visiteurs/${v.id}`}>
                    {v.nom}
                  </Lien>
                ) : (
                  v.nom
                )}
              </dd>
              {v.email && (
                <>
                  <dt>E-mail</dt>
                  <dd>{v.email}</dd>
                </>
              )}
              {v.telephone && (
                <>
                  <dt>Téléphone</dt>
                  <dd className="num">
                    <a className="lnk" href={`tel:${v.telephone}`}>
                      {v.telephone}
                    </a>
                  </dd>
                </>
              )}
              <dt>Réservations</dt>
              <dd className="num">{r.nbReservationsVisiteur}</dd>
            </dl>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Messages au visiteur</h2>
            {!v.email && !v.telephone ? (
              <p className="muted">Pas d&apos;e-mail ni de téléphone : aucun message ne peut partir.</p>
            ) : r.messages.length ? (
              <div>
                {r.messages.map((m) => (
                  <div key={m.id} className="line">
                    <span className="t">
                      <b>{LIBELLES_MESSAGE[m.type]}</b>
                      <span>
                        {cave.validation !== "validee" && m.etat === "a_envoyer" ? "En attente de validation de la cave" : libelleEnvoi(m, envois, v.email, (d) => FORMAT_INSTANT.format(d))} · {LIBELLES_LANGUE[m.langue].toLowerCase()}
                      </span>
                    </span>
                    {gere && (
                      <Lien className="lnk" href={`/cave/${slug}/reservations/${r.id}/messages/${m.id}`}>
                        Voir
                      </Lien>
                    )}
                  </div>
                ))}
                <p className="quiet" style={{ marginTop: 12 }}>
                  {LIBELLES_MODE_ENVOI[envois.mode]}{" "}
                  {gere && (
                    <a className="lnk" href={`/v/${slug}/${r.jeton}`} target="_blank" rel="noreferrer">
                      Page du visiteur
                    </a>
                  )}
                </p>
              </div>
            ) : (
              <p className="muted">Aucun message pour l&apos;instant.</p>
            )}
          </section>
          {r.alertes.length > 0 && (
            <section className="ec-card">
              <h2 className="ec-card-title">Alertes à la cave</h2>
              {r.alertes.map((a) => (
                <div key={a.id} className="line">
                  <span className="t">
                    <b>{a.sujet ?? (r.canal === "site" ? "Nouvelle réservation du site" : "Alerte")}</b>
                    <span>{libelleEnvoi({ etat: a.etat, erreur: null, envoyeLe: a.envoyeLe }, envois, cave.email, (d) => FORMAT_INSTANT.format(d), "cave")}</span>
                  </span>
                </div>
              ))}
            </section>
          )}
        </aside>
      </div>
      {message && <Toast key={String(q.fait)} texte={message} duree={phrase || modification ? DUREE_PHRASE_MS : undefined} />}
    </>
  );
}
