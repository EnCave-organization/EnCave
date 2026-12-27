import { LOGO_COMPLET, LOGO_SIMPLE, SYMBOLE, type Dessin } from "./logo-traits";

function Traits({ traits }: Pick<Dessin, "traits">) {
  return traits.map(({ d, vin }, i) => <path key={i} className={vin ? "vin" : undefined} d={d} />);
}

/**
 * Le logo d'EnCave (D-168) : les lettres à l'encre, le C en trace de vin. Les couleurs suivent le thème.
 * La largeur vient de l'endroit qui le pose (`--logo-l`). `complet` seulement dès 160 px : plus petit, la goutte devient une poussière.
 */
export function Logo({ complet = false }: { complet?: boolean }) {
  const { cadre, traits } = complet ? LOGO_COMPLET : LOGO_SIMPLE;
  return (
    <svg className="ec-logo" viewBox={cadre} role="img" aria-label="EnCave">
      <Traits traits={traits} />
    </svg>
  );
}

/** Le C seul, là où le nom n'a pas la place. Décoratif : le nom « EnCave » s'écrit à côté. */
export function Symbole() {
  return (
    <svg className="ec-logo" viewBox={SYMBOLE.cadre} aria-hidden="true">
      <Traits traits={SYMBOLE.traits} />
    </svg>
  );
}
