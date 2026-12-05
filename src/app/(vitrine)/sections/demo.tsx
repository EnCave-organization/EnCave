import Image from "next/image";
import Link from "next/link";
import { LIEN_DEMO, LIEN_FILM_DEMO } from "../liens";
import { Icone } from "./icones";

/**
 * L'offre montrée dans le téléphone : la vraie offre de la cave fictive des Trois Murets (src/db/seed.ts,
 * « Dégustation des cépages autochtones »). Un test relit le seed pour que les deux restent d'accord.
 */
export const OFFRE_DEMO = {
  titre: "Dégustation des cépages autochtones",
  vins: 5,
  dureeMinutes: 60,
  prixParPersonne: 25,
  personnes: 6,
};

/** Le total de la réservation montrée : prix par personne fois nombre de personnes, jamais écrit à la main. */
export function totalDemo(): number {
  return OFFRE_DEMO.prixParPersonne * OFFRE_DEMO.personnes;
}

/** 60 → « 1 h » ; 75 → « 1 h 15 ». */
function duree(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

export function Demo() {
  const { titre, vins, dureeMinutes, prixParPersonne, personnes } = OFFRE_DEMO;
  const total = totalDemo();
  const apercu = `Aperçu de la page de réservation de la Cave des Trois Murets sur téléphone : ${titre}, ${vins} vins, ${duree(dureeMinutes)}, ${prixParPersonne} francs par personne, samedi 12 décembre, créneau de 15 h 00, ${personnes} personnes, bouton Réserver, ${total} francs au total.`;
  return (
    <section className="sec demo" id="demo">
      <div className="wrap grid">
        <div>
          <h2 data-split>Voyez ce que voit votre visiteur.</h2>
          <p className="lead rv">Voici la page de réservation d&apos;une cave fictive, la Cave des Trois Murets. Choisissez un créneau et réservez.</p>
          <div className="v-acts rv">
            <a className="btn inv lg" href={LIEN_DEMO}>Essayer la démo<span className="bub"><Icone nom="arrow" /></span></a>
            <Link className="tlink" href={LIEN_FILM_DEMO}>Voir le film, 1 minute</Link>
          </div>
          <p className="note rv" style={{ marginTop: "var(--s-4)" }}>Cave fictive, aucune vraie réservation.</p>
        </div>
        <div className="stage rv">
          <div className="float a">Rappel envoyé la veille, dans la langue du visiteur.</div>
          <div className="notif" aria-hidden="true"><span className="ai">EC</span><span><small>EnCave · maintenant</small><b>Nouvelle réservation</b>, {personnes} pers., samedi 15:00</span></div>
          <div className="shell phone-shell" style={{ borderRadius: "calc(var(--r-phone) + var(--pad-shell))" }}>
            <div className="phone" role="img" aria-label={apercu}>
              <div className="screen" aria-hidden="true">
                <span className="notch"></span>
                <div className="v-cover">
                  <Image src="/vitrine/degustation.webp" alt="" width={700} height={466} sizes="290px" />
                  <div className="v-t">Cave des Trois Murets<small>Fully, Valais</small></div>
                </div>
                <div className="pbody">
                  <div className="langsw"><span className="on">FR</span><span>DE</span><span>EN</span></div>
                  <div><div className="oname">{titre}</div><div className="ometa">{vins} vins · {duree(dureeMinutes)} · {prixParPersonne} CHF par personne</div></div>
                  <div className="days"><span className="on">sam.<b>12</b></span><span>dim.<b>13</b></span><span>sam.<b>19</b></span></div>
                  <div className="v-slots"><span className="v-slot full">10 h 30</span><span className="v-slot" id="slot"><span className="fill">15 h 00</span>15 h 00</span><span className="v-slot">16 h 30</span></div>
                  <div className="pers"><span>Personnes</span><span className="step-n"><i>−</i><b>{personnes}</b><i>+</i></span></div>
                  <div className="pcta" id="cta">Réserver · {total} CHF<span className="done"><Icone nom="check" />Réservé</span></div>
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
