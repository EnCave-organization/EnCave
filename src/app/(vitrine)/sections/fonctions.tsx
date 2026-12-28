import Image from "next/image";
import { Icone } from "./icones";
import { OFFRE_DEMO } from "./demo";

/**
 * La journée de la cave sans aller-retour au téléphone, dans l'ordre où elle se passe : le visiteur réserve,
 * le carnet est à jour, un message arrive, la veille le rappel part (E1, E3 à E6).
 */
export function Fonctions() {
  return (
    <section className="sec fonctions" id="fonctions">
      <div className="wrap">
        <h2 data-split>Vos visiteurs réservent sans attendre votre appel.</h2>
        <div className="bento">
          <article className="shell large rv"><div className="core">
            <div>
              <h3>Le visiteur choisit son heure tout seul</h3>
              <p>Sur WordPress, vos places libres s&apos;affichent dans votre page. Sur Wix, un bouton Réserver y mène. Pas de site&nbsp;? Un lien et un QR code suffisent. Vos offres se lisent aussi en allemand et en anglais.</p>
            </div>
            <div className="site" role="img" aria-label={`Le site d'une cave fictive, la Cave des Trois Murets, avec le calendrier de réservation d'EnCave dans la page : ${OFFRE_DEMO.titre}, trois jours et trois heures au choix.`}>
              <div className="site-barre" aria-hidden="true"><i></i><i></i><i></i><span>Le site de votre cave</span></div>
              <div className="site-page" aria-hidden="true">
                <div className="site-photo">
                  <Image src="/vitrine/degustation.webp" alt="" width={700} height={466} sizes="(min-width:900px) 420px, 90vw" />
                  <b>Cave des Trois Murets</b>
                </div>
                <div className="site-module">
                  <div className="langsw"><span className="on">FR</span><span>DE</span><span>EN</span></div>
                  <div><div className="oname">{OFFRE_DEMO.titre}</div><div className="ometa">{OFFRE_DEMO.prixParPersonne} CHF par personne</div></div>
                  <div className="days"><span className="on">sam.<b>12</b></span><span>dim.<b>13</b></span><span>sam.<b>19</b></span></div>
                  <div className="v-slots"><span className="v-slot">10 h 30</span><span className="v-slot choisi">15 h 00</span><span className="v-slot">16 h 30</span></div>
                  <div className="pcta">Réserver</div>
                </div>
              </div>
            </div>
          </div></article>

          <article className="shell large rv"><div className="core">
            <div>
              <h3>Le téléphone et le site, dans le même carnet</h3>
              <p>Quelqu&apos;un vous appelle quand même&nbsp;? Vous le notez en quelques secondes, et ses places ne sont plus proposées en ligne. Le matin, votre liste du jour est prête.</p>
            </div>
            <ul className="ag vignette" aria-hidden="true">
              <li><b>10:30</b><span className="nm">Familie Keller<small>Par votre site</small></span><span className="pill">2 pers.</span></li>
              <li><b>14:00</b><span className="nm">Famille Zufferey<small>Au téléphone</small></span><span className="pill">4 pers.</span></li>
              <li><b>15:00</b><span className="nm">Julie Favre<small>Par votre site</small></span><span className="pill a"><Icone nom="check" />6 pers.</span></li>
            </ul>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>On vous écrit&nbsp;? La réponse est prête</h3>
              <p>Vous collez le message. L&apos;IA regarde vos places libres et rédige la réponse dans la langue du visiteur. Vous relisez et vous l&apos;envoyez. Avec la formule Cave.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <p className="bulle" lang="de">Haben Sie am Samstag noch Platz für 6 Personen?</p>
              <p className="bulle moi" lang="de">Sehr gerne! Am Samstag um 16.30 Uhr ist noch Platz.</p>
            </div>
          </div></article>

          <article className="shell rv"><div className="core">
            <div>
              <h3>La veille, le visiteur reçoit un rappel</h3>
              <p>Il a l&apos;heure et l&apos;adresse sous la main. S&apos;il doit annuler, il le fait en ligne dans le délai que vous fixez&nbsp;: ses places se libèrent et vous êtes prévenu.</p>
            </div>
            <div className="vignette" aria-hidden="true">
              <div className="rappel-mail"><b>Votre visite, demain à 15 h</b><p>Cave des Trois Murets, Fully</p><p>Dégustation des cépages autochtones, 6 personnes</p></div>
            </div>
          </div></article>
        </div>
      </div>
    </section>
  );
}
