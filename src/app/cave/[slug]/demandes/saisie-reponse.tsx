"use client";
/**
 * La réponse au visiteur : le brouillon à relire, ou celle que la cave écrit elle-même. Quand rien ne part
 * (l'IA ne traduit pas, le réseau coupe, un collègue est passé avant), le texte tapé reste dans le champ.
 */
import { useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { Languages, Send } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { SeReconnecter, sessionFinie } from "@/composants/coupure";
import { Copier } from "@/composants/copier";
import { Icone } from "@/composants/icones";
import type { ReponseGardee } from "./actions";

type Envoyer = (avant: ReponseGardee | null, fd: FormData) => Promise<ReponseGardee | null>;

const REFUS: Record<ReponseGardee["refus"], { titre: string; texte: string; rouvrir?: boolean; connexion?: boolean }> = {
  traduction: { titre: "L'IA n'a pas pu traduire", texte: "Rien n'est parti et ton texte est toujours là. Réessaie dans un instant." },
  // Sans réponse, l'envoi est peut-être arrivé. Réessayer ne double rien : la version affichée ne vaut qu'une fois.
  coupure: { titre: "Le réseau a coupé : l'envoi n'est pas confirmé", texte: "Ton texte est toujours là. Réessaie quand le réseau revient : la réponse ne partira jamais deux fois." },
  classement: { titre: "Le réseau a coupé : le classement n'est pas confirmé", texte: "Ton texte est toujours là. Réessaie quand le réseau revient." },
  panne: { titre: "Un problème est survenu de notre côté", texte: "Ton texte est toujours là. Réessaie dans un instant : la réponse ne partira jamais deux fois." },
  session: { titre: "Ta connexion a expiré : cet envoi n'est pas passé", texte: "Ton texte est toujours là. Reconnecte-toi dans l'onglet qui s'ouvre, puis reviens ici et envoie encore.", connexion: true },
  changee: { titre: "Cette demande a changé entre-temps", texte: "Rien n'est parti d'ici. Copie ton texte si tu veux le garder, puis rouvre la demande pour la relire.", rouvrir: true },
  deja: { titre: "Cette demande a déjà été traitée", texte: "Rien de plus n'est parti. Copie ton texte si tu veux le garder, puis rouvre la demande pour voir où elle en est.", rouvrir: true },
  maj: { titre: "EnCave vient d'être mis à jour", texte: "Rien n'est parti. Copie ton texte, puis rouvre la demande pour l'envoyer.", rouvrir: true },
};

/** Le nom du bouton « Classer sans répondre » dans le formulaire : il passe par le même garde-fou que l'envoi. */
const CLASSER = "classer";
/** Le texte français a changé : il est retraduit et montré, au lieu de partir. */
const CORRIGER = "corriger";

const lignes = (texte: string) => Math.min(14, Math.max(5, texte.split("\n").length + 1));

/** L'envoi, et ce qui le fait échouer avant même d'arriver chez EnCave. */
function useReponse(envoyer: Envoyer) {
  return useActionState<ReponseGardee | null, FormData>(async (avant, fd) => {
    try {
      return await envoyer(avant, fd);
    } catch (e) {
      // Une réponse partie redirige, et la redirection arrive ici comme une erreur : elle passe d'abord.
      unstable_rethrow(e);
      const refus = unstable_isUnrecognizedActionError(e) ? "maj" : sessionFinie(e) ? "session" : e instanceof TypeError ? (fd.has(CLASSER) ? "classement" : "coupure") : "panne";
      return { reponse: String(fd.get("reponse") ?? ""), refus };
    }
  }, null);
}

function Refus({ garde, demande }: { garde: ReponseGardee | null; demande: string }) {
  const alerte = useRef<HTMLDivElement>(null);
  // La cave a pu corriger son texte après le refus : on copie ce qui est à l'écran.
  const tape = () => {
    const form = alerte.current?.closest("form");
    const champ = form?.querySelector<HTMLTextAreaElement>("textarea[data-a-copier]") ?? form?.querySelector<HTMLTextAreaElement>("textarea[name=reponse]");
    return champ?.value ?? garde?.reponse ?? "";
  };
  useEffect(() => {
    if (garde) alerte.current?.scrollIntoView?.({ block: "center" });
  }, [garde]);
  if (!garde) return null;
  const { titre, texte, rouvrir, connexion } = REFUS[garde.refus];
  return (
    <>
      <div className="banner banner--attention" role="alert" ref={alerte} style={{ marginTop: 0 }}>
        <span className="t">
          <b>{titre}</b>
          {texte}
        </span>
      </div>
      {connexion && (
        <div className="acts-ligne">
          <SeReconnecter />
        </div>
      )}
      {rouvrir && (
        <div className="acts-ligne">
          <Copier texte={tape} libelle="Copier mon texte" explicite />
          {/* Un chargement complet : l'écran dépassé ne doit rien laisser derrière lui. */}
          <a className="ec-btn" href={demande}>
            Rouvrir la demande
          </a>
        </div>
      )}
    </>
  );
}

/**
 * Le brouillon proposé, que la cave corrige avant de l'envoyer. Pour un visiteur qui ne lit pas le français, elle corrige
 * le texte français et l'assistant refait la traduction ; elle peut aussi toucher à la traduction elle-même.
 * `children` : les autres gestes possibles, à côté de l'envoi.
 */
export function ReponseProposee({
  envoyer,
  version,
  texte,
  figee,
  demande,
  traduction,
  children,
}: {
  envoyer: Envoyer;
  version: string;
  texte: string;
  /** La date proposée est passée : le texte se lit, il ne part plus. */
  figee: boolean;
  demande: string;
  traduction?: { langue: string; francais: string; corriger: Envoyer } | null;
  children: ReactNode;
}) {
  const [francais, setFrancais] = useState(traduction?.francais ?? "");
  const aRetraduire = !!traduction && francais.trim() !== traduction.francais;
  const [garde, action] = useReponse((avant, fd) => (traduction && fd.has(CORRIGER) ? traduction.corriger(avant, fd) : envoyer(avant, fd)));
  return (
    <form action={action} className="form">
      <input type="hidden" name="version" value={version} />
      {aRetraduire && <input type="hidden" name={CORRIGER} value="oui" />}
      <Refus garde={garde} demande={demande} />
      {traduction && !figee && !!traduction.francais && (
        <label className="ec-field">
          <span className="ec-label">En français</span>
          <textarea
            className="ec-input"
            name="francais"
            rows={lignes(traduction.francais)}
            value={francais}
            onChange={(e) => setFrancais(e.target.value)}
            required
            data-a-copier={aRetraduire ? "" : undefined}
          />
        </label>
      )}
      {traduction && (figee || !traduction.francais) && (
        <div className="ib-fr">
          <b>En français</b>
          <p>{traduction.francais || "Traduction non disponible"}</p>
        </div>
      )}
      <label className="ec-field">
        {traduction && <span className="ec-label">Ce que lit le visiteur, en {traduction.langue}</span>}
        <textarea
          readOnly={figee || aRetraduire}
          className="ec-input"
          name="reponse"
          rows={lignes(texte)}
          defaultValue={garde?.reponse ?? texte}
          required
          aria-label="Réponse au visiteur"
        />
      </label>
      {!figee && (
        <p className="quiet" role="status">
          {aRetraduire
            ? `Ton texte français a changé : l'assistant refait la version en ${traduction.langue} et te la montre. Rien ne part avant.`
            : traduction?.francais
              ? "Corrige le texte français, l'assistant refait la traduction. Les places sont revérifiées à l'envoi."
              : "Tu peux corriger le texte. Les places sont revérifiées à l'envoi."}
        </p>
      )}
      <div className="sh-foot" style={{ marginTop: 0 }}>
        {children}
        {!figee && (
          <button type="submit" className="ec-btn ec-btn--primary">
            <Icone icone={aRetraduire ? Languages : Send} />
            {aRetraduire ? "Traduire et relire" : "Envoyer la réponse"}
          </button>
        )}
        <AttenteEnvoi texte={aRetraduire ? "L'assistant traduit ta réponse…" : undefined} />
      </div>
    </form>
  );
}

export function SaisieReponse({
  ecrire,
  classer,
  version,
  texte,
  traduireEn,
  demande,
}: {
  ecrire: Envoyer;
  classer: (fd: FormData) => Promise<ReponseGardee | null>;
  /** L'empreinte de la réponse affichée (`domaine/caves/empreinte.ts`). */
  version: string;
  texte: string;
  /** La langue du visiteur, en minuscules, ou `null` s'il parle français. */
  traduireEn: string | null;
  /** L'adresse de la demande, pour la rouvrir à jour. */
  demande: string;
}) {
  const [garde, envoyer] = useReponse((avant, fd) => (fd.has(CLASSER) ? classer(fd) : ecrire(avant, fd)));
  return (
    <form action={envoyer} className="form">
      <input type="hidden" name="version" value={version} />
      <Refus garde={garde} demande={demande} />
      <textarea
        className="ec-input"
        name="reponse"
        rows={5}
        required
        aria-label="Ta réponse"
        // React remet le champ à cette valeur après l'envoi : le texte refusé doit donc y revenir.
        defaultValue={garde?.reponse ?? texte}
        placeholder={traduireEn ? `Écris en français : l'assistant traduit en ${traduireEn} et te montre le résultat avant l'envoi.` : "Écris ta réponse."}
      />
      <div className="sh-foot" style={{ marginTop: 0 }}>
        <button type="submit" name={CLASSER} value="oui" formNoValidate className="ec-btn">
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
