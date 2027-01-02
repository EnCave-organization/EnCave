EnCave est le gestionnaire de réservations des caves valaisannes. Son interface est un outil de travail : le bureau de cave y passe ses matinées sur ordinateur, le vigneron y passe trente secondes entre la vigne et la cave, sur son téléphone. Ce document dit comment la construire. Les valeurs sont dans `tokens.json`, les composants dans `components/`.

## Principes

1. **Un outil, pas une vitrine.** Chaque écran sert une tâche. Rien de décoratif : pas de dégradé, pas d'illustration d'ambiance, pas d'animation d'entrée.
2. **Ce qui attend la cave en premier.** Range par ce qu'il y a à faire, en haut et sur `attention-tint`. L'état normal vient ensuite, les archives sont repliées. Sur Aujourd’hui, les arrivées passent avant les tâches.
3. **L'action à côté du problème.** Une ligne qui signale un souci dit pourquoi en une phrase et porte le bouton qui le règle.
4. **Une action principale par écran.** Un seul bouton `brand`. Tout le reste est secondaire.
5. **Le téléphone d'abord.** Tout ce que fait un vigneron seul marche d'un pouce, à 390 px de large, avec peu de réseau.
6. **Rattraper plutôt que confirmer.** Une action qui se rattrape s'exécute tout de suite, avec « Annuler ». On ne demande confirmation que pour ce qui ne se rattrape pas.
7. **L'IA propose, la cave décide.** Ce que l'IA a écrit ou déduit porte l'étiquette `ai-tint` jusqu'à ce que la cave valide.

## Voix et textes

- Tutoie la cave : « Rien n'est publié sans ton accord. » Vouvoie le visiteur dans ses messages, dans sa langue.
- Phrases courtes, mots de la cave : offre, créneau, réservation, visiteur, cave, carnotzet (jamais « caveau », D-201). Jamais de mot technique (« synchronisation échouée » devient « L'agenda Outlook n'a pas répondu. Réessaie dans une minute. »).
- Un bouton est un verbe qui dit ce qui se passe : « Ajouter des créneaux », « Enregistrer et confirmer ».
- Un message d'erreur dit ce qui s'est passé et quoi faire. Pas d'excuse, pas de point d'exclamation, pas d'émoji.
- Majuscule au premier mot seulement. Heures en `15:00` dans une grille, une liste ou un champ, `15 h` dans une phrase qu'on dit et dans tout l'écran « Nouvelle réservation » ; dates en `sam. 12 déc.`, prix en `25 CHF`, TVA incluse, heure suisse partout.
- L'interface existe en français et en allemand, le côté visiteur aussi en anglais. Un libellé allemand est jusqu'à 30 % plus long : aucune largeur fixe, tout texte peut passer à la ligne.

## Couleurs

- Le fond de travail est `surface`. La barre latérale et les barres d'outils sont sur `surface-side`. Le texte est `ink`, le texte secondaire `ink-2`, le texte discret `ink-3`.
- `brand` (cornalin) est réservé à l'action principale, à l'élément courant et à ce qui est plein ou choisi. Il n'est jamais décoratif.
- L'or de petite arvine (`attention-tint`, `attention-ink`, `attention-mark`) veut dire une seule chose : la cave a quelque chose à faire.
- Les couleurs d'état (`ok`, `info`, `warn`, `danger`) accompagnent toujours un mot. La couleur seule ne porte jamais l'information.
- Le violet (`ai-tint`, `ai-ink`) est réservé à ce qui vient de l'IA.
- `danger` ne sert qu'à ce qui ne se rattrape pas.
- Les deux thèmes, clair et sombre, sont à égalité. N'écris jamais une couleur en dur : passe par un token.

## Typographie

- Deux familles. `display` (Archivo, graisse 800, élargi à 110 %) pour le titre de l'écran et celui d'une feuille. `ui` pour tout le reste : Geist dans l'application depuis la refonte du 4.12.2026 (`src/app/globals.css`) ; `tokens.json` dit encore Inter.
- Sept styles, pas un de plus : `title-page`, `title-panel`, `item`, `body`, `strong`, `small`, `caption`. Tailles fixes, pas de taille fluide.
- Un seul `title-page` par écran. Un titre de groupe ou de carte est en 14 px gras.
- Chiffres tabulaires partout où des nombres s'alignent : prix, places, heures.
- Sur téléphone, le texte courant passe à 15 px et la saisie à 16 px.

## Espacement et mise en page

- Tout espace est un multiple de 4 px, pris dans `space-1` à `space-10`.
- Serre ce qui va ensemble (`space-1` à `space-3`), aère entre les groupes (`space-6`). Plus d'espace au-dessus d'un titre qu'en dessous.
- Ordinateur : barre latérale `sidebar`, contenu limité à `content-max`, gouttière `space-8`.
- Téléphone, jusqu'à `phone-max` : une colonne, gouttière `space-4`, barre d'onglets en bas, chaque ligne de liste devient une carte, avec une mise en page pensée pour cette liste.
- Sur téléphone, rien ne déborde et rien ne se coupe : un libellé trop long passe à la ligne, il ne rétrécit pas et ne sort pas de son bouton.
- Une carte de liste sur téléphone se lit en trois lignes au plus : qui ou quoi et le chiffre clé sur la première, le détail en dessous, l'état en dernier. Jamais une valeur seule sans son libellé.
- Un choix à plusieurs options (`ToggleGroup`) prend toute la largeur sur téléphone, en parts égales. Deux boutons côte à côte seulement si leurs libellés tiennent ; sinon l'un sous l'autre.
- Sur téléphone, le texte courant fait 15 px (16 px côté visiteur) et rien n'est sous 12 px. Un agenda du mois n'y montre que le jour, le nombre de personnes et un point s'il y a un créneau complet.
- Une liste où chaque ligne attend un geste (`.ferm-touchees`) : le nom et sa pastille d'état, puis un seul bouton clair. Ce qui a échoué monte en haut, ce qui est fait descend. Au-delà de cinq lignes, elle se replie sous « Voir les N réservations ».
- Un envoi se relit avant de partir (`.pv-grille`) : à gauche les cases (`.pv-ligne`) et le mot, à droite le vrai message ; au téléphone, l'un sous l'autre, avec « Lire le message » à côté du bouton d'envoi.
- Une liste sur ordinateur a six colonnes au plus. Au-delà, l'information va dans la fiche.

## Formes et profondeur

- Rayons : `radius-sm` pour le petit, `radius-md` pour les contrôles, `radius-lg` pour les contenants, `radius-pill` pour les pastilles.
- Les surfaces se séparent par un trait `line`, pas par une ombre. Seuls les menus, les messages et les feuilles portent `shadow-overlay`.
- Pas de carte dans une carte. Pas de barre colorée sur le côté d'une carte.

## États

- Tout ce qui se clique a six états : repos, survol, focus, appui, désactivé, en cours.
- Le focus au clavier est un anneau de 2 px en `brand-text`, décalé de 2 px.
- L'appui répond tout de suite : le bouton se réduit à 97 % dès que le doigt se pose.
- Un chargement de plus de 300 ms montre le loader : le logo qui s'écrit (composant `Loader`). Jamais de roue. Ce qui est déjà à l'écran y reste pendant la mise à jour.
- Un écran vide dit ce qui apparaîtra ici et propose la première action.

## Mouvement

- Le mouvement sert à dire un changement d'état, jamais à décorer. Un écran qui arrive ne s'anime pas ; seule l'attente a son mouvement, le loader.
- 100 ms pour l'appui, 150 ms pour une couleur, 250 ms au plus pour un déplacement, courbe `cubic-bezier(.2,.8,.2,1)`.
- Ce qui s'ouvre part de ce qui l'a ouvert et repart par le même chemin.
- N'anime que la position, l'échelle et l'opacité. Respecte le réglage « réduire les animations ».

## Icônes et images

- Icônes au trait de la bibliothèque lucide : 18 px dans l'interface, 23 px dans la barre d'onglets, épaisseur 1,75, bouts ronds, couleur du texte voisin.
- Une icône seule a toujours un nom lisible par les lecteurs d'écran. Pas d'émoji.
- Les seules images sont les photos de la cave : vignettes de 52 px en `radius-md` dans les listes. Sans photo, un cadre en tirets.
- Le logo (D-168) : le nom « EnCave », les lettres en `ink`, le C en trace de vin (`logo-vin`, clair `#8a1c2c`, sombre `#c94a59`, jamais pour du texte). Composant `Logo`, tracés dans `src/composants/logo-traits.ts`. Trois dessins : complet dès 160 px de large, simple de 56 à 160 px, symbole (le C seul, épaissi) pour les icônes. Ne pas le recolorer, le pencher ni l'écrire avec une police.
- Sur la page d'une cave et dans les messages à ses visiteurs, c'est le nom de la cave qui se voit, pas ce logo, sauf dans l'onglet et dans le loader.

## Accessibilité

- Texte à 4,5:1 au moins sur son fond, dans les deux thèmes. Contours de champs, icônes et anneaux de focus à 3:1.
- Sur téléphone, tout ce qui se touche fait `touch-min` de haut.
- Tout se fait au clavier. L'ordre de tabulation suit l'ordre de lecture.

## Dans le code

- Pile : Next.js, Tailwind CSS v4, shadcn/ui, lucide-react. Chaque composant de ce système nomme sa base shadcn.
- Dans le bloc `@theme` de Tailwind, chaque couleur `x` devient `--color-x` (classes `bg-x`, `text-x`, `border-x`), chaque rayon `--radius-*`, chaque ombre `--shadow-*`, les familles `--font-display` et `--font-ui`. Le pas d'espacement de Tailwind est 4 px : `space-4` s'écrit `p-4`.
- Variables de shadcn : `background` = `surface`, `foreground` = `ink`, `primary` = `brand`, `primary-foreground` = `on-brand`, `muted` = `surface-muted`, `muted-foreground` = `ink-2`, `accent` = `surface-hover`, `border` = `line`, `input` = `line-control`, `ring` = `brand-text`, `destructive` = `danger`, `sidebar` = `surface-side`, `card` et `popover` = `surface`.
- `components/bundle.css` est l'implémentation de référence en CSS simple. Elle sert aux maquettes et de modèle pour habiller les composants shadcn.
