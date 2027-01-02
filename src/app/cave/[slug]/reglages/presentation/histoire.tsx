"use client";
/**
 * D-116 — L'histoire de la cave, en français et dans ses autres langues. L'IA propose l'allemand et l'anglais
 * à partir du français ; la proposition arrive dans le champ, la cave la relit, rien n'est publié avant « Enregistrer ».
 */
import { useRef, useState, useTransition } from "react";
import { Languages } from "lucide-react";
import { BandeauCoupure, lireCoupure, type Coupure } from "@/composants/coupure";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import type { Langue } from "@/domaine/offres/choix";
import { REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";
import { proposerHistoireCave } from "./actions";

const NOMS: Record<Langue, string> = { fr: "Français", de: "Allemand", en: "Anglais" };

export function Histoire({ slug, langues, depart }: { slug: string; langues: Langue[]; depart: Partial<Record<Langue, string>> }) {
  // Champs libres (non contrôlés) : ce que la cave tape avant que la page soit prête n'est jamais écrasé.
  const champs = useRef<Partial<Record<Langue, HTMLTextAreaElement | null>>>({});
  const [frVide, setFrVide] = useState(!depart.fr?.trim());
  const [erreur, setErreur] = useState<string | null>(null);
  const [coupure, setCoupure] = useState<Coupure | null>(null);
  const [enCours, demarrer] = useTransition();
  const autres = langues.filter((l) => l !== "fr");
  function proposer() {
    setErreur(null);
    setCoupure(null);
    demarrer(async () => {
      for (const l of autres) {
        let r: Awaited<ReturnType<typeof proposerHistoireCave>>;
        try {
          r = await proposerHistoireCave(slug, champs.current.fr?.value ?? "", l);
        } catch (e) {
          return setCoupure(lireCoupure(e));
        }
        if (r.erreur) return setErreur(r.erreur);
        const champ = champs.current[l];
        if (champ) {
          champ.value = r.texte ?? "";
          // Le formulaire apprend qu'il reste quelque chose à enregistrer.
          champ.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
    });
  }
  return (
    <>
      {(["fr", ...autres] as Langue[]).map((l) => (
        <label key={l} className="ec-field">
          <span className="ec-label">{l === "fr" ? "En français" : `Histoire en ${NOMS[l].toLowerCase()}`}</span>
          <textarea
            className="ec-input"
            name={`histoire_${l}`}
            rows={l === "fr" ? 6 : 4}
            maxLength={REGLES_PAGE_CAVE.histoireMax}
            ref={(el) => {
              champs.current[l] = el;
            }}
            defaultValue={depart[l] ?? ""}
            onInput={l === "fr" ? (e) => setFrVide(!e.currentTarget.value.trim()) : undefined}
            lang={l}
          />
          {l === "fr" && <span className="ec-help">Qui vous êtes, depuis quand, ce qui rend vos vins à part. C&apos;est ce que lisent les visiteurs, Google et les assistants IA.</span>}
        </label>
      ))}
      {autres.length > 0 && (
        <div className="ec-field">
          <button type="button" className="ec-btn" onClick={proposer} disabled={enCours || frVide}>
            {enCours ? <Loader taille="sm" /> : <Icone icone={Languages} />}
            {enCours ? "L'IA écrit…" : `Proposer ${autres.map((l) => `l'${NOMS[l].toLowerCase()}`).join(" et ")}`}
          </button>
          <span className="ec-help">L&apos;IA traduit depuis le français. Relis, puis enregistre.</span>
          {coupure && <BandeauCoupure coupure={coupure} />}
          {erreur && (
            <span className="ec-help" role="alert">
              {erreur}
            </span>
          )}
        </div>
      )}
    </>
  );
}
