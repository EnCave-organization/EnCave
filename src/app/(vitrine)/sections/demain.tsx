import { OFFRE_DEMO } from "../offre-demo";

/** Ce qui prépare la cave à l'IA de demain, avec ce qui existe déjà : sa page lisible par les assistants (D-112). Aucune promesse d'y être cité. */
export function Demain() {
  return (
    <section className="sec demain" id="demain">
      <div className="wrap">
        <div>
          <h2 data-split>Demain, ton client demandera à une IA où déguster.</h2>
          <p className="lead rv">Des clients posent déjà leurs questions à ChatGPT plutôt qu&apos;à Google. Ta page EnCave est déjà écrite pour ces assistants : ils peuvent y lire tes dégustations, tes prix et ton prochain jour libre.</p>
          <p className="lead rv">Suivre l&apos;IA pour les années qui viennent, c&apos;est notre métier. Le tien reste le vin.</p>
        </div>
        <div className="recu rv" aria-hidden="true">
          <p className="titre">Ce qu&apos;un assistant peut lire sur ta page</p>
          <dl>
            <div><dt>Cave</dt><dd>Cave des Trois Murets, Fully</dd></div>
            <div><dt>Dégustation</dt><dd>{OFFRE_DEMO.titre}</dd></div>
            <div><dt>Prix</dt><dd>{OFFRE_DEMO.prixParPersonne} CHF par personne</dd></div>
            <div><dt>Prochain jour libre</dt><dd>Samedi</dd></div>
          </dl>
        </div>
      </div>
    </section>
  );
}
