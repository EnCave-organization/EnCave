import { AttenteEnvoi } from "@/composants/attente";
import { Toast } from "@/composants/toast";
import { LIBELLES_CATEGORIE, TOUJOURS_DEMANDER } from "@/domaine/demandes/choix";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { reglerAssistantAction } from "./actions";

export const metadata = { title: "Assistant · Réglages · EnCave" };

function Choix({ nom, valeur, options, label }: { nom: string; valeur: boolean; options: [string, string]; label: string }) {
  return (
    <div className="ec-seg" role="radiogroup" aria-label={label}>
      {(["oui", "non"] as const).map((v, i) => (
        <label key={v}>
          <input type="radio" name={nom} value={v} defaultChecked={valeur === (v === "oui")} />
          {options[i]}
        </label>
      ))}
    </div>
  );
}

/** E6.1 et section 11 — Réglages, Assistant (maquette : reglages/assistant). */
export default async function PageReglagesAssistant({ params, searchParams }: PageProps<"/cave/[slug]/reglages/assistant">) {
  const { slug } = await params;
  const q = await searchParams;
  const cave = await caveOu404(slug, "reglages_assistant");
  return (
    <>
      <div className="head">
        <div>
          <h1 className="title-page">Assistant</h1>
          <p className="sum">Il lit les demandes, prépare les réponses et vérifie les places. Rien ne part sans toi, sauf ce que tu lui confies.</p>
        </div>
      </div>
      <OngletsReglages slug={slug} courant="assistant" role={cave.acces.role} />
      <div className="detail">
        <section className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Ce qu&apos;il fait</h2>
            <form action={reglerAssistantAction.bind(null, slug)} className="form">
              <div className="ec-field">
                <span className="ec-label">L&apos;assistant</span>
                <Choix nom="actif" valeur={cave.assistantActif} options={["En service", "Coupé"]} label="L'assistant" />
                <span className="ec-help">Coupé, les demandes arrivent toujours dans Demandes, sans brouillon. Les réservations continuent de fonctionner.</span>
              </div>
              <div className="ec-field">
                <span className="ec-label">Une demande simple, au créneau libre demandé</span>
                <Choix nom="automatique" valeur={cave.assistantAutomatique} options={["Il répond seul", "Je valide"]} label="Demande simple" />
                <span className="ec-help">
                  Seulement pour une offre à confirmation immédiate, quand l&apos;heure demandée a la place. Chaque envoi reste tracé. Tout le reste attend ta validation.
                </span>
              </div>
              <div className="sh-foot" style={{ marginTop: 0 }}>
                <button type="submit" className="ec-btn ec-btn--primary">
                  Enregistrer
                </button>
                <AttenteEnvoi />
              </div>
            </form>
          </section>
        </section>
        <aside className="stack">
          <section className="ec-card">
            <h2 className="ec-card-title">Toujours pour toi</h2>
            <p className="muted">
              Les groupes et les devis, et ces messages : {TOUJOURS_DEMANDER.map((c) => LIBELLES_CATEGORIE[c].toLowerCase()).join(", ")}. L&apos;assistant ne propose jamais de prix ni de place qui ne sont pas dans EnCave.
            </p>
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">Canaux</h2>
            <p className="muted">
              E-mail et WhatsApp ne sont pas encore reliés. En attendant, colle un message reçu dans Demandes : l&apos;assistant le lit de la même façon. Les messages sans rapport avec une réservation ne sont ni lus en détail ni conservés.
            </p>
          </section>
        </aside>
      </div>
      {q.fait === "assistant" && <Toast texte="Réglages de l'assistant enregistrés." />}
    </>
  );
}
