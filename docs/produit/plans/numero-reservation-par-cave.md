---
type: plan
epic: E3 (dette technique, D-166 point 6)
maj: 2026-12-27
statut: fait
---

# Plan : un numéro de réservation propre à chaque cave

> Avant, un seul compteur servait toutes les caves : une cave voyait le volume des autres dans les trous de ses numéros. Décision : D-173.

**But :** chaque cave compte pour elle, à partir de 1001, sans doublon ni trou. **Aucun numéro déjà donné ne change**, donc rien à trancher par Sam.

## Choix
- **Une table à part, `numeros_reservation`** (une ligne par cave, `dernier`), cloisonnée. Pas une colonne de `caves` : ses lignes se lisent de partout, le volume fuirait encore.
- **Un déclencheur pose le numéro** à chaque création (`numeroter_reservation`), avec les droits de l'appelant. Il couvre la saisie, la réservation en ligne, la reprise d'une demande, la démo, et l'ancien code pendant la mise en ligne. Un numéro fourni à la main est ignoré.
- **Le compteur reste verrouillé jusqu'à la fin de la transaction :** une saisie qui échoue ne laisse pas de trou, deux saisies simultanées se suivent, une cave n'attend jamais l'autre.
- **Le premier numéro** vit dans `PREMIER_NUMERO_RESERVATION` (`src/domaine/reservations/choix.ts`).
- **L'identifiant d'agenda** (`uidReservation`) vient de l'identifiant de la réservation : deux caves ont chacune leur N° 1001, et un visiteur peut avoir les deux dans son agenda.
- La table suit la cave : vidée à la fermeture et à la remise à zéro de la démo, présente dans l'export.

## Migration 0031
1. Verrouille la table des réservations le temps de la migration (`ACCESS EXCLUSIVE` : avec moins, une réservation en cours et la migration pouvaient se bloquer, reproduit par le vérificateur).
2. Crée la table et son cloisonnement.
3. Reprend chaque cave à son plus grand numéro, une cave déclarée à la fois : en production, le propriétaire des tables est soumis au cloisonnement et ne verrait sinon aucune réservation.
4. Contrôle chaque cave ; un compteur en retard annule tout.
5. Pose le déclencheur, puis remplace l'unicité du numéro par l'unicité (cave, numéro).

## Tests
`src/db/numero-reservation.test.ts` : caves indépendantes, numéro fourni ignoré, échec sans trou, vingt créations en parallèle, cave voisine qui n'attend pas, cloisonnement, migration depuis 0030 avec les deux comptes, ancien et nouveau code ensemble. La démo, le flux d'agenda et la fermeture ont leurs cas dans leurs fichiers.

## Mise en ligne et retour en arrière
- Le code d'avant marche sur la nouvelle base : on peut revenir à la version précédente de l'application. Une exception : son `pnpm cave:fermer` refuse et n'efface rien, car il ne connaît pas la nouvelle table.
- L'ancien compteur commun reste en place. Le schéma d'avant se remet tant que deux caves n'ont pas le même numéro.
- Contrôle après mise en ligne : une réservation dans la démo porte le numéro suivant.
- **Accepté :** un événement ajouté à un agenda avant ce jour s'affiche en double si la réservation est ensuite modifiée. Aucune vraie cave n'est concernée.

## Pas fait
Renuméroter, un préfixe par cave, un réglage, retirer l'ancien compteur.
