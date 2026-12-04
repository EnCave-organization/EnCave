import { Icone } from "./icones";

const QUESTIONS = [
  { q: "Faut-il un site ?", r: "Non. Vous recevez un lien de réservation et un QR code, à mettre sur Instagram, sur WhatsApp ou sur une affiche. Si vous avez un site, vous y ajoutez le bouton de réservation." },
  { q: "Combien de temps pour démarrer ?", r: "Vous pouvez recevoir votre première réservation le jour même. Vous dictez une offre, vous ouvrez des créneaux et vous partagez le lien." },
  { q: "Et les réservations prises au téléphone ?", r: "Vous les ajoutez vous-même en quelques secondes depuis votre téléphone. Elles rejoignent la même liste que celles faites en ligne." },
  { q: "Et si je n'ai pas d'e-mail professionnel ?", r: "Une adresse normale suffit. Vos visiteurs reçoivent les messages au nom de votre cave et ne voient jamais votre boîte personnelle." },
  { q: "Y a-t-il une commission ?", r: "Non. Vous payez un forfait par mois. L'argent des réservations va directement sur votre compte, EnCave n'en garde rien. Seuls les frais du paiement en ligne (Stripe) s'appliquent." },
  { q: "Puis-je arrêter ?", r: "Oui, d'un mois à l'autre. Il n'y a pas d'engagement." },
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
