---
type: suivi
maj: 2026-12-28
---

# Tests métier : ce qui reste ouvert

> Une seule liste, à la place des onze rapports de campagne du 3 et du 6.12.2026. Les écarts corrigés sont dans les décisions D-070, D-071, D-073, D-077, D-080, D-091, D-106, D-108 et D-115.
> **Ces points viennent des rapports et n'ont pas tous été rejoués depuis.** Vérifie un point sur l'application avant de le corriger, puis retire-le d'ici quand il est réglé.

## Comment on s'en sert
- Où et comment tester : [[terrain]].
- Après une campagne, l'agent rend son rapport au chef de cave. On ajoute ici seulement ce qui reste ouvert, avec la date. Le rapport complet va dans les fichiers du projet, pas dans le repo.

## À revérifier dans l'application

| Point | Où | Vu le |
|---|---|---|
| « Inscrire la demande » disparaît après la réponse à une demande à chiffrer | Demandes | 3.12 |
| Un client à la porte : le créneau déjà commencé est refusé à la saisie. « Visiteurs sans réservation » le couvre peut-être (E7) | Nouvelle réservation, Aujourd'hui | 3.12 |
| Visiteurs de passage au-delà de la capacité : aucun message | Aujourd'hui | 3.12 |
| Glisser une réservation au doigt : « Déplacer et prévenir » n'a rien fait une fois | Agenda | 3.12 |
| L'adresse `/#prix` ouvre la vitrine bien au-dessus des prix (390 px, l'écran grandit après l'arrivée) | Vitrine | 25.12 |
| Une rangée de filtres ou d'onglets qui défile sans le montrer | Téléphone, partout | 3.12 |
| Aller directement à un mois, sans les faire défiler | Agenda | 25.12 |

## La semaine dans une cave ordinaire (25.12.2026)
Joué par les deux testeurs sur `scripts/terrain-essai.sh ordinaire`. Les huit points sur les messages sont corrigés (D-156), et le même jour les informations pratiques, le téléphone de la cave, les phrases d'une cave en attente, le retrait d'une fermeture et l'heure passée proposée le soir. Restent :

| Point | Où | Suite |
|---|---|---|
| « Proposer le texte » échoue sans rien dire sur une offre déjà en ligne | Fiche d'une offre | La PR 172 montre maintenant l'échec : à revoir à l'écran |
| Une cave validée à la main n'est pas prévenue, et ses messages retenus attendent l'action suivante ou la tâche du soir | `pnpm cave:valider` | Avant la première cave hors registre |
| Aucun geste pour proposer une autre heure : « Modifier » puis « Confirmer » ne dit rien du changement | Demande en attente | Après le cœur de la v2 ([[produit/v2]], D-188) : attend la première cave (D-181) |
| Une adresse corrigée ne fait pas repartir un message déjà envoyé à la mauvaise, sans bouton « Renvoyer » | Fiche | Un bouton « Renvoyer la confirmation » servirait aussi au carnet recopié. Absent de la référence : attend une cave qui bute |
| Le visiteur change l'heure du même jour, pas la date ni le nombre | Lien personnel | À cadrer avec la cave pilote |
| Une demande reçue après la tâche du soir (vers 18 h en hiver, 19 h en été) pour le lendemain : seulement l'alerte immédiate et « À faire ». Plus tôt, le résumé du soir la dit, ou la relance de la veille si le résumé est coupé (D-184) | Alertes à la cave | L'alerte sur le téléphone (E4.7) y répondra. Rien d'autre à coder |
| Une offre dictée aux premiers pas peut remplir les informations pratiques, que le visiteur lit maintenant, sans que cet écran les montre | Premiers pas | Petit |
| Le visiteur laisse passer les 15 minutes, revient en arrière et renvoie le même formulaire : il lit que le créneau n'a plus de place, même s'il en reste. « Faire une autre réservation » le sort de là (relecture de la PR 232, 28.12) | Page de réservation, paiement | Avant les paiements en réel |
| Un paiement en ligne abandonné compte encore, jusqu'à la tâche du soir, à quatre endroits (lu dans le code, relecture de la PR 232, 28.12) : « Doublon probable » quand la cave note l'appel de ce visiteur (`doublonsPossibles`, à corriger avec `quiCompte`) ; le retrait d'une date d'événement, refusé (`reservationsTenues`, à garder tant que la page Stripe est ouverte) ; le résumé du soir, pendant 31 minutes ; la carte du premier jour, masquée si la toute première réservation est abandonnée (`lireOuverture`) | Nouvelle réservation, Agenda, résumé | Avant les paiements en réel |
| Aux premiers pas, un événement qui a déjà une date voit quand même le pas des horaires chaque semaine, sans effet pour lui. L'envoyer directement au lien (relecture de la PR 219) | Premiers pas | Petit |
| Deux heures libres de la même offre qui se chevauchent (14 h 30 puis 15 h) : les places se comptent à l'heure exacte, aucun avertissement | Nouvelle réservation | Prêt, petit : ligne 9 de la file « pack » ([[produit/prochains-sujets]]) |
| Un message « nous sommes fermés » préparé, puis la visite déplacée avant l'envoi : il ne part pas, comme voulu, mais la fiche le dit « Prêt à partir ». Un rappel retenu parce que la cave a appelé entre-temps aussi (relecture de la PR 241, 29.12) | Fiche d'une réservation | Rare, petit |

## Jamais testé
- Le module sur le site d'une vraie cave, sur Wix et sur WordPress.com, et un logo de cave réel. Sur un WordPress 7.2 installé pour l'essai (26.12.2026), le bouton et le calendrier marchent, réservation comprise ; un compte « Auteur » ne peut pas coller le code, WordPress l'efface sans rien dire.
- Une vraie page Stripe avec TWINT.
- La dictée d'une offre avec une vraie voix, dans le bruit d'une cave (essayée le 27.12.2026 avec des voix de synthèse, D-175).
- L'application avec un vrai vigneron et un vrai samedi de visites.

## Ce que la référence ne dit pas
À traiter avec la cave pilote, quand un cas réel se présente :
- **Offre à acompte réservée par téléphone :** confirmée sans acompte aujourd'hui, sans lien de paiement.
- **Visiteur absent qui a payé un acompte :** gardé, rendu, ou en partie ?
- **Argent encaissé au caveau :** le relevé ne montre que le paiement en ligne.
- **Facture d'entreprise :** ni raison sociale ni adresse de facturation dans le formulaire.
- **Retard annoncé :** rien pour le noter ni prévenir.
- **Réserver au nom d'un autre :** l'e-mail n'est pas confirmé (H-22).
- **Une cave qui ne lit pas l'allemand :** qui relit le texte allemand ?

Deux points attendent Sam : la langue d'un visiteur connu et le visiteur sans e-mail (`docs/progression.md`, « À trancher par Sam »).
