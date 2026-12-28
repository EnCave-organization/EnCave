import Image from "next/image";
import Link from "next/link";
import { rendreAlerte, type DonneesAlerte } from "@/domaine/notifications/regles";
import { LIEN_FILM_DEMO } from "../liens";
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

/** Ce que reçoit la cave pour cette réservation : l'expéditeur (le nom de la cave, src/db/notifications.ts) et l'objet (`rendreAlerte`) sont ceux de la vraie alerte par e-mail (E4.4). */
export const ALERTE_DEMO: DonneesAlerte = {
  type: "nouvelle",
  caveNom: "Cave des Trois Murets",
  titreOffre: OFFRE_DEMO.titre,
  date: "2027-06-12",
  heure: "15:00",
  personnes: OFFRE_DEMO.personnes,
  nom: "Julie Favre",
  langue: "fr",
  lien: "",
};

/** 60 → « 1 h » ; 75 → « 1 h 15 ». */
function duree(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h} h ${String(m).padStart(2, "0")}` : `${h} h`;
}

export function Demo() {
  const { titre, vins, dureeMinutes, prixParPersonne, personnes } = OFFRE_DEMO;
  const total = totalDemo();
  const alerte = { sujet: rendreAlerte(ALERTE_DEMO).sujet, debut: `${titre}, ${ALERTE_DEMO.nom}` };
  const apercu = `Aperçu de la page de réservation de la Cave des Trois Murets sur téléphone : ${titre}, ${vins} vins, ${duree(dureeMinutes)}, ${prixParPersonne} francs par personne, samedi 12 juin, créneau de 15 h 00, ${personnes} personnes, bouton Réserver, ${total} francs au total.`;
  return (
    <section className="sec demo" id="demo">
      <div className="wrap grid">
        <div>
          <h2 data-split>Voyez ce que voit votre visiteur.</h2>
          <p className="lead rv">Voici la page de réservation d&apos;une cave fictive, la Cave des Trois Murets. Le film d&apos;une minute montre le reste, jusqu&apos;au jour de la visite.</p>
          <div className="v-acts rv">
            <Link className="btn inv lg" href={LIEN_FILM_DEMO}>Voir le film, 1 minute<span className="bub"><Icone nom="arrow" /></span></Link>
          </div>
          <p className="note rv" style={{ marginTop: "var(--s-4)" }}>Cave fictive, aucune vraie réservation. Les e-mails partent dès la mise en service de votre cave.</p>
        </div>
        <div className="stage rv">
          <figure className="tele">
            <figcaption>Votre visiteur réserve</figcaption>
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
          </figure>
          <figure className="tele cave">
            <figcaption>Vous, à la vigne</figcaption>
            <div className="shell phone-shell" style={{ borderRadius: "calc(var(--r-phone) + var(--pad-shell))" }}>
              <div className="phone" role="img" aria-label={`Écran verrouillé du téléphone du vigneron. Un e-mail arrive, de la part de ${ALERTE_DEMO.caveNom} : ${alerte.sujet}. ${alerte.debut}`}>
                <div className="screen verrou" aria-hidden="true">
                  <Image className="fond" src="/vitrine/hero-fully.webp" alt="" width={2000} height={1125} sizes="900px" />
                  <span className="notch"></span>
                  <div className="v-date">jeudi 10 juin</div>
                  <div className="v-heure">10:24</div>
                  <div className="notif">
                    <span className="mail"><Icone nom="mail" /></span>
                    <div>
                      <div className="de"><b>{ALERTE_DEMO.caveNom}</b><small>10:24</small></div>
                      <p className="sujet">{alerte.sujet}</p>
                      <p className="debut">{alerte.debut}</p>
                    </div>
                  </div>
                  <span className="veille"></span>
                </div>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
