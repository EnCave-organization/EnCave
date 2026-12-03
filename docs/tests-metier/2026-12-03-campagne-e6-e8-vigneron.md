---
type: test-metier
epic: E6, E7, E8 (D-076, D-078, D-079)
testeur: vigneron-novice
date: 2026-12-03
---

# Campagne E6 à E8, vue du vigneron novice (3.12.2026)

Application en ligne, cave « trois-murets », connecté en Claire (propriétaire), téléphone 390 px tactile. Les temps sont à l'horloge, chargement compris, sur réseau normal, sauf la section 5 (réseau lent, 400 kbit/s, 400 ms). Captures dans le dossier de travail temporaire (`…/scratchpad/t/shots/`), regardées avant de conclure ; elles ne sont pas dans le repo.

Je n'ai pas lu de rapport de la secrétaire pour E6 à E8 (il n'y en a pas encore dans `docs/tests-metier/`). Je ne recoupe donc personne.

Rien n'est parti : chaque message de la fiche porte « Mode essai : rien n'est parti ». Aucun argent n'a bougé (« Démonstration : aucun montant n'est débité »).

D'autres testeurs travaillaient en même temps sur la même cave (« TEST Meier », « TEST Huber », « TEST secrétaire Keller »). Je ne les ai pas touchés.

## 1. En bref

- **Simple :** « Aujourd'hui ». Un appui sur « Arrivé », « Arrivée cochée. », la ligne passe à « Venue », 1 s. Les boutons font 48 px. Les chiffres de « Paiements » tombent juste (1300 encaissé, 300 rendu, 1000 net, et le fichier de comptabilité dit pareil). Passer une offre en « paiement complet » : les quatre choix sont écrits comme je parlerais.
- **Me perd :** l'assistant ne lit rien. Trois messages collés sur trois (dont un en français tout simple) : « L'assistant n'a pas pu lire ce message ». Au clavier, tout ce qui n'est pas une des questions toutes faites répond « L'assistant ne répond pas pour l'instant ». Du coup « inscrire 6 personnes samedi 15h, groupe Müller » ne marche pas.
- **Me perd aussi :** après un remboursement de 300 CHF sur 1300, la fiche dit « Acompte payé, solde de 300 CHF sur place ». Je croirais que le client doit encore 300 CHF.
- **Me gêne :** dire « Annuler » à une réservation déjà « Venue » est impossible (seul « Marquer absent » reste), et l'écran « Annuler » d'une réservation payée ne dit pas qu'on rembourse.
- **Sam doit trancher :** pourquoi l'IA est muette en production (clé, crédit, réglage : je ne regarde pas Vercel) ; et ce qu'on montre au vigneron quand l'IA tombe.

## 2. Tableau des parcours

| Parcours | Référence | Verdict | Appuis et temps | Ce qui s'est passé |
|---|---|---|---|---|
| « Qui vient demain ? » (puce) | E6.8, principe 5 | simple | 3 appuis (Plus, Assistant, puce), 1,8 s pour la réponse | « Vendredi 4 décembre : 2 personnes. 10:00 … James Carter (2 pers.) ». Clair. |
| « Combien de places samedi ? » (puce) | E6.8 | simple | 1 appui, 1,8 s | Une ligne par créneau, « 15:00 … : complet ». Clair. |
| Même question écrite à ma façon (« Combien de places samedi à 15h ? ») | E6.8 | perdu | 2 gestes, 1,8 s | « L'assistant ne répond pas pour l'instant. Réessaie dans un moment, ou passe par le menu. » Je réessaie, rien n'y fait. |
| « Ajoute 3 personnes vendredi 11 à 10h, TEST Keller » (écrit) | E6.7 | perdu | 2 gestes, 2,8 s | Même phrase d'échec. Rien d'inscrit. Je n'ai pas pu essayer le micro (pas de micro ici). |
| Coller un message reçu (allemand puis français) | E6.2 à E6.5 | perdu | 5 gestes (ouvrir « Coller un message reçu », 3 champs, « Lire le message »), 1,7 s | « À traiter à la main : L'assistant n'a pas pu lire ce message. » Une bulle noire dit en même temps « Message lu par l'assistant. » |
| Répondre à la main à cette demande | E6.5 | hésite | 2 gestes (écrire, « Envoyer la réponse »), 1 s | La bulle dit « Elle part maintenant. », la fiche dit ensuite « Mode essai : rien n'est parti ». Je ne sais pas laquelle croire. |
| Lire une demande lue par l'assistant (Anna Müller, déjà préparée) | E6.4, E6.5 | hésite | 1 appui, 0,3 s | Joli : « Ce que l'assistant a compris », puis le brouillon. Mais le brouillon est en allemand et je ne peux pas le lire. |
| Le matin, qui vient aujourd'hui ? | E7.1, parcours 4 | simple | 1 appui (« Aujourd'hui »), 0,6 s | « 4 personnes attendues sur 3 créneaux ». Mais il faut défiler 2 écrans pour voir le dernier créneau (3 créneaux vides prennent la place). |
| Cocher une arrivée | E7.2 | simple | 1 appui (+ 1 à 2 écrans de défilement), 1 s | « Arrivée cochée. », la ligne passe à « Venue ». |
| Noter ce qu'ils ont aimé | E7.3 | hésite | 3 appuis + de l'écriture (« Ajouter une note », puce, « Enregistrer la note »), 1,1 s | « Note enregistrée dans la fiche. » Boutons à 36-38 px, collés. |
| Des gens arrivés sans réserver | E7.6, « un client sonne » | simple | 4 gestes (lien, nombre, nom, « Ajouter et cocher l'arrivée »), 1,1 s | « 2 / 12 … Venue ». Bouton du bas hors écran, il faut défiler. |
| Passer une offre en paiement en ligne | E8.1 | hésite | 7 appuis (Plus, Offres, offre, onglet « Réservation », défilement d'un écran, « Paiement complet en ligne », « Enregistrer »), 1,1 s | « Offre enregistrée. » mais l'écran remonte en haut et je ne vois plus mon choix. L'onglet « Paiement » n'existe pas. |
| Réserver et payer, côté visiteur | E8.1, E8.2, E5 | simple | 8 gestes, 3 champs (nom, e-mail, nombre), 1,2 s par étape | « Vous payez 1300 CHF maintenant, par TWINT ou par carte. » « C'est réservé. 1300 CHF payés en ligne (TWINT). » |
| Voir qui a payé | E8.5 | hésite | 3 appuis pour la fiche + 2 écrans de défilement | La liste des réservations ne dit pas « payé ». Il faut ouvrir la fiche, puis chercher le bloc « Paiement ». L'onglet Paiements donne la liste, mais il n'est pas dans la barre du bas. |
| Rembourser quelqu'un (300 sur 1300) | E8.4 | hésite | 7 gestes, 1,1 s | « Remboursement fait. Le message au visiteur est prêt. » Puis le texte faux sur le solde (voir plus bas). |
| Annuler une réservation payée | E8.3 | hésite | 5 gestes, 1,1 s | Le remboursement du reste (1000 CHF) part tout seul et c'est écrit dans l'historique. Mais l'écran d'avant ne le dit pas. |
| Ce qui est rentré ce mois | E8.5 | simple | 2 appuis, 0,5 à 1 s | « 1300 Encaissé, 300 Remboursé, 1000 Net ». Le fichier « Exporter pour la comptabilité » donne les mêmes chiffres. |
| Un client sonne sans réservation | E7.6 | simple | voir « sans réserver » | Fait. |
| Est-ce que le client a reçu quelque chose ? | principe 6 | simple | 0 appui en plus | Chaque message porte « Mode essai : rien n'est parti » dans la fiche. Sauf la bulle « Elle part maintenant » (voir plus bas). |

## 3. Ce qui te perd, du plus grave au moins grave

**1. L'assistant ne lit pas et ne répond pas.**
- Où : Demandes, « Coller un message reçu » ; Assistant, champ du bas.
- Ce que j'attendais : mon message de Zurich lu, un brouillon en allemand, les créneaux. Une question écrite à ma façon comprise.
- Ce qui se passe : mes deux messages (un en allemand, un en français avec le nom exact de l'offre, la date et l'heure) finissent « À traiter à la main ». Deux messages d'un autre testeur aussi. Les trois puces toutes faites répondent (« Qui vient demain ? », « Combien de places samedi ? »), sans doute sans IA. Toute autre phrase : « L'assistant ne répond pas pour l'instant ». La saisie à la voix du vigneron (E6.7) et l'inscription par écrit sont donc hors d'usage en production. Je ne sais pas si c'est la clé, le crédit ou un réglage : je n'ai pas regardé Vercel.
- Autour de ça : sur « Aujourd'hui », la carte dit « 4 demandes reçues. L'assistant a lu les messages. À relire avant envoi. » alors que l'assistant n'en a lu aucune.

**2. Après un remboursement partiel, la fiche dit que le client doit encore de l'argent.**
- Où : fiche de la réservation, bloc « Paiement ».
- Ce que j'attendais : « Payé 1300 CHF, rendu 300 CHF ».
- Ce qui se passe : j'ai rendu 300 CHF par geste commercial. Le bloc passe à « Acompte payé, solde de 300 CHF sur place ». Le client est censé retrouver 300 CHF à régler au caveau. Je risque de les lui demander.

**3. La bulle dit « Elle part maintenant. » alors que rien ne part.**
- Où : Demandes, après « Envoyer la réponse ».
- Ce qui se passe : bulle « Réponse validée. Elle part maintenant. », puis la fiche (si je recharge) « Validée par Claire · Mode essai : rien n'est parti ». Pendant quelques secondes l'écran affiche « Prêt à partir ». Une cave qui lit la bulle croit que le client a répondu. C'est le garde-fou 5 (« savoir si un message est parti »).

**4. Aucun signe « payé » dans la liste, ni dans « Aujourd'hui ».**
- Où : Réservations (ligne « Du site », 1300 CHF, « Confirmée »), Aujourd'hui (« 10 pers. · 600 CHF »).
- Ce que j'attendais : « Payé » ou « À payer sur place » sur la ligne, surtout à la porte.
- Ce qui se passe : il faut ouvrir la fiche et défiler deux écrans jusqu'à « Paiement ». Je n'ai pas pu vérifier « Aujourd'hui » avec un paiement en ligne (aucun aujourd'hui) : à contrôler.

**5. Le brouillon allemand, je ne peux pas le lire.**
- Où : fiche d'une demande en allemand, « Réponse proposée ».
- Ce que j'attendais : le bouton « Lire en français » qui existe pour le message reçu, aussi pour mon brouillon.
- Ce qui se passe : je valide un texte allemand sans pouvoir le relire. Je dois croire l'IA.

**6. Offre passée en paiement en ligne : l'écran saute après « Enregistrer ».**
- Où : fiche de l'offre, bloc « Paiement », tout en bas (la page fait 4,5 écrans).
- Ce qui se passe : « Paiement » n'est pas dans les onglets (« L'essentiel, Textes, Prix, Déroulement, Lieu et photos, Réservation »). Il se cache sous « Réservation ». L'onglet du bout est coupé (« Lieu e… »). Après « Enregistrer » la page remonte, la bulle « Offre enregistrée. » recouvre le bouton, et je ne revois pas mon choix.

**7. Quand il est trop tard pour annuler.**
- Où : fiche d'une réservation « Venue ».
- Ce qui se passe : plus de « Annuler » ni de « Modifier », seulement « Marquer absent ». Pour effacer mes essais j'ai dû les mettre « Absente » : ils restent dans la liste. « Marquer absent » et « Le visiteur a accepté » se font en un seul appui, sans « Êtes-vous sûr ».

**8. Écran « Annuler » d'une réservation payée.**
- Où : fiche, « Annuler ».
- Ce qui se passe : « Cette action ne se rattrape pas. » mais rien sur l'argent. Le résultat (1000 CHF rendus tout seuls) est bon, il faut le dire avant.

**9. Nombre de personnes : l'erreur arrive à la fin, côté visiteur.**
- Où : /r/trois-murets, étape « Personnes » puis « Coordonnées ».
- Ce qui se passe : la raclette demande 20 personnes minimum. J'ai mis 2, rempli mes coordonnées, appuyé sur « Payer · 130 CHF » : retour à l'étape 3 avec « Ce nombre de personnes n'est pas possible pour cette offre. » (4 s perdues). Le minimum n'est écrit nulle part avant. Le bouton affichait même un prix pour 2 personnes.

**10. Petits défauts d'écran.**
- « Aujourd'hui » : le titre « À faire » est collé sous « Nouvelle réservation » ; « jeu. 17 déc. » (« pour jeu. ») se lit mal.
- « Demandes » : le compteur du haut dit « 4 demandes à traiter » après que j'en ai traité une.
- Les créneaux vides du jour (10:00, 13:00 sans personne) prennent deux écrans et poussent les vrais visiteurs plus bas.

## 4. Les mots à changer

| Mot vu | Ce que j'aurais compris |
|---|---|
| « À traiter à la main » | « À répondre par toi » |
| « À chiffrer » | « Prix à donner » |
| « Retenu : adresse hors de la liste de test » (alertes à la cave) | « Pas envoyé : mode essai » |
| « Net » (Paiements) | « Reste » ou « Total » |
| « Acompte payé, solde de 300 CHF sur place » (après un geste commercial) | « Payé 1300 CHF, rendu 300 CHF » |
| « Places revérifiées à l'instant. » (visiteur, après paiement) | rien, ou « Vos places sont à vous » |
| « Paiement demandé en ligne » (historique) | « Le visiteur est passé à la caisse » |
| « Venue » / « Absente » | « Arrivé » (sur le bouton) et « Venue » sur la ligne : ça va, mais le féminin « Absente » pour un groupe, étonne |
| « Classer sans répondre » | correct, mais le bouton est collé à « Envoyer la réponse » |
| « Mode essai » | compris à la lecture de la phrase qui suit, pas tout seul |

## 5. Mesures au téléphone

**Cibles trop petites (moins de 44 px)** sur les écrans E6 à E8 :
- Boutons de la note : « A acheté du vin » 122×38, « Veut revenir » 101×38, « À inviter aux événements » 183×38, « Enregistrer la note » 141×36 (collé à « Corriger : en fait absent », 44 px de haut mais texte souligné de 20 px).
- Liens du haut de « Aujourd'hui » : « Ouvrir » 65×36, « Voir » 51×36.
- Puces de l'assistant : « Qui vient demain ? » 141×38 ; les puces « Ajoute… » et « Bloque… » sont hors écran à droite (défilement de côté, aucun signe visible).
- « Ajouter une note » (lien, 20 px de haut) ; « Ajouter des visiteurs sans réservation » (44 px, bon).
- Micro du haut 40×44.
- Fiche d'une demande : lien « Fiche du visiteur » écrit sur deux lignes, 36 px.
- Flèche « mois précédent » de Paiements : bonne taille (44 px) mais sans mot.
- Bons points : « Arrivé » 206×48, « Absent » 120×48, « Payer » 48 px, « Confirmer le remboursement » 44 px.

**Textes trop petits (moins de 16 px)** : beaucoup d'étiquettes à 13 px (« Combien de personnes », « Nom (facultatif) », « Langue », « Encaissé / Remboursé / Net »), les pastilles d'état à 12 px (« Venue », « Réponse à relire », « FR »), la barre du bas à 11 px (« Aujourd'hui », « Demandes », « Plus »). Le texte courant (nom, texte du message, réponses de l'assistant) est à 15 px.

**Défilement :** pas de défilement de côté, sauf la rangée de puces de l'assistant et la rangée d'onglets de la fiche d'une offre. « Paiement » d'une offre : 1 écran et demi sous les onglets. Bloc « Paiement » d'une réservation : 2 écrans. Liste du jour : 2 écrans pour 4 créneaux.

**Temps de changement de page :** 0,5 à 0,75 s au toucher sur le réseau normal (budget : 300 ms), 0,3 s pour ouvrir une demande. Actions (arrivée, note, enregistrer l'offre, rembourser, annuler) : 1,0 à 1,1 s (budget : 500 ms). Lire un message collé : 1,7 s (E6 : moins de 2 minutes, tenu, mais sans lecture réelle).

**Réseau lent (400 kbit/s, 400 ms), premier chargement :**
- Aujourd'hui : le titre et la liste en 2,8 s (E7 : moins de 3 s, juste), le chargement complet en 7,4 s.
- Demandes : 1,4 s. Paiements : 1,3 s.
- Toucher « Demandes » puis « Aujourd'hui » depuis l'application déjà ouverte : 0,7 s et 0,6 s.
- Après « Payer » côté visiteur : un écran blanc avec le logo qui se dessine pendant un moment (capture `64-apres-payer.png`), sans signe sur le bouton. Dans le coteau, je referais un appui.

## 6. Trous dans la référence

- **Quand l'IA tombe**, que voit le vigneron ? La référence dit « transmise à la cave telle quelle » (E6) mais pas ce qu'on dit du champ de saisie de l'assistant ni comment on s'en sort (une saisie qui marche sans IA).
- **Un signe « payé » à la porte :** E7.1 liste « heure, offre, nom, personnes, langue, remarques », pas l'état du paiement. À la porte, c'est la première question.
- **Remboursement partiel :** E8.4 le permet, rien ne dit ce que devient « le solde à payer sur place ».
- **Annuler une visite déjà « venue »** : la référence ne dit pas si c'est permis (erreur de coche, doublon).
- **Premier écran de la cave :** la progression dit que « Aujourd'hui » est la première page. Après connexion j'arrive sur « Réservations » (adresse de la cave, redirection `suite=…/reservations`). La barre du bas met « Aujourd'hui » en premier mais l'écran d'accueil est autre.
- **Accès à « Paiements » et « Assistant » :** ils sont sous « Plus » (2 appuis), pas dans la barre du bas. La référence dit « téléphone d'abord » sans dire ce qu'on met dans la barre.

## 7. À trancher par Sam

- **L'IA est muette en production** (messages collés et assistant écrit) : la cause (clé OpenRouter, crédit, réglage) est dans Vercel, que je ne touche pas. À regarder avant toute vraie cave.
- **Ce que la cave pilote voit quand l'IA tombe :** continuer à lire avec le message actuel ou prévoir une saisie rapide qui n'a pas besoin de l'IA (vision du produit).
- **Rien d'autre :** pas d'envoi réel, pas de dépense, pas d'action externe. Le compte Stripe reste à Sam (déjà dit dans la progression).

## 8. Données de test créées et nettoyées

- Demande collée « TEST vigneron Keller » : classée sans réponse. Demande « TEST vigneron Dupont » : réponse validée (mode essai) ; elle reste dans « Traitées ».
- Réservation « TEST vigneron Contemporains » (N° 1041, Sortie d'entreprise, aujourd'hui 23:30, 600 CHF) : prix envoyé, acceptée, arrivée cochée, note ajoutée, puis marquée **Absente** (impossible d'annuler une réservation « Venue »). Reste dans la liste.
- Réservation « TEST vigneron couple de Berne » (N° 1042, aujourd'hui 10:00) : arrivée cochée (sans réservation), puis marquée **Absente**. Reste dans la liste.
- Réservation « TEST vigneron Zurich » (N° 1043, Soirée raclette, 18 décembre, 20 personnes, 1300 CHF payés en TWINT simulé) : remboursée 300 CHF à la main, puis annulée (« Imprévu à la cave »), 1000 CHF rendus automatiquement. Net de la cave pour ce paiement : 0. Les deux mouvements restent dans « Paiements » de décembre (1300 encaissé, 1300 remboursé) : on ne peut pas les enlever.
- Offre « Soirée raclette et Cornalin » : passée en « Paiement complet en ligne » pour le test, **remise sur « Paiement sur place »** (contrôlé après l'enregistrement).
- Aucun créneau bloqué, aucune fermeture, aucune offre créée.
- Note : j'ai fait un essai de réservation raté (2 personnes) puis deux réservations d'affilée côté visiteur ; la troisième a répondu « Vous avez déjà fait plusieurs réservations à l'instant. Réessayez plus tard ou appelez la cave. » (limite anti-robots, sans doute commune aux testeurs).
