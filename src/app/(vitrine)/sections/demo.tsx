import Image from "next/image";
import { LIEN_DEMO } from "../liens";
import { Icone } from "./icones";

export function Demo() {
  return (
    <section className="sec demo" id="demo">
      <div className="wrap grid">
        <div>
          <h2 data-split>Voyez ce que voit votre visiteur.</h2>
          <p className="lead rv">Voici la page de réservation d&apos;une cave fictive, la Cave des Trois Murets. Choisissez un créneau et réservez.</p>
          <div className="v-acts rv">
            <a className="btn inv lg" href={LIEN_DEMO}>Essayer la démo<span className="bub"><Icone nom="arrow" /></span></a>
          </div>
          <p className="note rv" style={{ marginTop: "var(--s-4)" }}>Cave fictive, aucune vraie réservation.</p>
        </div>
        <div className="stage rv">
          <div className="float a">Rappel envoyé la veille, dans la langue du visiteur.</div>
          <div className="notif" aria-hidden="true"><span className="ai">EC</span><span><small>EnCave · maintenant</small><b>Nouvelle réservation</b>, 6 pers., samedi 15:00</span></div>
          <div className="shell phone-shell" style={{ borderRadius: "calc(var(--r-phone) + var(--pad-shell))" }}>
            <div className="phone" role="img" aria-label="Aperçu de la page de réservation de la Cave des Trois Murets sur téléphone : dégustation des cépages autochtones, samedi 12 décembre, créneau de 15 h 00, 6 personnes, bouton Réserver, 210 francs.">
              <div className="screen" aria-hidden="true">
                <span className="notch"></span>
                <div className="v-cover">
                  <Image src="/vitrine/degustation.webp" alt="" width={700} height={466} sizes="290px" quality={70} />
                  <div className="v-t">Cave des Trois Murets<small>Fully, Valais</small></div>
                </div>
                <div className="pbody">
                  <div className="langsw"><span className="on">FR</span><span>DE</span><span>EN</span></div>
                  <div><div className="oname">Dégustation des cépages autochtones</div><div className="ometa">6 vins · 1 h 15 · 35 CHF par personne</div></div>
                  <div className="days"><span className="on">sam.<b>12</b></span><span>dim.<b>13</b></span><span>sam.<b>19</b></span></div>
                  <div className="v-slots"><span className="v-slot full">10 h 30</span><span className="v-slot" id="slot"><span className="fill">15 h 00</span>15 h 00</span><span className="v-slot">16 h 30</span></div>
                  <div className="pers"><span>Personnes</span><span className="step-n"><i>−</i><b>6</b><i>+</i></span></div>
                  <div className="pcta" id="cta">Réserver · 210 CHF<span className="done"><Icone nom="check" />Réservé</span></div>
                </div>
                <span className="fing" id="fing"></span>
              </div>
            </div>
          </div>
          <div className="float b">Confirmation envoyée tout de suite, par e-mail.</div>
        </div>
      </div>
    </section>
  );
}
