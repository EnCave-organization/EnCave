---
type: suivi
maj: 2026-12-31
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
| Une rangée de filtres ou d'onglets qui défile sans le montrer | Téléphone, partout | 3.12 |
| Aller directement à un mois, sans les faire défiler | Agenda | 25.12 |

## La semaine dans une cave ordinaire (25.12.2026)
Joué par les deux testeurs sur `scripts/terrain-essai.sh ordinaire`. Les huit points sur les messages sont corrigés (D-156), et le même jour les informations pratiques, le téléphone de la cave, les phrases d'une cave en attente, le retrait d'une fermeture et l'heure passée proposée le soir. Restent :

| Point | Où | Suite |
|---|---|---|
| « Proposer le texte » échoue sans rien dire sur une offre déjà en ligne | Fiche d'une offre | La PR 172 montre maintenant l'échec : à revoir à l'écran |
| Aucun geste pour proposer une autre heure : « Modifier » puis « Confirmer » ne dit rien du changement | Demande en attente | Après le cœur de la v2 ([[produit/v2]], D-188) : attend la première cave (D-181) |
| Une adresse corrigée ne fait pas repartir un message déjà envoyé à la mauvaise, sans bouton « Renvoyer » | Fiche | Un bouton « Renvoyer la confirmation » servirait aussi au carnet recopié. Absent de la référence : attend une cave qui bute |
| Le visiteur change l'heure du même jour, pas la date ni le nombre | Lien personnel | À cadrer avec la cave pilote |
| Une demande reçue après la tâche du soir (vers 18 h en hiver, 19 h en été) pour le lendemain : seulement l'alerte immédiate et « À faire ». Plus tôt, le résumé du soir la dit, ou la relance de la veille si le résumé est coupé (D-184) | Alertes à la cave | L'alerte sur le téléphone (E4.7) y répondra. Rien d'autre à coder |
| Une offre dictée aux premiers pas peut remplir les informations pratiques, que le visiteur lit maintenant, sans que cet écran les montre | Premiers pas | Petit |
| Valider une deuxième cave efface l'avertissement « l'e-mail n'est pas parti » de la première (relecture de la PR 249, 30.12) | `/valider` | Rare, petit |
| Aux premiers pas, un événement qui a déjà une date voit quand même le pas des horaires chaque semaine, sans effet pour lui. L'envoyer directement au lien (relecture de la PR 219) | Premiers pas | Petit |
| Un message « nous sommes fermés » préparé, puis la visite déplacée avant l'envoi : il ne part pas, comme voulu, mais la fiche le dit « Prêt à partir ». Un rappel retenu parce que la cave a appelé entre-temps aussi (relecture de la PR 241, 29.12) | Fiche d'une réservation | Rare, petit |
| Un appel abandonné revient quand on rouvre « Nouvelle réservation » : nom, numéro et date du client d'avant. C'est voulu pour aller voir l'agenda pendant l'appel, mais rien ne le dit. Un bandeau « Tu avais commencé pour X » avec « Recommencer » (vigneron novice, 30.12) | Nouvelle réservation | Moyen |
| Une demande sur devis sans date ne peut pas être notée : il faut un jour et une heure (vigneron novice, 30.12) | Nouvelle réservation | Moyen, à voir avec la cave pilote |
| Le titre de la fiche déborde à 390 px avec un prénom d'une trentaine de lettres sans espace (30.12) | Fiche d'une réservation | Rare, petit |
| Coupure pendant un envoi, puis un autre client inscrit sur un autre créneau, puis le premier ressaisi : doublon possible si son envoi était arrivé. L'écran l'avait dit, avec un lien (relecture de la PR 248, 30.12) | Nouvelle réservation | Rare, petit |
| Un événement sur demande : le champ de date est coupé à 390 px (« Ven. 15 janv. 2027 ») (30.12) | Nouvelle réservation | Petit |
| La touche Espace sur une date déjà cochée ne compte pas comme un choix (30.12) | Nouvelle réservation, au clavier | Rare, petit |
| Le réseau coupe à l'envoi : l'écran entier est remplacé par « Cet écran n'a pas pu s'afficher », et le texte tapé est perdu (vu sur la description d'une offre, le motif et les dates d'une fermeture, le mot de « Prévenir »). Rien ne dit si c'est parti. « Nouvelle réservation » et « Modifier » gardent la saisie : faire pareil (vigneron novice, 31.12) | Fiche d'une offre, fermetures, « Prévenir », Disponibilités, Annuler une réservation | Moyen, à prendre en premier |
| La cave répond à une demande avec un total, change le prix de l'offre, puis touche « Inscrire » : le nouveau prix est enregistré sans avertir (relecture de la PR 253, 31.12) | Demandes | Moyen |
| Un prix au-delà de 21,47 millions de francs fait planter l'enregistrement au lieu d'être refusé sous le champ (31.12) | Fiche d'une offre | Rare, petit |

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
