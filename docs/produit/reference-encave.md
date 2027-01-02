# EnCave — Référence produit et plan d'implémentation

Dec 2, 2026 · @Sam

## 1. Le produit en bref

**EnCave est le gestionnaire de réservations des caves valaisannes** : dégustations, visites, événements et forfaits œnotouristiques. La cave saisit ses offres et ses disponibilités une seule fois. Les visiteurs réservent sur le site de la cave, par e-mail, par WhatsApp ou sur les portails ; tout arrive dans le même agenda, et un assistant IA traite les demandes.

- **Pour qui :** toutes les caves du Valais, du vigneron seul à la grande maison avec un bureau.
- **Promesse :** « Tes dégustations se remplissent sans que tu touches à l'agenda. »
- **Ce que ce n'est pas :** un portail de plus pour les touristes, ni un logiciel de cave ou de comptabilité.
- **Caves pilotes, dans l'ordre (D-148) :** Cave Ardévaz (Chamoson), la Cave du Portail (Fully), Pierre-Elie Carron. Aucune n'a encore dit oui.

**Statut de ce document.** C'est la référence du produit EnCave. Il remplace les versions précédentes : la place de marché œnotouristique (V3), le « bureau virtuel » centré sur les newsletters, et le « Vitisoft suisse » comme point de départ. Ces idées ne sont pas perdues : elles sont replacées plus loin dans la roadmap (rangs 3 à 5).

L'étude de marché et le scan qui fondent ces choix sont dans un document séparé : [EnCave — Étude de marché et roadmap](https://claude.ai/artifact/XQiSPUi21JY2FANKPRKF5K).

## 2. Pourquoi ce produit

Deux sources : le scan de 224 sites de caves valaisannes (2 décembre 2026) et le retour de Julien à la Maison Gilliard.

| Constat | Chiffre |
| --- | --- |
| Caves qui proposent des dégustations | 141 sur 224 (63 %) |
| Caves avec un outil de réservation en ligne | 12 (5 %) |
| Caves qui renvoient vers « sur rendez-vous », un formulaire, un e-mail ou le téléphone | 92 |
| Sites qui annoncent des événements | 51 % |
| Sites WordPress / Wix | 49 % / 16 % |
| Caves sans outil de newsletter | 54 % |
| Sites avec une version allemande | 48 % |

- **Le besoin côté cave est large :** presque toutes gèrent leurs réservations à la main.
- **La double saisie est réelle :** la même offre est recopiée sur valais.ch, les offices du tourisme, swisswinevalais.ch, les Caves ouvertes, la fiche Google et, pour quelques grandes caves, GetYourGuide et Winalist. C'est le problème n° 1 cité par Julien.
- **Ce qui n'est pas prouvé :** qu'une cave paie pour cet outil. Julien est le seul témoignage direct, et il travaille dans une grande cave. Les portes de validation de la section 5 servent à lever ce doute.

## 3. Utilisateurs et parcours

| Utilisateur | Situation aujourd'hui | Ce qu'EnCave lui apporte | Où il l'utilise |
| --- | --- | --- | --- |
| **Vigneron seul** | Réservations par téléphone et e-mail, notées dans un carnet ou Outlook. Veut être à la vigne. | Un agenda qui se remplit seul, des réponses préparées, une liste du jour. | Téléphone : WhatsApp et la liste du jour |
| **Bureau de cave** (une personne ou plus à l'administration) | Plusieurs canaux, plusieurs portails, annulations et remboursements à la main. | Un seul agenda pour tous les canaux, la saisie unique des offres, le suivi des groupes. | Ordinateur : le back-office |
| **Visiteur** (particulier, groupe, entreprise) | Doit appeler ou écrire, attend une réponse, souvent en allemand. | Réserve en deux minutes, dans sa langue, reçoit confirmation et rappel. | Le site de la cave, un portail, e-mail ou WhatsApp |

### Parcours type d'une réservation

1. Le visiteur trouve la cave (Google, valais.ch, Instagram, bouche-à-oreille).
2. Il réserve : sur le site de la cave via le module EnCave, ou il écrit par e-mail ou WhatsApp.
3. EnCave vérifie les places, inscrit la réservation et envoie la confirmation. Selon le réglage de l'offre, la cave valide d'abord.
4. La veille, le visiteur reçoit un rappel. Le matin, la cave voit sa liste du jour.
5. Le jour J, la cave coche l'arrivée.
6. Le lendemain, le visiteur reçoit un remerciement et une invitation à laisser un avis.

### Parcours type d'une cave qui démarre

1. La cave dicte ou saisit ses offres (une dégustation standard suffit pour commencer).
2. Elle indique ses créneaux et relie son agenda Outlook ou Google.
3. Elle colle le module sur son site, ou utilise la page de réservation hébergée.
4. Elle relie sa boîte e-mail et son WhatsApp professionnel pour que l'assistant traite les demandes.

## 4. Périmètre et principes

### Ce qu'EnCave fait

- Gérer les offres, les disponibilités et les réservations d'une cave.
- Permettre au visiteur de réserver sur le site de la cave.
- Centraliser les demandes par e-mail et WhatsApp, et y répondre avec l'aide de l'IA.
- Plus tard : publier les offres sur les portails, relancer les visiteurs, relier la vente de vin.

### Ce qu'EnCave ne fait pas

- Pas de portail EnCave pour les touristes au départ. Il pourra venir quand assez de caves auront leur agenda dans EnCave.
- Pas de gestion de chambres ni de nuitées au rang 1. Un week-end se vend comme une offre à prix fixe (hypothèse à confirmer).
- Pas de registre de cave, de traçabilité ni de comptabilité : d'autres logiciels suisses le font déjà.
- Pas de site web ni de boutique en ligne à la place de ceux de la cave.

### Principes produit

Ce que chaque principe change quand on construit : `docs/PRODUCT.md`. Mêmes numéros.

1. **Un espace par cave.** Chaque cave a son agenda, ses offres et ses contacts. Rien n'est partagé entre caves.
2. **Saisir une fois.** Une offre ou une disponibilité saisie dans EnCave ne se ressaisit nulle part ailleurs.
3. **Se brancher sur l'existant.** La cave garde son site, son agenda, sa boîte e-mail.
4. **Français, allemand, anglais partout** côté visiteur. Le back-office est en français et en allemand.
5. **Le téléphone d'abord.** Tout ce que fait un vigneron seul doit être possible depuis son téléphone.
6. **L'IA propose, la cave décide.** Rien ne part vers un client sans validation, tant que la cave n'a pas choisi le mode automatique pour ce type de message.
7. **Simple avant complet.** Une cave doit pouvoir prendre sa première réservation le jour de son inscription.

## 5. Roadmap

La roadmap avance par objectifs, sans dates. On ne passe au rang suivant que si la porte de validation est franchie.

| Rang | Objectif | Epics | Porte pour passer au suivant |
| --- | --- | --- | --- |
| **1** | Gestionnaire de réservations | E1 à E8 | 5 caves paient et utilisent l'agenda chaque semaine |
| **2** | Diffusion vers les portails | E9 à E11 | Une cave publie sur 3 canaux sans ressaisie ; 15 caves payantes |
| **3** | Faire revenir les visiteurs | E12 à E15 | Les caves envoient au moins une campagne par trimestre |
| **4** | Relier à la vente de vin | E16 à E18 | Des ventes attribuées à une relance EnCave |
| **5** | Bureau complet | À définir avec les caves clientes | — |

**Deux validations distinctes au rang 1 (D-121).** La *validation fonctionnelle* : les cinq caves fondatrices, gratuites pendant le pilote (trois mois au moins, D-127), prouvent que le produit marche chez de vraies caves. La *validation commerciale* : une cave compte comme payante seulement quand elle paie effectivement. La porte du rang 1 est commerciale : cinq caves payantes qui utilisent réellement l'agenda chaque semaine. Une cave fondatrice encore gratuite ne compte pas pour la porte ; elle compte dès qu'elle paie, après ses trois mois (D-127).

### Rang 1 en quatre livraisons

| Livraison | Epics | Ce que la cave peut faire à la fin |
| --- | --- | --- |
| **L1** | E1 Catalogue, E2 Calendrier, E3 Réservations, E4 Notifications | Gérer toutes ses réservations dans EnCave, saisies à la main |
| **L2** | E5 Module pour le site | Laisser les visiteurs réserver seuls |
| **L3** | E6 Assistant e-mail et WhatsApp, E7 Jour J et suivi | Laisser l'IA traiter les demandes et le suivi |
| **L4** | E8 Paiement en ligne | Encaisser et rembourser automatiquement |

### Vue d'ensemble des 18 epics

| # | Epic | Rang |
| --- | --- | --- |
| E1 | Catalogue d'offres | 1 |
| E2 | Calendrier et disponibilités | 1 |
| E3 | Réservations | 1 |
| E4 | Notifications | 1 |
| E5 | Module pour le site | 1 |
| E6 | Assistant e-mail et WhatsApp | 1 |
| E7 | Jour J et suivi | 1 |
| E8 | Paiement en ligne | 1 |
| E9 | Fiche Google | 2 |
| E10 | Portails locaux | 2 |
| E11 | GetYourGuide et Winalist | 2 |
| E12 | Fichier visiteurs | 3 |
| E13 | Newsletter | 3 |
| E14 | Promotion des événements | 3 |
| E15 | Bons cadeaux | 3 |
| E16 | Connecteur boutique | 4 |
| E17 | Relance d'achat | 4 |
| E18 | Statistiques | 4 |

L'amélioration continue n'a pas de rang : les retours des caves pilotes réordonnent les rangs 3 à 5.

## 6. Rang 1, livraison 1 : epics E1 à E4

Chaque epic suit la même forme : le but, les fonctionnalités numérotées, les règles de gestion, les critères d'acceptation et ce qui est laissé pour plus tard.

### E1 — Catalogue d'offres

**But.** La cave décrit ce qu'elle vend, une fois, dans un format que tous les canaux réutilisent.

**Fonctionnalités**

- **E1.1** Créer, modifier, dupliquer, archiver une offre.
- **E1.2** Choisir le type : dégustation, visite, événement daté, groupe sur mesure, forfait.
- **E1.3** Définir le prix : par personne, forfait par groupe, gratuit, ou « sur devis ». Tarif enfant optionnel.
- **E1.4** Définir la durée, le nombre de personnes minimum et maximum, les langues proposées.
- **E1.5** Ajouter des options payantes (planchette, raclette, bouteille offerte). Le visiteur relit celles qu'il a prises dans ses messages et sur son lien personnel, dans sa langue.
- **E1.6** Ajouter des photos, le lieu de rendez-vous et les informations pratiques (accès, parking, accessibilité). Le visiteur lit ces informations dans le détail de la visite, dans sa confirmation, son rappel et l'avis de modification, et sur son lien personnel jusqu'au soir de la visite. Elles restent telles que la cave les a écrites, en français ; un visiteur allemand ou anglais est prévenu dans sa langue.
- **E1.7** Rédiger le titre et la description en français ; l'IA propose l'allemand et l'anglais, la cave relit.
- **E1.8** Dicter une offre par message vocal : l'IA remplit la fiche, la cave valide.
- **E1.9** Choisir pour chaque offre le mode de confirmation (immédiate ou validation par la cave) et le délai minimum avant réservation. Pour un événement, la cave choisit elle-même : rien n'est coché d'avance (D-179).
- **E1.10** Définir les conditions d'annulation de l'offre (par exemple : gratuite jusqu'à 24 heures avant).

**Règles de gestion**

- Une offre n'est réservable que si elle est publiée et qu'elle a au moins un créneau à venir.
- Archiver une offre ne supprime pas ses réservations passées ni à venir.
- Une offre modifiée ailleurs entre-temps (autre onglet, autre personne) n'est jamais écrasée : l'enregistrement est refusé, la saisie reste à l'écran et la fiche propose de recharger la dernière version.
- Les prix sont en CHF, TVA incluse.
- Une langue peut arriver après la publication (D-141) : dès que son texte est relu et qu'il a un titre, « Enregistrer » la publie, et le message le dit. Aucune langue publiée n'est retirée ensuite par EnCave, sauf si la cave refait le deuxième pas de l'inscription en changeant le français : la langue revient quand elle la relit ; un texte à relire n'est jamais montré, le visiteur lit alors le français.
- La cave règle ses langues dans Réglages, « Page de la cave » (le français reste toujours). Quand elle en ajoute une, ses offres publiées dont le texte est déjà relu s'affichent aussi dans cette langue.
- La cave donne ses jours d'ouverture à l'inscription et les change au même endroit. Dans une nouvelle offre, « Mes jours d'ouverture » les coche d'un toucher ; aucun jour n'y est coché d'avance (D-171). Aux premiers pas, les horaires de la première offre partent de ces jours (D-099).

**Critères d'acceptation**

- Une cave crée sa première offre en moins de 5 minutes, au clavier ou à la voix.
- La fiche existe dans les trois langues avant publication, ou la cave a choisi explicitement de ne publier que certaines langues.

**Plus tard.** Codes promo, tarifs saisonniers, forfaits en plusieurs étapes.

### E2 — Calendrier et disponibilités

**But.** La cave dit quand chaque offre est possible, et voit tout son planning au même endroit.

**Fonctionnalités**

- **E2.1** Créneaux réguliers par offre. La cave relit sa grille en une phrase : « Du mardi au samedi à 10 h et à 15 h ».
- **E2.2** Dates ponctuelles pour les événements.
- **E2.3** Mode « sur demande » : pas de créneau fixe, le visiteur propose une date, la cave valide.
- **E2.4** Fermetures et exceptions (vendanges, vacances, jours fériés). En retirer une demande une confirmation. Une fermeture n'annule aucune réservation : chaque visiteur qui tombe dans ces jours est listé avec son état (« À prévenir », « À appeler », « Demande », « Paiement en cours », « Envoi en cours », « Prévenu le… », « Pas parti »). La cave coche ceux qu'elle prévient, ajoute un mot si elle veut, relit le message dans chaque langue, puis l'envoie. Sans e-mail, elle appelle et le note. Rien n'est annulé ni remboursé d'office.
- **E2.5** Vues jour, semaine et mois, avec les places prises et restantes.
- **E2.6** Synchronisation avec Outlook et Google Agenda, dans les deux sens : un rendez-vous personnel bloque le créneau, une réservation EnCave apparaît dans l'agenda. *(Développée après E3, par abonnement iCal : D-061.)*
- **E2.7** Bloquer un créneau à la main en un geste depuis le téléphone.

**Règles de gestion**

- Deux offres peuvent partager la même capacité (un seul carnotzet, une seule personne pour accueillir). Au rang 1, la règle est simple : la cave indique quelles offres ne peuvent pas avoir lieu en même temps.
- Une fermeture l'emporte sur un créneau régulier.
- Toutes les heures sont affichées en heure suisse.
- Le lien d'agenda des réservations (E2.6) est secret et propre à chaque cave. Quand elle le refait, l'ancien cesse de marcher ; une mise à jour d'EnCave ne le change jamais.

**Critères d'acceptation**

- Un rendez-vous ajouté dans Outlook rend le créneau indisponible dans EnCave en moins de 5 minutes.
- Aucune double réservation possible sur un créneau complet, quel que soit le canal.

**Plus tard.** Gestion fine des ressources (salles, personnel), capacité variable selon la saison.

### E3 — Réservations

**But.** Créer, suivre, modifier et annuler une réservation, quel que soit le canal d'origine.

**Fonctionnalités**

- **E3.1** Saisie manuelle par la cave en moins de 30 secondes (après un appel ou une visite). Si le réseau coupe, la saisie reste à l'écran et l'écran dit que la réservation n'est pas confirmée ; réessayer n'enregistre jamais deux fois, et la fiche signale une réservation déjà enregistrée au premier envoi. Si la cave a mis un autre visiteur, jour, heure ou offre entre les deux envois, l'écran le dit et montre la première réservation : rien ne se perd.
- **E3.2** Calcul automatique des places restantes.
- **E3.3** Statuts : demandée, confirmée, annulée par le visiteur, annulée par la cave, venue, absente.
- **E3.4** Fiche de réservation : offre, date, nombre d'adultes et d'enfants, langue, options, remarques, canal d'origine.
- **E3.5** Fiche du visiteur : nom, e-mail, téléphone, langue, historique de ses réservations.
- **E3.6** Modifier une réservation (date, nombre de personnes), avec contrôle des places.
- **E3.7** Annuler, avec motif, et prévenir le visiteur. Le motif « Doublon ou erreur de saisie » annule sans rien envoyer au visiteur, et le toast le dit (D-068). Refuser une demande jamais confirmée envoie un message qui parle de la demande, pas d'une réservation annulée, sauf si la cave a réécrit son message d'annulation. Le mot de la cave part tel quel, sans traduction.
- **E3.8** Demandes de groupe ou sur mesure : la demande arrive comme « à chiffrer », la cave répond avec un prix, le visiteur accepte.
- **E3.9** Liste et recherche des réservations, avec filtres par date, offre et statut.

**Règles de gestion**

- Une réservation en mode « validation par la cave » bloque les places pendant 48 heures. Sans réponse, la cave reçoit un rappel, une fois, tant que la visite est à venir ; un prix envoyé attend le visiteur et ne se rappelle pas à la cave. Si la visite est le lendemain, le résumé du soir le dit ; la cave qui a coupé le résumé reçoit le rappel la veille, si elle a gardé l'alerte des demandes (D-184). La réservation n'est jamais annulée automatiquement sans que la cave soit prévenue. Si la visite commence avant la fin de ce délai, le visiteur lit que la cave répond avant la visite, sans délai chiffré.
- Une réservation ne peut pas dépasser la capacité, sauf si la cave force la saisie manuelle.
- **Heure libre.** La cave peut noter une visite à une heure ou un jour hors des horaires de l'offre, jusqu'à deux ans d'avance. Les places se comptent à cette heure exacte ; jour fermé, offre incompatible et rendez-vous d'un agenda relié demandent toujours de forcer. Cette heure n'est jamais proposée au visiteur ni par l'assistant, et l'agenda la marque « Hors horaires ». L'heure notée ne change jamais d'elle-même. Si la visite en chevauche une autre de la même offre, la saisie le dit sans rien bloquer, sauf entre deux heures des horaires de l'offre.
- **Demande et réservation.** Inscrire la réservation d'une demande règle la demande, même déjà répondue (D-199). Si elle a déjà une réservation qui tient, l'écran la montre avant d'en noter une deuxième, sans l'interdire : un groupe se répartit parfois sur deux heures. Si la première est annulée ou jamais payée, la demande suit celle qui tient (D-200, D-202). Si le total annoncé au visiteur a changé quand la cave inscrit la demande, elle voit les deux montants avant, et la réservation s'inscrit au prix du jour (D-198).
- Chaque changement de statut est daté et attribué (visiteur, cave, assistant).

**Critères d'acceptation**

- La cave retrouve n'importe quelle réservation en moins de 10 secondes.
- L'historique d'une réservation montre qui a fait quoi et quand.

**Plus tard.** Liste d'attente, réservations récurrentes pour les entreprises.

### E4 — Notifications

**But.** Le visiteur et la cave savent toujours où en est une réservation, sans que personne n'écrive de message.

**Fonctionnalités**

- **E4.1** E-mail de confirmation au visiteur, dans sa langue, avec le lieu, l'heure et un fichier d'agenda. La cave qui recopie son carnet peut s'en passer (« Ne pas envoyer de confirmation ») ; le rappel, les changements et l'annulation partent ensuite comme d'habitude.
- **E4.2** Rappel la veille.
- **E4.3** Lien personnel pour modifier ou annuler, selon les conditions de l'offre. Jusqu'au soir de la visite, il donne aussi le téléphone de la cave, à toucher pour appeler, et les informations pratiques : un client en retard les retrouve. La cave le règle au premier pas de l'inscription (facultatif) ou dans Réglages, Messages : un seul numéro, complet.
- **E4.4** Alerte à la cave pour chaque nouvelle réservation, modification ou annulation : par e-mail, et par WhatsApp si elle le souhaite. Pour une nouvelle réservation, l'e-mail donne aussi le téléphone et l'e-mail du visiteur, ses options et sa remarque.
- **E4.5** Résumé quotidien pour la cave, la veille au soir : qui vient demain, avec les options et les remarques. Rien ne part si demain n'a ni réservation confirmée ni demande.
- **E4.6** Modèles de messages personnalisables, avec le nom et le ton de la cave.
- **E4.9** Message « Fermeture de la cave » : envoyé seulement quand la cave le demande depuis ses fermetures (E2.4), dans la langue du visiteur, sans lien pour annuler ; il répond à l'e-mail ou appelle. Une demande ou un paiement en cours ne le reçoit jamais. Un visiteur prévenu ne reçoit pas le rappel de la veille ; les autres le gardent. Un double toucher n'envoie qu'un message.
- **E4.7** Alerte sur le téléphone : EnCave s'installe sur l'écran d'accueil et prévient dès qu'une réservation ou une demande arrive du site, ou qu'un visiteur annule (D-170). Un toucher l'ouvre ; pour une demande, sauf groupe ou devis (section 11), les caves qui ont l'assistant (E6, formule Cave) y trouvent une réponse préparée à relire. Maquette validée, à construire (D-145, D-152, D-181). **Déjà en place :** une réservation ou une demande prise sur le site porte la pastille « Nouvelle » dans la liste, l'agenda et « Aujourd'hui », jusqu'à ce qu'une personne de la cave, accueil compris, ouvre sa fiche ou la confirme. Celles que la cave saisit ne la portent jamais.
- **E4.8** Bilan du mois : le premier du mois, un e-mail court à la cave avec les réservations et les personnes attendues, la part arrivée sans appel, celles prises le soir ou le dimanche, les langues, les réponses préparées par l'assistant, le délai pour répondre et les absents. Une tâche du soir manquée se rattrape jusqu'au 3. La cave l'arrête dans Réglages, Messages (D-145, D-158, D-160).

**Règles de gestion**

- Les messages aux visiteurs partent au nom de la cave, pas au nom d'EnCave. Le bilan du mois, que la cave reçoit, part au nom d'EnCave (D-158).
- **E-mail contrôlé.** La cave ne peut pas enregistrer une adresse e-mail ou un téléphone incomplets, ni à la saisie ni dans la fiche du visiteur. Le champ unique accepte les deux à la fois. Pour un visiteur connu, EnCave complète ce qui manque et ne remplace jamais ce que la fiche contient.
- **Message non parti.** « À faire » montre chaque message que le service d'envoi a refusé ou n'a pas pris, tant que sa visite est à venir et que le message a encore un sens (un accusé de réception ne compte plus une fois la visite confirmée, ni un prix ou un changement remplacé par un nouveau) ; un remboursement reste jusqu'à ce que ce soit réglé. Un e-mail corrigé dans sa fiche fait repartir le message ; « C'est réglé » l'arrête pour de bon. EnCave ne renvoie rien vers une visite passée, sauf le merci et l'avis de remboursement. Une adresse bien formée mais fausse (`gmial.com`), qui rebondit après l'envoi, n'est pas encore détectée. L'accueil ne voit pas ces lignes.
- Aucun message promotionnel dans les notifications de service.
- Pas de rappel pour une réservation prise moins de 24 heures avant.
- L'alerte sur le téléphone ne montre jamais le nom du visiteur. Elle s'ajoute à l'e-mail, elle ne le remplace pas.
- Le bilan ne montre que des chiffres comptés. Un chiffre sous 3 ne s'affiche pas, et rien ne part quand le mois a moins de 3 réservations en ligne et moins de 3 visites (D-158) ; pas d'« heures gagnées » estimées, pas de comparaison avec une autre cave.

**Critères d'acceptation**

- La confirmation arrive en moins d'une minute.
- Un visiteur germanophone ne reçoit aucun texte en français, sauf ce que la cave a écrit elle-même (mot ou motif d'annulation, option pas encore traduite, informations pratiques). Ces textes sont annoncés dans sa langue : « Nachricht des Weinkellers, auf Französisch: » pour le mot, « Praktische Informationen, auf Französisch: » pour les informations pratiques.
- L'alerte arrive en moins d'une minute sur un iPhone et un Android réels.
- Chaque chiffre du bilan se retrouve en comptant à la main sur la cave de démonstration.

**Plus tard.** Rappels par SMS et WhatsApp au visiteur.

## 7. Rang 1, livraisons 2 à 4 : epics E5 à E8

### E5 — Module pour le site (livraison 2)

**But.** Le visiteur réserve seul, sur le site de la cave, sans quitter ce site.

**Fonctionnalités**

- **E5.1** Un code à coller, qui fonctionne sur WordPress, Wix et un site en HTML simple.
- **E5.2** Deux formes : un bouton « Réserver » qui ouvre une fenêtre, ou le calendrier affiché dans la page.
- **E5.3** Parcours du visiteur en quatre étapes : choisir l'offre, choisir la date et l'heure, indiquer le nombre de personnes et les options, laisser ses coordonnées.
- **E5.4** Affichage en français, allemand ou anglais selon la langue du site ou du navigateur.
- **E5.5** Aux couleurs de la cave (couleur principale, logo).
- **E5.6** Une page de réservation hébergée par EnCave, pour les caves sans site et pour le lien Instagram ou un code QR à la cave.
- **E5.7** Case d'accord pour recevoir des nouvelles de la cave, non cochée par défaut.
- **E5.8** Protection contre les robots et les réservations abusives.

**Règles de gestion**

- Le module n'affiche que les créneaux réellement disponibles au moment de l'affichage, et revérifie au moment de valider.
- Il fonctionne sur téléphone d'abord : plus de la moitié des visiteurs réserveront depuis un mobile (hypothèse).
- Il ne ralentit pas le site de la cave.

**Critères d'acceptation**

- Une cave sans connaissance technique installe le module en suivant un guide de moins de 5 étapes par plateforme.
- Un visiteur réserve en moins de 2 minutes sur téléphone.
- Testé sur les trois familles de sites du scan : WordPress, Wix, HTML simple.

**Plus tard.** Extension WordPress officielle, application Wix, module Shopify.

### E6 — Assistant e-mail et WhatsApp (livraison 3)

**But.** Toutes les demandes arrivent au même endroit, et l'assistant fait le travail de réponse et de saisie.

**Fonctionnalités**

- **E6.1** Relier la boîte e-mail de la cave (Gmail, Outlook) et son WhatsApp professionnel.
- **E6.2** Reconnaître une demande de réservation parmi les messages entrants, et ignorer le reste.
- **E6.3** Extraire la date souhaitée, le nombre de personnes, la langue et les demandes particulières.
- **E6.4** Vérifier les disponibilités et rédiger une réponse dans la langue du visiteur, avec un ou plusieurs créneaux proposés.
- **E6.5** Présenter le brouillon à la cave : valider, corriger ou refuser d'un geste. Écrit dans une autre langue, il se lit aussi en français, avant l'envoi et après, tant que la cave n'a pas corrigé la traduction. Elle corrige en français, l'assistant refait la traduction et la montre avant l'envoi (D-179).
- **E6.6** Inscrire la réservation dès que le visiteur confirme.
- **E6.7** Saisie à la voix par le vigneron : « ajoute 6 personnes samedi 15h, groupe Müller ».
- **E6.8** Une vraie conversation avec le vigneron : il demande comme à un collègue (« on a des réservations bientôt ? »), l'assistant se souvient, questionne et cherche dans EnCave. Il prépare, la cave valide (D-143).
- **E6.9** Boîte de réception unique dans le back-office : toutes les demandes, leur état, leur réponse. Quand il n'y a plus de message à traiter, elle signale les demandes de réservation du site qui attendent et y mène.

**Règles de gestion**

- Rien ne part sans validation de la cave, sauf si elle a activé le mode automatique pour ce type de message (voir section 11).
- L'assistant ne promet jamais un prix, un rabais ou une disponibilité qui ne sont pas dans EnCave.
- Une demande que l'assistant ne comprend pas est transmise à la cave telle quelle, avec la mention « à traiter à la main ».
- Les messages sans rapport avec une réservation ne sont ni lus en détail ni conservés par EnCave.

**Critères d'acceptation**

- Sur un jeu de 100 demandes réelles en français, allemand et anglais, l'assistant extrait correctement la date et le nombre de personnes dans au moins 95 cas, et ne confirme jamais un créneau complet. Pour la cave pilote, ce jeu se réunit à l'usage : l'assistant y tourne en brouillon, la cave relit et envoie (D-147).
- Entre l'arrivée d'une demande et le brouillon présenté à la cave : moins de 2 minutes.

**Plus tard.** Appels téléphoniques, Instagram et Messenger, mode automatique étendu.

### E7 — Jour J et suivi (livraison 3)

**But.** Bien accueillir, puis garder le lien.

**Fonctionnalités**

- **E7.1** Liste du jour sur téléphone : heure, offre, nom, nombre de personnes, langue, remarques.
- **E7.2** Cocher l'arrivée ou l'absence d'un geste.
- **E7.3** Ajouter une note après la visite (ce qu'ils ont aimé, ce qu'ils ont acheté).
- **E7.4** Message de remerciement le lendemain, dans la langue du visiteur.
- **E7.5** Invitation à laisser un avis Google, avec le lien direct.
- **E7.6** Ajout de visiteurs de dernière minute, sans réservation préalable. Renvoyé après une coupure, le même groupe n'est compté qu'une fois (D-204).
- **Accepté, pas encore à construire : le souvenir de dégustation** (D-154). Il s'essaie d'abord à la main. Accord du visiteur, relecture par la cave, texte distinct de la note E7.3, maquette validée par Sam avant tout code.

**Règles de gestion**

- Pas de message de suivi aux visiteurs marqués absents.
- Une seule invitation à laisser un avis par visiteur et par année.

**Critères d'acceptation**

- La liste du jour s'ouvre en moins de 3 secondes, même avec peu de réseau.

**Plus tard.** Vente à la cave rattachée à la visite (rang 4).

### E8 — Paiement en ligne (livraison 4)

**But.** Encaisser à la réservation et rembourser sans travail manuel.

**Fonctionnalités**

- **E8.1** Par offre, la cave choisit : sans paiement, paiement sur place, acompte, ou paiement complet en ligne.
- **E8.2** Moyens de paiement : Twint et cartes.
- **E8.3** Remboursement automatique selon les conditions d'annulation de l'offre.
- **E8.4** Remboursement manuel par la cave, total ou partiel.
- **E8.5** Reçu envoyé au visiteur ; relevé mensuel pour la cave, exportable pour sa comptabilité.
- **E8.6** L'argent arrive directement sur le compte de la cave.
- **E8.7** Une cave qui ne peut pas encore encaisser en ligne ni relier son compte ne voit ni « Paiements », ni « Encaisser en ligne », et une nouvelle offre ne lui propose que « sans paiement » et « sur place ». Une offre déjà réglée sur un paiement en ligne garde son choix.

**Règles de gestion**

- EnCave ne détient jamais l'argent des visiteurs : il transite par un prestataire de paiement agréé.
- Une réservation avec paiement obligatoire n'est confirmée qu'une fois le paiement reçu ; les places sont tenues 15 minutes pendant le paiement.
- En cas d'annulation par la cave, le remboursement est toujours intégral.
- Un remboursement manuel renvoyé après une coupure, ou fait par deux collègues, ne part pas deux fois : si le montant payé a changé depuis l'affichage, rien ne part et la fiche montre les montants à jour (D-202).

**Critères d'acceptation**

- Un remboursement prévu par les conditions part sans intervention de la cave.
- Le relevé mensuel correspond au centime près aux versements reçus.

**Prestataire.** Stripe Connect, un compte par cave, sans commission EnCave (D-079, D-083). En mode test ; le passage en réel est dans `docs/technique/bascule-reel.md`.

## 8. Rangs 2 à 5

Ces epics sont décrits au niveau du périmètre. Ils seront détaillés comme ceux du rang 1 au moment de les lancer, avec les retours des caves pilotes.

### Rang 2 — Diffusion vers les portails

Objectif : la cave saisit une offre et ses disponibilités une fois, EnCave les publie partout. C'est ce qui rend EnCave difficile à remplacer.

| # | Epic | Périmètre |
| --- | --- | --- |
| E9 | Fiche Google | Horaires, offres et événements mis à jour depuis EnCave ; lien « Réserver » vers le module ; réponses aux avis préparées par l'IA. La cave relie sa fiche et relit avant la première publication ; en attendant l'accès Google, EnCave prépare tout et la cave colle (D-114, plan : `docs/produit/plans/e9-fiche-google.md`) |
| E10 | Portails locaux | valais.ch, offices du tourisme (dont Sierre Tourisme), swisswinevalais.ch, Caves ouvertes du Valais. Là où il n'y a pas de connexion possible : fiche prête à envoyer et rappel à chaque changement |
| E11 | GetYourGuide et Winalist | Disponibilités envoyées, réservations reçues dans l'agenda EnCave ; pour les caves qui y sont déjà |

### Rang 3 — Faire revenir les visiteurs

Objectif : chaque réservation laisse un contact ; EnCave aide la cave à s'en servir.

| # | Epic | Périmètre |
| --- | --- | --- |
| E12 | Fichier visiteurs | Tous les contacts, leur langue, leurs visites, leur accord ; import du fichier Excel existant (cette part avance dans la v2, après essai, D-208) ; groupes (particuliers, restaurants, entreprises) |
| E13 | Newsletter | Rédigée par l'IA en français et en allemand à partir d'un vocal ; envoyée depuis EnCave ; connecteur Mailchimp pour les caves qui l'utilisent |
| E14 | Promotion des événements | Un événement créé produit le post Instagram et Facebook, l'invitation aux anciens visiteurs et la mise à jour de la fiche Google |
| E15 | Bons cadeaux | Vente en ligne d'un bon pour une offre, code unique, utilisation à la réservation |

### Rang 4 — Relier à la vente de vin

Objectif : montrer ce qu'une dégustation rapporte, et relancer au bon moment.

| # | Epic | Périmètre |
| --- | --- | --- |
| E16 | Connecteur boutique | WooCommerce d'abord (36 % des caves), puis Wix Stores et Shopify : vins, prix, commandes, rattachés au visiteur |
| E17 | Relance d'achat | Une part avance dans la v2, après essai (D-188), puis pour les clients que la cave a déjà (D-208). Message personnalisé selon ce que le visiteur a goûté ou acheté (« la nouvelle Petite Arvine est sortie ») |
| E18 | Statistiques | Remplissage, chiffre d'affaires par offre et par canal, ventes après visite, visiteurs qui reviennent. Le bilan du mois (E4.8) en montre une petite partie dès le rang 1 |

### Rang 5 — Bureau complet

Commandes, factures avec QR-facture, stock, export vers la comptabilité : le « Vitisoft suisse ». Le périmètre sera décidé avec les caves clientes, qui diront si elles le veulent. Les fiches de vin en français et en allemand, les réponses aux demandes commerciales et le résumé du lundi, imaginés plus tôt, trouvent leur place ici et au rang 3.

### Plus tard, sans rang

- Séjours avec chambres et nuitées.
- Annuaire public « réserver une dégustation en Valais », construit sur les disponibilités déjà dans EnCave.
- Extension à d'autres régions viticoles suisses, Vaud en premier (D-149, [[produit/jalons-suisse]]), puis aux brasseries et distilleries.

## 9. Objets métier et règles transverses

### Les objets

| Objet | Ce que c'est | Informations principales |
| --- | --- | --- |
| **Cave** | Le compte client d'EnCave | Nom, adresse, langues, couleurs, réglages, abonnement |
| **Utilisateur** | Une personne de la cave | Nom, rôle (propriétaire, bureau, accueil), contact |
| **Offre** | Ce que la cave vend | Type, textes en 3 langues, prix, durée, capacité, options, conditions |
| **Créneau** | Une occurrence datée d'une offre | Date, heure, capacité, places prises |
| **Réservation** | Un visiteur sur un créneau | Nombre de personnes, options, statut, canal, montant, historique |
| **Visiteur** | La personne qui réserve | Nom, contact, langue, accord marketing, historique |
| **Demande** | Un message entrant à traiter | Canal, contenu, état, réponse, réservation liée |
| **Paiement** | Un encaissement ou un remboursement | Montant, moyen, état, réservation liée |
| **Canal** | D'où vient la réservation | Site, e-mail, WhatsApp, téléphone, portail |

### Cycle de vie d'une réservation

1. **Demandée** : en attente de validation par la cave, ou de paiement.
2. **Confirmée** : les places sont acquises.
3. **Venue** ou **Absente** : renseigné le jour J.
4. **Annulée** : par le visiteur ou par la cave, avec motif. Possible depuis « demandée » ou « confirmée ».

### Règles transverses

- **Une seule vérité pour les places.** Tous les canaux lisent et écrivent le même compteur. C'est la règle la plus importante du produit.
- **Cloisonnement.** Une cave ne voit jamais les données d'une autre.
- **Rien de tapé ne se perd.** Quand le réseau coupe ou que la connexion expire, les formulaires où l'on écrit gardent la saisie. Réseau coupé, ils disent « ce n'est pas confirmé », car l'envoi est peut-être arrivé ; connexion expirée, « cet envoi n'est pas passé », avec « Se reconnecter ». Réessayer n'enregistre pas deux fois (D-198 à D-200, D-204, D-210). Les écrans qui ne le font pas encore et les cas rares sont dans `docs/tests-metier/points-ouverts.md`. La première offre d'une cave, même dictée, se lit en entier avant de partir en ligne, et réessayer n'en crée pas une deuxième (D-210).
- **Traçabilité.** Toute action sur une réservation, une offre ou un message envoyé est datée et attribuée.
- **Langue.** La langue du visiteur est mémorisée à la première réservation et s'applique à tous ses messages.
- **Rôles.** Le propriétaire règle tout ; le bureau gère offres, réservations et messages ; l'accueil voit la liste du jour et coche les arrivées.
- **Suppression.** Une cave peut exporter toutes ses données et fermer son compte.
- **Aide.** « Un souci ? », dans « Plus » au téléphone et en bas du menu à l'ordinateur, donne à toute l'équipe de quoi joindre EnCave : téléphone, WhatsApp ou e-mail, avec le délai de réponse. Le contact vient de la configuration ; sans contact, rien ne s'affiche. La cave de démonstration, ouverte à tous, ne montre que l'e-mail.

## 10. Intégrations

Principe : chaque intégration est un connecteur indépendant, réutilisable. L'ordre suit ce que le scan a trouvé chez les caves.

| Rang | Intégration | Sert à | Epic | État |
| --- | --- | --- | --- | --- |
| 1 | Outlook et Google Agenda | Bloquer les créneaux, afficher les réservations | E2 | En ligne, par abonnement iCal (D-100) |
| 1 | E-mail d'envoi | Confirmations et rappels au nom de la cave | E4 | Brevo, en mode test (D-064, D-082) |
| 1 | WordPress, Wix, HTML | Afficher le module de réservation | E5 | En ligne : code à coller, pas de connexion |
| 1 | Gmail et Outlook (lecture) | Recevoir les demandes | E6 | Pas reliés : la cave colle le message. D'abord le transfert vers une adresse EnCave ; l'API de Gmail demande un contrôle chaque année (D-178) |
| 1 | WhatsApp professionnel | Recevoir les demandes, parler au vigneron | E6 | Codé, dormant jusqu'à l'application Meta d'EnCave (D-113) ; conversations facturées par Meta |
| 1 | Prestataire de paiement | Twint, cartes, remboursements | E8 | Stripe Connect, en mode test (D-079, D-083) |
| 2 | Fiche Google | Horaires, offres, avis | E9 | API Business Profile, gratuite ; accès à demander par Sam (`docs/technique/acces-api-google-business.md`) |
| 2 | valais.ch, offices du tourisme, Caves ouvertes | Publier les offres | E10 | Aucune interface publique trouvée : à vérifier avec chaque organisme |
| 2 | GetYourGuide, Winalist | Synchroniser les disponibilités | E11 | Réservé aux systèmes partenaires : conditions à vérifier |
| 3 | Mailchimp, Brevo | Envoyer aux listes existantes | E13 | Interfaces publiques |
| 3 | Instagram et Facebook | Publier posts et événements | E14 | Validation par Meta à prévoir |
| 4 | WooCommerce, Wix Stores, Shopify | Vins, commandes, clients | E16 | Interfaces publiques |
| 5 | Comptabilité (Bexio d'abord), banque, La Poste | Factures, paiements, envois | Rang 5 | À préciser |

### Ce qu'il faut vérifier tôt

1. **WhatsApp.** Délai et conditions pour obtenir un compte professionnel validé, et coût par conversation. C'est le point le plus long à obtenir au rang 1 : à lancer dès le début de la livraison 1.
2. ~~**Lecture des e-mails**~~ : vérifié le 28.12.2026 (D-178). Google demande un contrôle de sécurité chaque année : six semaines, sans doute 540 à 675 $ (prix non confirmé). On commence par le transfert, sans contrôle ([[recherche/lire-les-emails-2026-12-28]]).
3. ~~**Prestataire de paiement**~~ : tranché, Stripe Connect (D-079). Reste TWINT, que Stripe valide cave par cave.
4. **Portails du rang 2.** Un échange avec Valais/Wallis Promotion et un office du tourisme dira si une connexion est possible ou s'il faut rester sur des fiches à envoyer.

## 11. Assistant IA

### Ce que fait l'assistant

| Rôle | Ce qu'il fait | Rang |
| --- | --- | --- |
| **Rédacteur** | Traduit et rédige les offres, les messages et plus tard les newsletters, dans le ton de la cave | 1 |
| **Réceptionniste** | Lit les demandes, propose des créneaux, prépare les réponses, inscrit les réservations | 1 |
| **Secrétaire du vigneron** | Comprend ses vocaux et ses questions (« qui vient demain ? ») | 1 |
| **Diffuseur** | Adapte une offre au format de chaque portail | 2 |
| **Chargé de relation** | Propose relances, invitations et campagnes | 3 et 4 |

### Trois niveaux d'autonomie, réglés par la cave

| Niveau | Ce que fait l'assistant | Par défaut pour |
| --- | --- | --- |
| **Brouillon** | Prépare, la cave valide chaque envoi | Tout, au démarrage |
| **Automatique simple** | Envoie seul les réponses sans risque (créneau libre sur une offre à confirmation immédiate, horaires, accès) | Rien : la cave l'active |
| **Toujours demander** | Ne propose même pas de réponse, transmet | Groupes, devis, réclamations, presse |

### Garde-fous

- L'assistant ne s'appuie que sur ce qui est dans EnCave : offres, prix, disponibilités, conditions. Il n'invente ni prix, ni rabais, ni créneau.
- Il ne confirme jamais un créneau sans avoir vérifié les places au moment de l'envoi.
- Avec un visiteur, il ne traite pas les sujets hors réservation : il les laisse à la cave. Avec la cave, il peut aussi donner un avis sur l'accueil et les offres, et aider à rédiger un message (D-143).
- En cas de doute sur la langue, la date ou le nombre de personnes, il pose la question au visiteur ou passe la main à la cave.
- Chaque message envoyé garde la trace de qui l'a validé : la cave ou le mode automatique.
- La cave peut couper l'assistant à tout moment ; les réservations continuent de fonctionner sans lui.

### Mesure de la qualité

- Un jeu de demandes réelles (français, allemand, anglais, dialecte écrit) sert de test avant chaque mise en production. Avant la première cave, chaque usage de l'IA est essayé en vrai ; les demandes réelles s'ajoutent ensuite à l'usage (D-147).
- Indicateurs suivis : part des brouillons envoyés sans correction, erreurs de date ou de nombre, délai de réponse.

## 12. Données, sécurité et socle technique

### Données et vie privée

- EnCave traite des données de visiteurs pour le compte des caves. La loi suisse sur la protection des données (nLPD) s'applique, et le RGPD pour les visiteurs venant de l'Union européenne.
- La cave reste responsable de ses données ; EnCave est son sous-traitant, avec un contrat qui le précise.
- Hébergement en Suisse ou dans l'Union européenne.
- Données collectées au strict nécessaire : nom, contact, langue, réservations. Pas de date de naissance ni d'adresse au rang 1.
- L'accord pour recevoir des nouvelles est séparé de la réservation, daté et conservé tant que le visiteur existe chez la cave (D-164).
- Un visiteur peut demander ses données ou leur suppression ; la cave le fait en un geste.
- Les messages lus par l'assistant ne servent pas à entraîner des modèles d'IA.
- Vente d'alcool : les offres s'adressent aux adultes ; la mention d'âge légal figure sur le module.

### Sécurité

- Cloisonnement strict entre caves, vérifié par des tests automatiques.
- Accès aux boîtes e-mail limité à la lecture des demandes et à l'envoi des réponses ; la cave peut le retirer à tout moment.
- Sauvegardes quotidiennes ; journal de toutes les actions sensibles.
- Aucune donnée de carte bancaire ne passe par EnCave.

### Socle technique

Ces choix sont tranchés par les agents de développement, pas par Sam. Ce qui est en place : `docs/technique/architecture.md`.

| Brique | Choix |
| --- | --- |
| Back-office et page de réservation | Application web hébergée sur Vercel : back-office du bureau pensé d'abord pour l'ordinateur, écrans du vigneron et page de réservation pensés d'abord pour le téléphone (D-086) |
| Module pour les sites | Un petit script autonome, sans dépendance au site de la cave |
| Données | Base de données gérée, hébergée en Europe, avec cloisonnement par cave |
| Assistant | Un modèle choisi par usage via OpenRouter, traité en Europe : Mistral 5 Flash à l'essai, Claude Haiku 5.5 en repli (D-042, D-129), avec les outils d'EnCave |
| Connecteurs | Un connecteur par service externe, réutilisable pour d'autres produits |
| Qualité | Tests écrits avant le code, maquettes complètes avant chaque epic |

### Méthode de livraison

1. Maquette complète de l'epic, validée par Sam.
2. Critères d'acceptation traduits en tests.
3. Développement par les agents, revue, mise en préproduction.
4. Essai avec la cave pilote, corrections, mise en production.

## 13. Modèle économique, indicateurs, risques

### Modèle économique

Formules décidées par Sam le 4.12.2026 (D-092) : un forfait mensuel par cave, sans commission sur les réservations. Les montants restent à confirmer par les premières caves (H-16).

| Formule | Promesse | Contenu | Prix |
| --- | --- | --- | --- |
| **Essentiel** | « Je suis organisé » | Offres traduites par l'IA (E1), agenda relié à Google et Outlook (E2), réservations (E3), messages au visiteur et rappel de la veille (E4), module, lien et QR code pour le site (E5), Jour J (E7) ; deux comptes | 90 CHF par mois |
| **Cave** | « Mon bureau tourne sans moi » | Essentiel + assistant e-mail et WhatsApp avec mode automatique (E6), paiement en ligne TWINT et acompte (E8), équipe sans limite | 190 CHF par mois |
| **Domaine** | « Je suis visible partout » | Cave + fiche Google, portails, GetYourGuide et Winalist (E9 à E11). Vendue seulement quand le rang 2 existe | 390 CHF par mois |

Ces prix comprennent la TVA (D-153).

- La frontière entre Essentiel et Cave est l'assistant : la promesse « tes agents au bureau », et le poste qui coûte en IA.
- Les epics du rang 3 (newsletter, bons cadeaux…) pourront se vendre en option.
- Repère : l'objectif de 10 000 CHF par mois correspond à environ 60 caves à 170 CHF en moyenne, soit un quart des caves valaisannes qui ont un site (224 sites scannés).
- **Les 5 premières caves (pilotes) : -50 % à vie** (D-093), gratuites et sans carte pendant au moins trois mois depuis leur mise en service ; la moitié prix vaut ensuite pour celles qui continuent (D-127), et se perd si la cave interrompt son abonnement (D-130). Tant qu'elles ne paient pas, elles valident le produit, pas le modèle économique (D-121). Les suivantes : essai de 30 jours sans carte, puis prix plein.
- **Page d'accueil** (D-185, D-192, D-193) : la formule Cave et son prix, Essentiel en une phrase, et l'offre des cinq premières caves, sans compter les places restantes. La formule Domaine et le contact avec Sam n'y sont pas : la cave s'inscrit seule.
- Pas de Stripe Climate (Sam, D-094).

### Indicateurs

| Indicateur | Ce qu'il dit | Cible au rang 1 |
| --- | --- | --- |
| Caves actives chaque semaine | Le produit sert vraiment (validation fonctionnelle) | 5, puis 15 |
| Caves qui paient et utilisent l'agenda chaque semaine | Le modèle économique tient (validation commerciale, porte du rang 1) | 5 |
| Réservations par cave et par mois | Le volume passe par EnCave | À mesurer chez les pilotes |
| Part des réservations prises en ligne ou par l'assistant | L'agenda se remplit seul | Plus de la moitié après 3 mois |
| Brouillons envoyés sans correction | L'assistant est fiable | 80 % |
| Caves qui restent après 3 mois | Elles y trouvent leur compte | 80 % |
| Doubles réservations | La règle n° 1 tient | Zéro |

### Risques

| Risque | Parade |
| --- | --- |
| Les petites caves se contentent de « sur rendez-vous » et ne paient pas | Cave pilote d'abord ; porte à 5 caves payantes avant le rang 2 ; formule d'entrée à tester |
| Les portails n'offrent aucune connexion | Fiche prête à envoyer et rappels ; commencer par la fiche Google, qui en offre une |
| Validation WhatsApp ou Gmail longue | Lancer tôt la demande WhatsApp ; pour les e-mails, commencer par le transfert (D-178) ; l'e-mail seul suffit pour démarrer E6 |
| Erreur de l'assistant envoyée à un client | Mode brouillon par défaut ; vérification des places à l'envoi ; jeu de test |
| Un outil de réservation généraliste fait la même chose | Se différencier par le français-allemand, les portails valaisans et l'assistant |
| Projet mené seul, à côté d'un emploi | Livraisons courtes, une cave pilote, pas de rang lancé sans porte franchie |

### Questions ouvertes

1. ~~**Cave pilote**~~ : tranché par Sam le 25.12.2026 (D-148).
2. **Séjours :** confirmés hors du rang 1, vendus comme forfaits à prix fixe ?
3. **Paiement :** l'option par offre (sans paiement, sur place, acompte, complet) convient-elle aux caves pilotes ?
4. **Prix :** formules décidées (D-092) ; les montants sont à confirmer par les premières caves.
5. **Portails :** quels portails Julien ressaisit-il, et à quelle fréquence ? Sa réponse fixe l'ordre du rang 2.

### Prochaine étape

Le rang 1 (E1 à E8) est en code, à quelques restes près. La liste des restes et la suite, la cave pilote, sont dans `docs/progression.md`.
