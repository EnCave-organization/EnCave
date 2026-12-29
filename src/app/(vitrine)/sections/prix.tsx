import Image from "next/image";
import Link from "next/link";
import { ESSAI_JOURS, FORMULES, prixFondateur } from "@/lib/offre-commerciale";
import { lienOuvrirCave } from "../liens";

const POINTS_CAVE = ["L’agent\u00a0: réponses, dictée, questions", "La réservation en ligne en trois langues", "L’agenda, le carnet et la liste du jour", "Autant de comptes que tu veux"];

/**
 * L'offre des cinq premières caves (D-093, D-127, D-192) : on montre le prix d'après, sans compte à rebours.
 * `emailsEnTest` : tant que les e-mails ne partent pas en réel (docs/technique/bascule-reel.md), la page le dit sous le bouton.
 * `premieres` faux : les cinq places sont prises, la page passe seule à l'essai et au prix normal.
 */
export function Prix({ premieres, emailsEnTest }: { premieres: boolean; emailsEnTest: boolean }) {
  const [essentiel, cave] = FORMULES;
  const prix = (normal: number) => (premieres ? prixFondateur(normal) : normal);
  const etapes = [
    { titre: "Aujourd’hui", texte: "Tu crées ta cave et ta première dégustation. Sans carte." },
    { titre: "Avant l’ouverture", texte: "On vérifie que la cave est bien la tienne." },
    premieres
      ? { titre: "Pendant trois mois au moins", texte: "C’est gratuit. On compte depuis le jour où tu ouvres tes réservations, pas depuis l’inscription." }
      : { titre: `Pendant ${ESSAI_JOURS} jours`, texte: "C’est gratuit, avec tes vraies visites." },
    { titre: "Ensuite, tu décides", texte: `Tu continues ${premieres ? "à moitié prix" : "au prix affiché"}, ou tu pars avec tes données.` },
  ];
  return (
    <section className="sec bright" id="prix">
      <div className="wrap">
        <h2 data-split>{premieres ? "Les cinq premières caves commencent gratuitement." : "Un prix par mois, aucune commission."}</h2>
        <p className="lead rv">EnCave est tout neuf. Tu l’essaies avec tes vraies visites, et tu nous dis ce qui marche et ce qui coince.</p>
        <div className="v-offre rv">
          <div className="deroule">
            <Image src="/vitrine/degustation.webp" alt="" fill sizes="(min-width: 900px) 600px, 100vw" />
            <h3>{premieres ? "Trois mois gratuits, puis moitié prix à vie." : `${ESSAI_JOURS} jours gratuits, sans carte.`}</h3>
            <ol>
              {etapes.map((e) => <li key={e.titre}><b>{e.titre}</b>{e.texte}</li>)}
            </ol>
          </div>
          <div className="formule">
            <h3>{cave.nom}, avec l’agent</h3>
            <p className="montant"><strong>{prix(cave.prix)}</strong><span>CHF par mois<br />après {premieres ? "les trois mois" : `les ${ESSAI_JOURS} jours`}</span></p>
            <p>{premieres && `Au lieu de ${cave.prix} CHF. `}Aucune commission.</p>
            <ul>{POINTS_CAVE.map((p) => <li key={p}>{p}</li>)}</ul>
            <Link className="btn pri" href={lienOuvrirCave()}>Ouvrir ma cave gratuitement</Link>
            <p className="petit">Après {premieres ? "les trois mois" : "l’essai"}, on te demande. Sans ton oui, rien n’est facturé.</p>
            {emailsEnTest && <p className="petit en-test">EnCave est encore en test&nbsp;: le code d’inscription et les e-mails aux visiteurs n’arrivent pour l’instant qu’à nos adresses d’essai.</p>}
          </div>
        </div>
        <div className="autres rv">
          <p>
            <b>Sans l’agent&nbsp;: la formule {essentiel.nom}.</b> La réservation en ligne, l’agenda, la liste du jour, tes offres traduites et deux comptes. {prix(essentiel.prix)} CHF par mois
            {premieres ? ` au lieu de ${essentiel.prix}, avec les mêmes trois mois gratuits.` : `, avec les mêmes ${ESSAI_JOURS} jours gratuits.`}
          </p>
          {premieres && <p><b>Après ces cinq caves&nbsp;:</b> {ESSAI_JOURS} jours d’essai sans carte, puis le prix normal.</p>}
        </div>
      </div>
    </section>
  );
}
