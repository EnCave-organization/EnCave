---
type: suivi
maj: 2027-01-02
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
| Valider une deuxième cave efface l'avertissement « l'e-mail n'est pas parti » de la première (relecture de la PR 249, 30.12) | `/valider` | Rare, petit |
| Aux premiers pas, un événement qui a déjà une date voit quand même le pas des horaires chaque semaine, sans effet pour lui. L'envoyer directement au lien (relecture de la PR 219) | Premiers pas | Petit |
| Un message « nous sommes fermés » préparé, puis la visite déplacée avant l'envoi : il ne part pas, comme voulu, mais la fiche le dit « Prêt à partir ». Un rappel retenu parce que la cave a appelé entre-temps aussi (relecture de la PR 241, 29.12) | Fiche d'une réservation | Rare, petit |
| Un appel abandonné revient quand on rouvre « Nouvelle réservation » : nom, numéro et date du client d'avant. C'est voulu pour aller voir l'agenda pendant l'appel, mais rien ne le dit. Un bandeau « Tu avais commencé pour X » avec « Recommencer » (vigneron novice, 30.12) | Nouvelle réservation | Moyen |
| Une demande sur devis sans date ne peut pas être notée : il faut un jour et une heure (vigneron novice, 30.12) | Nouvelle réservation | Moyen, à voir avec la cave pilote |
| Le titre de la fiche déborde à 390 px avec un prénom d'une trentaine de lettres sans espace (30.12) | Fiche d'une réservation | Rare, petit |
| Coupure pendant un envoi, puis un autre client inscrit sur un autre créneau, puis le premier ressaisi : doublon possible si son envoi était arrivé. L'écran l'avait dit, avec un lien (relecture de la PR 248, 30.12) | Nouvelle réservation | Rare, petit |
| Un événement sur demande : le champ de date est coupé à 390 px (« Ven. 15 janv. 2027 ») (30.12) | Nouvelle réservation | Petit |
| La touche Espace sur une date déjà cochée ne compte pas comme un choix (30.12) | Nouvelle réservation, au clavier | Rare, petit |
| Le réseau coupe à l'envoi : le texte tapé est encore perdu, mais l'écran dit maintenant que c'est le réseau. Les autres écrans gardent la saisie (D-198, D-199, D-204, D-210) | Dictée d'une offre, relier un agenda | Petit. Avant de garder l'écran, vérifier que l'envoi supporte d'arriver deux fois |
| Offres incompatibles : cocher B, réponse perdue, décocher B, cocher C, réessayer : B et C restent toutes les deux. L'écran revient avec B cochée ; des créneaux en trop se ferment, jamais de double réservation (relecture de la PR 255, 31.12) | Disponibilités | Rare, petit |
| Une fermeture envoyée, réponse perdue, puis ses dates changées avant de réessayer : deux fermetures. L'écran les montre, et l'une se retire (relecture de la PR 255, 31.12) | Fermetures | Rare, petit |
| Session expirée : ces écrans mènent à la connexion et perdent ce qui est tapé. Ceux de D-200, D-204 et D-210 le gardent (1.1) | Dictée d'une offre, disponibilités, relier un agenda, assistant, photos (offre et page de la cave) | Petit |
| Session expirée, puis reconnexion avec un compte qui n'a pas le droit (accueil) : l'écran dit « un problème de notre côté, réessaie ». Le texte reste (relecture de la PR 258, 1.1) | Formulaires de D-200 | Rare, petit |
| Une demande inscrite avec une autre offre que celle demandée : le bandeau « Réservation inscrite » nomme l'offre de la demande, avec le bon numéro (relecture de la PR 260, 1.1) | Demande | Rare, petit |
| Une demande payée en ligne dont le délai expire, alors que la cave avait noté une deuxième réservation exprès : l'écran propose encore « Inscrire ». Toucher 10 h montre la deuxième, à 15 h, et dit « inscrite » ; rien n'est ajouté. Piste : dans `liberer`, relier tout de suite la demande à celle qui tient (relecture de la PR 260, lu dans le code, 1.1) | Demande | Très rare, petit |
| À 390 px, « 1 h 30 » passe sur deux lignes dans la durée (2.1) | Premiers pas (l'offre) | Petit |
| Première offre : réponse perdue, offre archivée, puis nouvel essai. L'écran dit « déjà créée » et le bouton ramène au deuxième pas, sans offre (relecture de la PR 267, 2.1) | Premiers pas (l'offre) | Très rare, petit |
| Revenir au deuxième pas après la publication et dicter encore crée une deuxième offre, que « Continuer » met en ligne avec la première (relecture de la PR 267, 2.1) | Premiers pas (l'offre) | Petit |
| Équipe : réponse perdue, puis « Ajouter » encore. La personne est bien ajoutée, une seule fois, mais l'écran le dit comme un refus : « Cette adresse fait déjà partie de l'équipe » (relecture de la PR 262, 2.1) | Équipe | Rare, petit |

## Jamais testé
- Le module sur le site d'une vraie cave, sur Wix et sur WordPress.com, et un logo de cave réel. Sur un WordPress 7.2 installé pour l'essai (26.12.2026), le bouton et le calendrier marchent, réservation comprise ; un compte « Auteur » ne peut pas coller le code, WordPress l'efface sans rien dire.
- Une vraie page Stripe avec TWINT.
- La dictée d'une offre avec une vraie voix, dans le bruit d'une cave (essayée le 27.12.2026 avec des voix de synthèse, D-175).
- L'application avec un vrai vigneron et un vrai samedi de visites.

## Ce que la référence ne dit pas
À traiter avec la cave pilote, quand un cas réel se présente :
- **Offre à acompte réservée par téléphone :** confirmée sans acompte aujourd'hui, sans lien de paiement.
- **Visiteur absent qui a payé un acompte :** gardé, rendu, ou en partie ?
- **Argent encaissé à la cave :** le relevé ne montre que le paiement en ligne.
- **Facture d'entreprise :** ni raison sociale ni adresse de facturation dans le formulaire.
- **Retard annoncé :** rien pour le noter ni prévenir.
- **Réserver au nom d'un autre :** l'e-mail n'est pas confirmé (H-22).
- **Une cave qui ne lit pas l'allemand :** qui relit le texte allemand ?

Deux points attendent Sam : la langue d'un visiteur connu et le visiteur sans e-mail (`docs/progression.md`, « À trancher par Sam »).
