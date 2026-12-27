---
type: principes
maj: 2026-12-25
---

# Principes de design d'EnCave

> Comment un écran d'EnCave doit se comporter. À lire avant de dessiner ou de coder une interface.
> Les valeurs et les composants sont dans [design-system/project](design-system/project/README.md) ; la finition du back-office dans [maquettes/refonte-backoffice/spec.md](maquettes/refonte-backoffice/spec.md).

## Trois surfaces, trois exigences

| Surface | Ce qu'elle doit être | Écran visé d'abord |
|---|---|---|
| **Back-office** (la cave) | Un outil de travail : dense, rapide, très bien fini. « C'est pas une landing page, il faut que ça soit facile à bosser dessus » (Sam, D-043) | Ordinateur pour le bureau, téléphone pour le vigneron (D-086) |
| **Page du visiteur** (`/r/<cave>`) | La vitrine de la cave : moderne, claire, à sa couleur (D-090) | Téléphone |
| **Vitrine d'EnCave** (`/`) | Créative et haut de gamme, animée (D-095) | Les deux |

Ne transporte pas les règles d'une surface à l'autre. La vitrine a droit aux grandes marges et aux animations d'entrée ; le back-office non.

## Les principes
1. **Ce qui attend la cave en premier.** On range par ce qu'il y a à faire, sur l'or de petite arvine. L'état normal vient ensuite. Sur Aujourd'hui, les arrivées passent avant les tâches.
2. **L'action à côté du problème.** Une ligne qui signale un souci dit pourquoi en une phrase et porte le bouton qui le règle.
3. **Une seule action principale par écran**, en cornalin. Tout le reste est secondaire.
4. **On sait toujours que c'est fait.** Après une action, on revient à l'écran de départ avec un message et « Voir » (D-089). Un bouton touché répond tout de suite.
5. **Rattraper plutôt que confirmer.** « Annuler » après coup. On ne demande confirmation que pour ce qui ne se rattrape pas.
6. **L'état s'écrit en mots.** La couleur l'accompagne, elle ne le porte jamais seule.
7. **Ce qui vient de l'IA se voit.** Il garde son étiquette violette jusqu'à ce que la cave valide.
8. **Des mots de cave.** Phrases courtes, un verbe sur chaque bouton. Une erreur dit ce qui s'est passé et quoi faire, sans excuse, sans point d'exclamation et sans émoji.

## La marque
Le cornalin pour l'action, l'or de petite arvine pour ce qui attend la cave, un fond crème. Dans l'application, les titres sont en Archivo ; la vitrine a ses propres polices (D-095) : Young Serif, celle du logo, pour les grands titres, et Hanken Grotesk pour le reste. Le logo est le nom « EnCave » dont le C est la trace d'un verre de vin (D-168) ; ce même logo qui s'écrit sert de loader. Pas d'autre trace de vin en décor que celle du logo.

## Ce qui ne se négocie pas
- **390 px :** rien ne déborde, rien ne se coupe, tout ce qui se touche fait 44 px au moins, les champs de saisie sont à 16 px.
- **Lisible :** contraste de 4,5:1 au moins, en clair et en sombre. Tout se fait au clavier.
- **Aucune valeur en dur :** couleur, taille et rayon passent par un token.
- **Rapide :** les budgets de `.claude/rules/performance.md`. Pas de `loading.tsx`, pas de dépendance lourde côté navigateur.
- **Mouvement sobre dans l'application :** il dit un changement d'état. Le réglage « réduire les animations » est respecté partout.
- **Trois langues :** un libellé allemand est jusqu'à 30 % plus long, donc aucune largeur fixe.

## Avant de montrer un écran
Regarde-le vraiment, en capture, à 390 et 1280 px, en clair et en sombre, avec un nom long, une liste vide et une erreur. Un test qui passe ne dit pas si c'est beau.

## Où trouver quoi
- [design-system/project/README.md](design-system/project/README.md) : voix, couleurs, typographie, espacement, états, accessibilité.
- `design-system/project/tokens.json` : toutes les valeurs. `components/<Nom>/` : 17 composants avec leurs règles.
- [maquettes/](maquettes/) : les maquettes validées ; `app/` montre les huit epics.
- Version navigable : https://claude.ai/artifact/DVfWDPRcAvvgucNhSVcs54. Le repo fait foi.
