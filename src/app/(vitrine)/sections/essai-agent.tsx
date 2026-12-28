import { Icone } from "./icones";

/** Trois demandes à toucher dès le premier écran. Exemples écrits d'avance, annoncés comme tels : aucun appel à l'IA. */
const ESSAIS = [
  {
    id: "inscrire",
    bouton: "Inscrire",
    dit: "Ajoute six personnes samedi à 15 h, groupe Müller.",
    voix: true,
    source: null,
    repond: "Il reste dix places. La réservation est prête, tu la valides ?",
    fiche: { titre: "Groupe Müller, 6 personnes", detail: "Samedi à 15 h", action: "À valider" },
  },
  {
    id: "repondre",
    bouton: "Répondre",
    dit: "« On est 8 samedi vers 15 h pour une dégustation, c'est possible ? »",
    voix: false,
    source: "Message d'un client, collé par toi",
    repond: "À 15 h il ne reste que quatre places. Je propose 16 h 30.",
    fiche: { titre: "Bonjour, avec plaisir !", detail: "À 16 h 30, il y a de la place pour huit.", action: "À relire" },
  },
  {
    id: "demander",
    bouton: "Qui vient ?",
    dit: "Qui vient samedi ?",
    voix: true,
    source: null,
    repond: "Trois visites, douze personnes. La première à 10 h 30.",
    fiche: { titre: "Famille Keller, 2 personnes", detail: "Parlent allemand", action: "10 h 30" },
  },
];

/** Des boutons radio et du CSS : l'essai marche sans JavaScript, au clavier et avec un lecteur d'écran. */
export function EssaiAgent() {
  return (
    <fieldset className="recu essai stg">
      <legend>Essaie une demande</legend>
      <div className="choix">
        {ESSAIS.map((e, i) => (
          <label key={e.id}><input type="radio" name="essai" value={e.id} defaultChecked={i === 0} />{e.bouton}</label>
        ))}
      </div>
      <div className="scenes" aria-live="polite">
        {ESSAIS.map((e) => (
          <div key={e.id} className={`scene s-${e.id}`}>
            {e.source && <p className="source">{e.source}</p>}
            <p className={e.source ? "bulle client" : "bulle moi"}>{e.voix && <Icone nom="mic" />}{e.dit}</p>
            <p className="bulle">{e.repond}</p>
            <div className="fiche"><p><b>{e.fiche.titre}</b>{e.fiche.detail}</p><span aria-hidden="true">{e.fiche.action}</span></div>
          </div>
        ))}
      </div>
      <p className="mention">Exemples écrits d&apos;avance.</p>
    </fieldset>
  );
}
