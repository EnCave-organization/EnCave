import { Icone } from "./icones";

/** La seule action de la page : laisser son numéro à Sam. */
export function AppelFinal() {
  return (
    <section className="sec final" id="rappel">
      <span className="orb" aria-hidden="true"></span>
      <div className="wrap">
        <h2 data-split>Vos prochaines dégustations se réservent sans vous.</h2>
        <p className="lead rv">Laissez votre numéro à Sam. Dix minutes au téléphone suffisent pour voir si ça vous sert.</p>
        <form className="rappel rv">
          <label>Votre cave<input name="cave" autoComplete="organization" /></label>
          <label>Votre prénom<input name="prenom" autoComplete="given-name" /></label>
          <label>Votre téléphone<input name="telephone" type="tel" autoComplete="tel" /></label>
          <button type="button" className="btn inv lg">Être rappelé<span className="bub"><Icone nom="arrow" /></span></button>
          <p className="note">Gratuit et sans engagement. Votre numéro sert seulement à vous rappeler.</p>
        </form>
        <blockquote className="rv">Toi à la vigne, tes agents au bureau.</blockquote>
      </div>
    </section>
  );
}
