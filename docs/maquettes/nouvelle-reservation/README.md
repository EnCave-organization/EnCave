# Nouvelle réservation : on choisit un événement, puis sa date (E3.1)

Maquette : `index.html`, un seul fichier, à ouvrir au téléphone ou à l'ordinateur. [Visible en ligne](https://claude.ai/artifact/KSdLkbRh8YWH1MazP41Pdh). **Validée telle quelle par Sam le 29.12.2026, codée le 30.12.2026 (D-196, [[produit/plans/nouvelle-reservation]]).** L'écran de l'application fait foi ; il s'en écarte sur quelques règles, écrites dans le plan. Cave et visiteurs fictifs ; dans la maquette, on est le mardi 29 décembre 2026. En haut, ‹ et › passent d'un écran à l'autre, le titre ouvre le sommaire, « Pourquoi » explique l'écran.

D'où elle vient : au test du 28.12.2026, Sam trouve qu'« on parle trop d'heure et de date » et veut pouvoir dire « inscrit laura à la dégustation dans les vigne le samedi 9 janvier ».

## Choix faits
- **L'événement d'abord, puis une de ses dates.** Une ligne dit tout : « Samedi 9 janvier à 10 h, 8 places libres ». Le jour et l'heure se prennent d'un seul toucher.
- **Une phrase se remplit en haut** : « Inscrire Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes. » Ce qui manque y est souligné. La cave la relit au client avant de raccrocher.
- **« Inscrire Laura », pas « Laura vient »** : la phrase reste juste pour « Luc et Nadia » ou « Fiduciaire Morand », sans accord à deviner. « 2 personnes » et non « à 2 », qui se confond avec une heure juste après « à 10 h ».
- **Le prochain rendez-vous libre reste choisi à l'ouverture**, comme aujourd'hui. Sans cela, le cas le plus rapide coûterait un toucher de plus. La phrase rend ce choix visible.
- **Plusieurs heures le même jour** : une ligne par jour, ses heures à droite avec leurs places.
- **Au téléphone, une étape faite se replie.** Après l'événement, on voit ses dates. Après la date, le nom arrive sous la phrase. « Changer » rouvre les listes. À l'ordinateur, tout reste visible sur deux colonnes, et le bouton d'enregistrement reste à l'écran.
- **Le nom passe avant le nombre de personnes** : c'est le premier trou de la phrase.
- **Complet** : « Inscrire quand même » reste, et un bouton propose la prochaine date qui a assez de places.
- **Après l'enregistrement**, le message redit la phrase : « Tu as inscrit Laura Bonvin à… ».
- **L'assistant** : un lien discret à l'ordinateur. Au téléphone, « Dicter » est déjà en haut de l'écran.

### Écarté
- Une seule liste de tous les rendez-vous de la semaine : une cave avec trois heures par jour aurait plus de vingt lignes, et il faudrait chercher l'événement dedans.
- Une phrase à trous qu'on touche mot par mot : les mots sont trop petits pour le pouce, et chaque trou ajoute une feuille à ouvrir.
- Rien de choisi à l'ouverture : plus propre, mais un ou deux touchers de plus quand le prochain rendez-vous est le bon.

## Touchers, avant et après
Comptés le 29.12.2026 en touchant vraiment les deux écrans à 390 px avec un script (application en local, puis maquette). Un toucher sur un champ compte pour un, la frappe ne compte pas. Chaque ligne comprend le nom, le contact et « Enregistrer ». Le bouton n'a pas été touché dans l'application : il est ajouté au compte.

| Cas | Aujourd'hui | Maquette |
|---|---|---|
| Le prochain rendez-vous libre | 3 | 3 |
| Un autre événement, un samedi, une seule heure | 5 | 5 |
| Le même événement, samedi à la première heure | 4 | 4 |
| Le même événement, samedi à 15 h | 5 | **4** |
| Une date plus lointaine (9 janvier à 15 h) | 7 | **6** |
| Autre heure (samedi à 14 h 30) | 8 | 8 |
| Sur demande, le mois suivant | 10 | 10 |

Pour une date lointaine, le toucher gagné vient du calendrier, qui s'ouvre après les dates déjà affichées. Le gain dépend donc du jour : en milieu de mois, il peut disparaître.

**Ce qu'on perd :** à l'ouverture au téléphone, le champ Nom est 73 px plus bas qu'aujourd'hui. Dès qu'une date est touchée, il remonte à l'écran.

## Pour le codeur
- **Écrans** : `saisie.tsx`, `nouvelle/page.tsx` et le message de `[id]/page.tsx`. Les classes nouvelles (`nr-…`) sont dans la partie 2 du style de `index.html` ; le reste vient de `src/styles`.
- **La base ne change pas.** Un rendez-vous choisi poste les mêmes champs : `offre`, `date`, `heure`, `libre`, `forcer`, `soumission`.
- **Les dates** : `joursOuverts` puis `creneauxDuJour` pour chacun des sept jours, dans le navigateur (`calendrier` y est déjà). Borne à passer : `dernierJour`, pas l'horizon des visiteurs, sinon un événement à date unique plus lointain n'aurait aucune date. « Prendre plutôt » cherche dans les mêmes données. Mesurer l'affichage avant et après (D-057) : c'est sept fois plus de calcul qu'aujourd'hui, plus une première date par événement.
- **Une ligne par date, ou une ligne par jour** : la seconde dès qu'un des jours affichés a plus d'une heure.
- **La ligne d'un événement annonce la date que son toucher prendra**, jamais une autre, même pendant qu'on tape le nombre de personnes.
- **Le nombre de personnes** suit l'événement (dix au moins pour une sortie d'entreprise) tant que la cave ne l'a pas saisi. Une fois saisi, il ne bouge plus.
- **Changer d'événement** garde le jour s'il y a lieu ce jour-là, même après un passage par un événement sur demande ; sinon, la première date qui a assez de places. Changer le nombre de personnes ne déplace jamais la date.
- **États d'une heure** : la maquette montre « complet » et « hors horaire ». Garder aussi `ETATS_FERMES` (bloqué, fermé, occupé, passé) et leurs messages.
- **Hors horaire** : l'avertissement « reste ouvert en ligne » et celui des visites qui se chevauchent restent.
- **L'article** (« à la Dégustation », « à l'Atelier », « au Repas ») vient du premier mot du titre (`ARTICLES` dans le script). Un mot inconnu donne « à « Titre » », juste dans tous les cas. À mettre dans `domaine/`, avec un test.
- **Heures en « 10 h »** sur cet écran, comme on le dit. Le design system écrit « 10:00 » et l'agenda aussi : à trancher pour toute l'application avant de coder, sinon les deux se côtoient. La feuille de l'heure garde « 14:30 », qui se tape.
- **L'année** s'ajoute dans la phrase quand la date est à plus de dix mois.
- **Repli au téléphone** : un toucher replie, les flèches du clavier parcourent la liste sans replier. Après un repli, le focus va sur la phrase. La phrase n'est pas annoncée à chaque lettre tapée : annoncer seulement un changement de rendez-vous.
- **Venir de l'agenda** (`o`, `d`, `h`) ouvre l'écran déjà replié, sur la phrase.
- **Le calendrier** s'ouvre sur la date qui suit la dernière affichée : `FeuilleCalendrier` a besoin d'un jour de départ, distinct du jour choisi.
- **Plus de six événements** : cinq, puis « Voir les autres ». Remplace le menu déroulant du navigateur.
- **`Saisie` sert aussi à modifier** une réservation. Même liste de dates, sans le choix de l'événement ; cet écran n'est pas dessiné.
- **Le message** : `?fait=creee` ne porte pas la phrase. La page la construit avec la réservation lue, jamais avec l'adresse. Garder les textes de `deja` et `creee-connu`.
- **Le nom dans la phrase** est celui qui sera enregistré : si le contact est déjà celui de quelqu'un d'autre (alerte « autre nom »), la phrase prend le nom de sa fiche.
- **Textes d'envoi et bouton** : garder les règles de `saisie.tsx` (`envoi`, `rappel`, `modePrix`). La maquette les simplifie : elle traite toute offre sur demande comme un devis.
- **À garder tel quel** : le brouillon après une coupure, la case du carnet qui passe en haut pendant la recopie, la visite dans le passé, les langues pas relues, les alertes « autre nom » et doublon.

## Pas vérifié
- Aucune cave n'a essayé l'écran : les trente secondes ne sont pas chronométrées, seuls les touchers sont comptés.
- Ni vrai téléphone, ni lecteur d'écran.
- La vitesse avec de vraies données.
- La recopie du carnet, le passé et la coupure de réseau ne sont pas dessinés.
- Prix, places et horaires sont inventés.
