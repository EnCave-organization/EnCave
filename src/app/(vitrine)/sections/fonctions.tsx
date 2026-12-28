import { OFFRE_DEMO } from "../offre-demo";
import { Icone } from "./icones";

/**
 * Le reste du bureau, une fois l'agent essayé dans le hero : l'offre dictée, le carnet unique, les messages
 * (E1, E3 à E5). La réservation en ligne est un appui, pas la promesse : d'autres la proposent (Sam, 29.12.2026).
 */
export function Fonctions() {
  return (
    <section className="sec fonctions" id="fonctions">
      <div className="wrap">
        <h2 data-split>Il fait le bureau que tu fais le soir.</h2>
        <div className="bento trio">
          <article className="shell rv"><div className="core">
            <div>
              <h3>Tu racontes, il écrit l&apos;offre</h3>
              <p>Tu dictes ta dégustation comme tu la dirais au caveau. Il la rédige, puis la traduit en allemand et en anglais.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <p className="bulle moi"><Icone nom="mic" />Cinq cépages autochtones, une heure, {OFFRE_DEMO.prixParPersonne} francs.</p>
              <div className="fiche"><p><b>{OFFRE_DEMO.titre}</b>{OFFRE_DEMO.vins} vins, 1 h, {OFFRE_DEMO.prixParPersonne} CHF par personne</p></div>
            </div>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>Tout arrive dans un seul carnet</h3>
              <p>Tes clients réservent en ligne, ou ils t&apos;appellent et tu le dis à l&apos;agent. Les places se comptent toutes seules.</p>
            </div>
            <ul className="ag vignette" aria-hidden="true">
              <li><b>10 h 30</b><span className="nm">Famille Keller<small>En ligne</small></span><span className="pill">2 pers.</span></li>
              <li><b>14 h</b><span className="nm">Famille Zufferey<small>En ligne</small></span><span className="pill">4 pers.</span></li>
              <li><b>15 h</b><span className="nm">Groupe Müller<small>Dicté à la vigne</small></span><span className="pill">6 pers.</span></li>
            </ul>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>Tes visiteurs sont prévenus</h3>
              <p>Qui réserve en ligne reçoit sa confirmation et son rappel, en trois langues. Coche l&apos;arrivée, le merci suit.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <div className="fiche"><p><b>Votre visite, demain à 14 h</b>Cave des Trois Murets, 4 personnes</p></div>
              <div className="fiche"><p><b>Merci de votre visite</b>Le lendemain</p></div>
            </div>
          </div></article>
        </div>
      </div>
    </section>
  );
}
