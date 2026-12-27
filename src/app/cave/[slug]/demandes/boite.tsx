import { AlertTriangle, Check, ChevronLeft, ClipboardPaste, Coins, Inbox, Mail, MessageCircle, Send, ShieldCheck } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Copier } from "@/composants/copier";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { listerDemandes, lireDemande, type FicheDemande, type LigneDemande } from "@/db/demandes";
import { dateLocale, heureLocale, instantDepuis } from "@/domaine/calendrier/heure";
import { retardEnJours } from "@/domaine/jour/regles";
import { libelleJour } from "@/domaine/calendrier/format";
import { ETATS_A_TRAITER, CANAUX_DEMANDE, LIBELLES_CATEGORIE, LIBELLES_ETAT_DEMANDE, type CanalDemande, type EtatDemande } from "@/domaine/demandes/choix";
import type { Analyse } from "@/domaine/demandes/analyse";
import { empreinteReponse } from "@/domaine/caves/empreinte";
import { LANGUE_DE_SAISIE, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { FUSEAU, LOCALE_INTERFACE } from "@/domaine/offres/format";
import { configEnvoi, configPourCave, libelleEnvoi, LIBELLES_ETAT_ENVOI } from "@/domaine/notifications/regles";
import { peutAcceder } from "@/domaine/connexion/regles";
import type { CaveConnectee } from "@/app/acces";
import { classer, rouvrir, collerMessage, ecrireReponse, envoyerReponse, visiteurConfirme } from "./actions";
import { messageDe } from "@/lib/message";

const CANAL: Record<CanalDemande, { libelle: string; icone: typeof Mail }> = {
  email: { libelle: "E-mail", icone: Mail },
  whatsapp: { libelle: "WhatsApp", icone: MessageCircle },
};

const PILL: Record<EtatDemande, string> = {
  brouillon: "attention",
  a_la_main: "attention",
  a_chiffrer: "attention",
  envoyee: "info",
  inscrite: "ok",
  repondue: "ok",
  classee: "neutral",
};

const MESSAGES: Record<string, string> = {
  recue: "Message lu par l'assistant.",
  auto: "Demande simple : la réponse est partie en automatique.",
  ignoree: "Ce message n'a rien à voir avec une réservation : il n'est pas gardé.",
  envoyee: "Réponse validée. Elle part maintenant.",
  traduite: "Réponse traduite. Relis-la, puis envoie.",
  classee: "Demande classée sans réponse.",
  inscrite: "La réservation est inscrite. Les places ont été revérifiées.",
  "inscrite-connu": "La réservation est inscrite au nom de sa fiche : ce contact était déjà connu sous un autre nom.",
  remplis: "Un créneau proposé n’est plus disponible. Rien n’est parti. Réponds à la main.",
};

const MESSAGE_ENVOYEE_ESSAI = "Réponse validée. Mode essai : elle est prête, mais rien ne part.";
const MESSAGE_AUTO_ESSAI = "Demande simple : la réponse est prête en automatique. Mode essai : rien ne part.";

const ERREURS: Record<string, string> = {
  vide: "Le message ou la réponse est vide.",
  deja: "Cette demande a déjà une réponse.",
  changee: "Cette réponse a été réécrite entre-temps, dans un autre onglet ou par quelqu'un d'autre. Rien n'est parti. Voici la dernière version : relis-la, puis envoie.",
  creneau: "Ce créneau n'a pas été proposé, ou la demande n'attend plus de confirmation.",
  traduction: "L'IA n'a pas pu traduire. Réessaie, ou écris directement dans la langue du visiteur.",
  introuvable: "Cette demande n'existe pas.",
  places: "Ce créneau n'a plus assez de places. Propose un autre créneau au visiteur.",
};

/** « 14:02 » aujourd'hui, sinon « 2 déc., 14:02 ». */
function recu(instant: Date, maintenant: Date): string {
  const heure = heureLocale(instant);
  if (dateLocale(instant) === dateLocale(maintenant)) return heure;
  return `${instant.toLocaleDateString(LOCALE_INTERFACE, { timeZone: FUSEAU, day: "numeric", month: "short" })}, ${heure}`;
}

const nomDe = (d: Pick<LigneDemande, "expediteurNom" | "expediteurContact">) => d.expediteurNom || d.expediteurContact;

function Pastille({ etat }: { etat: EtatDemande }) {
  return <span className={`ec-pill ec-pill--${PILL[etat]}`}>{LIBELLES_ETAT_DEMANDE[etat]}</span>;
}

function Ligne({ d, slug, courant, maintenant }: { d: LigneDemande; slug: string; courant: boolean; maintenant: Date }) {
  const age = maintenant.getTime() - d.recueLe.getTime();
  const jour = dateLocale(maintenant);
  const reception = dateLocale(d.recueLe);
  const jours = (Date.parse(jour) - Date.parse(reception)) / 86_400_000;
  const anciennete = jours <= 0 ? "Aujourd’hui" : jours === 1 ? "Hier" : `Il y a ${jours} jours`;
  const passee = d.date && d.date < jour && ETATS_A_TRAITER.includes(d.etat);
  const retard = age > 48 * 3_600_000 && ETATS_A_TRAITER.includes(d.etat);
  return (
    <li className={`ec-row ib-item${courant ? " is-cur" : ""}`}>
      <span className="ib-ch" title={CANAL[d.canal].libelle}>
        <Icone icone={CANAL[d.canal].icone} nom={CANAL[d.canal].libelle} />
      </span>
      <div className="ib-main">
        <div className="ib-top">
          <Lien className="ec-row-title" href={`/cave/${slug}/demandes/${d.id}`} aria-current={courant ? "page" : undefined}>
            {nomDe(d)}
          </Lien>
          <time className={retard ? "quiet num ib-retard" : "quiet num"} dateTime={d.recueLe.toISOString()} title={recu(d.recueLe, maintenant)}>{anciennete}</time>
        </div>
        <div className="ec-row-sub ib-text">{`${d.sujet ? `${d.sujet} · ` : ""}${d.texte.replace(/\s+/g, " ")}`}</div>
        <div className="ib-pill">
          <Pastille etat={d.etat} /> <span className="ec-tag">{d.langue.toUpperCase()}</span>
          {(passee || retard) && <strong>{[passee && "date passée", retard && retardEnJours(new Date(+d.recueLe + 48 * 3_600_000), maintenant)].filter(Boolean).join(" · ")}</strong>}
          {passee && <form action={classer.bind(null, slug, d.id)} style={{ position: "relative" }}>
            <button className="ec-btn" type="submit">Classer</button>
          </form>}
        </div>
      </div>
    </li>
  );
}

function Compris({ d }: { d: FicheDemande }) {
  const a = d.analyse as Analyse | null;
  if (!a) return null;
  const manque = <span className="ec-tag ec-tag--todo">Pas trouvé</span>;
  const personnes = d.adultes || d.enfants ? `${(d.adultes ?? 0) + (d.enfants ?? 0)}${d.enfants ? ` dont ${d.enfants} enfant${d.enfants > 1 ? "s" : ""}` : ""}` : null;
  return (
    <section className="ec-card">
      <h2 className="ec-card-title">
        Ce que l&apos;assistant a compris <span className="ec-tag ec-tag--ai">IA</span>
      </h2>
      <dl className="ec-kv">
        <dt>Message</dt>
        <dd>{LIBELLES_CATEGORIE[a.categorie]}</dd>
        <dt>Offre</dt>
        <dd>{d.offreTitre ?? manque}</dd>
        <dt>Date</dt>
        <dd>{d.date ? `${libelleJour(d.date)}${d.heure ? `, ${d.heure}` : ""}` : manque}</dd>
        <dt>Personnes</dt>
        <dd>{personnes ?? manque}</dd>
        <dt>Langue</dt>
        <dd>{LIBELLES_LANGUE[d.langue]}</dd>
        {a.remarques && (
          <>
            <dt>À noter</dt>
            <dd>{a.remarques}</dd>
          </>
        )}
      </dl>
      {a.doutes.length > 0 && (
        <ul className="chat-list quiet">
          {a.doutes.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Un texte de la cave, traduit : sinon c'est un brouillon de l'assistant, reconnu aux créneaux qu'il propose. */
const ecriteParLaCave = (d: FicheDemande) => !!d.reponseFr && !d.creneauxProposes.length;

/** La réponse écrite par la cave : en français, l'assistant traduit (E6.4, règle « dans la langue du visiteur »). */
function EcrireSoiMeme({ slug, d, titre }: { slug: string; d: FicheDemande; titre: string }) {
  const etranger = d.langue !== LANGUE_DE_SAISIE;
  const version = empreinteReponse(d);
  return (
    <section className="ec-card">
      <h2 className="ec-card-title">{titre}</h2>
      <form key={version} action={ecrireReponse.bind(null, slug, d.id)} className="form">
        <input type="hidden" name="version" value={version} />
        <textarea
          className="ec-input"
          name="reponse"
          rows={5}
          required
          aria-label="Ta réponse"
          defaultValue={ecriteParLaCave(d) ? d.reponseFr! : ""}
          placeholder={etranger ? `Écris en français : l'assistant traduit en ${LIBELLES_LANGUE[d.langue].toLowerCase()} et te montre le résultat avant l'envoi.` : "Écris ta réponse."}
        />
        <div className="sh-foot" style={{ marginTop: 0 }}>
          <button type="submit" formAction={classer.bind(null, slug, d.id)} formNoValidate className="ec-btn">
            Classer sans répondre
          </button>
          <button type="submit" className="ec-btn ec-btn--primary">
            <Icone icone={Send} />
            {etranger ? "Traduire et relire" : "Envoyer la réponse"}
          </button>
          <AttenteEnvoi texte={etranger ? "L'assistant traduit ta réponse…" : undefined} />
        </div>
      </form>
    </section>
  );
}

function Actions({ slug, d, ecrire, gere, maintenant }: { maintenant: Date; slug: string; d: FicheDemande; ecrire: boolean; gere: boolean }) {
  if (d.etat === "classee") {
    return (
      <form action={rouvrir.bind(null, slug, d.id)}>
        <button className="ec-btn" type="submit">Remettre dans les demandes à traiter</button>
      </form>
    );
  }
  if (d.etat === "brouillon" && !ecrire) {
    const passee = d.creneauxProposes.some(c => {
      const debut = instantDepuis(c.date, c.heure);
      return debut && debut <= maintenant;
    });
    // La clé : une version plus récente remplace aussi le texte affiché, jamais l'empreinte seule.
    const version = empreinteReponse(d);
    return (
      <section className="ec-card">
        <h2 className="ec-card-title">
          Réponse proposée <span className="ec-tag ec-tag--ai">{ecriteParLaCave(d) ? "Traduite par l'IA" : "Brouillon de l'assistant"}</span>
        </h2>
        {passee && <p className="banner banner--attention" role="alert">La date proposée est passée. Écris une nouvelle réponse.</p>}
        <form key={version} action={envoyerReponse.bind(null, slug, d.id)} className="form">
          <input type="hidden" name="version" value={version} />
          <textarea readOnly={passee} className="ec-input" name="reponse" rows={Math.min(14, Math.max(5, (d.reponse ?? "").split("\n").length + 1))} defaultValue={d.reponse ?? ""} required aria-label="Réponse au visiteur" />
          {d.langue !== LANGUE_DE_SAISIE && (
            <div className="ib-fr">
              <b>En français</b>
              <p>{d.reponseFr?.trim() || "Traduction non disponible"}</p>
            </div>
          )}
          {!passee && <p className="quiet">Tu peux corriger le texte. Les places sont revérifiées à l’envoi.</p>}
          <div className="sh-foot" style={{ marginTop: 0 }}>
            <Lien className="ec-btn" href={`/cave/${slug}/demandes/${d.id}?ecrire=1`} replace scroll={false}>
              Écrire moi-même
            </Lien>
            {!passee && <button type="submit" className="ec-btn ec-btn--primary">
              <Icone icone={Send} />
              Envoyer la réponse
            </button>}
            <AttenteEnvoi />
          </div>
        </form>
      </section>
    );
  }
  if (d.etat === "brouillon" || d.etat === "a_la_main") {
    return (
      <>
        {d.etat === "a_la_main" && (
          <div className="banner banner--attention" style={{ marginTop: 0 }}>
            <Icone icone={AlertTriangle} />
            <span className="t">
              <b>À traiter à la main</b>
              {d.raison}
            </span>
          </div>
        )}
        <EcrireSoiMeme slug={slug} d={d} titre="Ta réponse" />
      </>
    );
  }
  if (d.etat === "a_chiffrer") {
    const nouvelle = new URLSearchParams({ demande: d.id, ...(d.offreId && { o: d.offreId }), ...(d.date && { d: d.date }), ...(d.heure && { h: d.heure }) });
    return (
      <>
        <div className="banner banner--attention" style={{ marginTop: 0 }}>
          <Icone icone={Coins} />
          <span className="t">
            <b>Demande de groupe : à chiffrer</b>
            {d.raison} Pour les groupes et les devis, l&apos;assistant ne propose jamais de prix.
          </span>
          {gere && (
            <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations/nouvelle?${nouvelle}`}>
              Inscrire la demande
            </Lien>
          )}
        </div>
        <EcrireSoiMeme slug={slug} d={d} titre="Ta réponse" />
      </>
    );
  }
  if (d.etat === "envoyee") {
    return (
      <>
        <div className="banner banner--info" style={{ marginTop: 0 }}>
          <Icone icone={Send} />
          <span className="t">
            <b>Réponse validée par {d.valideePar === "automatique" ? "l'assistant, en automatique" : d.valideePar}</b>
            Si le visiteur réserve avec le lien, la réservation s&apos;inscrit toute seule. S&apos;il répond par message, touche le créneau qu&apos;il a choisi.
          </span>
        </div>
        {gere && d.creneauxProposes.length > 0 && (
          <section className="ec-card">
            <h2 className="ec-card-title">Le visiteur a confirmé</h2>
            <div className="chips">
              {d.creneauxProposes.map((c) => (
                <form key={`${c.date}${c.heure}`} action={visiteurConfirme.bind(null, slug, d.id, c.date, c.heure)}>
                  <button type="submit" className="ec-chip">
                    {libelleJour(c.date)}, {c.heure}
                  </button>
                </form>
              ))}
            </div>
            <p className="quiet" style={{ marginTop: 12 }}>
              Les places sont revérifiées avant d&apos;inscrire.
            </p>
          </section>
        )}
        <form action={classer.bind(null, slug, d.id)}>
          <button type="submit" className="ec-btn ec-btn--quiet">
            Classer : le visiteur n&apos;a pas donné suite
          </button>
        </form>
      </>
    );
  }
  if (d.etat === "inscrite" && d.reservationId) {
    return (
      <div className="banner banner--ok" style={{ marginTop: 0 }}>
        <Icone icone={Check} />
        <span className="t">
          <b>Réservation inscrite</b>
          {d.offreTitre}
          {d.reservationNumero ? ` · n° ${d.reservationNumero}` : ""}
        </span>
        <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations/${d.reservationId}`}>
          Voir la réservation
        </Lien>
      </div>
    );
  }
  return null;
}

function Envoi({ d, privee, demonstration }: { privee: boolean; demonstration: boolean; d: FicheDemande }) {
  if (!d.reponse || !d.reponduLe || !["envoyee", "inscrite", "repondue"].includes(d.etat)) return null;
  const statut = !d.envoi ? null : privee && d.envoi === "a_envoyer" ? "Ta cave est en cours de vérification" :
    d.canal === "whatsapp" ? d.erreurEnvoi || LIBELLES_ETAT_ENVOI[d.envoi] :
    libelleEnvoi({ etat: d.envoi, erreur: d.erreurEnvoi, envoyeLe: null }, configPourCave(configEnvoi(process.env), demonstration), d.expediteurContact, heureLocale);
  const aCopier = (d.envoi === "bloque" || d.envoi === "simule") && d.canal === "whatsapp";
  return (
    <div className="bubble bubble--out">
      <div className="bubble-meta">
        {d.valideePar === "automatique" ? <span className="ec-tag ec-tag--ai">{privee ? "Réponse automatique" : "Validée en automatique"}</span> : `Validée par ${d.valideePar}`}
        {statut && ` · ${statut}`}
      </div>
      {d.reponse}
      {d.langue !== LANGUE_DE_SAISIE && (
        <div className="ib-fr">
          <b>En français</b>
          <p>{d.reponseFr?.trim() || "Traduction non disponible"}</p>
        </div>
      )}
      {aCopier && (
        <p className="acts-ligne" style={{ marginTop: 12 }}>
          <Copier texte={d.reponse} libelle="Copier la réponse pour WhatsApp" />
        </p>
      )}
    </div>
  );
}

function Detail({ slug, d, ecrire, gere, maintenant, privee, demonstration }: { privee: boolean; demonstration: boolean; slug: string; d: FicheDemande; ecrire: boolean; gere: boolean; maintenant: Date }) {
  const a = d.analyse as Analyse | null;
  return (
    <>
      <div className="ib-head">
        <Lien className="backlink ib-back" href={`/cave/${slug}/demandes`}>
          <Icone icone={ChevronLeft} />
          Demandes
        </Lien>
        <h2 className="title-panel">{nomDe(d)}</h2>
        <p className="muted">
          {CANAL[d.canal].libelle} · {d.expediteurContact} · reçu {recu(d.recueLe, maintenant)}
          {d.visiteurId && (
            <>
              {" · "}
              <Lien className="lnk" href={`/cave/${slug}/visiteurs/${d.visiteurId}`}>
                Fiche du visiteur
              </Lien>
            </>
          )}
        </p>
      </div>
      <div className="stack ib-body">
        <div className="bubble">
          {d.sujet && <b>{d.sujet}</b>}
          {d.texte}
          {a?.enFrancais && (
            <details className="ib-fr">
              <summary>Lire en français</summary>
              <p>{a.enFrancais}</p>
            </details>
          )}
        </div>
        <Envoi privee={privee} demonstration={demonstration} d={d} />
        <Compris d={d} />
        <Actions maintenant={maintenant} slug={slug} d={d} ecrire={ecrire} gere={gere} />
      </div>
    </>
  );
}

/** E6.1, en attendant de relier la boîte et WhatsApp : coller un message reçu ailleurs. */
function Coller({ slug }: { slug: string }) {
  return (
    <details className="ib-coller">
      <summary className="ec-btn ec-btn--primary">
        <Icone icone={ClipboardPaste} />
        Coller un message reçu
      </summary>
      <form action={collerMessage.bind(null, slug)} className="form ib-coller-form">
        <p className="ib-coller-aide">Un client t&apos;a écrit par e-mail ou WhatsApp ? Colle son message ici : l&apos;assistant le lit, trouve l&apos;offre et prépare une réponse dans sa langue. Tu relis, puis tu envoies.</p>
        <div className="ec-seg" role="radiogroup" aria-label="Reçu par">
          {CANAUX_DEMANDE.map((c, i) => (
            <label key={c}>
              <input type="radio" name="canal" value={c} defaultChecked={i === 0} className="sr-only" />
              {CANAL[c].libelle}
            </label>
          ))}
        </div>
        <label className="ec-field">
          <span className="ec-label">De</span>
          <input className="ec-input" name="nom" placeholder="Nom (si tu le sais)" autoComplete="off" />
        </label>
        <label className="ec-field">
          <span className="ec-label">E-mail ou téléphone</span>
          <input className="ec-input" name="contact" required autoComplete="off" />
        </label>
        <label className="ec-field">
          <span className="ec-label">Sujet</span>
          <input className="ec-input" name="sujet" autoComplete="off" />
        </label>
        <label className="ec-field">
          <span className="ec-label">Message</span>
          <textarea className="ec-input" name="texte" rows={5} required />
        </label>
        <div className="sh-foot" style={{ marginTop: 0 }}>
          <button type="submit" className="ec-btn ec-btn--primary">
            Lire le message
          </button>
          <AttenteEnvoi texte="L'assistant lit le message…" />
        </div>
        <span className="ec-help">L&apos;assistant le lit comme s&apos;il venait d&apos;arriver. Bientôt, les messages arriveront seuls, dès que la boîte de la cave sera reliée.</span>
      </form>
    </details>
  );
}

/** E6.9 — La boîte de réception unique (maquette : demandes). Sur téléphone, la liste ou la demande ouverte. */
export async function Boite({
  cave,
  id,
  q,
}: {
  cave: CaveConnectee;
  id?: string;
  q: Record<string, string | string[] | undefined>;
}) {
  const slug = cave.slug;
  const filtre = q.f === "traitees" ? "traitees" : "traiter";
  const maintenant = new Date();
  const [{ liste, aTraiter, reservations, ignoreesSemaine }, ouverte] = await Promise.all([listerDemandes(cave.id, filtre, maintenant), id ? lireDemande(cave.id, id) : Promise.resolve(null)]);
  const gere = peutAcceder(cave.acces.role, "gerer_reservations");
  // Mode essai (D-064) : la bulle ne promet pas un envoi qui n'a pas lieu (campagne vigneron E6 à E8).
  const essai = configPourCave(configEnvoi(process.env), cave.demonstration).mode === "essai";
  const fait = cave.validation !== "validee" && (q.fait === "envoyee" || q.fait === "auto")
    ? "Réponse enregistrée. Elle attend la validation de ta cave."
    : typeof q.fait === "string" ? (essai && q.fait === "envoyee" ? MESSAGE_ENVOYEE_ESSAI : essai && q.fait === "auto" ? MESSAGE_AUTO_ESSAI : messageDe(MESSAGES, q.fait)) : undefined;
  const erreur = messageDe(ERREURS, q.erreur);
  return (
    <>
      <div className="head ib-entete">
        <div>
          <h1 className="title-page">Demandes</h1>
          <p className="sum">
            <b>{aTraiter ? `${aTraiter} demande${aTraiter > 1 ? "s" : ""} à traiter` : "Tout est traité"}</b> · e-mail et WhatsApp au même endroit
          </p>
        </div>
        <nav className="ec-seg" aria-label="Filtrer les demandes">
          <Lien href={`/cave/${slug}/demandes`} aria-current={filtre === "traiter" ? "true" : undefined} replace>
            À traiter
          </Lien>
          <Lien href={`/cave/${slug}/demandes?f=traitees`} aria-current={filtre === "traitees" ? "true" : undefined} replace>
            Traitées
          </Lien>
        </nav>
      </div>
      {gere && !aTraiter && reservations > 0 && (
        <div className="banner banner--attention">
          <span className="t">
            <b>{reservations > 1 ? `${reservations} demandes de réservation à suivre` : "1 demande de réservation à suivre"}</b>
          </span>
          <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reservations?f=traiter`}>
            Voir les réservations
          </Lien>
        </div>
      )}
      {!cave.assistantActif && (
        <div className="banner banner--warn">
          <span className="t">
            <b>L&apos;assistant est coupé</b>
            Les demandes arrivent toujours ici, sans brouillon de réponse. Les réservations continuent de fonctionner.
          </span>
          {peutAcceder(cave.acces.role, "reglages_assistant") && (
            <Lien className="ec-btn ec-btn--sm" href={`/cave/${slug}/reglages/assistant`}>
              Réglages
            </Lien>
          )}
        </div>
      )}
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}
      <div className="inbox" data-open={ouverte ? "" : undefined}>
        <div className="ib-list">
          {gere && <Coller slug={slug} />}
          {liste.length ? (
            <ul className="ec-list">
              {liste.map((d) => (
                <Ligne key={d.id} d={d} slug={slug} courant={d.id === ouverte?.id} maintenant={maintenant} />
              ))}
            </ul>
          ) : (
            <div className="empty">
              <Icone icone={Inbox} />
              <b>{filtre === "traiter" ? "Rien à traiter" : "Rien de traité pour l'instant"}</b>
              <p>Les nouvelles demandes par e-mail et WhatsApp arriveront ici, avec une réponse préparée. En attendant, colle un message reçu ailleurs (bouton ci-dessus) : l&apos;assistant le lit et prépare la réponse.</p>
            </div>
          )}
          <p className="quiet ib-foot">
            <Icone icone={ShieldCheck} />
            {ignoreesSemaine} message{ignoreesSemaine > 1 ? "s" : ""} sans rapport avec une réservation cette semaine : ni lus en détail, ni conservés.
          </p>
        </div>
        <div className="ib-detail">{ouverte && <Detail privee={cave.validation !== "validee"} demonstration={cave.demonstration} slug={slug} d={ouverte} ecrire={q.ecrire === "1"} gere={gere} maintenant={maintenant} />}</div>
      </div>
      {fait && (
        <Toast
          key={`${q.fait}-${q.d}`}
          texte={fait}
          annuler={typeof q.d === "string" && /^[0-9a-f-]{36}$/.test(q.d) && !ouverte ? (
            q.fait === "classee" ? <form action={rouvrir.bind(null, slug, q.d)}><button type="submit">Annuler</button></form>
              : <Lien href={`/cave/${slug}/demandes/${q.d}`}>Voir</Lien>
          ) : undefined}
        />
      )}
    </>
  );
}
