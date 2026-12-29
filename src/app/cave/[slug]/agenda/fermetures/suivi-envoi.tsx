"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

const ENTRE_DEUX_MS = 2000;
/** Un envoi interrompu reprend le soir : inutile de relire la page jusque-là. */
const LECTURES_MAX = 10;

/** Les e-mails partent après la réponse : tant qu'un « Envoi en cours » est affiché, la page se relit, puis dit « Prévenu le… ». */
export function SuiviEnvoi() {
  const router = useRouter();
  useEffect(() => {
    let lectures = 0;
    const t = setInterval(() => {
      // Le message du bas et son « Annuler » restent le temps prévu : relire la page les ferait partir.
      if (document.querySelector(".toast")) return;
      if (++lectures > LECTURES_MAX) return clearInterval(t);
      router.refresh();
    }, ENTRE_DEUX_MS);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
