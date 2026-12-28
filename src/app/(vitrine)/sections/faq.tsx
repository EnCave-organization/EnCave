import { Icone } from "./icones";

const QUESTIONS = [
  { q: "Faut-il un site ?", r: "Non. Vous recevez un lien et un QR code, à mettre sur Instagram, sur une affiche ou dans un e-mail. Si vous avez un site, la réservation s'y ajoute." },
  { q: "Et ceux qui m'appellent ?", r: "Vous notez la réservation en quelques secondes depuis votre téléphone. Elle rejoint la même liste que celles faites en ligne." },
  { q: "Comment mes visiteurs paient-ils ?", r: "Chez vous, comme aujourd'hui. EnCave ne prend aucune commission. Le paiement en ligne viendra ensuite, si vous le voulez." },
  { q: "Est-ce que ça marche déjà ?", r: "Oui, la réservation, le carnet et les traductions fonctionnent. Aucune cave ne s'en sert encore : vous seriez parmi les premières. Les e-mails aux visiteurs partent dès la mise en service de votre cave." },
  { q: "Et si j'arrête, ou si EnCave s'arrête ?", r: "Vous arrêtez d'un mois à l'autre. Si EnCave devait s'arrêter, vous êtes prévenu 30 jours avant. Vos clients restent à vous, et vous pouvez télécharger vos données pour Excel." },
];

export function Faq() {
  return (
    <section className="sec faq" id="faq">
      <div className="wrap grid">
        <div>
          <h2 data-split>Vos questions.</h2>
        </div>
        <div className="qa">
          {QUESTIONS.map((x) => (
            <details key={x.q} className="rv"><summary>{x.q}<span className="pm" aria-hidden="true"><Icone nom="plus" /></span></summary><p className="a">{x.r}</p></details>
          ))}
        </div>
      </div>
    </section>
  );
}
