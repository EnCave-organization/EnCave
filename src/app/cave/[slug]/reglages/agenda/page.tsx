import { after } from "next/server";
import { ShieldCheck } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { actualiserAgendas, jetonFlux, listerAgendas } from "@/db/agendas";
import { AGENDAS_MAX, DELAI_ARRIERE_PLAN_MS, ERREURS_AGENDA, LIBELLES_SOURCE_AGENDA, MESSAGES_ERREUR_AGENDA, NOM_AGENDA_MAX, type ErreurRelier } from "@/domaine/agendas/choix";
import { bilanDepuisCle, libelleAge, messageSynchro } from "@/domaine/agendas/regles";
import { urlDuSite } from "@/lib/url-site";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { regenererFluxAction, relierAgendaAction, retirerAgendaAction, synchroniserAgendasAction } from "../actions";
import { BoutonRelier, BoutonSynchroniser, CopierAdresseFlux } from "./boutons";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Agenda relié · Réglages · EnCave" };

/** Ce que dit la page quand une action a réussi (`?fait=…`). */
const MESSAGES_FAIT: Record<string, string> = {
  relie: "Agenda relié. Ses rendez-vous bloquent maintenant les créneaux.",
  retire: "Agenda retiré. Ses rendez-vous ne bloquent plus rien.",
  flux: "Nouvelle adresse créée. L'ancienne ne marche plus : ajoute la nouvelle à Google ou Outlook.",
};

/** Où trouver l'adresse secrète, étape par étape (à confirmer avec une vraie cave : les menus de Google et d'Outlook changent). */
const ETAPES = {
  google: {
    titre: "Où trouver l'adresse dans Google Agenda ?",
    etapes: [
      "Sur un ordinateur, ouvre Google Agenda (calendar.google.com). Le téléphone ne montre pas ce réglage.",
      "À gauche, passe sur l'agenda voulu, touche les trois points, puis « Paramètres et partage ».",
      "Descends jusqu'à « Intégrer l'agenda » et copie « Adresse secrète au format iCal ». Pas « Adresse publique », juste au-dessus : elle ne marche pas.",
      "Colle-la ici, avec un nom que tu reconnaîtras.",
    ],
  },
  outlook: {
    titre: "Où trouver l'adresse dans Outlook ?",
    etapes: [
      "Sur un ordinateur, ouvre Outlook sur le web (outlook.office.com) et touche la roue des paramètres.",
      "Choisis « Calendrier », puis « Calendriers partagés ».",
      "Dans « Publier un calendrier », choisis ton agenda et « Peut voir tous les détails », puis « Publier ».",
      "Copie le lien « ICS » et colle-le ici, avec un nom que tu reconnaîtras.",
    ],
  },
} as const;

const MESSAGE_SECRET = "Cette adresse est secrète : celui qui l'a peut lire ton agenda. EnCave ne l'affiche plus après l'enregistrement.";
const MESSAGE_LIMITE_FLUX =
  "Google et Outlook relisent cette adresse toutes les quelques heures, parfois jusqu'à 24 h : une réservation peut mettre ce temps à apparaître dans ton agenda. Le flux ne contient ni e-mail, ni téléphone, ni remarques.";

/** Le flux de la cave : l'adresse https (Outlook) et son pendant webcal (Google). */
function adressesFlux(slug: string, jeton: string): { https: string; webcal: string; google: string } {
  const https = new URL(`/flux/${slug}/${jeton}/reservations.ics`, urlDuSite()).href;
  const webcal = https.replace(/^https?:/, "webcal:");
  return { https, webcal, google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}` };
}

const messageErreur = (cle: unknown): string | undefined => {
  if (typeof cle !== "string") return undefined;
  const connue = (["nom", "doublon", "limite", "publique", ...ERREURS_AGENDA] as string[]).includes(cle);
  return connue ? MESSAGES_ERREUR_AGENDA[cle as ErreurRelier] : undefined;
};

/** E2.6 — Réglages, Agenda relié (maquette : reglages/agenda). Outlook et Google se lisent par leur adresse iCal secrète, sans compte (D-061). */
export default async function PageReglagesAgenda({ params, searchParams }: PageProps<"/cave/[slug]/reglages/agenda">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "agendas");
  const maintenant = new Date();
  const [agendas, jeton] = await Promise.all([listerAgendas(cave.id), jetonFlux(cave.id)]);
  // Les agendas à relire le sont après la réponse : l'affichage n'attend jamais un agenda lent.
  if (agendas.length) after(() => actualiserAgendas(cave, new Date(), DELAI_ARRIERE_PLAN_MS));
  const flux = adressesFlux(cave.slug, jeton);
  const erreur = messageErreur(q.erreur);
  const bilan = bilanDepuisCle(q.fait);
  const message = bilan ? messageSynchro(bilan) : messageDe(MESSAGES_FAIT, q.fait);
  const complet = agendas.length >= AGENDAS_MAX;

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Agenda relié</h1>
          <p className="sum">Un rendez-vous dans ton agenda Outlook ou Google rend le créneau indisponible dans EnCave, et tes réservations arrivent dans ton agenda. Sans compte à connecter.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="agenda" role={cave.acces.role} />
      {erreur && (
        <p role="alert" className="banner banner--warn">
          {erreur}
        </p>
      )}
      <div className="detail reglages-agenda">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Agendas lus par EnCave</h2>
            {agendas.length > 0 && (
              <form action={synchroniserAgendasAction.bind(null, slug)} className="agenda-synchro">
                <input type="hidden" name="retour" value={`/cave/${slug}/reglages/agenda`} />
                <BoutonSynchroniser />
                <p className="muted">
                  EnCave relit tes agendas tout seul à chaque visite (au plus toutes les 5 minutes). Ce bouton relit tout de suite. Google met parfois plusieurs heures à publier un
                  nouveau rendez-vous : s&apos;il n&apos;apparaît pas, il n&apos;est pas encore dans l&apos;adresse.
                </p>
              </form>
            )}
            {agendas.length ? (
              <ul className="agenda-liste">
                {agendas.map((a) => (
                  <li key={a.id} className="line agenda-ligne">
                    <span className="t">
                      <b>{a.nom}</b>
                      <span>
                        {LIBELLES_SOURCE_AGENDA[a.source]}
                        {a.source === "autre" ? ` (${a.hote})` : ""} · {a.derniereLectureOk ? `lu ${libelleAge(a.derniereLectureOk, maintenant)}` : "pas encore lu"} ·{" "}
                        {a.nbEvenements} rendez-vous
                      </span>
                      {a.derniereErreur && (
                        <span className="agenda-erreur">
                          {MESSAGES_ERREUR_AGENDA[a.derniereErreur]} Les derniers rendez-vous lus restent pris en compte, et les réservations ne sont pas bloquées.
                        </span>
                      )}
                      {a.tronque && <span className="agenda-erreur">Cet agenda est très chargé : seuls les premiers rendez-vous sont lus.</span>}
                    </span>
                    {a.derniereErreur ? <span className="ec-pill ec-pill--attention">À vérifier</span> : <span className="ec-pill ec-pill--ok">Lu</span>}
                    <details className="agenda-retrait">
                      <summary className="lnk">Retirer</summary>
                      <form action={retirerAgendaAction.bind(null, slug, a.id)} className="form">
                        <p className="muted">Retirer « {a.nom} » ? Ses rendez-vous ne bloqueront plus aucun créneau.</p>
                        <button type="submit" className="ec-btn">
                          Oui, retirer
                        </button>
                        <AttenteEnvoi />
                      </form>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">Aucun agenda relié pour l&apos;instant. Relie celui où tu notes tes rendez-vous : chacun relie le sien.</p>
            )}
          </section>

          <section className="ec-card">
            <h2 className="ec-card-title">Relier un agenda</h2>
            {complet ? (
              <p className="muted">
                Tu as relié {AGENDAS_MAX} agendas, c&apos;est le maximum. Retire-en un pour en relier un autre.
              </p>
            ) : (
              <form action={relierAgendaAction.bind(null, slug)} className="form" aria-label="Relier un agenda">
                <label className="ec-field">
                  <span className="ec-label">Nom de l&apos;agenda</span>
                  <input className="ec-input" name="nom" required maxLength={NOM_AGENDA_MAX} placeholder="Agenda de Claire" autoComplete="off" />
                </label>
                <label className="ec-field">
                  <span className="ec-label">Adresse secrète au format iCal</span>
                  <input
                    className="ec-input"
                    name="adresse"
                    required
                    type="text"
                    inputMode="url"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoComplete="off"
                    placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
                  />
                  <span className="ec-help">
                    <Icone icone={ShieldCheck} /> {MESSAGE_SECRET}
                  </span>
                </label>
                <div className="sh-foot">
                  <BoutonRelier />
                </div>
                <AttenteEnvoi texte="Lecture de l'agenda…" />
              </form>
            )}
            {(Object.keys(ETAPES) as (keyof typeof ETAPES)[]).map((k) => (
              <details key={k} className="agenda-etapes">
                <summary className="lnk">{ETAPES[k].titre}</summary>
                <ol className="guide">
                  {ETAPES[k].etapes.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ol>
              </details>
            ))}
          </section>
        </section>

        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Tes réservations dans ton agenda</h2>
            <p className="muted">EnCave publie tes réservations dans un flux privé. Ajoute-le une seule fois à Google ou à Outlook.</p>
            <div className="agenda-flux">
              <a className="ec-btn ec-btn--primary" href={flux.google} target="_blank" rel="noopener noreferrer">
                Ajouter à Google Agenda
              </a>
              <CopierAdresseFlux adresse={flux.https} />
            </div>
            <p className="muted">{MESSAGE_LIMITE_FLUX}</p>
            <details className="agenda-retrait">
              <summary className="lnk">Générer une nouvelle adresse</summary>
              <form action={regenererFluxAction.bind(null, slug)} className="form">
                <p className="muted">L&apos;ancienne adresse cesse de marcher, partout où tu l&apos;avais ajoutée. À faire si elle a été partagée par erreur.</p>
                <button type="submit" className="ec-btn">
                  Oui, générer une nouvelle adresse
                </button>
                <AttenteEnvoi />
              </form>
            </details>
          </section>
        </aside>
      </div>
      {message && <Toast key={String(q.fait)} texte={message} />}
    </>
  );
}
