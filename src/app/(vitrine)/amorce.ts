/**
 * Le petit script du layout, joué avant tout le reste : il pose la hauteur d'écran (--cap) et, si le mouvement est permis,
 * la classe js-anim qui cache les états de départ de l'animation (pas de flash avant que GSAP arrive).
 * Garde-fou : si l'animation ne s'est pas lancée au bout de 6 secondes (réseau lent, script bloqué), la classe est retirée
 * et la page reste lisible. Sans JavaScript ou en mouvement réduit, la classe n'est jamais posée.
 */
export const AMORCE = `
conteneur.style.setProperty('--cap',(screen.height||900)+'px');
if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
conteneur.classList.add('js-anim');
setTimeout(function(){if(!window.__vitrineAnimee)conteneur.classList.remove('js-anim')},6000);
`;

/** Le script tel qu'il est écrit dans la page : `conteneur` est le <div class="vitrine"> qui le contient. */
export const SCRIPT_AMORCE = `(function(conteneur){${AMORCE}})(document.currentScript.parentElement)`;
