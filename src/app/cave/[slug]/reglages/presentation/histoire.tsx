"use client";
/**
 * D-114 — L'histoire de la cave, en français et dans ses autres langues. L'IA propose l'allemand et l'anglais
 * à partir du français ; la proposition arrive dans le champ, la cave la relit, rien n'est publié avant « Enregistrer ».
 */
import { useState, useTransition } from "react";
import { Languages } from "lucide-react";
import { Icone } from "@/composants/icones";
import { Loader } from "@/composants/loader";
import type { Langue } from "@/domaine/offres/choix";
import { REGLES_PAGE_CAVE } from "@/domaine/page-cave/regles";
import { proposerHistoireCave } from "./actions";

const NOMS: Record<Langue, string> = { fr: "Français", de: "Allemand", en: "Anglais" };

export function Histoire({ slug, langues, depart }: { slug: string; langues: Langue[]; depart: Partial<Record<Langue, string>> }) {
  const [textes, setTextes] = useState<Partial<Record<Langue, string>>>(depart);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const autres = langues.filter((l) => l !== "fr");
  function proposer() {
    setErreur(null);
    demarrer(async () => {
      for (const l of autres) {
        const r = await proposerHistoireCave(slug, textes.fr ?? "", l);
        if (r.erreur) return setErreur(r.erreur);
        setTextes((t) => ({ ...t, [l]: r.texte }));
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
            value={textes[l] ?? ""}
            onChange={(e) => setTextes((t) => ({ ...t, [l]: e.target.value }))}
            lang={l}
          />
          {l === "fr" && <span className="ec-help">Qui vous êtes, depuis quand, ce qui rend vos vins à part. C&apos;est ce que lisent les visiteurs, Google et les assistants IA.</span>}
        </label>
      ))}
      {autres.length > 0 && (
        <div className="ec-field">
          <button type="button" className="ec-btn" onClick={proposer} disabled={enCours || !textes.fr?.trim()}>
            {enCours ? <Loader taille="sm" /> : <Icone icone={Languages} />}
            {enCours ? "L'IA écrit…" : `Proposer ${autres.map((l) => `l'${NOMS[l].toLowerCase()}`).join(" et ")}`}
          </button>
          <span className="ec-help">L&apos;IA traduit depuis le français. Relis, puis enregistre.</span>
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
