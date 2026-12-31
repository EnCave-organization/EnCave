"use client";
/** E6.1, en attendant de relier la boîte et WhatsApp : coller un message reçu ailleurs. L'IA le lit pendant l'envoi : c'est là que le réseau a le temps de couper. */
import { useRef, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { ARecharger } from "@/composants/a-recharger";
import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde, lireCoupure } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { CANAUX_DEMANDE, type CanalDemande } from "@/domaine/demandes/choix";
import type { CollageGarde } from "./actions";

const LIBELLES: Record<CanalDemande, string> = { email: "E-mail", whatsapp: "WhatsApp" };

export function Coller({ coller }: { coller: (fd: FormData) => Promise<CollageGarde | void> }) {
  /** La clé d'un envoi resté sans réponse. Vide : le prochain message est un nouveau message. */
  const cle = useRef<string | null>(null);
  const [dejaLa, setDejaLa] = useState<CollageGarde | null>(null);

  async function envoyer(fd: FormData): Promise<boolean> {
    const celle = cle.current ?? crypto.randomUUID();
    fd.set("cle", celle);
    cle.current = null;
    setDejaLa(null);
    try {
      const r = await coller(fd);
      if (r) setDejaLa(r);
      return !!r;
    } catch (e) {
      lireCoupure(e); // Message lu : la redirection repart d'ici, et le prochain message aura sa clé.
      cle.current = celle;
      throw e;
    }
  }

  return (
    <details className="ib-coller">
      <summary className="ec-btn ec-btn--primary">
        <Icone icone={ClipboardPaste} />
        Coller un message reçu
      </summary>
      <FormulaireGarde action={envoyer} dedans className="form ib-coller-form">
        {dejaLa && (
          <ARecharger key={dejaLa.dejaLa} titre="Ce message est déjà dans tes demandes" adresse={dejaLa.dejaLa} bouton="Ouvrir la demande">
            Ton premier envoi était arrivé, avant ce que tu viens de changer. Pour ajouter aussi cette version, envoie encore.
          </ARecharger>
        )}
        <p className="ib-coller-aide">Un client t&apos;a écrit par e-mail ou WhatsApp ? Colle son message ici : l&apos;assistant le lit, trouve l&apos;offre et prépare une réponse dans sa langue. Tu relis, puis tu envoies.</p>
        <div className="ec-seg" role="radiogroup" aria-label="Reçu par">
          {CANAUX_DEMANDE.map((c, i) => (
            <label key={c}>
              <input type="radio" name="canal" value={c} defaultChecked={i === 0} className="sr-only" />
              {LIBELLES[c]}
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
      </FormulaireGarde>
    </details>
  );
}
