import { AttenteEnvoi } from "@/composants/attente";
import { Toast } from "@/composants/toast";
import { LIBELLES_CATEGORIE, TOUJOURS_DEMANDER } from "@/domaine/demandes/choix";
import { caveOu404 } from "../../donnees";
import { OngletsReglages } from "../onglets";
import { delierWhatsAppAction, reglerAssistantAction } from "./actions";
import { RelierWhatsApp } from "./relier-whatsapp";
import { configWhatsApp, configWhatsAppPourCave, reliable } from "@/domaine/whatsapp/regles";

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
  const config = configWhatsApp(process.env);
  const modeEnvoi = configWhatsAppPourCave(config, cave.demonstration).mode;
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
          <section className="ec-card" id="whatsapp">
            <h2 className="ec-card-title">WhatsApp</h2>
            {cave.whatsappNumero ? (
              <>
                <p className="muted">
                  Relié : <b>{cave.whatsappNumero}</b>. Les messages de tes visiteurs arrivent dans Demandes, messages vocaux compris, et tes réponses partent de ton numéro. Tu
                  gardes ton application WhatsApp Business : ce que tu y réponds range la demande.
                </p>
                {modeEnvoi !== "reel" && <p className="ec-help">{modeEnvoi === "essai" ? "Mode essai : les réponses sont préparées, rien ne part encore." : "Mode test : les réponses ne partent que vers les numéros de test."}</p>}
                <form action={delierWhatsAppAction.bind(null, slug)} style={{ marginTop: 12 }}>
                  <button type="submit" className="ec-btn ec-btn--sm">
                    Délier mon WhatsApp
                  </button>
                </form>
              </>
            ) : reliable(config) ? (
              <>
                <p className="muted">
                  Relie le WhatsApp Business de la cave : les messages de tes visiteurs arrivent dans Demandes, et tes réponses partent de ton numéro. Tu gardes ton
                  application sur ton téléphone. Il faut WhatsApp Business (gratuit) et ton téléphone à portée de main pour scanner un code.
                </p>
                <div style={{ marginTop: 16, display: "grid", gap: 8, justifyItems: "start" }}>
                  <RelierWhatsApp slug={slug} appId={config.appId!} configId={config.configId!} version={config.versionApi} />
                </div>
              </>
            ) : (
              <p className="muted">
                Bientôt : relier le WhatsApp de la cave en un geste. En attendant, colle un message reçu dans Demandes : l&apos;assistant le lit de la même façon.
              </p>
            )}
          </section>
          <section className="ec-card">
            <h2 className="ec-card-title">E-mail</h2>
            <p className="muted">
              Pas encore relié. En attendant, colle un message reçu dans Demandes. Les messages sans rapport avec une réservation ne sont ni lus en détail ni conservés.
            </p>
          </section>
        </aside>
      </div>
      {q.fait === "assistant" && <Toast texte="Réglages de l'assistant enregistrés." />}
      {q.fait === "whatsapp" && <Toast texte="WhatsApp relié : les messages de tes visiteurs arrivent dans Demandes." />}
      {q.fait === "whatsapp_delie" && <Toast texte="WhatsApp délié." />}
    </>
  );
}
