import type { CSSProperties } from "react";
import { Icone } from "./icones";

/** L'onde de la dictée : 26 barres, dessinées dans le HTML (elle existe aussi sans animation). */
const BARRES_ONDE = Array.from({ length: 26 }, (_, k) => (0.3 + 0.7 * Math.abs(Math.sin(k * 1.7))).toFixed(2));

export function Comment() {
  return (
    <section className="sec how-sec" id="comment">
      <div className="wrap how">
        <div className="aside">
          <h2 data-split>De la vigne aux réservations en trois étapes.</h2>
          <p className="lead rv">Rien n&apos;est publié sans votre accord.</p>
        </div>
        <ol className="steps">
          <li className="step"><div className="shell v-lift"><div className="core">
            <div className="v-head">
              <span className="n" aria-hidden="true">1</span>
              <div>
                <h3>Vous dictez votre offre</h3>
                <p>Dites en deux phrases ce que vous proposez. EnCave écrit la fiche pendant que vous parlez.</p>
              </div>
            </div>
            <div className="scr scr-a" role="img" aria-label="Écran de dictée : une onde de voix, puis la phrase « Dégustation de 3 vins, 25 francs, 1 heure » et la fiche créée.">
              <div className="sh"><span className="v-t">Nouvelle offre</span><span className="tag ai">Dictée</span></div>
              <div className="mic"><span className="ring"></span><span className="mb"><Icone nom="mic" /></span></div>
              <div className="v-wave">
                {BARRES_ONDE.map((h, k) => (
                  <i key={k} style={{ "--i": k, "--h": h } as CSSProperties} />
                ))}
              </div>
              <div className="card say"><small>Vous dites</small><p className="ty">«&nbsp;Dégustation de 3 vins, 25 francs, 1 heure&nbsp;»</p></div>
              <div className="card made"><small>La fiche</small><div className="ot">Dégustation de 3 vins</div><div className="tags"><span className="tag">25 CHF</span><span className="tag">1 heure</span><span className="tag ai">Brouillon</span></div></div>
            </div>
          </div></div></li>
          <li className="step"><div className="shell v-lift"><div className="core">
            <div className="v-head">
              <span className="n" aria-hidden="true">2</span>
              <div>
                <h3>L&apos;IA traduit, vous relisez</h3>
                <p>La fiche passe en allemand et en anglais sous vos yeux. Vous relisez, puis vous publiez.</p>
              </div>
            </div>
            <div className="scr scr-b" role="img" aria-label="Écran de traduction : la fiche en français, puis en allemand (Weinprobe mit 3 Weinen) et en anglais (Tasting of 3 wines), avec le bouton Relire et publier.">
              <div className="sh"><span className="v-t">Traduction</span><span className="tag ai st-tag">Traduit</span></div>
              <div className="card lang"><span className="lc on">FR</span><p>Dégustation de 3 vins, 25 francs, 1 heure</p></div>
              <div className="card lang"><span className="lc">DE</span><p className="ty">Weinprobe mit 3 Weinen, 25 Franken, 1 Stunde</p></div>
              <div className="card lang"><span className="lc">EN</span><p className="ty">Tasting of 3 wines, 25 francs, 1 hour</p></div>
              <div className="pub">Relire et publier</div>
            </div>
          </div></div></li>
          <li className="step"><div className="shell v-lift"><div className="core">
            <div className="v-head">
              <span className="n" aria-hidden="true">3</span>
              <div>
                <h3>Le visiteur réserve, vous voyez votre journée</h3>
                <p>Il réserve seul, dans sa langue, sur votre site, votre Instagram ou un QR code. Le matin, vous voyez qui vient, à quelle heure et combien ils sont. Vous cochez les arrivées.</p>
              </div>
            </div>
            <div className="scr scr-c" role="img" aria-label="Écran de l'agenda du samedi : cinq réservations, 17 personnes, et une arrivée cochée.">
              <div className="sh"><span className="v-t">Aujourd&apos;hui</span><span className="tag">samedi 12 déc.</span></div>
              <ul className="ag">
                <li><b>10:30</b><span className="nm">Mme Favre<small>2 pers.</small></span><span className="st"><span className="pill c">Confirmé</span><span className="pill a"><Icone nom="check" />Arrivé</span></span></li>
                <li><b>11:30</b><span className="nm">M. Carron<small>3 pers.</small></span><span className="pill">Confirmé</span></li>
                <li><b>14:00</b><span className="nm">Famille Zufferey<small>4 pers.</small></span><span className="pill">Confirmé</span></li>
                <li><b>15:00</b><span className="nm">Familie Keller<small>6 pers.</small></span><span className="pill">Confirmé</span></li>
                <li><b>16:30</b><span className="nm">M. Rey<small>2 pers.</small></span><span className="pill">Confirmé</span></li>
              </ul>
              <div className="v-sum">5 réservations · 17 personnes</div>
            </div>
          </div></div></li>
        </ol>
        <div className="how-phone" aria-hidden="true"><div className="stick">
          <div className="shell phone-shell" style={{ borderRadius: "calc(var(--r-phone) + var(--pad-shell))" }}><div className="phone"><div className="screen"><span className="notch"></span></div></div></div>
          <div className="prog"><i><b></b></i><i><b></b></i><i><b></b></i></div>
        </div></div>
      </div>
    </section>
  );
}
