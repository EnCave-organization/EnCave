import { Icone } from "./icones";

const QUESTIONS: { q: string; r: string; premieres?: boolean; aucuneCave?: boolean }[] = [
  { q: "Et si l’IA se trompe\u00a0?", r: "Tu relis avant que ça parte, sauf si tu actives toi-même la réponse automatique. Les places sont comptées par le logiciel, pas par l’IA. Et quand elle n’est pas sûre, elle te passe la main." },
  { q: "Mes messages arrivent tout seuls dans EnCave\u00a0?", r: "Pas encore. Aujourd’hui tu copies le message et tu le colles. Relier ton e-mail et ton WhatsApp viendra ensuite." },
  { q: "Pourquoi pas ChatGPT\u00a0?", r: "ChatGPT ne connaît ni tes places de samedi, ni tes offres, ni tes visiteurs. Ton agent travaille dans ton carnet." },
  { q: "Qui s’en sert déjà\u00a0?", r: "Aucune cave pour l’instant. C’est pour ça que les cinq premières ne paient rien au début, puis la moitié.", aucuneCave: true },
  { q: "Je n’ai personne en hiver, j’attends\u00a0?", r: "Prépare ta cave cet hiver et ouvre tes réservations au printemps. Tes trois mois gratuits commencent ce jour-là.", premieres: true },
  { q: "Que veut dire «\u00a0à vie\u00a0»\u00a0?", r: "Tant que tu ne t’arrêtes pas, ton prix reste la moitié du prix de ta formule.", premieres: true },
  { q: "Et si j’arrête\u00a0?", r: "Tu arrêtes quand tu veux. Si tu paies déjà, le mois commencé reste dû, rien de plus. Tu télécharges tes réservations et tes visiteurs pour Excel." },
];

export function Faq({ premieres, aucuneCave }: { premieres: boolean; aucuneCave: boolean }) {
  return (
    <section className="sec faq" id="questions">
      <div className="wrap">
        <h2 data-split>Tes questions.</h2>
        <div className="qa">
          {QUESTIONS.filter((x) => (premieres || !x.premieres) && (aucuneCave || !x.aucuneCave)).map((x) => (
            <details key={x.q} className="rv"><summary>{x.q}<span className="pm" aria-hidden="true"><Icone nom="plus" /></span></summary><p className="a">{x.r}</p></details>
          ))}
        </div>
      </div>
    </section>
  );
}
