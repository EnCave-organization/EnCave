"use client";
/**
 * D-114 — Le formulaire de la page de la cave. Envoyé sans recharger : si une valeur est refusée,
 * tout ce que la cave a écrit reste dans les champs, avec la phrase qui dit quoi corriger.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader } from "@/composants/loader";
import { Toast } from "@/composants/toast";
import { enregistrerPageCave } from "./actions";

export function FormulairePage({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [erreur, setErreur] = useState<string | null>(null);
  const [fait, setFait] = useState(0);
  const [enCours, demarrer] = useTransition();
  const router = useRouter();
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        setErreur(null);
        demarrer(async () => {
          const r = await enregistrerPageCave(slug, fd);
          if (r.erreur) return setErreur(r.erreur);
          setFait((n) => n + 1);
          router.refresh();
        });
      }}
    >
      {erreur && (
        <div className="banner banner--attention" role="alert">
          <span className="t">{erreur}</span>
        </div>
      )}
      {children}
      <p className="acts-ligne">
        <button type="submit" className="ec-btn ec-btn--primary" disabled={enCours}>
          {enCours && <Loader taille="sm" />}
          Enregistrer
        </button>
      </p>
      {fait > 0 && <Toast key={fait} texte="Page enregistrée." />}
    </form>
  );
}
