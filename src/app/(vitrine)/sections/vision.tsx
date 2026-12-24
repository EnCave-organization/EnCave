import { Icone } from "./icones";

const ETAPES = [
  { quand: "Aujourd'hui", titre: "Les réservations", texte: "Dégustations, visites et événements : vos visiteurs réservent seuls, en français, en allemand ou en anglais, et vous voyez votre journée.", la: true },
  { quand: "Plus tard", titre: "La diffusion de vos offres", texte: "EnCave pourra publier vos offres et vos disponibilités sur votre fiche Google, valais.ch, GetYourGuide et Winalist." },
  { quand: "Après", titre: "Garder le contact", texte: "Avec leur accord, vous pourrez inviter vos anciens visiteurs à vos événements. EnCave rédigera votre newsletter à partir d'un message vocal. Vous pourrez aussi vendre des bons cadeaux en ligne." },
  { quand: "Puis", titre: "Vos ventes de vin", texte: "Vous pourrez relier votre boutique à EnCave et voir ce qu'une dégustation a rapporté. Quand la nouvelle Petite Arvine sortira, vous pourrez prévenir les visiteurs qui l'ont goûtée." },
  { quand: "Au bout du chemin", titre: "Le bureau complet", texte: "Commandes, factures avec QR-facture, stock, export vers la comptabilité. Nous choisirons les priorités avec les premières caves." },
];

export function Vision() {
  return (
    <section className="sec vision" id="vision">
      <div className="wrap">
        <h2 data-split>Des réservations au bureau complet.</h2>
        <p className="lead rv">Aujourd&apos;hui, EnCave prend vos réservations. Voici ce que nous prévoyons pour la suite.</p>
        <div className="way" id="way">
          <span className="way-line" aria-hidden="true"><i></i></span>
          <ol className="way-list">
            {ETAPES.map((e) => (
              <li key={e.titre} className="on"><span className="node" aria-hidden="true"></span><div className="shell"><div className="core">
                <span className="when">{e.quand}</span>
                <h3>{e.titre}</h3>
                <p>{e.texte}</p>
                {e.la && <span className="now"><Icone nom="check" />Déjà là</span>}
              </div></div></li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
