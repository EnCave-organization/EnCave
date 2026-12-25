---
type: suivi
maj: 2026-12-25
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
| Le brouillon de l'assistant en allemand ne peut pas se lire en français avant de valider : l'écran dit « Traduction non disponible » (relu dans le code le 25.12). Dans la file des codeurs de [[produit/prochains-sujets]] | Demandes | 3.12 |
| « Inscrire la demande » disparaît après la réponse à une demande à chiffrer | Demandes | 3.12 |
| Le nom tapé est écarté sans le dire quand le téléphone ou l'e-mail est déjà connu | Nouvelle réservation | 3.12 |
| Un client à la porte : le créneau déjà commencé est refusé à la saisie. « Visiteurs sans réservation » le couvre peut-être (E7) | Nouvelle réservation, Aujourd'hui | 3.12 |
| Visiteurs de passage au-delà de la capacité : aucun message | Aujourd'hui | 3.12 |
| Glisser une réservation au doigt : « Déplacer et prévenir » n'a rien fait une fois | Agenda | 3.12 |
| Jour grisé dans le calendrier du visiteur, sans dire s'il est fermé ou complet | Page de réservation | 3.12 |
| Une rangée de filtres ou d'onglets qui défile sans le montrer | Téléphone, partout | 3.12 |

## La semaine dans une cave ordinaire (25.12.2026)
Joué par les deux testeurs sur `scripts/terrain-essai.sh ordinaire`. Les huit points sur les messages sont corrigés (D-156). Restent :

| Point | Où | Suite |
|---|---|---|
| « Proposer le texte » échoue sans rien dire sur une offre déjà en ligne | Fiche d'une offre | La PR 172 montre maintenant l'échec : à revoir à l'écran |
| Les « Informations pratiques » (parking, accès) ne sont montrées à aucun visiteur | Page de réservation, messages | **Pris**, avant la première cave |
| Le téléphone de la cave n'est jamais demandé | Premiers pas | **Pris**, avant la première cave |
| Cave en attente : « les visiteurs peuvent la réserver » alors que la page est fermée | Premiers pas, offres | **Pris** |
| Une cave validée à la main n'est pas prévenue, et ses messages retenus attendent l'action suivante ou la tâche du soir | `pnpm cave:valider` | Avant la première cave hors registre |
| Aucun geste pour proposer une autre heure : « Modifier » puis « Confirmer » ne dit rien du changement | Demande en attente | À cadrer par le `directeur-produit` |
| Une adresse corrigée ne fait pas repartir un message déjà envoyé à la mauvaise, sans bouton « Renvoyer » | Fiche | À cadrer |
| Le visiteur change l'heure du même jour, pas la date ni le nombre | Lien personnel | À cadrer avec la cave pilote |
| Retirer une fermeture se fait d'un appui, sans retour | Agenda | Petit |
| Seul le nom ouvre la fiche, 20 px de haut | Aujourd'hui, Agenda | Petit |
| « Nouvelle réservation » ouverte le soir propose une heure passée | Aujourd'hui | Petit |
| Un groupe plus grand que l'offre ne tient que par « Forcer la saisie » ; mots à changer : « forcer », « créneau », « canal » | Nouvelle réservation | Petit |
| Demande du vendredi soir pour le samedi : la relance « Demande en attente » ne part qu'après 48 h, donc après la visite. L'alerte immédiate et « À faire » restent | Alertes à la cave | À cadrer |
| Deux heures libres qui se chevauchent : aucun avertissement | Nouvelle réservation | À cadrer |
| La page personnelle d'une demande refusée ou retirée parle encore d'une réservation annulée | Lien personnel | Petit |

## Jamais testé
- Le module sur un vrai site WordPress ou Wix, et un logo de cave réel.
- Une vraie page Stripe avec TWINT.
- La dictée d'une offre avec une vraie voix, dans le bruit d'une cave.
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
