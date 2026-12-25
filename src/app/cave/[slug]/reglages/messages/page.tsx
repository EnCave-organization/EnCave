import { MESSAGE_LIEN_AVIS } from "@/domaine/jour/regles";
import { ChevronRight } from "lucide-react";
import { AttenteEnvoi, Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { Toast } from "@/composants/toast";
import { compterEnvois, lireModeles } from "@/db/notifications";
import { ALERTES_REGLABLES, configEnvoi, configPourCave, LIBELLES_MODE_ENVOI, type EtatEnvoi } from "@/domaine/notifications/regles";
import { LANGUES, LIBELLES_LANGUE } from "@/domaine/offres/choix";
import { LIBELLES_MESSAGE, TYPES_MESSAGE } from "@/domaine/reservations/choix";
import { MESSAGES_RESERVATION } from "@/domaine/reservations/regles";
import { caveOu404 } from "../../donnees";
import { enregistrerReglages } from "../actions";
import { OngletsReglages } from "../onglets";
import { messageDe } from "@/lib/message";

export const metadata = { title: "Messages · Réglages · EnCave" };

const QUAND: Record<(typeof TYPES_MESSAGE)[number], string> = {
  confirmation: "Dès que la réservation est confirmée, avec le fichier d'agenda",
  modification: "Quand la date, l'heure ou le nombre de personnes change",
  annulation: "Quand le visiteur ou la cave annule",
  devis: "Quand la cave propose un prix pour une demande de groupe",
  rappel: "La veille au soir, sauf réservation prise moins de 24 heures avant",
  demande_recue: "Quand un visiteur envoie une demande en ligne que la cave valide ou chiffre",
  remboursement: "Quand un paiement en ligne est remboursé, par la cave ou selon les conditions d'annulation",
  remerciement: "Le lendemain d'une visite, avec le lien pour un avis Google une fois par an. Jamais aux absents",
};

const ERREURS: Record<string, string> = { email: "Cette adresse e-mail n'est pas valable.", avis: MESSAGE_LIEN_AVIS, telephone: MESSAGES_RESERVATION.telephoneCave };

function bilan(etat: EtatEnvoi, n: number) {
  const s = n > 1 ? "s" : "";
  const texte = {
    a_envoyer: `prêt${s} à partir`, en_cours: "en cours d’envoi", envoye: `envoyé${s}`,
    simule: "en mode essai, sans envoi", bloque: `non envoyé${s}`,
    echec: "en échec",
  };
  return `${n} ${texte[etat]}`;
}

/** E4.4 à E4.6 — Réglages, Messages (maquette : reglages/messages). */
export default async function PageReglagesMessages({ params, searchParams }: PageProps<"/cave/[slug]/reglages/messages">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "messages");
  const [{ modeles }, { etats: compte, sansEmail }] = await Promise.all([lireModeles(cave.id), compterEnvois(cave.id)]);
  const mode = configPourCave(configEnvoi(process.env), cave.demonstration).mode;
  const erreur = messageDe(ERREURS, q.erreur);
  const bilans = (Object.keys(compte) as EtatEnvoi[]).filter((e) => compte[e] > 0).map((e) => bilan(e, compte[e]));
  if (sansEmail) bilans.push(`${sansEmail} client${sansEmail > 1 ? "s" : ""} sans e-mail`);

  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Messages</h1>
          <p className="sum">Ils partent au nom de la cave, dans la langue du visiteur. Aucune publicité dans ces messages.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="messages" role={cave.acces.role} />
      <div className={`banner ${mode === "reel" ? "banner--ok" : "banner--info"}`} role="status">
        <span className="t">
          <b>{LIBELLES_MODE_ENVOI[mode]}</b>
          {bilans.length > 0 ? `Jusqu'ici : ${bilans.join(", ")}.` : "Aucun message pour l'instant."}
        </span>
      </div>
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Messages au visiteur</h2>
            <div>
              {TYPES_MESSAGE.map((t) => (
                <div key={t} className="line">
                  <span className="t">
                    <b>{LIBELLES_MESSAGE[t]}</b>
                    <span>{QUAND[t]}</span>
                  </span>
                  <span className="chips">
                    {LANGUES.map((l) => {
                      const m = modeles.find((x) => x.type === t && x.langue === l);
                      return (
                        <Lien key={l} className="ec-chip" href={`/cave/${slug}/reglages/messages/${t}/${l}`} aria-label={`${LIBELLES_MESSAGE[t]}, ${LIBELLES_LANGUE[l].toLowerCase()}`}>
                          {l.toUpperCase()}
                          {m?.perso ? " ·" : ""}
                          <Icone icone={ChevronRight} />
                        </Lien>
                      );
                    })}
                  </span>
                </div>
              ))}
            </div>
            <p className="quiet" style={{ marginTop: 12 }}>
              Un point après la langue : texte réécrit par la cave.
            </p>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Alertes et expéditeur</h2>
            <form action={enregistrerReglages.bind(null, slug)} className="form">
              <fieldset className="ec-field">
                <legend className="ec-label">Ce que la cave reçoit par e-mail</legend>
                <div className="chips">
                  {ALERTES_REGLABLES.map((a) => (
                    <label key={a.type} className="ec-chip">
                      <input type="checkbox" name="alertes" value={a.type} defaultChecked={cave.alertes.includes(a.type)} />
                      {a.libelle}
                    </label>
                  ))}
                </div>
                <span className="ec-help">WhatsApp s&apos;ajoutera dès que Meta aura validé le compte d&apos;EnCave : les alertes arriveront sur le WhatsApp habituel de la cave, envoyées par le numéro d&apos;EnCave. La cave n&apos;a pas de compte professionnel à ouvrir.</span>
              </fieldset>
              <label className="ec-field">
                <span className="ec-label">E-mail de la cave</span>
                <input className="ec-input" name="email" type="email" defaultValue={cave.email ?? ""} />
                <span className="ec-help">Reçoit les alertes. Les visiteurs y répondent directement.</span>
              </label>
              <label className="ec-field">
                <span className="ec-label">Téléphone</span>
                <input className="ec-input" name="telephone" type="tel" defaultValue={cave.telephone ?? ""} />
                <span className="ec-help">Numéro public, pour un client en retard ou perdu : il le trouve dans ses messages et sur la page de sa réservation.</span>
              </label>
              <label className="ec-field">
                <span className="ec-label">Signature</span>
                <input className="ec-input" name="signature" defaultValue={cave.signature} placeholder={cave.nom} />
              </label>
              <label className="ec-field">
                <span className="ec-label">Lien pour laisser un avis Google</span>
                <input className="ec-input" name="lienAvisGoogle" type="url" inputMode="url" defaultValue={cave.lienAvisGoogle} placeholder="https://g.page/r/…/review" />
                <span className="ec-help">
                  Dans Google Business Profile, touche « Demander des avis » et copie le lien. Il part avec le merci du lendemain, une fois par an et par visiteur. Vide : pas d&apos;invitation.
                </span>
              </label>
              <div className="sh-foot" style={{ marginTop: 0 }}>
                <button type="submit" className="ec-btn ec-btn--primary">
                  Enregistrer
                </button>
                <AttenteEnvoi />
              </div>
            </form>
          </section>
        </aside>
      </div>
      {q.fait === "reglages" && <Toast texte="Réglages enregistrés." />}
    </>
  );
}
