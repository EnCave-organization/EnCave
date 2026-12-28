const PAS = [
  { titre: "Sam vous appelle", texte: "Vous lui dites comment vous recevez vos visiteurs aujourd'hui, et combien." },
  { titre: "Il passe à votre cave", texte: "Vous créez votre première offre ensemble et vous posez la réservation sur votre site." },
  { titre: "Vos visiteurs réservent", texte: "Vous partagez votre lien. Si quelque chose coince, vous avez une personne à qui parler." },
];

/** Comment on commence : avec Sam, à la cave. */
export function Ensemble() {
  return (
    <section className="sec fully" id="demarrer">
      <div className="wrap">
        <h2 data-split>On démarre ensemble, dans votre cave.</h2>
        <ol className="pas">
          {PAS.map((p, i) => (
            <li key={p.titre} className="rv"><span className="n" aria-hidden="true">{i + 1}</span><h3>{p.titre}</h3><p>{p.texte}</p></li>
          ))}
        </ol>
        <p className="lead rv">Sam a créé EnCave à Fully, au milieu des vignes. C&apos;est lui qui vous appelle et qui vient chez vous. Aucune cave ne s&apos;en sert encore&nbsp;: vous seriez parmi les premières.</p>
      </div>
    </section>
  );
}
