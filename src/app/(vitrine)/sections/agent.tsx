const TACHES = [
  { titre: "On t’écrit en allemand", main: "Tu traduis, tu cherches une place, tu réponds le soir.", agent: "La réponse est prête dans les deux langues. S’il manque une information, il te passe la main." },
  { titre: "On t’appelle dans la vigne", main: "Tu notes sur un bout de papier, puis tu recopies.", agent: "Tu dis\u00a0: «\u00a0Six personnes samedi à 15\u00a0h, groupe Müller.\u00a0» La réservation est prête à valider." },
  { titre: "Tu lances une dégustation", main: "Tu écris le texte, le prix, les heures. Puis tu traduis.", agent: "Tu la racontes comme au caveau. Il remplit l’offre et la traduit en allemand et en anglais. Tu relis, tu publies." },
  { titre: "Tu prépares ton samedi", main: "Tu rouvres le carnet et tu comptes.", agent: "Tu demandes «\u00a0Qui vient samedi\u00a0?\u00a0». Il te donne les heures, les noms et les places libres." },
];

/** Ce que l'IA apporte (D-185) : chaque tâche, à la main puis avec l'agent. Rien qui ne soit déjà dans l'application. */
export function Agent() {
  return (
    <section className="sec ia" id="ia">
      <div className="wrap">
        <h2 data-split>Ce que l’IA fait à ta place.</h2>
        <p className="lead rv">Un carnet en ligne range tes réservations. L’agent prépare aussi les réponses, les fiches et les textes.</p>
        <ul className="taches">
          {TACHES.map((t) => (
            <li key={t.titre} className="rv">
              <h3>{t.titre}</h3>
              <p className="v-main"><b>À la main</b>{t.main}</p>
              <p className="agent"><b>Avec l’agent</b>{t.agent}</p>
            </li>
          ))}
        </ul>
        <p className="regle rv">Il prépare, tu touches le bouton. Il n’inscrit rien et n’envoie aucune réponse sans toi, sauf si tu l’actives toi-même.</p>
      </div>
    </section>
  );
}
