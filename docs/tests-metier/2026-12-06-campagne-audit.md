# Campagne de contrôle des corrections de l'audit (branche locale, mode essai)

Joué sur http://localhost:3000, cave « trois-murets », à 390 px et 1280 px. Rien n'est parti (chaque message porte « Mode essai : rien n'est parti »). Les captures sont restées dans le conteneur du thread, elles ne sont pas gardées.

## En bref
- Les 16 points de l'audit sont réglés ou couverts. Aucune régression grave trouvée.
- Quatre petits points qui coincent, aucun ne risque de faire rater une réservation (voir plus bas).
- Le logo : pas de plantage avec une image de 6000 × 4000, mais son affichage n'est pas vérifiable en local (stockage non configuré).

## Tableau n° 1 à 16

| n° | Sujet | Verdict | Ce que j'ai vu |
|---|---|---|---|
| 1 | Paiement Stripe tardif compté deux fois | Couvert par les tests | Non joué (Stripe). |
| 2 | Tâche du soir annule une réservation payée | Couvert par les tests | Non joué. |
| 3 | Mêmes places prises deux fois | Couvert par les tests | Non joué. |
| 4 | Trop-perçu après remboursement partiel | **Corrigé** | Payé en ligne 130 CHF (paiement simulé, page visiteur en allemand), passée de 2 à 1 personne : la fiche dit « Trop-perçu : 65 CHF à rembourser ». Après un remboursement de 20 CHF : « Trop-perçu : 45 CHF ». |
| 5 | Liste « Payé » pendant un remboursement | **Corrigé (état « en route » couvert par les tests)** | Après l'annulation par la cave (110 CHF rendus), la liste ne dit plus « Payé » et la fiche dit « Annulée par la cave ». En mode simulation le remboursement est immédiat : l'état « en route » lui-même n'a pas pu être vu, il reste couvert par le test. La page Paiements est cohérente : encaissé 130, remboursé 130 (20 + 110). |
| 6 | Remboursement sur le mauvais paiement | Couvert par les tests | Non joué (double paiement). |
| 7 | Réponse assistant envoyée deux fois | Couvert par les tests | Non joué. |
| 8 | « Inscrire » touché deux fois | **Corrigé** | Demande d'Anna Müller : réponse validée, créneau touché en double-clic : une seule réservation de plus (6 pers., samedi 15:00). Le second toucher affiche « Ce créneau n'a pas été proposé, ou la demande n'attend plus de confirmation » (voir point A). |
| 9 | Rappels du soir en double | Couvert par les tests | Non joué. |
| 10 | Adresse piégée | **Corrigé** | `?erreur=` et `?fait=` avec `__proto__`, `constructor`, `toString`, `valueOf`, `hasOwnProperty`, seuls ou ensemble, sur 13 pages (`/r/trois-murets`, connexion avec et sans session, Offres, Aujourd'hui, une fiche de réservation, Réglages Messages et Équipe, Réservations, Visiteurs, Demandes, Agenda, Paiements, Nouvelle réservation) : toujours 200, jamais de page d'erreur. |
| 11 | Logo : grande image | **Corrigé pour le plantage** | PNG de 6000 × 4000 (20 Mo) envoyé : la page ne plante pas, ne se fige pas. Le serveur répond « Le stockage des photos n'est pas configuré » (local sans stockage), donc je n'ai pas pu voir le logo s'afficher. À revoir sur l'application en ligne. |
| 12 | Texte libre dans la page Équipe | **Corrigé** | `?erreur=<phrase inventée>` : rien ne s'affiche. Les vrais refus s'affichent : « Il faut garder au moins un propriétaire. » (rétrograder Claire, seule propriétaire) et « Cette adresse fait déjà partie de l'équipe. » (ajouter pierre@). |
| 13 | Un numéro, deux visiteurs | **Corrigé** | « +41 (0)27 746 12 35 » puis « 027 746 12 35 » : un seul visiteur « Beta » avec 2 réservations, téléphone enregistré « +41277461235 », langue allemande conservée (voir point B). |
| 14 | Jour pris dans Outlook | Couvert par les tests | Non jouable sans agenda externe. |
| 15 | Émojis dans l'agenda | Couvert par les tests | Non jouable sans agenda externe. |
| 16 | Test des actions serveur | Couvert par les tests | Commit 7a01742 : test qui lit les actions. Je ne l'ai pas relancé. |

## Autour : rien de cassé
- **Saisie d'une réservation** : 8 touches (Nouvelle réservation, jour, heure, deux « un de plus » adultes, nom, téléphone, Enregistrer), 5 champs. Mesuré 3 s en tapant à 40 ms par lettre, soit largement sous 30 s. Fiche créée avec numéro, confirmation préparée « Mode essai ».
- **Annulation** : motif choisi, remboursement automatique affiché avant de confirmer, fiche et liste cohérentes. Les 6 annulations de nettoyage ont toutes marché.
- **Publication d'une offre** : 6 étapes, publiée en 9 s de script (une dizaine de gestes). Elle apparaît dans « réservables ».
- **Visiteur en allemand** : parcours entier en allemand (offre, date, personnes, contact, paiement simulé, page de confirmation), message de confirmation à la cave en « allemand ». Réservation visible à la cave comme « Du site ».
- **Pages** : 10 écrans à 390 px et à 1280 px, aucun message d'erreur, aucun débordement horizontal.

## Points qui coincent (pas de blocage)
- **A. Deuxième toucher sur « Inscrire »** : la réservation est bien unique, mais l'écran revient avec un message rouge « Ce créneau n'a pas été proposé… ». Une secrétaire qui a touché deux fois croira à un échec. Mieux : afficher « Déjà inscrite » avec le lien vers la fiche.
- **B. Langue reprise** : à la 2e saisie, j'ai choisi FR pour un visiteur déjà connu en DE. La fiche garde DE. C'est voulu par l'audit, mais la secrétaire n'est pas prévenue que son choix est ignoré. À trancher côté règle (voir Sam / référence).
- **C. Liste des réservations** : une réservation payée 130 puis ramenée à 65, avec 45 CHF à rendre, affiche « Payé » dans la liste, alors que la fiche dit « Trop-perçu ». Vrai mais incomplet : le trop-perçu n'apparaît qu'en ouvrant la fiche.
- **D. Offre sans texte allemand** : elle se publie, mais les visiteurs en allemand ne la voient pas. L'écran de relecture le dit, mais la publication n'est pas bloquée. Un Zurichois sur le lien allemand ne verra pas l'offre du jour. Hors audit, signalé.

## Régressions
Aucune trouvée.

## Trou dans l'environnement local
Le stockage des photos n'est pas configuré en local : impossible de voir un logo ou une photo s'afficher ici.

## Données de test et nettoyage
- Visiteurs : TEST secrétaire Alpha, Beta, Delta, Heidi Keller. Ils restent dans Visiteurs (l'interface ne supprime pas).
- Réservations : Alpha (1), Beta (2), Delta (1), Heidi Keller (2, dont une payée puis remboursée) : toutes annulées, motif « Doublon ou erreur de saisie » (l'écran ne propose pas de motif libre « test »). Une réservation créée à partir de la demande d'Anna Müller : annulée aussi.
- Offre : « TEST secrétaire Dégustation Païen » archivée.
- Demande collée « TEST secrétaire Gamma » : classée sans réponse.
- Traces laissées dans les données de démonstration : la demande d'Anna Müller est passée à « inscrite » (réponse validée en mode essai) ; la page Paiements du mois compte maintenant 130 CHF encaissés et 130 remboursés pour Heidi Keller.

## Temps de saisie
3 s en script avec frappe réaliste (8 touches, 5 champs). Une secrétaire mettrait 15 à 25 s : la référence vise moins de 30 s.
