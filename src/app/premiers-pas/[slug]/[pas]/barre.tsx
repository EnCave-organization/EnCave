import { ChevronLeft } from "lucide-react";
import { Lien } from "@/composants/attente";
import { Icone } from "@/composants/icones";
import { PAS_DE_DEPART, type PasDeDepart } from "@/domaine/inscription/choix";
import { numeroDuPas } from "@/domaine/inscription/premiers-pas";

/** « Premiers pas : 2 sur 4 », avec la flèche pour revenir au pas d'avant (maquette, toprow). */
export function Barre({ pas, retour }: { pas: PasDeDepart; retour?: string }) {
  const n = numeroDuPas(pas);
  return (
    <div className="pas-haut">
      {retour && (
        <Lien className="pas-retour" href={retour} aria-label="Retour">
          <Icone icone={ChevronLeft} />
        </Lien>
      )}
      <div className="pas-barre">
        <span className="pas-segments" aria-hidden="true">
          {PAS_DE_DEPART.map((p, i) => (
            <i key={p} className={i < n ? "on" : undefined} />
          ))}
        </span>
        <span>
          Premiers pas : {n} sur {PAS_DE_DEPART.length}
        </span>
      </div>
    </div>
  );
}
