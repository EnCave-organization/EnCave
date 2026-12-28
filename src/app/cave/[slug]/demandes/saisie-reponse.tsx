"use client";
/**
 * La réponse au visiteur : le brouillon à relire, ou celle que la cave écrit elle-même. Quand rien ne part
 * (l'IA ne traduit pas, le réseau coupe, un collègue est passé avant), le texte tapé reste dans le champ.
 */
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import { Send } from "lucide-react";
import { AttenteEnvoi } from "@/composants/attente";
import { Copier } from "@/composants/copier";
import { Icone } from "@/composants/icones";
import type { ReponseGardee } from "./actions";

type Envoyer = (avant: ReponseGardee | null, fd: FormData) => Promise<ReponseGardee | null>;

const REFUS: Record<ReponseGardee["refus"], { titre: string; texte: string; rouvrir?: boolean }> = {
  traduction: { titre: "L'IA n'a pas pu traduire", texte: "Rien n'est parti et ton texte est toujours là. Réessaie dans un instant." },
  // Sans réponse, l'envoi est peut-être arrivé. Réessayer ne double rien : la version affichée ne vaut qu'une fois.
  coupure: { titre: "Le réseau a coupé : l'envoi n'est pas confirmé", texte: "Ton texte est toujours là. Réessaie quand le réseau revient : la réponse ne partira jamais deux fois." },
  classement: { titre: "Le réseau a coupé : le classement n'est pas confirmé", texte: "Ton texte est toujours là. Réessaie quand le réseau revient." },
  panne: { titre: "Un problème est survenu de notre côté", texte: "Ton texte est toujours là. Réessaie dans un instant : la réponse ne partira jamais deux fois." },
  changee: { titre: "Cette demande a changé entre-temps", texte: "Rien n'est parti d'ici. Copie ton texte si tu veux le garder, puis rouvre la demande pour la relire.", rouvrir: true },
  deja: { titre: "Cette demande a déjà été traitée", texte: "Rien de plus n'est parti. Copie ton texte si tu veux le garder, puis rouvre la demande pour voir où elle en est.", rouvrir: true },
  maj: { titre: "EnCave vient d'être mis à jour", texte: "Rien n'est parti. Copie ton texte, puis rouvre la demande pour l'envoyer.", rouvrir: true },
};

/** Le nom du bouton « Classer sans répondre » dans le formulaire : il passe par le même garde-fou que l'envoi. */
const CLASSER = "classer";

/** L'envoi, et ce qui le fait échouer avant même d'arriver chez EnCave. */
function useReponse(envoyer: Envoyer) {
  return useActionState<ReponseGardee | null, FormData>(async (avant, fd) => {
    try {
      return await envoyer(avant, fd);
    } catch (e) {
      // Une réponse partie redirige, et la redirection arrive ici comme une erreur : elle passe d'abord.
      unstable_rethrow(e);
      const refus = unstable_isUnrecognizedActionError(e) ? "maj" : e instanceof TypeError ? (fd.has(CLASSER) ? "classement" : "coupure") : "panne";
      return { reponse: String(fd.get("reponse") ?? ""), refus };
    }
  }, null);
}

function Refus({ garde, demande }: { garde: ReponseGardee | null; demande: string }) {
  const alerte = useRef<HTMLDivElement>(null);
  // La cave a pu corriger son texte après le refus : on copie ce qui est à l'écran.
  const tape = () => alerte.current?.closest("form")?.querySelector<HTMLTextAreaElement>("textarea[name=reponse]")?.value ?? garde?.reponse ?? "";
  useEffect(() => {
    if (garde) alerte.current?.scrollIntoView?.({ block: "center" });
  }, [garde]);
  if (!garde) return null;
  const { titre, texte, rouvrir } = REFUS[garde.refus];
  return (
    <>
      <div className="banner banner--attention" role="alert" ref={alerte} style={{ marginTop: 0 }}>
        <span className="t">
          <b>{titre}</b>
          {texte}
        </span>
      </div>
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

/** Le brouillon proposé, que la cave corrige avant de l'envoyer. `children` : la traduction et les boutons. */
export function ReponseProposee({
  envoyer,
  version,
  texte,
  figee,
  demande,
  children,
}: {
  envoyer: Envoyer;
  version: string;
  texte: string;
  /** La date proposée est passée : le texte se lit, il ne part plus. */
  figee: boolean;
  demande: string;
  children: ReactNode;
}) {
  const [garde, action] = useReponse(envoyer);
  return (
    <form action={action} className="form">
      <input type="hidden" name="version" value={version} />
      <Refus garde={garde} demande={demande} />
      <textarea
        readOnly={figee}
        className="ec-input"
        name="reponse"
        rows={Math.min(14, Math.max(5, texte.split("\n").length + 1))}
        defaultValue={garde?.reponse ?? texte}
        required
        aria-label="Réponse au visiteur"
      />
      {children}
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
  classer: (fd: FormData) => Promise<void>;
  /** L'empreinte de la réponse affichée (`domaine/caves/empreinte.ts`). */
  version: string;
  texte: string;
  /** La langue du visiteur, en minuscules, ou `null` s'il parle français. */
  traduireEn: string | null;
  /** L'adresse de la demande, pour la rouvrir à jour. */
  demande: string;
}) {
  const [garde, envoyer] = useReponse(async (avant, fd) => {
    if (!fd.has(CLASSER)) return ecrire(avant, fd);
    await classer(fd);
    return null;
  });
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
