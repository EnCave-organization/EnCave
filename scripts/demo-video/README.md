# Film « Voir une démo » (D-103)

Un film d'une minute, en deux formats, montré sur `/demo`. Fait avec [HyperFrames](https://github.com/heygen-com/hyperframes) (open source, gratuit) à partir des vrais écrans de la cave fictive des Trois Murets.

## Refaire le film (après un changement d'écran)

1. Une application locale avec une base neuve (mode essai, rien ne part) :
   `DATABASE_URL=… ENCAVE_DEMO=oui pnpm build && pnpm start`
2. Les captures : `node scripts/demo-video/capturer.mjs` (le visiteur réserve vraiment : jamais sur une vraie cave).
3. Vérifier des images fixes : `node scripts/demo-video/monter.mjs --apercu 9,16.5,32,43`
4. Rendre les deux MP4 avec leur son, et leurs aperçus, dans `public/demo/` : `node scripts/demo-video/monter.mjs` (environ 5 minutes).
5. Changer seulement le son (voix, musique, bruitages) : `node scripts/demo-video/monter.mjs --son` (quelques secondes).

## Son (D-104)

- `son.mjs` : le mixage. Les instants des voix et des bruitages suivent le minutage de `film.html` ; à changer ensemble.
- `film/voix/` : voix off en français, MiniMax Speech 2.8 HD par Treg (voix `French_MaleNarrator`), environ 0,01 $ la phrase. Les textes lus sont dans `son.mjs`. Pour changer une phrase : la générer à nouveau par Treg (sortie `url`), télécharger le MP3, garder le même nom.
- `film/musique/disco-french-touch.mp3` : disco « French touch » à 116 à la noire, composée pour EnCave avec une IA (Lyria, par Treg), choisie par Sam (D-182). Deux mesures sont répétées au début pour que la reprise du morceau tombe sur l'image de fin (53,2 s) : si le film change de durée, recaler. Mention sous le film : `CREDIT_MUSIQUE`, page `/demo`.
- `film/musique/bossa-antigua-kevin-macleod.mp3` (Kevin MacLeod, CC BY 4.0, crédit obligatoire) ne sert plus qu'à la vidéo du jour (`scripts/video-du-jour/`).
- Bruitages (toucher, glissement, alerte, réussite) : fabriqués par ffmpeg dans `son.mjs`, aucun fichier tiers.

## Fichiers

- `film/film.html` : le film (scènes, textes, minutage GSAP). Un seul gabarit pour les deux formats.
- `film/captures/` : les écrans capturés et la photo du site fictif.
- `film/fonts/` : Young Serif, la police du logo (D-168), et Hanken Grotesk (licence OFL, jointe). Fraunces ne sert plus qu'à la vidéo du jour.
- `.montage/` : copie de travail, ignorée par git.

Le texte de l'alerte e-mail (scène 3) reprend le nom, la date et l'heure de la réservation capturée : après une nouvelle capture, le corriger dans `film.html`.

Les positions des touchers (`.tap`) suivent les écrans : si un écran bouge, revoir leurs `left` et `top` sur un aperçu.
