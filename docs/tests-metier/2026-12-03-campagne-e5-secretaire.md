# Campagne E5 : module pour le site, vu par la secrétaire

Date : 3.12.2026. Application en ligne, cave fictive Trois Murets. Page hébergée `/r/trois-murets` à 390 px, code à coller essayé sur un faux site (Playwright, 390 et 1280 px), back-office à 390 px. Captures `e5-` dans ce dossier.

## En bref

- **Ça colle.** Le visiteur réserve seul en quatre étapes, environ 7 touches et 2 champs en français, allemand et anglais. Confirmée, demande à valider et demande sur devis arrivent chacune au bon endroit dans la liste. Aucun message n'est parti : chaque fiche porte « Mode essai : rien n'est parti ».
- **Ça coince.** Un visiteur qui remplit le formulaire en moins de 3 s (remplissage automatique du téléphone) est refusé et **perd tout ce qu'il a tapé**. Le calendrier dans la page se coupe ou laisse un grand blanc quand on change d'étape. En anglais, deux offres sur quatre disparaissent.
- **Un trou pour la cave.** L'accord « recevoir des nouvelles » est coché par le visiteur, mais je ne le vois nulle part dans la fiche. L'alerte « nouvelle demande » à la cave non plus.
- **Non testé :** limites par e-mail et par adresse, champ piège, logo, vrai WordPress ou Wix (voir plus bas).
- **À trancher par Sam :** voir section 5. Rien d'urgent.

## 1. Garde-fou

Avant toute chose, première réservation de test (N° 1028, `test.e5.fr1b@example.com`). Sa fiche : Confirmation « Mode essai : rien n'est parti · français ». Idem pour toutes les suivantes (demande reçue, confirmation, prix proposé, en français et en anglais). Aucun message « envoyé » ou « en cours » vu.

## 2. Tableau des scénarios

| # | Scénario | Réf. | Verdict | Ce qui s'est passé |
|---|---|---|---|---|
| 1 | Un couple romand réserve la dégustation 8 déc. 15:00 (3 adultes, 1 enfant) | E5.3, E5.6 | **colle** | 4 pages, prix 75 CHF juste (enfant gratuit), « C'est réservé », réservation visible dans la liste, canal « Site ». Mention des 16 ans et « Vous payez sur place » présentes. Soumission en 2 s. |
| 2 | Même parcours en allemand (Samstag 5. Dezember) | E5.3, E5.4 | **coince** | Interface, offres, confirmation, lien du visiteur : tout en allemand, pas de défilement horizontal. Mais les options restent en français (« Planchette valaisanne », « Une bouteille à emporter ») et l'adresse en haut de page dit « Au caveau, Chemin des Murets 3 ». Annoncé dans le plan (« Reste »). |
| 3 | Même parcours en anglais | E5.4 | **coince** | Tout en anglais, « 8 left » au lieu de « places ». Mêmes options en français. Voir l'écart 3 : les offres sans anglais n'apparaissent pas. |
| 4 | Langue du navigateur sans `?lang=` : de-CH, en-GB, fr-CH, it-IT | E5.4 | **colle** | de-CH donne l'allemand, en-GB l'anglais, fr-CH et it-IT (langue que la cave n'a pas) le français. |
| 5 | Visite des vignes (offre « confirmée par la cave »), 4 personnes | E5.3 + demande | **colle** | Message « La cave vous répond sous 2 jours. Vos places sont tenues en attendant. » Dans le back-office : « Demandée », « À valider : les places sont tenues encore 48 h ». Confirmer en un bouton (2,5 s) a produit le message « Confirmation » en mode essai. |
| 6 | Sortie d'entreprise de 30 personnes, sur devis | E5.3 + devis | **coince** | Parcours court (date et heure souhaitées, 30 personnes, « Vos envies »). Arrive « À chiffrer » avec ma remarque. Prix par personne 28 CHF : 840 CHF, message « Prix proposé » prêt. Mais la page de merci dit « Places revérifiées à l'instant » alors que rien n'est réservé, et aucun champ pour la facture à la société. |
| 7 | Visiteur connu, autre nom saisi | règle « un inconnu ne modifie pas une fiche » | **colle** | Même e-mail, nom différent : réservation créée, fiche visiteur inchangée, 2 réservations dessus. |
| 8 | Nombre de personnes hors limites | règle des places | **colle** | 1 personne pour une offre de 2 minimum : « Ce nombre de personnes n'est pas possible pour cette offre. » Le champ a aussi un minimum et un maximum. |
| 9 | Formulaire envoyé trop vite (moins de 3 s) | E5.8 | **coince** | Refusé, rien de réservé. Message : « Votre demande n'a pas pu être vérifiée. Réessayez dans un instant. » Mais le formulaire revient **vide** (écart 1). `e5-formulaire-trop-vite.png` |
| 10 | Une réservation en ligne, côté cave | E5.6 + E3 | **coince** | Visible dans la liste, « À traiter 3 » juste, filtre « À traiter » utile. Mais rien ne distingue une réservation du site dans la liste, et je ne vois aucune alerte (écart 5). |
| 11 | Code à coller, bouton « Réserver », faux site, 390 et 1280 px | E5.1, E5.2 | **colle** | Le bouton apparaît en 0,5 à 1,7 s, texte « Réserver » ou « Buchen » selon la langue de la page. La fenêtre s'ouvre, plein écran au téléphone, avec la croix. Le site de la cave n'est pas ralenti (le formulaire ne charge qu'à l'ouverture). |
| 12 | Code à coller, calendrier dans la page | E5.2 | **écart** | Le cadre suit la hauteur à l'étape 1. Au changement d'étape, il se coupe ou laisse un blanc (écart 5). `e5-calendrier-coupe.png`, `e5-calendrier-vide-blanc.png` |
| 13 | Couleur de la cave | E5.5 | **colle** | Couleur claire (#f2e29b) : bouton avec texte foncé, lisible. Enregistrement en 2,5 s. Remis à #8a1c2c. Le back-office refuse d'être encadré (en-tête `X-Frame-Options`), la page `/r` accepte. |
| 14 | Guide d'installation dans Réglages | E5.1 | **colle** | Trois plateformes (WordPress, Wix, HTML), 4 étapes chacune, bouton « Copier ». Moins de 5 étapes, comme demandé. Non essayé sur un vrai WordPress ou Wix. |
| 15 | Case « nouvelles de la cave » | E5.7 | **écart** | Non cochée par défaut, juste. Cochée par un visiteur : aucune trace visible dans sa fiche (écart 4). |
| 16 | Protection : limites par e-mail et adresse, champ piège | E5.8 | **non testé** | Mon script a été arrêté par le garde-fou de l'environnement avant de s'exécuter. Je n'ai pas contourné. Seule la protection « trop vite » est vérifiée (scénario 9). |

## 3. Écarts avec la référence

### Moyen

1. **Le visiteur perd sa saisie quand le formulaire le juge trop rapide** (E5.8, scénario 9).
   Attendu : un visiteur pressé garde son nom et son e-mail et peut renvoyer. Vu : refus après moins de 3 s, formulaire vide. Un téléphone qui remplit tout seul et un pouce rapide suffisent. Le visiteur retape tout, ou part. `e5-formulaire-trop-vite.png`.

2. **Le calendrier dans la page ne suit pas la hauteur à chaque étape** (E5.2, scénario 12).
   Attendu : « le cadre qui grandit » avec le contenu. Vu, deux fois : après un clic sur une offre, le cadre reste à la hauteur de l'étape 1. Résultat : le bas de l'étape (bouton « Retour », « Réservation par EnCave ») est coupé, ou un grand blanc de 600 px reste sous le formulaire. Pas de second défilement, mais un site de cave qui a l'air cassé.

3. **Les offres sans traduction disparaissent pour le visiteur** (E5.4).
   Attendu : un visiteur anglais voit l'offre ou une version française. Vu : en anglais, seules « Company outing » et « Tasting of native grape varieties » apparaissent. La soirée raclette (visible en FR et DE) et la visite des vignes sont invisibles. Un touriste ne sait pas qu'elles existent. En allemand, tout est visible. À trancher (section 5).

4. **L'accord pour les nouvelles est invisible pour la cave** (E5.7, scénario 15).
   Attendu : Réglages dit « L'accord est daté et gardé dans la fiche du visiteur », et la référence demande « daté et conservé ». Vu : après un accord coché (visiteur « TEST secrétaire E5 Demande »), sa fiche ne montre rien. La cave ne peut pas savoir à qui elle a le droit d'écrire. Le plan dit que l'accord est bien stocké en base : c'est l'affichage qui manque.

5. **Aucune alerte visible à la cave pour une nouvelle demande en ligne** (E5.3, plan « la cave reçoit une alerte »).
   Attendu : voir arriver une réservation ou une demande. Vu : la fiche ne montre que les messages au visiteur ; l'alerte à la cave n'apparaît nulle part. Seul le compteur « À traiter » dans la liste prévient, si la cave ouvre l'application. Une demande à valider garde les places 48 h : si personne ne regarde, elle expire. Je ne peux pas dire si l'alerte part (mode essai) : à vérifier.

### Mineur

6. **« Places revérifiées à l'instant » sur une demande sur devis** : rien n'est réservé, la phrase rassure à tort. Idem « À chiffrer : les places sont tenues encore 48 h » pour un devis sans créneau.
7. **Options et adresse non traduites** (plan, « Reste ») : visible en allemand et en anglais. Un Bâlois lit « Planchette valaisanne » et « Au caveau ».
8. **Jour grisé sans explication.** Dans le calendrier, un jour fermé, complet ou trop proche ont la même apparence grise. Le plan dit « complet est montré ». Vu : la visite du 4 déc. (0 réservée sur 10) est grisée comme un jour fermé. `e5-jour-grise.png`.
9. **Date souhaitée dans le passé acceptée sur un devis.** Le champ accepte le 2 décembre (hier) et passe à l'étape 3. Je n'ai pas poussé jusqu'à l'envoi. La date s'affiche aussi sans année (« Vendredi 12 février »).
10. **Nombre de personnes réduit en silence par l'adresse.** Une adresse bricolée avec 7 adultes sur 6 places affiche « 6 personnes » sans le dire. Seulement par adresse modifiée à la main.
11. **Le champ piège est lu par un lecteur d'écran.** Le texte « Website » apparaît dans le texte de la page. Invisible à l'écran.
12. **Le bouton ne s'affiche pas du tout si le chargement échoue.** Le script récupère d'abord les réglages de la cave ; en cas d'erreur, la page du site reste sans bouton ni message. À vérifier avec un vrai site.
13. **Liste des réservations :** rien n'indique « Site » (le canal n'est que dans la fiche). Une secrétaire qui veut voir ce qui est arrivé seul doit ouvrir chaque fiche.
14. **Téléphone sans espaces** dans la fiche visiteur (+41790000055).

## 4. Trous dans la référence

- **Offre non traduite : cacher ou montrer en français ?** La référence ne dit rien (E5.4).
- **Alerte à la cave** : par quel canal (e-mail, WhatsApp, téléphone du vigneron), à qui, avec quel délai ? E5 la suppose, la référence ne la décrit pas (E6 ?).
- **Délai de réponse d'une demande à valider** : 48 h pour la cave dans cet essai. Que se passe-t-il à l'expiration, et qui prévient le visiteur ?
- **Entreprise et facture** : la référence cite les entreprises qui veulent une facture et un prix ferme ; le formulaire n'a ni société ni adresse de facturation. La secrétaire doit le deviner dans « Vos envies ».
- **Heure de départ du car et demandes de dates multiples** pour un groupe sur devis : une seule date et heure souhaitées.
- **Vendanges et jours de fermeture :** la référence ne dit pas comment le visiteur voit « fermé jusqu'au… » dans le module (il voit seulement des jours grisés).
- **Droit d'accès et suppression du visiteur** (section 12) : le module collecte, aucun geste n'est décrit côté cave.
- **Confirmation par lien de l'e-mail** (H-22, plan « Reste ») : quelqu'un peut réserver au nom d'une autre personne. Pas traité.

## 5. À trancher par Sam

1. **Offre sans anglais : la cacher ou la montrer en français ?** Mon avis de secrétaire : la montrer, avec une note.
2. **Alerte à la cave (e-mail, WhatsApp) :** quel canal, et un message vers l'extérieur reste à valider avec toi avant d'être activé.
3. **Mention d'âge à 16 ans (D-072).** À confirmer, ou 18 ans.
4. **Poser `ENCAVE_SECRET_FORMULAIRE` dans Vercel avant la cave pilote** (plan « Reste »). Action Vercel, donc pour toi.

## 6. Pas testé, et pourquoi

- **Limites par e-mail (3 par heure) et par adresse (20) et champ piège :** mon script a été refusé par l'environnement. J'ai compté une dizaine de réservations et refus depuis la même adresse, sans toucher aux seuils.
- **Logo :** pas essayé, aucune image fournie ni moyen de vérifier le retrait. Le logo n'a donc pas été modifié.
- **Vrai WordPress et vrai Wix :** non, comme le plan (faux site seulement).
- **Chronométrage de la barre des 2 minutes :** parcours complet en moins de 1 minute pour moi (aucune lecture), avec 4,5 s d'attente obligatoire avant d'envoyer.

## 7. Données de test

- **Réservations annulées**, motif « Doublon ou erreur de saisie », sans message : 8 réservations « TEST secrétaire E5 » : Fr1 (premier essai de mon script), Fr1b (deux, N° 1028 et 1038), De, De2, En, Demande (confirmée par moi avant), Devis (prix envoyé avant). Vérifié dans l'onglet Annulées : aucune « TEST secrétaire E5 » à venir.
- **Visiteurs** « TEST secrétaire E5 Fr1, Fr1b, De, De2, En, Demande, Devis » : restent dans la liste, repérables par leur préfixe (l'interface ne supprime pas).
- **Couleur de la cave :** essayée avec #f2e29b, **remise à #8a1c2c** (vérifiée). Logo non touché.
- **Aucun envoi réel :** tout est resté en « Mode essai ».
- Adresses : toutes en `@example.com`, téléphones `+41 79 000 00 5x`.
