---
type: test-metier
epic: connexion (D-075)
testeur: vigneron-novice
date: 2026-12-03
---

# Campagne « Connexion », vue du vigneron novice (3.12.2026)

Application en ligne, cave de démonstration « trois-murets », téléphone 390 px tactile, un parcours complet en réseau lent (400 kbit/s, 400 ms). Captures dans `/mnt/project-files/connexion/` (fichiers `vig-…`). Je n'ai pas refait le travail de la secrétaire : droits des rôles, journal, verrouillage sont chez elle.

Rien d'envoyé : la cave de démo affiche le code à l'écran, aucun e-mail réel. Je n'ai pas pu juger le vrai e-mail (voir section 6).

## 1. En bref

- **Simple :** me connecter. J'ouvre l'adresse de ma cave, j'arrive sur « Se connecter », j'écris mon adresse, j'appuie, j'écris le code (le clavier chiffres s'ouvre), j'appuie : 4 appuis, 4 s. Le lendemain, je suis déjà dedans (session de 60 jours). Me déconnecter et revenir : simple aussi.
- **Me perd :** « Dis-lui d'ouvrir EnCave » pour ma femme. L'adresse de base n'affiche que le mot « EnCave », rien à toucher. Je ne sais pas quelle adresse lui donner.
- **Me perd aussi :** « Retirer » une personne d'un seul appui, sans « Êtes-vous sûr » et sans mot qui dise que c'est fait. Et un rôle « Bureau » déjà coché quand j'ajoute ma femme : elle aurait plus de droits que prévu si je ne regarde pas.
- **Me gêne :** réseau lent, 8 s d'écran blanc avant de voir « Se connecter » ; ensuite un écran blanc avec le logo à chaque appui, sans signe sur le bouton.
- **Sam doit trancher :** comment une personne ajoutée reçoit l'adresse de la cave (lien envoyé par EnCave ?), et si l'adresse mal tapée doit être dite plutôt que de laisser croire qu'un code est parti.

## 2. Tableau des parcours

| Parcours | Référence | Verdict | Appuis et temps | Ce qui s'est passé |
|---|---|---|---|---|
| Première ouverture : j'ouvre l'adresse de ma cave | principe 5, section 9 | simple | 0 appui, 0,9 s | Je tape l'adresse de la cave, j'arrive sur « Se connecter » sans rien toucher. Pas de page « introuvable ». |
| Me connecter (adresse, code) | principe 5 | simple | 4 appuis (champ adresse, Recevoir un code, champ code, Entrer), 2 saisies (27 signes, 6 chiffres), 4,0 s au total | Le clavier chiffres s'ouvre pour le code (grosse écriture, 24 px). Le code « 689 810 » avec l'espace est accepté. J'arrive sur la liste des réservations. |
| Me connecter, réseau lent | principe 5, perf | hésite | mêmes 4 appuis, 8,1 s avant de voir le formulaire, puis 0,6 s et 0,9 s | Écran blanc 8 s. Après chaque appui, écran blanc avec le logo qui se dessine, le bouton ne bouge pas. Je ne sais pas si mon appui a pris. |
| Revenir le lendemain | section 9 | simple | 0 appui, 0,6 s | Cookie de 60 jours. Adresse de la cave : je suis dedans, sur « Réservations ». |
| Ouvrir « /connexion » alors que je suis connecté | – | simple | 0 appui | Renvoyé tout de suite vers ma cave. |
| Voir mon compte, me déconnecter | section 9 | hésite | 2 appuis (nom de la cave, Se déconnecter), 1,2 s | Rien ne dit que le nom de la cave se touche. « Se déconnecter » : pas de confirmation, mais « Tu es déconnecté. » s'affiche. |
| Revenir après une déconnexion par erreur | – | simple | 4 appuis + 2 saisies | Le champ adresse est vide : je dois la retaper. |
| Mauvais code | – | simple | 1 appui | « Ce n'est pas le bon code. Encore 4 essais. » Je comprends. Je n'ai pas essayé les 5 (je bloquerais Claire pour la secrétaire). |
| Ajouter ma femme à l'accueil | E8 / section 9 (rôle accueil) | hésite | 2 appuis pour arriver (Réglages, Équipe), 4 pour ajouter (nom, adresse, rôle, Ajouter), 1,5 écran de défilement jusqu'au formulaire | Réglages s'ouvre sur « Messages », Équipe est le troisième onglet. « Bureau » est déjà coché. Message « Personne ajoutée. » en bulle noire, posée sur la ligne de la nouvelle personne. |
| Ce que ma femme voit | principe 4 (accueil) | simple | 2 appuis, 1,5 s | Elle arrive sur Réservations. Deux onglets en bas, Agenda et Réservations. Pas de bouton « Nouvelle réservation ». |
| Elle touche une adresse qui n'est pas pour elle (Offres) | – | hésite | – | Renvoyée à l'Agenda sans un mot. Elle ne sait pas pourquoi. |
| Retirer ma femme | – | perdu | 1 appui, aucun retour visible à 0,4 s | La ligne disparaît quelques secondes plus tard. Pas de « Êtes-vous sûr », pas de « Personne retirée » vu. |
| Adresse inconnue ou mal tapée | – | hésite | 1 appui | « Si inconnu@example.com a un accès, un code de 6 chiffres vient de partir. » Même écran que pour une bonne adresse : j'attendrais un e-mail qui ne vient pas. |

## 3. Ce qui te perd, du plus grave au moins grave

**1. Je ne sais pas quelle adresse donner à ma femme.**
- Où : Réglages, Équipe, sous le bouton Ajouter : « Dis-lui d'ouvrir EnCave et d'entrer son adresse : un code lui arrive par e-mail. »
- Ce que j'attendais : un lien à lui envoyer sur WhatsApp, ou un bouton « Copier l'adresse de la cave ».
- Ce qui se passe : « ouvrir EnCave » ne mène nulle part. L'adresse de base (`/`) affiche seulement le mot « EnCave ». La bonne adresse (`/cave/trois-murets`) n'est écrite nulle part dans l'écran Équipe. Mon téléphone la connaît dans l'historique, pas celui de ma femme. Déjà noté pour E5 : l'adresse de base est vide.

**2. « Retirer » : un seul appui, aucun retour.**
- Où : Réglages, Équipe, bouton « Retirer » (79 × 44 px).
- Ce que j'attendais : « Retirer Léa ? Elle ne pourra plus entrer. » puis un mot qui dit que c'est fait. Je n'ai pas vu de bulle après l'appui (réseau lent : la ligne a disparu entre 0,4 s et 8 s).
- Ce qui se passe : la personne est retirée tout de suite. Si je touche à côté, elle est perdue. On peut la rajouter, mais je ne le sais pas.

**3. « Bureau » est déjà coché quand j'ajoute quelqu'un.**
- Où : formulaire « Ajouter une personne », Rôle.
- Ce que j'attendais : le plus petit droit (Accueil), ou aucun choix coché.
- Ce qui se passe : « Bureau · Gère les offres, les réservations et les messages » est coché. Si je ne regarde pas les trois lignes (il faut défiler 1,5 écran pour les voir), ma femme peut changer mes offres et mes messages. Les ronds à cocher font 9 à 10 px, la ligne entière 52 px : on peut toucher le texte, mais le rond est petit.

**4. Réseau lent : 8 s d'écran blanc, puis un écran blanc après chaque appui.**
- Où : `/connexion`, boutons « Recevoir un code » et « Entrer ».
- Ce que j'attendais : un bouton qui change (« Envoi… ») et le formulaire déjà là.
- Ce qui se passe : 8,1 s avant le premier mot (réseau 400 kbit/s, 400 ms). Après chaque appui, l'écran devient blanc avec le logo qui se dessine (captures `vig-21` et `vig-22`) : le bouton ne dit pas « en cours ». Le délai mesuré est faible (0,6 s et 0,5 s), mais on voit un blanc. Dans le coteau, je referais un appui. Recoupe mon rapport E5 (écran blanc 2,8 s sur la réservation).

**5. Adresse mal tapée : même message qu'une bonne adresse.**
- Où : `/connexion`, après « Recevoir un code » avec une adresse que la cave ne connaît pas.
- Ce que j'attendais : « Cette adresse n'est pas connue de la cave. Vérifie-la. »
- Ce qui se passe : « Si … a un accès, un code de 6 chiffres vient de partir. Il est valable 10 minutes. » Avec des gants, je me trompe d'une lettre : j'attends un e-mail qui ne viendra pas. (C'est voulu pour ne pas révéler qui est dans la cave : à Sam de trancher, voir section 7.) Et le bouton « Changer d'adresse » vide le champ : je retape tout.

**6. Le nom de la cave ouvre « Mon compte », mais rien ne le dit.**
- Où : en haut de chaque page, « TM Cave des Trois Murets » (202 × 30 px).
- Ce que j'attendais : un mot « Mon compte » ou une petite flèche. C'est de la hauteur d'un titre, pas d'un bouton. Je l'ai trouvé parce que tu me l'as dit. La zone fait 30 px de haut, moins que les 44 px voulus.

**7. Retour silencieux quand on n'a pas le droit.**
- Où : ma femme (Accueil) qui touche une adresse d'Offres ou de Réglages.
- Ce qui se passe : renvoyée à l'Agenda, sans phrase. Elle ne verra jamais ces écrans par le menu (il n'y a pas de bouton), donc c'est rare. Je le note pour une adresse envoyée par WhatsApp.

**8. « Changer » et « Retirer » dans Équipe.**
- Où : Réglages, Équipe, chaque ligne.
- Ce qui se passe : « Changer » est sous la liste « Bureau / Accueil » (à gauche) et « Retirer » tout à droite : sur la capture `vig-10-equipe` ils sont à trois doigts l'un de l'autre. « Changer » ne dit pas quoi (le rôle). Il faut d'abord changer la liste, puis appuyer sur « Changer » : deux gestes, rien n'indique que le premier ne suffit pas.

**9. Après la connexion, je n'arrive pas là où j'allais.**
- Où : j'ouvre `/cave/trois-murets/offres`, je me connecte, j'arrive sur « Réservations ». C'est sans gravité (j'arrive de toute façon sur un écran utile). Une personne qui garde un favori sur l'Agenda arrivera sur autre chose.

## 4. Les mots à changer

| Mot vu à l'écran | Ce que j'aurais compris |
|---|---|
| « Recevoir un code » | « M'envoyer un code par e-mail » (je ne sais pas par où il arrive) |
| « Code reçu » (au-dessus du champ) | « Les 6 chiffres de l'e-mail » |
| « Changer d'adresse ou recevoir un nouveau code » | deux liens : « Autre adresse », « Renvoyer le code » |
| « Qui entre dans la cave » | « Les personnes qui ont accès » |
| « Bureau » | « Secrétariat » ou « Bureau (offres, réservations, messages) » : « Bureau » seul me fait penser à mon ordinateur, que je n'allume pas |
| « Accueil » | OK avec la ligne d'explication ; seul, c'est aussi un nom d'écran |
| « Changer » (Équipe) | « Changer le rôle » |
| « Si … a un accès, un code … vient de partir » | « Un code part, si cette adresse est connue. Rien reçu ? Vérifie l'adresse. » |
| « Dis-lui d'ouvrir EnCave » | « Envoie-lui cette adresse : … » |
| « Cave de démonstration : ton code est… » | clair, rien à changer |

## 5. Mesures au téléphone

Mesurées sur 390 px, tactile.

- **Écran « Se connecter » :** champ adresse 358 × 40 px, texte 14 px (en dessous de 16 px, un iPhone zoome à l'appui). Bouton « Recevoir un code » 358 × 48 px, correct. Pas de curseur dans le champ à l'arrivée : un appui de plus pour ouvrir le clavier.
- **Écran « Ton code » :** champ 358 × 52 px, 24 px, `inputMode` chiffres, `autocomplete="one-time-code"` : correct. Bouton « Entrer » 358 × 48 px. Lien « Changer d'adresse… » : 329 × 17 px, texte 14 px, en dessous de 44 px de haut. Seul, sans bouton à côté, mais facile à manquer avec un pouce.
- **Mon compte :** « Se déconnecter » 358 × 44 px, bouton gris, pas rouge, pas de confirmation.
- **Haut de page :** nom de la cave 202 × 30 px.
- **Équipe :** « Changer » 92 × 44, « Retirer » 79 × 44, listes 137 × 40 px (16 px), champs 324 × 40 px (16 px), « Ajouter » 324 × 44 px. Ronds de rôle 9 × 13 px (la ligne qui les entoure fait 52 px). Pas de défilement de côté (390 de large). Il faut défiler environ 1,5 écran pour atteindre le formulaire d'ajout (premier champ à 772 px, « Ajouter » à 1 102 px sur un écran de 800).
- **Textes courants sous 16 px :** boutons à 14 px, onglets Réglages à 13 px, étiquettes du bas à 11 px (déjà noté dans mes rapports E1 à E4).
- **Réseau normal (production) :** formulaire adresse 0,9 s, adresse envoyée jusqu'au code 0,9 s, code envoyé jusqu'à la liste 1,5 s (4,0 s en tout, appuis et frappes compris), déconnexion 1,2 s.
- **Réseau lent (400 kbit/s, 400 ms) :** 8,1 s avant « Se connecter » ; 0,6 s après « Recevoir un code » ; 0,9 s après « Entrer » ; 1,4 s pour ouvrir Réglages ; 0,8 s pour ouvrir Équipe. L'écran blanc avec logo après chaque appui est le seul retour.
- **Session :** cookie de 60 jours, protégé (`HttpOnly`, `Secure`). Je n'ai pas pu attendre une vraie nuit : j'ai ouvert un nouveau navigateur avec le même cookie, c'est comme le lendemain pour l'application. Si on vide les cookies, on repart de zéro.

## 6. Trous dans la référence

- **Comment une nouvelle personne trouve l'adresse de la cave.** La référence dit « Chacun se connecte avec son adresse e-mail », pas comment il apprend l'adresse. Un vigneron seul demande : un lien à copier, ou un e-mail d'invitation. Le message « Personne ajoutée. » ne dit pas si quelque chose est parti vers elle (rien n'est parti).
- **Le vrai e-mail du code.** Sans Brevo, je n'ai pas pu tester : de qui il vient, ce qu'il dit, si le code se copie en un appui, s'il arrive dans les indésirables. Le critère est à écrire : « le code est lisible dans l'aperçu de la notification, et le bouton copier existe ». À tester quand Brevo est ouvert, avec un vrai téléphone.
- **Ce qu'on fait quand on a perdu son adresse e-mail ou changé de téléphone.** La référence ne dit rien. Un vigneron seul n'a pas d'informaticien à appeler.
- **Plusieurs appareils.** Je me connecte sur le téléphone, puis sur le vieux portable : les deux restent connectés ? Pas écrit. Pas testé.
- **Après 5 mauvais codes.** « Encore 4 essais » : et après ? Pas testé (je bloquerais le compte de Claire pour la secrétaire). Qu'est-ce que le vigneron voit, et combien de temps attendre ?
- **Se retirer soi-même.** Claire n'a pas de bouton « Retirer » : c'est bien. La référence ne dit pas si le dernier propriétaire peut changer son propre rôle (risque de se verrouiller) : pas testé.

## 7. À trancher par Sam

- **L'invitation d'une personne ajoutée.** Un e-mail automatique à son adresse (« Claire t'a ajoutée à la cave. Ouvre ce lien. ») est une action externe : à valider avant de l'écrire. Sinon, un bouton « Copier l'adresse de la cave » dans Équipe, sans envoi.
- **Dire ou non que l'adresse n'est pas connue.** Aujourd'hui la réponse est la même, pour ne pas révéler qui est dans la cave. Pour une cave de quatre hectares, la faute de frappe est plus probable que l'espion. Choix de sécurité contre facilité : à toi.
- **Le rôle coché par défaut dans Équipe** (Bureau aujourd'hui). Je propose « Accueil », mais c'est ton choix de confiance.

## 8. Données de test

- Créé : une personne « TEST vigneron Epouse » (`test-vigneron-epouse@example.com`), rôle Accueil, dans l'Équipe de la cave de démo. Elle s'est connectée une fois (visiteur de test dans le journal de connexion).
- Nettoyé : retirée par « Retirer » (vérifié 8 s plus tard : elle n'est plus dans la liste). Je n'ai créé ni réservation, ni offre, ni créneau bloqué.
- Pas touché : les comptes `claire@`, `pierre@`, `lea@`. Plusieurs de mes connexions ont créé des sessions : toutes sont sans importance (la déconnexion a effacé celle de mon navigateur de test ; les autres expirent).
- Les captures `01-…`, `02-ecran-code`, `03-mauvais-code`, `sec-…` dans le même dossier sont celles de la secrétaire. Les miennes commencent par `vig-`.
