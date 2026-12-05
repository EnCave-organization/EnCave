# Film « Voir une démo » (D-103)

Un film d'une minute, en deux formats, montré sur `/demo`. Fait avec [HyperFrames](https://github.com/heygen-com/hyperframes) (open source, gratuit) à partir des vrais écrans de la cave fictive des Trois Murets.

## Refaire le film (après un changement d'écran)

1. Une application locale avec une base neuve (mode essai, rien ne part) :
   `DATABASE_URL=… ENCAVE_DEMO=oui pnpm build && pnpm start`
2. Les captures : `node scripts/demo-video/capturer.mjs` (le visiteur réserve vraiment : jamais sur une vraie cave).
3. Vérifier des images fixes : `node scripts/demo-video/monter.mjs --apercu 9,16.5,32,43`
4. Rendre les deux MP4 et leurs aperçus dans `public/demo/` : `node scripts/demo-video/monter.mjs` (environ 5 minutes).

## Fichiers

- `film/film.html` : le film (scènes, textes, minutage GSAP). Un seul gabarit pour les deux formats.
- `film/captures/` : les écrans capturés et la photo du site fictif.
- `film/fonts/` : Fraunces et Hanken Grotesk (licence OFL, jointe).
- `.montage/` : copie de travail, ignorée par git.

Le texte de l'alerte e-mail (scène 3) reprend le nom, la date et l'heure de la réservation capturée : après une nouvelle capture, le corriger dans `film.html`.

Les positions des touchers (`.tap`) suivent les écrans : si un écran bouge, revoir leurs `left` et `top` sur un aperçu.
