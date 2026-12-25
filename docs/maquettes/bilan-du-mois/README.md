# Bilan du mois, l'e-mail (E4.8, D-145)

Maquette : `index.html`, un seul fichier, [visible en ligne](https://claude.ai/artifact/3jFbTYwMG5MUSbGRLdjLh6). Cinq cas, mode sombre et version texte. **Proposition : Sam ne l'a pas encore validée.** Cave et chiffres fictifs.

## Choix faits
- **Un grand chiffre d'abord : les réservations arrivées sans appel.** C'est le travail qu'EnCave a fait sans la cave. Le nombre de visites dit surtout que le caveau a du monde.
- **Cinq lignes au plus ensuite**, un nombre à gauche, ce qu'il veut dire à droite. Les absents restent dans la ligne des personnes attendues.
- **Sans l'assistant (formule Essentiel)**, son bloc disparaît et rien ne le signale.
- **Premier mois** : les dates sont écrites (« du 17 au 31 août »), pour qu'un demi-mois ne passe pas pour un mauvais mois.
- **Mois vide ou presque : aucun e-mail** sous 3 réservations en ligne et sous 3 visites, même si la cave a noté des réservations par téléphone pour plus tard. C'est comme le résumé du soir (E4.5). Sam voit quand même les chiffres avec `pnpm cave:bilan` : une cave silencieuse mérite un appel.
- **Une action**, « Voir mes réservations ». L'expéditeur est « EnCave », car c'est EnCave qui rend compte à la cave.
- **Un vrai e-mail** : tableaux, styles en ligne, polices du téléphone, aucune image. Couleurs de `COULEURS_COURRIEL`, et les jetons sombres.

## Seuil
**Sous 3, un chiffre ne s'affiche pas.** Une seule règle pour tous ; pour le délai, elle porte sur le nombre de réponses mesurées.

Le grand chiffre suit cet ordre : au moins 3 réservations en ligne ; sinon au moins 3 visites, avec les réservations prises en dessous ; sinon rien ne part.

## D'où vient chaque chiffre
Les numéros sont ceux de la PR G dans `docs/produit/plans/mvp-suite.md`.

| Dans l'e-mail | PR G | Bon mois |
|---|---|---|
| Réservations arrivées sans appel | 2, canal « site » | 14 |
| Réservations en tout | 2, tous les canaux | 14 + 6 + 2 + 1 = 23 |
| Le soir ou le dimanche | 3 | 8 des 14 |
| En allemand ou en anglais | 3 | 5 des 14 |
| Réponses préparées et envoyées | 5 : telles quelles, corrigées, automatiques | 6 + 3 + 0 = 9 |
| Délai pour répondre | 6 | 2 h 10, sur 11 réponses |
| Personnes, visites, absents | 1 | 84, 21, 3 |

Les 8 et les 5 peuvent se recouper : ils ne s'additionnent pas. Les visites sont celles du mois, les réservations celles prises dans le mois.

Les points 4, 7 et 8, et les critères du pilote, ne sont pas dans l'e-mail.

## À préciser dans la PR G
Les points 1 à 4 sont repris dans le plan de la PR G ; le 5 est noté dans `docs/produit/prochains-sujets.md` (sujet 6).

1. **Le nombre de réponses derrière le délai**, sinon le seuil ne s'applique pas. Dire aussi à quel mois appartient une demande reçue le 31 et répondue le 1er.
2. **Le jour d'ouverture de la cave**, pour les dates du premier bilan.
3. **Les absents** : ici, des réservations marquées « Absence », comprises dans les visites, pas des personnes.
4. **Les demandes pas encore acceptées** : le point 1 n'exclut que les annulées et les « à payer ». Pour dire « attendues », il faut aussi les exclure. Le point 2 compte les demandes du site avec les réservations : à garder à part si elles n'ont pas abouti.
5. **La formule de la cave** : aucune colonne `formule` dans `src/db/schema.ts` au 25.12.2026. En attendant, le réglage `assistantActif` peut servir : assistant coupé, bloc caché.
6. **Le délai pour répondre** ne compte que les demandes reçues directement, pas les messages collés. Tant que WhatsApp, Gmail et Outlook ne sont pas reliés, cette ligne ne s'affichera pas : le « Bon mois » la montre pour plus tard.

## Pour le codeur de l'e-mail
- La tâche du soir passe à 17:00 UTC : l'e-mail arrive vers 18:00 en hiver et 19:00 en été.
- « Ne plus recevoir ce bilan » demande une ligne de plus dans Réglages, Messages.
- Les alertes partent aujourd'hui au nom de la cave ; le bilan part au nom d'EnCave.
- À essayer dans de vraies boîtes Gmail, Outlook et Apple Mail avant le premier envoi.

## À trancher par Sam
- Le grand chiffre : les réservations arrivées sans appel, d'accord ?
- Un mois vide ou presque (moins de 3 réservations en ligne et moins de 3 visites) : aucun e-mail, d'accord ?
- L'expéditeur est « EnCave ». La référence (E4) dit que les messages partent au nom de la cave ; elle pense aux visiteurs, ici c'est la cave qui reçoit. À préciser dans la référence si Sam valide.
