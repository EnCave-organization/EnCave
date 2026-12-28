import { Symbole } from "@/composants/logo";
import { Icone } from "./icones";

export function Assistant() {
  return (
    <section className="sec night" id="assistant">
      <div className="wrap grid">
        <div>
          <h2 data-split>Un message en allemand&nbsp;? Collez-le, la réponse est prête à relire.</h2>
          <p className="lead rv">Vous collez le message reçu. EnCave regarde vos créneaux libres et prépare la réponse dans la langue du visiteur, avec le lien pour réserver. Vous relisez, puis vous envoyez. L&apos;assistant fait partie de la formule Cave.</p>
          <p className="motto rv">La liaison directe avec votre e-mail et votre WhatsApp n&apos;est pas encore ouverte.</p>
        </div>
        <div className="mails" id="mails">
          <div className="nshell"><div className="ncore">
            <div className="mh"><span className="av" aria-hidden="true">FK</span><div><div className="v-who">Familie Keller</div><div className="sb">Anfrage Weindegustation</div></div><span className="tag">Message collé</span></div>
            <p className="mtxt"><span className="ty" id="mail-de" lang="de">Guten Tag, wir sind 6 Personen und möchten am Samstag bei Ihnen eine Weindegustation machen. Haben Sie noch Platz?</span><em id="mail-fr" lang="fr">En français : « Bonjour, nous sommes 6 personnes et aimerions faire une dégustation chez vous samedi. Avez-vous encore de la place ? »</em></p>
          </div></div>
          <span className="prep" id="prep">EnCave a préparé la réponse</span>
          <div className="reply-wrap" id="reply"><div className="nshell"><div className="ncore reply">
            <div className="mh"><span className="av" aria-hidden="true"><Symbole /></span><div><div className="v-who">Réponse prête</div><div className="sb">En allemand, avec vos créneaux</div></div><span className="tag ai">Proposé par l&apos;IA</span></div>
            <p className="mtxt"><span className="ty" id="reply-de" lang="de">Guten Tag Frau Keller, sehr gerne! Am Samstag haben wir noch Platz für 6 Personen. Sie können direkt hier buchen:</span></p>
            <div className="v-chips"><span className="chip">Sa 10:30</span><span className="chip">Sa 14:00</span><span className="chip link">Lien pour réserver</span></div>
            <div className="send"><span className="btn sm go" id="send"><span>Envoyer</span><span className="bub"><Icone nom="arrow" /></span></span><span className="btn sm ghost"><span>Modifier</span><span className="bub"><Icone nom="plus" /></span></span><span className="who2">Rien ne part sans vous.</span></div>
          </div></div></div>
        </div>
      </div>
    </section>
  );
}
