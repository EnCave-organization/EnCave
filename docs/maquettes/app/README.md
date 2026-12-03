# Maquette de l'application (E1 à E8)

Maquette cliquable, en haute fidélité, de tout le rang 1 de la référence produit (`docs/produit/reference-encave.md`) : les huit epics, côté cave et côté visiteur. Décisions : D-048, puis D-055 pour le téléphone et le loader.

**La voir :** https://claude.ai/artifact/AXNkftJ8rN4wihHeTCLNcX

## Ce qu'elle montre
- **La cave** : Aujourd'hui, Demandes, Agenda, Réservations, Offres, Visiteurs, Paiements, Assistant, Réglages. Une seule application : barre latérale sur ordinateur, barre d'onglets sur téléphone.
- **Le visiteur** : le site de la cave avec le module, la page de réservation hébergée, les messages reçus (français, allemand, anglais), le lien personnel pour modifier ou annuler.
- **Tous les écrans** : chaque fonctionnalité de la référence, avec le lien vers l'écran qui la montre.

Le bouton « Téléphone », en haut à droite, affiche chaque écran à 390 px.

## Ce qu'elle n'est pas
- Ce n'est pas le code du produit. C'est du HTML, du CSS et du JavaScript sans bibliothèque, pour décider de l'interface avant de développer.
- Les données sont inventées et écrites en dur dans `data.js` (cave fictive « Cave des Trois Murets », Fully). Rien n'est enregistré : recharger remet tout à zéro. « Maintenant » est figé au samedi 12 décembre 2026, 09:40.
- Ce qui sort de la maquette (envoyer un vrai message, payer, appeler une IA) répond par un court message à l'écran.

## Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | La page : barre de la maquette, cadre, vignettes dessinées |
| `tokens.css` | Généré depuis `docs/design-system/project/tokens.json`. Ne pas modifier à la main |
| `app.css`, `ecrans.css`, `visiteur.css` | Mise en page, écrans de la cave, côté visiteur |
| `telephone.css` | Tout ce qui change sous 900 px de large, chargé en dernier (D-055) |
| `core.js` | Navigation, composants, calcul des places |
| `data.js` | Les données d'exemple |
| `e-*.js` | Un fichier par groupe d'écrans |
| `outils/` | Assembler la maquette en local et la tester |

Les composants viennent du design system (`docs/design-system/project/components/bundle.css`, publié sous le nom `ds.css`).

## Tester
```sh
sh docs/maquettes/app/outils/assembler.sh /tmp/maquette
(cd /tmp/maquette && python3 -m http.server 8765 &)
LIENS=1 node docs/maquettes/app/outils/parcourir.js 1280 light   # 65 écrans : erreurs, débordements, liens morts
node docs/maquettes/app/outils/parcourir.js 390 dark
node docs/maquettes/app/outils/cliquer.js 1280                    # clique chaque action de chaque écran
```
Résultat attendu : aucune erreur. Les tests ouvrent la maquette avec `?vite`, qui saute le loader d'ouverture.

## Republier
Publier `index.html` comme artifact à la même adresse, avec les fichiers CSS et JS à côté et `ds.css` pris dans le design system.
