"use client";
/**
 * La réponse que la cave écrit elle-même. Si l'IA ne traduit pas, le texte français reste dans le champ :
 * la cave n'a qu'à réessayer.
 */
import { useActionState, useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import type { ReponseNonTraduite } from "./actions";

type Props = {
  ecrire: (avant: ReponseNonTraduite | null, fd: FormData) => Promise<ReponseNonTraduite | null>;
  classer: () => Promise<void>;
  /** L'empreinte de la réponse affichée (`domaine/caves/empreinte.ts`). */
  version: string;
  texte: string;
  /** La langue du visiteur, en minuscules, ou `null` s'il parle français. */
  traduireEn: string | null;
};

export function SaisieReponse({ ecrire, classer, version, texte, traduireEn }: Props) {
  const [echec, envoyer] = useActionState(ecrire, null);
  const alerte = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (echec) alerte.current?.scrollIntoView?.({ block: "center" });
  }, [echec]);
  return (
    <form action={envoyer} className="form">
      <input type="hidden" name="version" value={version} />
      {echec && (
        <div className="banner banner--attention" role="alert" ref={alerte} style={{ marginTop: 0 }}>
          <span className="t">
            <b>L&apos;IA n&apos;a pas pu traduire</b>
            Rien n&apos;est parti et ton texte est toujours là. Réessaie dans un instant.
          </span>
        </div>
      )}
      <textarea
        className="ec-input"
        name="reponse"
        rows={5}
        required
        aria-label="Ta réponse"
        // React remet le champ à cette valeur après l'envoi : le texte refusé doit donc y revenir.
        defaultValue={echec?.nonTraduite ?? texte}
        placeholder={traduireEn ? `Écris en français : l'assistant traduit en ${traduireEn} et te montre le résultat avant l'envoi.` : "Écris ta réponse."}
      />
      <div className="sh-foot" style={{ marginTop: 0 }}>
        <button type="submit" formAction={classer} formNoValidate className="ec-btn">
          Classer sans répondre
        </button>
        <button type="submit" className="ec-btn ec-btn--primary">
          <Icone icone={Send} />
          {traduireEn ? "Traduire et relire" : "Envoyer la réponse"}
        </button>
        <AttenteEnvoi texte={traduireEn ? "L'assistant traduit ta réponse…" : undefined} />
      </div>
    </form>
  );
}
