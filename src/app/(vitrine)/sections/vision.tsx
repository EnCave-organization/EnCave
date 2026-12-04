import { Icone } from "./icones";

const ETAPES = [
  { quand: "Aujourd'hui", titre: "Les réservations", texte: "Dégustations, visites et événements : vos visiteurs réservent seuls, en français, en allemand ou en anglais, et vous voyez votre journée.", la: true },
  { quand: "Ensuite", titre: "Visible partout", texte: "Votre fiche Google, valais.ch, les portails du tourisme et GetYourGuide reçoivent vos offres et vos disponibilités depuis EnCave. Vous ne saisissez rien deux fois." },
  { quand: "Après", titre: "Vos visiteurs reviennent", texte: "Chaque réservation laisse un contact, avec sa langue et son accord. EnCave écrit la newsletter à partir d'un vocal et invite les anciens visiteurs à vos événements. Les bons cadeaux se vendent en ligne." },
  { quand: "Puis", titre: "Vos ventes de vin", texte: "EnCave se relie à votre boutique en ligne. Il relance un visiteur selon ce qu'il a goûté, par exemple quand la nouvelle Petite Arvine sort, et vous voyez ce qu'une dégustation a rapporté." },
  { quand: "Au bout du chemin", titre: "Le bureau complet", texte: "Commandes, factures avec QR-facture, stock, export vers la comptabilité. Le contenu se décide avec les caves qui l'utilisent." },
];

export function Vision() {
  return (
    <section className="sec vision" id="vision">
      <div className="wrap">
        <h2 data-split>Des réservations au bureau complet.</h2>
        <p className="lead rv">Aujourd&apos;hui, EnCave prend vos réservations. Chaque étape suivante arrive quand la précédente tourne dans de vraies caves.</p>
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
