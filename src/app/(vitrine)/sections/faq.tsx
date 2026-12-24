import { Icone } from "./icones";

const QUESTIONS = [
  { q: "Faut-il un site ?", r: "Non. Vous recevez un lien de réservation et un QR code, à mettre sur Instagram ou sur une affiche. Si vous avez un site, vous y ajoutez le bouton de réservation." },
  { q: "Comment démarrer ?", r: "Une fois votre compte ouvert, vous dictez une offre, vous ouvrez des créneaux et vous partagez le lien de réservation." },
  { q: "Qui met mes offres en ligne ?", r: "Pour les premières caves, je viens à la cave et nous le faisons ensemble, en une heure." },
  { q: "Mes clients, ils sont à qui ?", r: "À vous. Votre cave est séparée des autres." },
  { q: "Et les réservations prises au téléphone ?", r: "Vous les ajoutez vous-même en quelques secondes depuis votre téléphone. Elles rejoignent la même liste que celles faites en ligne." },
  { q: "Et si je n'ai pas d'e-mail professionnel ?", r: "Votre adresse personnelle suffit. Les e-mails sont encore en mode test. Pour le moment, seules les adresses de test reçoivent un code de connexion." },
  { q: "Mes visiteurs reçoivent-ils déjà les e-mails ?", r: "Non. Les e-mails sont prêts, mais seules les adresses de test les reçoivent. Confirmation et rappel de la veille seront envoyés à la mise en service de votre cave." },
  { q: "Y a-t-il une commission ?", r: "Non. Vous payez un forfait par mois. Après validation de votre cave par Stripe, vous pourrez encaisser par carte en ligne. Stripe valide TWINT cave par cave et facture des frais sur les paiements en ligne." },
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
