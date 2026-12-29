/** E2.4 — Sous une fermeture : qui a réservé ces jours-là, où en est chacun, et le bouton qui fait avancer (maquette `prevenir-fermeture`). */
import { AlertTriangle, CalendarDays, ChevronRight, Send } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import type { Touchee } from "@/db/prevenir-fermeture";
import { avecAnnee, libelleJourRelatif } from "@/domaine/calendrier/format";
import { aAppeler, etatPrevenu, libellePrevenu, messageEnvoi, parRang, resumeTouchees, TOUCHEES_MONTREES, type EtatPrevenu } from "@/domaine/calendrier/prevenir";
import type { DateLocale } from "@/domaine/calendrier/heure";
import { formaterChf } from "@/domaine/offres/format";
import { annulerAppelAction, jAiAppele, reessayer } from "./agenda/fermetures/actions";
import { SuiviEnvoi } from "./agenda/fermetures/suivi-envoi";
import { peutPrevenir } from "./reservations/envoi";
import { ficheDepuis } from "./retour";
import { Telephone } from "./telephone";

export type ToucheeAffichee = Pick<Touchee, "id" | "fermetureId" | "date" | "heure" | "nom" | "personnes" | "telephone" | "paye" | "note"> & { etat: EtatPrevenu };

export const avecEtats = (cave: { validation: string; demonstration: boolean }, touchees: Touchee[]): ToucheeAffichee[] =>
  touchees.map((t) => ({ ...t, etat: etatPrevenu(t, t.note, peutPrevenir(cave, t.email)) }));

const PASTILLES: Record<Exclude<EtatPrevenu, "prevenu">, [ton: string, texte: string]> = {
  a_prevenir: ["attention", "À prévenir"],
  sans_email: ["attention", "À appeler"],
  email_impossible: ["attention", "À appeler"],
  demande: ["attention", "Demande"],
  paiement: ["info", "Paiement en cours"],
  envoi: ["info", "Envoi en cours"],
  pas_parti: ["warn", "Pas parti"],
};

function Ligne({ slug, t, retour, aujourdhui }: { slug: string; t: ToucheeAffichee; retour: string; aujourdhui: DateLocale }) {
  const fiche = ficheDepuis(slug, t.id, retour);
  const [ton, texte] = t.etat === "prevenu" ? ["ok", libellePrevenu(t.note!.le)] : PASTILLES[t.etat];
  const lien = t.etat === "prevenu" ? "Déplacer ou annuler" : t.etat === "demande" ? "Répondre" : null;
  const geste = aAppeler(t.etat) ? { texte: "J'ai appelé", action: jAiAppele } : t.etat === "pas_parti" ? { texte: "Réessayer", action: reessayer } : null;
  return (
    <li className={`est-${t.etat}`}>
      <Lien className="resa" href={fiche}>
        <b>{t.nom}</b>
        <span className="num">
          {avecAnnee(libelleJourRelatif(t.date, aujourdhui), t.date, aujourdhui)}, {t.heure} · {t.personnes} pers.
          {t.paye > 0 && ` · ${formaterChf(t.paye)} payés`}
        </span>
      </Lien>
      <span className={`ec-pill ec-pill--${ton}`}>{texte}</span>
      {t.etat === "pas_parti" && <span className="ferm-note">L&apos;e-mail n&apos;est pas parti. Réessaie. Si ça recommence, vérifie l&apos;adresse sur sa fiche.</span>}
      {t.etat === "email_impossible" && <span className="ferm-note">E-mail pas possible, à appeler</span>}
      {aAppeler(t.etat) && <Telephone numero={t.telephone} />}
      {lien && (
        <Lien className="ec-btn ec-btn--sm" href={fiche} aria-label={`${lien} : ${t.nom}`}>
          {lien}
        </Lien>
      )}
      {geste && (
        <form action={geste.action.bind(null, slug, t.fermetureId, t.id)}>
          <input type="hidden" name="retour" value={retour} />
          <button type="submit" className="ec-btn ec-btn--sm" aria-label={`${geste.texte} : ${t.nom}`}>
            {geste.texte}
          </button>
          <AttenteEnvoi />
        </form>
      )}
    </li>
  );
}

export function ReservationsTouchees({ slug, touchees, retour, aujourdhui, ouverte }: { slug: string; touchees: ToucheeAffichee[]; retour: string; aujourdhui: DateLocale; ouverte: boolean }) {
  if (!touchees.length) return null;
  const { texte, alerte } = resumeTouchees(touchees.map((t) => t.etat));
  const aPrevenir = touchees.filter((t) => t.etat === "a_prevenir").length;
  const liste = (
    <ul>
      {parRang(touchees).map((t) => (
        <Ligne key={t.id} slug={slug} t={t} retour={retour} aujourdhui={aujourdhui} />
      ))}
    </ul>
  );
  return (
    <>
      <p className={`ferm-alerte${alerte ? "" : " est-dit"}`}>
        <Icone icone={alerte ? AlertTriangle : CalendarDays} />
        <span>{texte}</span>
      </p>
      {aPrevenir > 0 && (
        <p className="ferm-prevenir">
          <Lien className="ec-btn ec-btn--primary" href={`/cave/${slug}/agenda/fermetures/${touchees[0].fermetureId}/prevenir`}>
            <Icone icone={Send} />
            {aPrevenir > 1 ? "Prévenir les visiteurs" : "Prévenir le visiteur"}
          </Lien>
        </p>
      )}
      {touchees.length > TOUCHEES_MONTREES ? (
        <details className="ferm-touchees" open={ouverte}>
          <summary className="lnk">
            Voir les {touchees.length} réservations
            <Icone icone={ChevronRight} />
          </summary>
          {liste}
        </details>
      ) : (
        <div className="ferm-touchees">{liste}</div>
      )}
      {touchees.some((t) => t.etat === "envoi") && <SuiviEnvoi />}
    </>
  );
}

/** Le message en bas d'écran après un geste sur un visiteur ; « J'ai appelé » se rattrape. */
export function ToastPrevenir({ slug, q, touchees, retour }: { slug: string; q: Record<string, string | string[] | undefined>; touchees: ToucheeAffichee[]; retour: string }) {
  const siennes = touchees.filter((t) => t.fermetureId === q.f);
  const visiteur = siennes.find((t) => t.id === q.r);
  const cle = `${q.fait}-${q.f}-${q.r}`;
  if (q.fait === "prevenus" && Number(q.rf) > 0)
    return <Toast key={cle} texte={messageEnvoi(Number(q.rf), siennes.filter((t) => aAppeler(t.etat)).map((t) => t.nom))} />;
  if (q.fait === "repart") return <Toast key={cle} texte="Le message repart." />;
  if (q.fait === "rien") return <Toast key={cle} texte="Rien n'est parti : la réservation a changé entre-temps." />;
  // L'écran était périmé : le message est peut-être parti entre-temps, on ne dit pas le contraire.
  if (q.fait === "inchange") return <Toast key={cle} texte="Rien n'a changé : la ligne montre où il en est." />;
  if (q.fait !== "appele" || !visiteur) return null;
  return (
    <Toast
      key={cle}
      texte={`Appel noté pour ${visiteur.nom}.`}
      annuler={
        <form action={annulerAppelAction.bind(null, slug, visiteur.fermetureId, visiteur.id)}>
          <input type="hidden" name="retour" value={retour} />
          <button type="submit">Annuler</button>
          <AttenteEnvoi />
        </form>
      }
    />
  );
}
