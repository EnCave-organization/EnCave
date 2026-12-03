# Campagne vigneron novice, E1 à E4, cave Trois Murets

Le 3.12.2026, de 15 h 20 à 15 h 55 environ (heure suisse). Application en ligne https://encave-ashen.vercel.app. Téléphone à 390 px, écran tactile, réseau normal puis réseau lent (400 kbit/s, 400 ms). Je suis parti de la liste des offres, comme un vigneron qui ouvre l'adresse de sa cave, et je n'ai touché que ce que je voyais. Captures : dossier `vigneron-novice/` des fichiers du projet Claude (scripts non conservés).

Le rapport de la secrétaire (2026-12-03-campagne-e1-e4.md) est cité par numéro, section 3 de son rapport.

**Un déploiement est arrivé pendant mon test.** Au début, la liste des modèles d'annulation n'avait que trois motifs et les onglets d'une offre se chevauchaient. Vers 15 h 40, le motif « Doublon ou erreur de saisie » est apparu et les onglets sont devenus une bande qu'on fait glisser. La recherche « muller » trouve aussi Müller maintenant, et l'heure ne saute plus dans « Nouvelle réservation » (je ne l'ai jamais vue sauter, essayé à 15 h 25). Sur le moment, j'ai cru voir encore les écarts n° 2, 3, 5, 6, 8 et 9 à la fin ; la contre-vérification (section 0) montre que 2, 3, 5, 6 et 9 sont corrigés.

## 0. Contre-vérification après le déploiement des correctifs (PR #57)

Les correctifs de la secrétaire (PR #57, D-070) ont été mis en ligne pendant ma campagne. Une partie de mes parcours a tourné avant. Contre-vérification faite le même jour vers 16 h 40, sur l'application à jour :

- **Corrigés, à ne plus compter :** « Publier » muet (bandeau « Des langues restent à relire » et « Publier sans ces langues ») ; fermeture qui cachait les réservations (alerte à l'ajout, réservations visibles dans l'agenda) ; nombre de personnes au clavier ; « Bloquer 10:00 » nommé ; langue d'un client connu reprise (« Déjà venu : … Langue reprise : allemand ») ; boutons de l'écran « Annuler » entiers à 390 px. L'offre proposée par défaut est redevenue « Soirée raclette et Cornalin ».
- **Toujours là :**
  - un client à la porte ne se note pas (créneau commencé « passé », « Aujourd'hui » absent de la liste des jours) ;
  - un client sans e-mail : rien à copier pour WhatsApp, et la bannière dit « le message est prêt » ;
  - glisser une réservation : « Déplacer et prévenir » sans effet avec le doigt simulé, à refaire à la main ;
  - un client reconnu par son téléphone : le nom tapé est écarté sans le dire ;
  - « Bloquer » fait remonter l'écran tout en haut ;
  - le matin, l'agenda du jour commence par les heures passées ;
  - après « Enregistrer », la fiche s'ouvre au milieu de la page ;
  - la bande de filtres des réservations déborde, `/cave/trois-murets` donne « Page introuvable » ;
  - des mots techniques (« Forcer la saisie », « retenu : adresse hors de la liste de test ») et la bulle anglaise sans motif d'annulation.
- **Lis la suite avec ça en tête :** les sections 1 à 3 décrivent ce que j'ai vu pendant la campagne, avant une partie du déploiement. Les points marqués *(corrigé depuis)* ne sont plus à faire.

## 1. En bref

- **Simple :** noter une réservation (10 appuis, 2 champs, 2 secondes de chargement ; 6 appuis en partant d'un créneau de l'agenda), modifier une réservation (4 appuis), la grille des jours pour les créneaux, le mois dans l'agenda. Aucun message n'est parti : « Mode essai : rien n'est parti » sur chaque fiche.
- **Me perd :** « Publier » qui ne répond rien (recoupe secrétaire n° 3) *(corrigé depuis)*, une fermeture qui cache mes réservations du jour (n° 2) *(corrigé depuis)*, les boutons coupés de l'écran « Annuler » *(corrigé depuis)*, et glisser une réservation où le bouton « Déplacer et prévenir » n'a rien fait en trois essais.
- **Piège :** si je tape le nom d'un client déjà connu avec son numéro, mon nom disparaît et la réservation va chez l'autre personne, dans la langue de l'autre (recoupe n° 6). *(Langue corrigée depuis ; le nom écarté sans le dire reste.)*
- **Lent :** presque rien. 300 à 800 ms par page (au-dessus du budget de 300 ms sur Réservations et Agenda, voir section 5), 7 secondes pour la première ouverture sur le réseau lent, 1 seconde pour enregistrer.
- **À trancher par Sam :** presque rien (voir plus bas). Un seul point est à lui : quand le mode essai s'arrête, et comment un client sans e-mail reçoit sa confirmation.

## 2. Tableau des parcours

Verdicts : simple, hésite, perdu.

| Parcours | Référence | Verdict | Appuis et temps | Ce qui s'est passé |
|---|---|---|---|---|
| Le téléphone sonne : 6 personnes samedi 15 h, Müller | E3.1, principe 5 | simple | 10 appuis, 2 champs, 1,8 s de machine. Enregistrer : 0,7 s | Fiche ouverte, « Confirmée », mais l'écran reste au milieu de la page : le mot « Confirmée » est en haut, hors de vue. Seul le petit message « Réservation enregistrée » me le dit. |
| Même appel depuis l'agenda (je touche « Réserver » sous le créneau) | E3.1, E2.5 | simple | 6 appuis, 2,3 s | Offre, jour et heure déjà remplis. Le chemin le plus court. |
| Le matin, qui vient aujourd'hui ? | parcours 4 de la section 3, E2.5 | hésite | 1 appui (« Agenda »), puis il faut faire défiler | Je tombe sur aujourd'hui, mais les heures déjà passées sont en haut, avec des cartes « Personne pour l'instant » grandes comme l'écran. La réservation du jour est une ligne de 13 px en bas. |
| Qui vient demain ? | E3.9 | simple | 1 appui (« Réservations ») | « Demain · vendredi 4 décembre », le premier nom est visible tout de suite. |
| Un client sonne sans avoir réservé | E3.1 (canal « Sur place »), E2 | perdu | essayé : aucun créneau possible | Le créneau de 15 h déjà commencé est grisé « passé ». « Aujourd'hui » n'est pas dans la liste des jours : il faut toucher « Autre jour », puis choisir la date. Je ne peux pas noter ceux qui sont à la porte. |
| Mon client passe de 6 à 8 et préfère 17 h | E3.6 | simple | 4 appuis, 0,8 s | L'historique dit « Déplacée au samedi 5 décembre, 17:00, passée de 6 à 8 personnes ». Le message de modification est préparé en allemand, « rien n'est parti ». |
| Un groupe de 14 | E3.1 | perdu | 12 appuis sur « + » | Pas de champ où taper « 14 ». Les boutons « + » font 36 px. Recoupe secrétaire n° 9. |
| Un groupe plus grand que les places libres | E3.2 | hésite | 8 appuis | « Il reste 0 place sur ce créneau, pas 10 » et la case « Forcer la saisie ». Je comprends le blocage, pas « forcer la saisie ». L'heure reste bien là où je l'ai mise. |
| Annuler un client | E3.7 | hésite | 3 appuis, 1,9 s | Motif obligatoire, mais boutons coupés (voir plus bas). Après « Doublon ou erreur de saisie », le bouton devient « Annuler sans prévenir », c'est clair. |
| Un client sans e-mail (téléphone seulement) | E4.1, E3.7 | perdu | 6 appuis | « Pas d'adresse e-mail. » et rien à faire. Pas de texte à copier pour WhatsApp. Recoupe le trou 2 de la secrétaire. |
| Un client déjà connu rappelle | règle « langue mémorisée » | perdu | 6 appuis | Voir « Ce qui te perd », n° 4. Recoupe secrétaire n° 6. |
| J'oublie de fermer pour les vendanges | E2.4 | perdu | fermeture en 3 champs, 1,6 s | Je ferme le 18 décembre, où 8 personnes viennent à la raclette. Le jour devient « Fermé », la réservation disparaît de l'agenda, sans avertissement. Recoupe secrétaire n° 2. |
| Bloquer un créneau d'un toucher | E2.7 | hésite | 1 appui | « Créneau bloqué. Personne ne peut plus le réserver. » avec « Annuler ». Mais l'écran remonte tout en haut et je ne vois plus ce que j'ai bloqué (voir n° 7). |
| Faire une nouvelle dégustation | E1.1, critère « 5 minutes » | simple | 4 champs à remplir (titre, texte, prix), environ 1 minute au clavier | Un seul écran. « Publier » enregistre et affiche le bandeau des langues (3 s). |
| Publier ensuite, une fois enregistrée | E1, langues relues | perdu | 2 essais, 3,5 s chacun | Rien : ni message, ni changement. Recoupe secrétaire n° 3. |
| Texte allemand et anglais par l'IA | E1.7 | simple | 2 appuis par langue, 2,1 s | « Texte proposé par l'IA. Relis-le avant de publier. » Mais je n'écris pas allemand : je ne peux pas relire. |
| Donner les jours et l'heure | E2.1 | simple | 4 jours + 1 heure + 1 appui | La grille jour par jour est claire. Le toast dit « est maintenant réservable ». Pas besoin de « Enregistrer » en bas. |
| Glisser une réservation vers une autre heure | E3 + E2 (D-062) | hésite (à refaire à la main) | appui long, glisser | L'élément se grise, une fenêtre « Déplacer la réservation ? » arrive. Mais « Déplacer et prévenir » n'a rien fait en trois essais (10 s). Mon outil simule le doigt, il se peut que ce soit lui. |
| Le client a-t-il reçu quelque chose ? | E4 | hésite | 2 appuis (« Voir ») | « Mode essai : rien n'est parti » est clair. Pendant 3 secondes après l'enregistrement, on lit « Prêt à partir ». |

## 3. Ce qui te perd, du plus grave au moins grave

**1. ~~Une fermeture cache les réservations du jour~~ (corrigé depuis, PR #57)** (recoupe secrétaire n° 2). Où : agenda, jour fermé. J'attendais de voir les 8 personnes de la raclette, avec un mot d'alerte. Je vois « Fermé : TEST vigneron vendanges. Aucune offre n'est proposée ce jour-là. » et rien d'autre. Rien ne m'a dit, en créant la fermeture, qu'il y avait du monde ce jour-là. Capture : `agenda-ferme-cache-la-reservation.png`. (Fermeture retirée juste après.)

**2. ~~« Publier » ne répond rien~~ (corrigé depuis, PR #57)** (recoupe secrétaire n° 3). Où : fiche d'une offre déjà enregistrée, langue encore à relire. Je touche « Publier » : rien. Ni message, ni bandeau, ni changement. Sur une offre toute neuve, le bandeau apparaît. Après, plus jamais. Je pense que je me suis trompé de bouton. Capture : `publier-ne-repond-rien.png`.

**3. Glisser une réservation : « Déplacer et prévenir » n'a rien fait (à confirmer à la main avant de le compter comme défaut).** Où : agenda, jour. L'appui long grise la réservation. En la lâchant sur le créneau de 15 h, la fenêtre arrive. Je touche le bouton rouge : rien en 10 secondes, trois fois, et la réservation reste à 10 h. À refaire à la main par quelqu'un, car mon doigt est simulé. Deux autres points sûrs : aucun créneau n'est marqué pour me dire où lâcher, et le bouton « Annuler » de cette fenêtre peut se lire « annuler la réservation ». Capture : `glisser-fenetre-deplacer.png`.

**4. Un client déjà connu : mon nom disparaît** (recoupe secrétaire n° 6 pour la langue ; la langue est reprise depuis la PR #57, le nom écarté sans le dire reste). Où : « Nouvelle réservation ». J'ai tapé « TEST vigneron Telephone » avec le numéro d'un client connu. L'application a rattaché la réservation à la fiche existante : « TEST secrétaire Keller 2 », 2 réservations. Mon nom a disparu sans un mot, et le message part en français alors que cette personne est allemande (fiche « DE »). Je ne sais pas à qui j'ai noté la réservation. Il faudrait un « C'est bien Keller 2 ? ».

**5. Le client sans e-mail reste sans rien.** Où : fiche de la réservation, « Messages au visiteur ». « Pas d'adresse e-mail. · français », et le bouton « Voir » ouvre un texte que je ne peux pas copier. Pour mes clients qui appellent, c'est la majorité. Recoupe le trou 2 de la secrétaire. Après une annulation, la bannière dit « Le message au visiteur est prêt », alors qu'il n'y a nulle part où l'envoyer. Capture : `visiteur-sans-email-messages.png`.

**6. L'écran « Annuler » : ~~les boutons sont coupés~~ (corrigé depuis, PR #57) ; restent la bulle anglaise et la bannière « message prêt ».** Où : annulation d'une réservation, à 390 px. Les boutons disent « Garder la réservation » et « Annuler et prévenir le visiteur », le deuxième est coupé des deux côtés (« nuler et prévenir le visite »). Et quand je n'ai choisi aucun motif, une bulle du navigateur dit « Please select one of these options. », en anglais. C'est l'écran où on ne veut pas se tromper. Capture : `annuler-boutons-rognes-et-message-anglais.png`. Après « Doublon ou erreur de saisie », la bannière dit quand même « Le message au visiteur est prêt », alors que le texte juste au-dessus disait qu'aucun message ne part.

**7. Bloquer un créneau : l'écran remonte.** (Recoupe en partie secrétaire n° 5 : le bouton s'appelle toujours juste « Bloquer », mais il est maintenant dans la carte de l'offre, c'est mieux.) Où : agenda, jour. Je touche « Bloquer » sur le 4e créneau de la journée. L'écran revient en haut, mesuré : de 646 px à 58 px. Je ne vois plus la carte que je viens de bloquer, il me reste le bandeau « Créneau bloqué ». Capture : `bloquer-remonte-en-haut-de-l-agenda.png`.

**8. Un client sonne à la porte et je ne peux pas le noter.** Où : « Nouvelle réservation ». Le créneau d'aujourd'hui à 15 h, commencé depuis une demi-heure, est grisé « passé ». « Aujourd'hui » n'est pas dans la liste des jours, il faut passer par « Autre jour ». Capture : `nouvelle-reservation-aujourdhui-passe.png`.

**9. ~~Les groupes se saisissent à coups de « + »~~ (corrigé depuis : le nombre se tape au clavier).** (Recoupe secrétaire n° 9.) 14 personnes = 12 appuis, boutons de 36 px, un peu serrés. La case « Forcer la saisie » fait 18 px. Capture : `reservation-groupe-trop-grand-forcer.png`.

**10. Après « Enregistrer », la fiche s'ouvre au milieu de la page.** Je ne vois ni « Confirmée » ni le numéro, juste le message qui disparaît en 3 secondes. Capture : `fiche-apres-enregistrer-mode-essai.png`.

**11. La première offre proposée dans « Nouvelle réservation » a changé en cours de route.** Au début c'était la dégustation. Plus tard, c'était « Journée découverte de Fully », qui n'a aucun créneau : l'écran dit « Aucun créneau ce jour-là » et seul « Aujourd'hui » apparaît. Je ne sais pas si c'est voulu (ordre par dernière modification ?). À surveiller : un vigneron qui tombe là croit que l'agenda est vide.

**12. Sur la liste des réservations, la bande de filtres déborde de côté** (« Toutes » est coupé à droite, à 390 px). Je ne sais pas qu'il y en a d'autres.

**13. Autres :** l'adresse de la cave (`/cave/trois-murets`) donne « Page introuvable » ; il faut passer par `/offres`. « Page du visiteur » (13 px, 16 px de haut) s'ouvre dans un nouvel onglet. Le texte coupé « Publier sans ces langues » touche presque le bord du bouton. Le message allemand garde « Au caveau, Chemin des Murets 3 » en français (recoupe secrétaire n° 8, non retesté à fond).

## 4. Les mots à changer

| Mot vu à l'écran | Ce que j'aurais compris |
|---|---|
| « Forcer la saisie » | « Noter quand même » |
| « Créneaux » (partout) | « Heures » ou « Séances » |
| « Créneau bloqué. Personne ne peut plus le réserver. » | « Heure fermée à la réservation » (et dire laquelle) |
| « Publiée, sans créneau à venir : personne ne peut encore la réserver. » | « En ligne, mais sans heure : personne ne peut réserver. » |
| « Brouillon » | « Pas encore en ligne » |
| « À chiffrer » | « Prix à donner » |
| « Mode essai : rien n'est parti · allemand » | Clair. Mais « Prêt à partir » 3 secondes avant : on croit que ça part. |
| « 17 mode essai : rien n'est parti, 11 retenu : adresse hors de la liste de test » (Réglages > Messages) | Je ne comprends pas « retenu » ni « liste de test ». |
| « 4 p. » dans le mois | « 4 pers. » |
| « Proposer à nouveau » / « J'ai relu, c'est bon » | Clair pour l'IA. Mais je n'écris pas allemand : « J'ai relu » ne dit rien pour moi. |
| « Annuler » dans la fenêtre de déplacement | « Laisser où c'était » |
| « Déplacer et prévenir » | Clair. |
| « Alertes et expéditeur » | « Les messages que je reçois » |

## 5. Mesures au téléphone

Réseau normal (depuis mon poste de test, donc plus rapide qu'un coteau) :

| Action | Temps |
|---|---|
| Changer de page (Agenda, Réservations, Offres, Réglages) | 300 à 660 ms (budget 300 ms : juste dépassé sur « Réservations », « Agenda » et le formulaire) |
| Jour suivant dans l'agenda | 300 à 350 ms |
| Enregistrer une réservation | 0,7 s |
| Modifier une réservation | 0,8 s |
| Annuler (avec motif) | moins de 2 s |
| Texte allemand par l'IA | 2,1 s (bouton « L'IA écrit… » non vérifié) |
| « Publier » une offre neuve (avec la sauvegarde) | 3 s |

Réseau lent (400 kbit/s, 400 ms) :

| Action | Temps |
|---|---|
| Première ouverture de la liste des offres | 7,2 s |
| Passer d'un onglet à l'autre | 0,7 s à 1,2 s |
| Enregistrer une réservation | 1,1 s |

Cibles trop petites (moins de 44 px) : boutons « + » et « − » (36 × 36), « Réserver » et « Bloquer » dans l'agenda (36 px de haut, 8 px entre les deux), « Proposer le texte » (36), onglets d'une offre (33), « Voir » dans la fiche (29 × 21), « Page du visiteur » (101 × 16), les jours du mois dans l'agenda (51 × 56, c'est bon), la poubelle des fermetures (40 × 44, sans question avant de retirer), le bouton « … » d'une offre (40 × 44), motifs d'annulation (38), « Aujourd'hui » dans l'agenda (36).

Textes trop petits (moins de 16 px) : presque tout. Sur la liste des offres, 305 morceaux de texte sur 306 sont à 12, 13, 14 ou 15 px. Dans le mois de l'agenda, les nombres de personnes sont à 12 px. Les champs à remplir sont à 16 px, ce qui est bon.

Défilement de côté : aucun sur la page. La bande de filtres des réservations et la bande des onglets d'une offre défilent de côté (la seconde : plus de 530 px de large pour 390 px d'écran).

Défilement vers le bas : « Enregistrer et confirmer » est à environ 1,6 écran du haut du formulaire.

## 6. Trous dans la référence

- **Un client à la porte, sans réservation.** La référence parle de saisie après un appel, pas d'un client présent. Il faudrait une saisie « maintenant, sur place », qui accepte un créneau commencé.
- **Un retard.** « On aura 20 minutes de retard » : rien dans E3 ou E4 pour le noter ou prévenir. Au minimum un bouton « En retard » sur la fiche.
- **La liste du jour du matin.** Le parcours type (section 3, étape 4) dit « le matin, la cave voit sa liste du jour », mais E1 à E4 ne la décrivent pas. Aujourd'hui, c'est l'agenda du jour, avec les heures passées en haut.
- **Un client déjà connu avec un autre nom.** Qui l'emporte, le nom de la fiche ou celui que je tape ? À préciser en E3.5 (recoupe le trou 6 de la secrétaire sur la langue).
- **Un groupe saisi au clavier** : une cave qui reçoit un car ne peut pas toucher 40 fois « + ». À préciser avec un seuil.
- **Un client sans e-mail** : confirmation par texte à copier (recoupe le trou 2 de la secrétaire).
- **Fermer sans toucher aux réservations** : dire ce que la cave voit ce jour-là (recoupe le trou 4 de la secrétaire).
- **Une offre dont la langue relue n'est pas celle du vigneron** : une cave qui n'écrit pas allemand ne peut pas « relire » un texte allemand. La référence ne dit pas qui relit.
- **Fermer chaque lundi** : la cave ferme le lundi toute l'année. Aujourd'hui, on n'ajoute simplement pas de créneau le lundi, ce qui marche. Mais la référence ne le dit nulle part.

## 7. À trancher par Sam

- **Quand le mode essai s'arrête.** Tant que l'application est en mode essai, rien ne part, même à un vrai client. Le passage aux vrais envois (Brevo) reste son choix et une action externe en son nom.
- **Un client sans e-mail : qu'est-ce qui lui part ?** Un texte à copier dans le WhatsApp de la cave coûte zéro. Un SMS envoyé depuis EnCave serait une dépense qui revient chaque mois et une action au nom de la cave. À trancher avant de coder.

## 8. Données de test, créées et nettoyées

Tout porte le préfixe « TEST vigneron », avec des adresses `@example.com` ou le numéro d'un autre fichier de test (voir le n° 4).

| Créé | Nettoyé |
|---|---|
| Réservation N° 1015, TEST vigneron Müller (6 puis 8 personnes, 5.12, 17 h), message de confirmation et de modification « mode essai » | Annulée, motif « Doublon ou erreur de saisie », sans message |
| Réservation N° 1016, rattachée par erreur à TEST secrétaire Keller 2 (4.12, 15 h), message « Pas d'adresse e-mail » | Annulée, motif « À la demande du visiteur » (avant l'arrivée du nouveau motif) |
| Réservation N° 1017, TEST vigneron Lent (5.12, 10 h, test du réseau lent) | Annulée, motif « Doublon ou erreur de saisie », sans message |
| Offre « TEST vigneron Dégustation Humagne », publiée, avec 92 créneaux (mer. à sam., 16 h) | **Archivée** |
| Une seconde offre « TEST vigneron Dégustation Humagne », créée par erreur lors d'un essai de mon outil, brouillon | **Archivée** |
| Fermeture « TEST vigneron vendanges », 18.12 | **Retirée**, vérifié sur la page des fermetures |
| Un créneau bloqué (16 h, 4.12) | **Débloqué**, vérifié dans l'agenda |
| 2 appels à l'IA (allemand puis anglais, sur l'offre de test) | Rien à nettoyer |

**Ce qui ne peut pas être nettoyé par l'interface :**
- Deux fiches visiteur « TEST vigneron Müller » et « TEST vigneron Lent » restent dans la liste (l'application ne supprime pas).
- Les trois réservations annulées restent visibles dans « Annulées ».
- Les 92 créneaux de l'offre archivée n'apparaissent plus, mais je n'ai pas vérifié qu'ils ont disparu de la base.

**Pas de moi mais à signaler :** la réservation « TEST secrétaire Weber » du 9.12 à 10 h est encore « Confirmée » dans la liste « À venir » (la secrétaire a écrit les avoir toutes annulées). La N° 1010 « Venue » de la secrétaire est toujours dans l'agenda d'aujourd'hui.

**Garde-fou :** vérifié sur la première réservation (N° 1015) puis sur toutes les autres : chaque message porte « Mode essai : rien n'est parti » ou « Pas d'adresse e-mail ». Aucun n'était « envoyé » ou « en cours ». Je n'ai touché ni à Vercel, ni à la base, ni aux modèles de messages.

**Pas testé :** la dictée vocale (je n'ai pas parlé dans le micro), les photos, l'alerte à la cave et le résumé du soir (aucun écran pour les lire), le rappel de la veille, le lien du visiteur anglais, un compte avec la connexion (reportée).
