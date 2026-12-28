---
type: plan
epic: E3
maj: 2026-12-03
---

# Plan E3 — Réservations

> Préparé par le chef de cave le 3.12.2026 (contexte E2 encore frais, D-063). Source : [[produit/reference-encave]], section E3, maquettes `docs/maquettes/app/e-reservations.js` et `e-reglages.js` (visiteurs). Reports d'E2 intégrés : places prises dans le calendrier, déplacer une réservation par glisser-déposer en prévenant le visiteur (D-062), re-mesure de la liste des offres (D-057).

> **Fait le 3.12.2026** (D-063) : tout le plan est en code, 42 tests unitaires et 5 parcours Playwright ajoutés. Écarts : aucun.

**But :** la cave saisit, retrouve, modifie et annule toutes ses réservations ; les places prises remplissent l'agenda.

**Règle de Sam : aucune valeur en dur.** Délai d'une demande (48 h), capacité, prix viennent de la base (cave, offre) ; statuts, canaux, motifs sont des listes nommées dans `src/domaine/reservations/choix.ts`.

## Choix tranchés
- **Places prises** = adultes + enfants des réservations qui ne sont pas annulées (demandée, confirmée, venue, absente). Elles remplissent `reservations` du calendrier (E2) : jauges, « complet », offres incompatibles.
- **Une demande tient ses places** jusqu'à la réponse de la cave. Après le délai de la cave (`caves.demande_delai_heures`, 48 h), elle reste tenue et la fiche dit « délai dépassé » ; le rappel par e-mail viendra avec E4. Jamais d'annulation automatique.
- **Saisie par la cave = confirmée** (c'est elle qui valide), sauf offre « sur devis » : demande « à chiffrer ». Le délai minimum (E1.9) ne s'applique pas à la cave, seulement aux visiteurs en ligne.
- **Capacité :** refus si le créneau n'a plus assez de places, est bloqué, fermé ou occupé par une offre incompatible, sauf si la cave coche « forcer » (règle de gestion). Un créneau passé ou une heure que l'offre n'a pas : toujours refusé (sauf offre sur demande : toute date et heure à venir). Contrôle dans la transaction, l'offre verrouillée (`for update`) : deux saisies simultanées ne dépassent jamais.
- **Prévenir le visiteur** = une ligne dans `messages_visiteur`, état `a_envoyer`, dans sa langue. **Rien ne part dans ce fil** : E4 enverra ces messages (Brevo). La fiche montre « prêt à partir ».
- **Visiteur :** retrouvé par e-mail ou téléphone identique dans la cave, sinon créé. Jamais par le nom seul (deux Müller).
- **Numéro de réservation :** propre à chaque cave, à partir de « N° 1001 » (D-173, [[produit/plans/numero-reservation-par-cave]]). Recherche par nom, e-mail, téléphone, numéro, remarque.
- **Montant** calculé par une règle (`montantReservation`) et gardé avec la réservation ; recalculé à la modification. Sur devis : prix par personne saisi par la cave.
- **Une réservation hors grille** (horaire retiré après coup, offre sur demande) reste visible dans l'agenda à son heure ; elle ne rend pas l'offre réservable en ligne.

## Tables (migration `0005_reservations.sql`, cloisonnées comme `0001` et `0004`)
- `caves` : + `demande_delai_heures` (48 pour les caves existantes et le seed).
- `visiteurs` : `id`, `cave_id`, `nom`, `email`, `telephone`, `langue`, `cree_le`.
- `reservations` : `id`, `numero` (propre à la cave, migration 0031), `cave_id`, `offre_id`, `visiteur_id`, `date`, `heure`, `adultes`, `enfants`, `langue`, `canal`, `statut`, `remarques`, `options` (jsonb, copie nom, prix, quantité), `montant_centimes` (vide = à chiffrer), `prix_devis_centimes`, `devis` (`a_chiffrer`, `envoye`, `accepte` ou vide), `forcee`, `motif_annulation`, `tenue_jusqu_au`, `cree_le`, `modifiee_le`.
- `messages_visiteur` : `id`, `cave_id`, `reservation_id`, `type` (confirmation, modification, annulation, devis), `langue`, `details`, `cree_le`, `envoye_le`.
- Historique : `journal`, objet `reservation` ou `visiteur`, `details.par` = cave, visiteur ou assistant.

## Règles pures (`src/domaine/reservations/`)
`personnes`, `tientDesPlaces(statut)`, `montantReservation(offre, adultes, enfants, options)`, `transitionsPossibles(statut, devis, date, aujourdhui)`, `verifierSaisie(...)` (nom, personnes ≥ 1, langue, canal), `verifierPlace(creneau, personnes, forcer)`, `etatDemande(tenueJusquAu, maintenant)`, `filtreListe(filtre, r, maintenant)`, `libelleHistorique(action, details)`, `normaliserContact`.

## Écrans
| Adresse | Contenu |
|---|---|
| `/reservations` | E3.9 : recherche, filtres (à traiter, à venir, passées, annulées, toutes), offre, date ; groupées par jour |
| `/reservations/nouvelle` | E3.1, E3.2 : offre, jour, heure avec places libres, adultes, enfants, nom, contact, langue, canal, remarque, options ; forcer si dépassement |
| `/reservations/[id]` | E3.3 à E3.5 : statut et actions, la réservation, historique, visiteur, messages au visiteur, chiffrer (E3.8) |
| `/reservations/[id]/modifier` | E3.6 : jour, heure, personnes, remarque, avec contrôle des places |
| `/reservations/[id]/annuler` | E3.7 : motif obligatoire, un mot facultatif, visiteur prévenu |
| `/visiteurs`, `/visiteurs/[id]` | E3.5 : liste, fiche, coordonnées modifiables, historique |
| Agenda | Les réservations dans chaque créneau (jour, jour agrandi du mois), « Réserver ce créneau », glisser une réservation vers un autre créneau ou un autre jour du mois (confirmation, visiteur prévenu) ; glisser une date d'événement emmène ses réservations et prévient leurs visiteurs |

## Exemples vérifiables
Niveau : **D** règle pure, **B** base, **P** Playwright 390 px.

| Exemple | Résultat |
|---|---|
| D : 2 adultes, 1 enfant, 25 CHF, enfant 0 CHF, une planchette 18 CHF | 68 CHF |
| D : forfait groupe 480 CHF, 6 personnes | 480 CHF ; gratuit : 0 ; sur devis : vide |
| D : annulée par la cave | ne tient pas de places ; demandée, confirmée, venue : tiennent |
| D : confirmée à venir | annuler, modifier ; pas « venue » avant le jour |
| D : annulée | aucune transition |
| D : demande créée à 10:00, délai 48 h, maintenant +49 h | « délai dépassé », toujours tenue |
| B : créneau de 12 places, 10 prises, saisie de 4 | refusée « il reste 2 places » ; avec forcer : acceptée, notée « saisie forcée » |
| B : deux saisies de 8 en même temps sur 12 places | une seule passe |
| B : créneau bloqué ou fermé | refusé, sauf forcer |
| B : heure que l'offre n'a pas, ou créneau passé | refusé même avec forcer |
| B : offre sur devis, 14 personnes, une date à venir | demandée, à chiffrer, montant vide |
| B : chiffrer 58 CHF → accepté | montant 812 CHF, message « devis » puis « confirmation », confirmée |
| B : même e-mail deux fois | un seul visiteur ; même nom, sans contact : deux visiteurs |
| B : annuler sans motif | refusé ; avec motif « Météo » : annulée par la cave, message « annulation » en attente, places libérées |
| B : « À la demande du visiteur » | annulée par le visiteur |
| B : modifier 4 → 6 personnes sur un créneau plein | refusé ; la réservation elle-même ne compte pas contre elle |
| B : déplacer vers un autre créneau | date et heure changées, journal `deplacee`, message « modification » |
| B : glisser une date d'événement avec 2 réservations | les 2 suivent, 2 messages « modification » |
| B : retirer une date avec des réservations | refusé |
| B : visiteur sans e-mail ni téléphone | aucun message créé |
| B : cave A lit, modifie, annule une réservation de B | introuvable ; rien de B dans les listes ni la recherche |
| B : recherche « 1001 », « muller@ », « +41 79 », « anniversaire » | la bonne réservation |
| B : agenda | `prises` = somme des réservations non annulées du créneau |
| P : saisie complète au téléphone | moins de 30 s, toast, la réservation est dans la liste et dans l'agenda |
| P : annuler avec motif | statut « annulée par la cave », message prêt à partir |
| P : glisser une réservation vers un autre créneau (vue jour) | confirmation, puis déplacée |
| P : aucune page ne défile en largeur à 390 px |  |
