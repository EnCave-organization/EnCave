# Design EnCave

Le design system de l'application vit dans `docs/design-system/project/`. Lis-le avant de dessiner ou de coder un écran.

- `README.md` : les règles (principes, voix, couleurs, typo, espacement, états, mouvement, icônes, accessibilité, correspondance avec Tailwind et shadcn/ui).
- `tokens.json` : toutes les valeurs, en clair et en sombre. Aucune couleur, taille ou rayon en dur ailleurs.
- `components/<Nom>/README.md` et `preview.html` : 17 composants, chacun avec sa base shadcn/ui et ses règles d'usage.
- `components/bundle.css` : l'implémentation de référence en CSS simple.

Version navigable : https://claude.ai/artifact/DVfWDPRcAvvgucNhSVcs54. Le repo fait foi ; l'artifact se republie depuis ce dossier.

## Périmètre

Ce design system couvre **l'application** : le back-office du bureau de cave, l'application téléphone du vigneron, et les pages et messages que reçoit le visiteur. Ce sont des outils de travail, d'où la sobriété.

**La landing page d'EnCave n'en fait pas partie.** Sam (2.12.2026) : elle devra être beaucoup plus créative et moderne. Elle sera dessinée plus tard, comme un travail à part : elle garde la marque (le nom, le cornalin, Archivo), mais pas les règles de sobriété ci-dessous. Ne réutilise pas ce système tel quel pour elle.

## L'essentiel

1. Un outil de travail, pas une vitrine : rien de décoratif, pas d'animation d'entrée.
2. Ce qui attend la cave en premier, sur l'or de petite arvine, avec l'action à côté du problème, sauf sur Aujourd'hui où les arrivées passent avant les tâches.
3. Une seule action principale (cornalin) par écran.
4. Le téléphone d'abord pour le vigneron et le visiteur : 390 px de large, tout au pouce, 44 px au moins pour ce qui se touche. Le back-office du bureau vise d'abord l'ordinateur (D-086).
5. Rattraper plutôt que confirmer : « Annuler » après coup, confirmation seulement pour ce qui ne se rattrape pas.
6. Clair et sombre à égalité, texte à 4,5:1 au moins, l'état toujours écrit en mots.

Écran de référence : `docs/maquettes/o1-catalogue-offres.html` (O1 Catalogue d'offres).
