/**
 * Affiché tout de suite pendant qu'une page des offres se charge : la cave voit
 * qu'elle a bien touché, au lieu d'un écran figé. Le loader définitif viendra de l'UX.
 */
export default function ChargementOffres() {
  return (
    <div className="chargement" role="status" aria-label="Chargement">
      <div className="squelette squelette--titre" />
      <div className="squelette squelette--ligne" />
      <div className="squelette squelette--carte" />
      <div className="squelette squelette--carte" />
      <div className="squelette squelette--carte" />
    </div>
  );
}
