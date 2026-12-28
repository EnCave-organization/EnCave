import { Icone } from "./icones";

const QUESTIONS = [
  { q: "Et s'il se trompe ?", r: "Par défaut, il n'inscrit rien et n'envoie aucune réponse sans toi. Tu relis, puis tu touches le bouton." },
  { q: "Comment il reçoit les messages de mes clients ?", r: "Aujourd'hui, tu copies le message dans EnCave. Le WhatsApp et l'e-mail de la cave reliés directement viendront ensuite." },
  { q: "Mon carnet papier marche très bien, non ?", r: "Il ne prend pas de réservation le dimanche soir, ne rappelle personne la veille et ne répond pas en allemand. À 25 CHF la dégustation, huit personnes de plus par mois couvrent l'abonnement, avant le coût du vin." },
  { q: "Pourquoi pas ChatGPT ?", r: "ChatGPT ne connaît ni tes places de samedi, ni tes offres, ni tes visiteurs. Ton agent travaille dans ton carnet." },
  { q: "Qui s'en sert déjà ?", r: "Aucune cave pour l'instant. Les premières ont la moitié du prix à vie, et ce qu'elles nous disent décide de la suite." },
  { q: "Et si j'arrête ?", r: "Tu arrêtes d'un mois à l'autre. Tes clients restent à toi et tu télécharges tes données pour Excel. Si EnCave devait s'arrêter, tu serais prévenu 30 jours avant." },
];

export function Faq() {
  return (
    <section className="sec faq" id="faq">
      <div className="wrap grid">
        <div>
          <h2 data-split>Tes questions.</h2>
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
