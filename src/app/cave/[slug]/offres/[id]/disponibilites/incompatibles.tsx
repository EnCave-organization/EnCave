import { AttenteEnvoi } from "@/composants/attente";
import { FormulaireGarde } from "@/composants/coupure";

/** E2.4 — Les offres qui ne peuvent pas avoir lieu en même temps que celle-ci. */
export function FormulaireIncompatibles({ action, retour, autres, cochees }: {
  action: (fd: FormData) => void | Promise<void>;
  retour: string;
  autres: { id: string; titre: string }[];
  cochees: string[];
}) {
  // `affichees` dit au serveur ce que montraient les cases : seul ce que la cave change s'enregistre.
  // La clé remonte les cases quand la liste change, sinon elles garderaient l'ancienne.
  const affichees = [...cochees].sort().join(",");
  return (
    <FormulaireGarde action={action} className="form">
      <input type="hidden" name="retour" value={retour} />
      <input type="hidden" name="affichees" value={affichees} />
      <div key={affichees} className="jours">
        {autres.map((o) => (
          <label key={o.id} className="ec-chip">
            <input type="checkbox" name="incompatibles" value={o.id} defaultChecked={cochees.includes(o.id)} />
            {o.titre}
          </label>
        ))}
      </div>
      <p className="quiet">
        Un seul carnotzet, une seule personne pour accueillir : quand l&apos;une est réservée, l&apos;autre n&apos;est plus
        proposée à la même heure.
      </p>
      <p>
        <button type="submit" className="ec-btn">
          Enregistrer
        </button>
      </p>
      <AttenteEnvoi />
    </FormulaireGarde>
  );
}
