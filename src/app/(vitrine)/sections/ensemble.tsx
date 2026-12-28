const PAS = [
  { titre: "Ouvre ta cave", texte: "Ton e-mail, un code, et tu retrouves ta cave dans la liste. Pas de mot de passe." },
  { titre: "Publie une dégustation", texte: "Un modèle est prêt. Tu changes ce que tu veux, tu choisis tes horaires. Ton lien s'ouvre dès que ta cave est vérifiée." },
  { titre: "Parle à ton agent", texte: "Demande-lui qui vient samedi, ou dicte-lui une réservation. Il prépare, tu valides." },
];

/** Comment on commence : seul, en trois pas, (Sam, 29.12.2026). */
export function Ensemble() {
  return (
    <section className="sec fully" id="demarrer">
      <div className="wrap">
        <h2 data-split>Tu commences seul, sans rien installer.</h2>
        <ol className="pas">
          {PAS.map((p, i) => (
            <li key={p.titre} className="rv"><span className="n" aria-hidden="true">{i + 1}</span><h3>{p.titre}</h3><p>{p.texte}</p></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
