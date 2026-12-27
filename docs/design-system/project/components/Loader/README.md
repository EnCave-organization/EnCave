Le loader est le logo qui s'écrit, lettre après lettre (D-055, D-168). C'est le seul signe de chargement de l'application : pas de roue, pas de barre. Pas de base shadcn/ui : c'est un composant propre à EnCave.

- **Quand :** chaque fois que l'écran attend des données ou une réponse plus de 300 ms. En dessous, rien ne s'affiche : un loader qui clignote fait paraître l'application plus lente.
- **Trois tailles.** `ec-loader--lg` (42 px) à l'ouverture de l'application, plein écran dans `ec-loading--page`. Taille normale (28 px) quand un écran entier charge, centré dans `ec-loading`. `ec-loader--sm` (20 px) dans un bloc : une carte, une liste, une feuille.
- **Une ligne de texte dessous, facultative**, seulement si l'attente dépasse deux secondes ou vient d'une IA : elle dit ce qui se passe (« L'assistant rédige la réponse », « On traduit en allemand »).
- **Dans un bouton :** pas de loader. Le bouton garde son libellé, passe en `is-busy` (trois points qui avancent) et ne se clique plus.
- **Ce qui est déjà à l'écran y reste.** Quand une liste se met à jour, on garde l'ancienne liste et on place le petit loader au-dessus ; on ne vide pas l'écran.
- Lettres en `ink`, C en `logo-vin`, tracé puis rempli, une boucle de 2,6 s. Avec « réduire les animations », le logo est affiché fixe.
- Lecteurs d'écran : `role="status"` et le nom « Chargement », ou le texte affiché dessous.

Tu fournis : la taille, et le texte s'il y en a un.

Dans le code (Next.js) : le loader se branche sur le lien que l'on vient de toucher (`useLinkStatus`), pas dans un fichier `loading.tsx`, qui ralentit chaque changement de page (D-056).
