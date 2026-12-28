import Image from "next/image";
import { Icone } from "./icones";
import { OFFRE_DEMO } from "./demo";

/**
 * Ce que vend EnCave, en quatre cartes, juste après le hero : la réservation sur le site de la cave,
 * puis ce que l'IA enlève du bureau. Chaque carte montre une fonction en service (E1, E3, E5, E6).
 */
export function Fonctions() {
  return (
    <section className="sec fonctions" id="fonctions">
      <div className="wrap">
        <h2 data-split>Ce qu&apos;EnCave fait pour votre cave.</h2>
        <div className="bento">
          <article className="shell large rv"><div className="core">
            <div>
              <h3>La réservation, dans votre site</h3>
              <p>Vous collez une ligne de code dans WordPress, Wix ou un autre site. Le calendrier s&apos;affiche à vos couleurs. Vous n&apos;avez pas de site&nbsp;? Un lien et un QR code suffisent.</p>
            </div>
            <div className="site" role="img" aria-label={`Le site d'une cave fictive, la Cave des Trois Murets, avec le calendrier de réservation d'EnCave dans la page : ${OFFRE_DEMO.titre}, trois jours et trois heures au choix.`}>
              <div className="site-barre" aria-hidden="true"><i></i><i></i><i></i><span>Le site de votre cave</span></div>
              <div className="site-page" aria-hidden="true">
                <div className="site-photo">
                  <Image src="/vitrine/degustation.webp" alt="" width={700} height={466} sizes="(min-width:900px) 420px, 90vw" />
                  <b>Cave des Trois Murets</b>
                </div>
                <div className="site-module">
                  <div><div className="oname">{OFFRE_DEMO.titre}</div><div className="ometa">{OFFRE_DEMO.prixParPersonne} CHF par personne</div></div>
                  <div className="days"><span className="on">sam.<b>12</b></span><span>dim.<b>13</b></span><span>sam.<b>19</b></span></div>
                  <div className="v-slots"><span className="v-slot">10 h 30</span><span className="v-slot choisi">15 h 00</span><span className="v-slot">16 h 30</span></div>
                  <div className="pcta">Réserver</div>
                </div>
              </div>
            </div>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>Vos offres en trois langues</h3>
              <p>Vous écrivez ou dictez en français. L&apos;IA traduit en allemand et en anglais, et vous relisez.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <div className="lang"><span className="lc on">FR</span><p>Dégustation de 3 vins</p></div>
              <div className="lang"><span className="lc">DE</span><p>Weinprobe mit 3 Weinen</p></div>
              <div className="lang"><span className="lc">EN</span><p>Tasting of 3 wines</p></div>
            </div>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>Vos réponses déjà préparées</h3>
              <p>Vous collez le message d&apos;un visiteur. L&apos;IA regarde vos places libres et écrit la réponse dans sa langue.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <p className="bulle" lang="de">Haben Sie am Samstag noch Platz für 6 Personen?</p>
              <p className="bulle moi" lang="de">Sehr gerne! Am Samstag um 15 Uhr ist noch Platz.</p>
            </div>
          </div></article>

          <article className="shell large rv"><div className="core">
            <div>
              <h3>Un seul carnet pour toute la cave</h3>
              <p>Les réservations du site et celles du téléphone arrivent dans la même liste, avec les places restantes déjà calculées. Le matin, vous savez qui vient.</p>
            </div>
            <ul className="ag vignette" aria-hidden="true">
              <li><b>10:30</b><span className="nm">Mme Favre<small>Réservé sur votre site</small></span><span className="pill">2 pers.</span></li>
              <li><b>14:00</b><span className="nm">Famille Zufferey<small>Noté au téléphone</small></span><span className="pill">4 pers.</span></li>
              <li><b>15:00</b><span className="nm">Familie Keller<small>Réservé sur votre site</small></span><span className="pill a"><Icone nom="check" />6 pers.</span></li>
            </ul>
          </div></article>
        </div>
      </div>
    </section>
  );
}
