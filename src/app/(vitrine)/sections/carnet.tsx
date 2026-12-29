import { Telephone } from "./telephone";

const ECRANS = [
  {
    src: "/vitrine/ecrans/date.webp", hauteur: 1640, decalage: 25, alt: "La page où le visiteur choisit une date et une heure.",
    titre: "Tes visiteurs réservent seuls", texte: "Sur ton site, par un lien ou un code QR. En français, en allemand ou en anglais, même le dimanche soir.",
  },
  {
    src: "/vitrine/ecrans/semaine.webp", hauteur: 2080, decalage: 29.3, alt: "L’agenda de la semaine de la cave.",
    titre: "Tes places sont comptées pour toi", texte: "Une réservation en ligne, un appel, un groupe\u00a0: tout va dans le même agenda. Google et Outlook peuvent l’afficher aussi.",
  },
  {
    src: "/vitrine/ecrans/jour.webp", hauteur: 2080, decalage: 0, alt: "La liste du jour, avec les boutons Arrivé et Absent.",
    titre: "Le samedi, tu sais qui vient", texte: "Les heures, les noms, la langue, l’allergie aux noix. Tu coches les arrivées depuis le caveau.",
  },
];
const AUSSI = [
  { titre: "Les rappels partent seuls", texte: "Confirmation tout de suite, rappel la veille. Tu coches l’arrivée, le merci part le lendemain." },
  { titre: "Les groupes ont leur prix", texte: "Une entreprise demande une sortie, tu proposes ton prix." },
  { titre: "Chaque visiteur a sa fiche", texte: "Ses visites, sa langue et ce que tu as noté sur lui." },
  { titre: "Tes données restent à toi", texte: "Tu les télécharges pour Excel quand tu veux." },
];

/** Ce que fait la v1, avec ses vrais écrans (captures du terrain d'essai, cave inventée). */
export function Carnet() {
  return (
    <section className="sec" id="carnet">
      <div className="wrap">
        <h2 data-split>Un seul carnet, de la réservation au merci.</h2>
        <p className="lead rv">Dégustations, visites, événements et groupes, sur ton téléphone ou ton ordinateur.</p>
        <ul className="ecrans">
          {ECRANS.map(({ titre, texte, ...ecran }) => (
            <li key={titre} className="rv">
              <div className="fond"><Telephone {...ecran} /></div>
              <h3>{titre}</h3>
              <p>{texte}</p>
            </li>
          ))}
        </ul>
        <ul className="aussi">
          {AUSSI.map((a) => (
            <li key={a.titre} className="rv"><h3>{a.titre}</h3><p>{a.texte}</p></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
