---
type: test-metier
epic: E5
testeur: vigneron-novice
date: 2026-12-03
---

# Campagne E5 « Module pour le site », vue du vigneron novice (3.12.2026)

Application en ligne, cave fictive « trois-murets », téléphone 390 px tactile, une partie en réseau lent (400 kbit/s, 400 ms). Je n'ai pas refait le travail de la secrétaire : règles, langues, devis et robots sont chez elle.

## 1. En bref

- **Simple :** réserver comme visiteur. Cinq appuis, un champ de nombre, un écran « C'est réservé » clair. Le guide WordPress est court et en français de tous les jours.
- **Me perd :** l'accueil de la cave n'existe pas (`/cave/trois-murets` répond « Page introuvable », et l'adresse de base n'affiche que le mot « EnCave »). Je ne peux pas « partir de l'accueil » : il faut déjà connaître l'adresse des offres.
- **Me perd aussi :** « appui long sur le code, puis Enregistrer l'image » pour le QR code. Le code est un dessin dans la page, pas une image : je doute que le téléphone propose d'enregistrer. Et je ne sais pas imprimer.
- **Me gêne :** le vigneron ne voit pas qu'une réservation vient du site (le mot « Site » est dans la fiche, pas dans la liste), et rien ne dit « nouvelle » dans la barre du bas.
- **Sam doit trancher :** comment le vigneron est prévenu d'une réservation du site avant le WhatsApp (E6), et si on promet « Wix » sans l'avoir essayé sur un vrai Wix.

Mode essai vérifié avant de commencer : bandeau « Mode essai : les messages sont préparés, aucun e-mail ne part », et la fiche de ma réservation dit « Mode essai : rien n'est parti ». Rien n'est parti.

## 2. Tableau des parcours

| Parcours | Référence | Verdict | Appuis et temps | Ce qui s'est passé |
|---|---|---|---|---|
| Partir de l'accueil de la cave | principe 5 | perdu | 0 appui possible | `/cave/trois-murets` : « Page introuvable ». L'adresse de base : un mot « EnCave », rien à toucher. J'ai dû partir de « Offres ». |
| Trouver Réglages, puis Module du site | E5.1, E5.6 | simple | 2 appuis (Réglages, Module du site), 1,6 s puis 1,0 s | « Réglages » ouvre d'abord « Messages ». Le deuxième onglet « Module du site » est en gris clair, mais je l'ai vu. |
| Comprendre quoi faire pour mon site | E5.1, critère « moins de 5 étapes » | simple | 1 appui pour Wix ou HTML, 4 étapes WordPress, 4 Wix, 3 HTML | Forme (bouton ou calendrier), code, « Mon site est fait avec ». Je choisis WordPress et je lis quatre phrases. |
| Copier le code | E5.1 | simple | 1 appui | Le bouton devient « Copié ». Le code change si je choisis « Le calendrier dans la page ». Bouton de 36 px de haut. |
| Récupérer le lien de la page de réservation | E5.6 | hésite | 1 appui + 1,5 écran de défilement | Le lien est sous le code QR, deuxième carte. Bouton « Copier » de 36 px. |
| Récupérer le QR code pour le caveau | E5.6 | perdu | 1,5 écran de défilement, puis rien | Le dessin est là (114 px). Mais « un appui long sur le code, puis Enregistrer l'image » : pas de bouton « Télécharger » ni « Imprimer ». |
| Réserver 6 personnes, réseau normal | E5.3, critère « 2 minutes » | simple | 5 appuis (offre, heure, nombre, Continuer, Réserver), 3 champs tapés, 7,4 s de machine dont 4,5 s d'attente voulue | Le premier jour libre est déjà choisi, je n'ai pas à toucher la date. |
| Réserver 6 personnes, réseau lent | E5.3, perf | hésite | mêmes 5 appuis, 12 s de machine | Écran blanc 2,8 s avant le premier mot, puis 0,8 s par étape, 1,6 s pour envoyer. |
| Le créneau se remplit pendant que je réserve | règle « revérifie » | simple | 1 essai | « Il n'y a plus assez de places sur ce créneau. Choisissez-en un autre. » Retour au calendrier, le créneau marqué « Complet ». Je comprends. |
| Le vigneron voit arriver la réservation | E5, parcours 4 | hésite | « Réservations » (1 appui), 0,7 s pour ouvrir la fiche | La réservation est dans la liste, « Confirmée ». Aucune marque « du site » dans la liste. « Canal : Site » seulement dans la fiche. |
| Le vigneron la trouve dans l'Agenda | E2.5 | hésite | 1 appui | L'agenda s'ouvre sur aujourd'hui, jeudi : que des créneaux « Passé ». La réservation de demain n'est pas visible sans changer de jour. |
| Annuler mes réservations de test | E3.7 | simple | 3 appuis chacune | Motif « Doublon ou erreur de saisie », le bouton devient « Annuler sans prévenir ». |

## 3. Ce qui te perd, du plus grave au moins grave

**1. Pas d'accueil de la cave.**
- Où : `/cave/trois-murets` et l'adresse de base.
- Ce que j'attendais : en tapant l'adresse de ma cave, un écran d'où je touche vers mes offres, mes réservations, mes réglages.
- Ce qui se passe : « Page introuvable. Cette page n'existe pas, ou elle n'est pas à ta cave. » Avec le bouton « Revenir à l'accueil » qui mène à une page blanche avec le mot « EnCave ». Seule la liste des offres s'ouvre. Pas propre à E5, mais la demande de Sam partait de là. La connexion est reportée (voir la progression), donc l'adresse de la cave est ma seule porte.

**2. QR code : je ne peux pas l'imprimer.**
- Où : Réglages, Module du site, carte « Page de réservation hébergée ».
- Ce que j'attendais : un bouton « Télécharger » ou « Imprimer » le code.
- Ce qui se passe : un petit dessin de 114 px et une phrase « un appui long sur le code, puis Enregistrer l'image ». Le dessin est un élément de la page (SVG), pas une photo. Sur beaucoup de téléphones, l'appui long ne propose rien. Je n'ai pas pu l'essayer sur un vrai téléphone : à vérifier. Même si ça marche, 114 px donne une image trop petite à imprimer.

**3. Je ne sais pas qu'une réservation vient du site, ni qu'elle vient d'arriver.**
- Où : liste des Réservations, barre du bas.
- Ce que j'attendais : un mot « Nouvelle » ou « Du site » sur la ligne, un chiffre sur « Réservations ».
- Ce qui se passe : la ligne dit « Confirmée », comme une réservation que j'ai notée moi-même. « Canal : Site » est dans la fiche, à ouvrir. Rien dans la barre du bas. Le message d'alerte à la cave n'est visible nulle part en mode essai : je ne peux pas vérifier ce que je recevrais.

**4. L'Agenda du jour ne montre pas ce qui vient ensuite.**
- Où : Agenda, ouverture.
- Ce qui se passe : jeudi 3 décembre, que des créneaux « Passé ». Les réservations du site pour demain demandent de changer de jour. Recoupe la secrétaire du premier rapport (heures passées en haut) et mon rapport E1 à E4.

**5. Réseau lent : écran blanc 2,8 s sur la première page de réservation.**
- Où : `/r/trois-murets`, première ouverture.
- Le texte est déjà dans la page reçue (22 Ko) ; il apparaît après environ 0,4 s en bon réseau et 2,8 s à 400 kbit/s. Ensuite chaque étape passe sous la seconde. Pour un visiteur sur Instagram avec un réseau moyen, c'est le moment où il part. À mesurer avec `scripts/mesurer-navigation.mjs` avant de décider.

**6. Wix : je ne suis pas sûr que le bouton marche.**
- Le guide dit « Intégrer du code » puis « Intégrer du HTML » et « place le cadre où tu veux ». Sur Wix, ce bloc est un petit cadre fermé : la fenêtre « Réserver » risque de s'ouvrir dans ce petit cadre. La progression dit déjà que ce n'est pas essayé sur un vrai Wix. Je note que c'est le guide qui peut tromper un vigneron (« cadre » est un mot nouveau ici).

**7. Le lien du guide ne dit pas que le code change selon la forme.**
- Si je change « Forme » après avoir copié le code, mon site garde l'ancien. Rien ne le dit. Petit risque.

## 4. Les mots à changer

| Mot vu à l'écran | Ce que j'aurais compris |
|---|---|
| « Code à coller, une seule fois » | « Ligne à copier dans ton site » : le mot « code » fait peur, « une seule fois » est bien |
| « bloc "HTML personnalisé" » (WordPress) | ça reste : c'est le nom exact dans WordPress. Ajouter « (c'est une case grise dans l'éditeur) » |
| « place le cadre où tu veux » (Wix) | « place la case où tu veux le bouton » |
| « Mon site est fait avec » | bon |
| « Un site en HTML » | « Un autre site (fait à la main) » ou « Je ne sais pas » : je ne sais pas si mon site est en HTML |
| « Page de réservation hébergée » | « Ta page de réservation (pour Instagram et le caveau) » |
| « Forme » | « Comment le montrer » |
| « Contre les robots et les abus », « Vérification invisible » | inutile pour moi : je ne touche à rien ici. À garder en bas, ou à enlever |
| « Annuler sans prévenir » (annulation, motif « Doublon ») | clair, à garder |
| « Protégé contre les robots » (visiteur) | « Protégé contre les faux messages » : mon client ne sait pas ce qu'est un robot, mais ça ne le bloque pas |
| « Adultes / Enfants (jusqu'à 15 ans) · gratuit » | clair |
| « Réservation par EnCave » (pied de page) | clair |

## 5. Mesures au téléphone (390 px)

**Cibles de moins de 44 px :**
- Réglages, Module du site : « Copier » (code) 36 px, « Copier » (lien) 36 px, « Ouvrir la page » 36 px, « Enregistrer » de la couleur 36 px, « Ajouter un logo » 36 px.
- Page de réservation : les boutons de langue FR, DE, EN font 40 × 36 px et sont à 2 px l'un de l'autre. Les champs de nombre (adultes, enfants, options) font 40 px de haut. Les jours du calendrier font 43 × 43 px (1 px de moins). La case « nouvelles de la cave » fait 20 × 20 px (le texte est peut-être touchable, pas essayé).
- Bien : « Annuler » et les onglets du bas (44 px), les créneaux (58 px), « Continuer » et « Réserver » (48 px), les onglets « Messages / Module du site » et « WordPress / Wix / HTML » (44 px).

**Textes de moins de 16 px :**
- Réglages, Module du site : le texte courant fait 15 px, les libellés (« Forme », « Mon site est fait avec », « Code à coller ») et le code 13 px, les titres de carte 14 px.
- Barre du bas : 11 px, déjà relevé avant.

**Défilement :**
- Module du site : il faut 1,5 écran pour atteindre le QR code, 2 écrans pour le lien. Pas de défilement de côté (390 px de large partout).
- Réservation visiteur : à l'étape 4, « Réserver » est à 940 px, donc un défilement avant de valider. Les autres étapes tiennent à l'écran.

**Temps (400 kbit/s, 400 ms de latence, première visite) :**

| Étape | Réseau normal | Réseau lent |
|---|---|---|
| Premier mot à l'écran | environ 0,9 s | 2,8 s |
| Choisir l'offre → date | 0,37 s | 0,8 s |
| Choisir l'heure → personnes | 0,33 s | 0,8 s |
| Continuer → coordonnées | 0,36 s | 0,8 à 1,4 s |
| Envoyer → « C'est réservé » | 0,8 s | 1,6 s |
| Parcours complet, machine | 7,4 s | 12 s |

Les chiffres complets comptent 4,5 s d'attente voulue avant d'envoyer (protection du formulaire). Un vrai visiteur qui tape son nom et son adresse met plus de 3 s : la protection ne le gêne pas. Quelqu'un qui remplit tout par le gestionnaire de mots de passe du téléphone, en moins de 3 s, risque de se voir refuser : essayé par la secrétaire, pas par moi.

Budget de 300 ms par page : respecté en réseau normal (330 à 370 ms de machine, y compris le réseau, proche du budget mais pas en dessous). Pas mesuré de l'autre côté de la base endormie.

## 6. Trous dans la référence

1. **L'accueil de la cave.** Aucune ligne ne dit quel écran s'ouvre quand le vigneron tape l'adresse de sa cave ou ouvre l'app. Sans connexion, c'est la première chose qu'il voit.
2. **Imprimer le QR code.** E5.6 dit « code QR au caveau » mais pas comment il arrive sur papier : fichier à télécharger, affichette à imprimer, taille.
3. **Savoir qu'une réservation vient du site.** La référence parle de la cave qui reçoit une alerte, pas de ce que le vigneron voit dans l'application avant le WhatsApp : marque « Nouvelle », chiffre, tri.
4. **Changer la couleur de la cave avec un pouce.** La référence dit « couleur principale » sans dire comment la choisir. Je n'ai pas touché la couleur (garde-fou) : à essayer par quelqu'un qui peut la remettre.
5. **Que fait le module si la cave change l'adresse ou le nom d'offre après la copie ?** Rien de dit sur la ligne déjà collée.
6. **Wix.** Critère « Testé sur les trois familles ». Ce n'est pas fait (la progression le dit). Tant que ce n'est pas essayé, le guide Wix promet quelque chose qu'on ne sait pas tenir.

## 7. À trancher par Sam

- **Wix :** on garde le guide tel quel jusqu'à l'essai sur un vrai Wix, ou on le retire pour l'instant et on ne promet que WordPress et HTML ?
- **Prévenir le vigneron d'une réservation du site avant E6 :** une marque dans la liste et un chiffre dans la barre du bas, ou l'e-mail seul (qui est coupé en mode essai) ? C'est une question de produit, pas une dépense.
- **Un accueil de cave :** à faire avant la connexion, ou la connexion le remplace ?

## 8. Données de test créées et nettoyées

- 4 réservations, toutes annulées avec le motif « Doublon ou erreur de saisie » (annulées sans prévenir) :
  - n° 1029 et n° 1030, « TEST vigneron E5 Lent » (vendredi 4 décembre, 15:00, 6 personnes chacune, lent1 et lent2@example.com) ;
  - n° 1034, « TEST vigneron E5 Rapide » (17:00, rapide1@example.com) ;
  - n° 1035, « TEST vigneron E5 Lent2 » (10:00, lent3@example.com).
- Un cinquième essai, « TEST vigneron E5 Debug » (debug1@example.com), a été refusé parce que le créneau de 15:00 était plein : rien d'écrit.
- Les fiches visiteurs « TEST vigneron E5 … » restent (pas de bouton pour les supprimer). Elles portent des adresses en `@example.com`.
- Couleur de la cave, logo, offres et créneaux : non touchés. Aucun message « envoyé » ni « en cours » vu : tout est resté en « Mode essai : rien n'est parti ».
- Les réservations « TEST secrétaire E5 … » ne sont pas à moi : je ne les ai pas annulées.

## 9. Ce que je n'ai pas pu faire

- Appui long sur le QR code, impression du QR code et lecture avec un autre téléphone.
- Changer la couleur et le logo (je n'ai rien changé de durable).
- Coller la ligne sur un vrai WordPress ou un vrai Wix.
- Voir l'alerte que la cave reçoit (invisible en mode essai).
