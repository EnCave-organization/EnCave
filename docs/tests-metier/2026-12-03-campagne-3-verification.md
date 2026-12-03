# Campagne 3 : vérification des correctifs de la PR #60 (D-071)

Date : 3.12.2026. Application en ligne, cave fictive Trois Murets, 390 px. Captures `c3-` dans ce dossier.

## En bref

- **Les 6 points sont corrigés.** Je n'ai rien vu de régressé sur la saisie d'une réservation ni sur l'agenda.
- **Garde-fou tenu.** Première réservation (N° 1025) : « Mode essai : rien n'est parti ». Aucune IA utilisée.
- **Deux petites choses restantes** (mineures, voir plus bas) : juste après la création, la fiche dit « Prêt à partir » avant de passer à « Mode essai » ; une langue vide est dite « pas relue » à la publication.
- **À trancher par Sam :** rien.

## Tableau

| # | Point | Verdict | Ce que j'ai vu |
|---|---|---|---|
| 1a | Confirmation allemande, cépages | **corrigé** | Réservation du jeu. 10 déc., 10:00, e-mail @example.com. Le message : « Ort : Im Weinkeller, Chemin des Murets 3, 1926 Fully », titre et texte en allemand, pied de page allemand. Aucun français hors nom de la cave, adresse et nom du visiteur. `c3-confirmation-allemande.png` |
| 1b | Onglet Allemand : « Lieu pas encore traduit » | **corrigé** | Sur mon offre (titre allemand rempli, lieu vide) : « Lieu pas encore traduit. Les messages en allemand donnent pour l'instant « Au caveau… » en français. » `c3-lieu-pas-traduit.png`. Les offres existantes ont toutes leur lieu allemand, donc pas d'avertissement chez elles. |
| 2 | Lieu allemand seul gardé | **corrigé** | Enregistré en brouillon avec seulement « Im Weinkeller TEST », rouvert : le lieu y est, le titre allemand reste vide. |
| 3 | « Annuler sans prévenir » | **corrigé** | Toast : « Réservation annulée. Aucun message n'est envoyé au visiteur. » Après rechargement : plus de toast, fiche « Annulée par la cave ». `c3-annuler-sans-prevenir.png`. Le bouton n'apparaît qu'après le choix du motif (voir plus bas). |
| 4 | Avertissement langue non relue | **corrigé** | Offre sans anglais publié, langue EN : « Cette offre n'est pas relue en anglais : le message nommera seulement le type d'offre et donnera le lieu en français. Relis cette langue dans la fiche de l'offre. » Sous les boutons FR / DE / EN. En DE avec lieu non traduit : avertissement adapté. En FR : rien. `c3-avertissement-langue.png` |
| 5 | Langue d'un visiteur connu | **corrigé** | `test.weber@example.com` tapé : DE coché, « Langue de ce visiteur : allemand. » `c3-langue-visiteur-connu.png` |
| 6 | Onglets de la fiche d'offre | **corrigé** | « Lieu et… » s'efface vers la droite : on devine la suite. `c3-onglets-390.png` |
| R | Saisie + agenda (coup d'oeil) | **colle** | Saisie en 6 s environ pour 4 personnes. 15 personnes sur 12 libres : « Il reste 12 places sur ce créneau, pas 15 », heure inchangée. Prix 80 CHF juste. Agenda du jour : créneaux, compteurs, « Passé », « Trop proche pour être réservé », « Bloquer 16:30 » présents. |

## Ce qui coince encore (mineur)

1. **« Prêt à partir » trompeur juste après la création.** La fiche affichée tout de suite montre « Prêt à partir · allemand » ; au rechargement, c'est « Mode essai : rien n'est parti ». Pour un visiteur sans e-mail (téléphone seulement), c'est « Prêt à partir » puis « Pas d'adresse e-mail. ». Avec le garde-fou, on croit un instant que ça part. À corriger : afficher l'état définitif tout de suite.
2. **Langue vide dite « pas relue ».** Mon offre avait l'anglais vide (« Anglais · vide »), et le bandeau de publication a dit « Le texte en anglais n'est pas encore relu ». Il vaudrait mieux « Pas de texte en anglais ». Rien de grave : « Publier sans cette langue » règle le cas.
3. **« Annuler sans prévenir » invisible au départ.** Il n'apparaît qu'après le choix d'un motif. Au bureau, on cherche le bouton. Un texte « Choisis un motif » aiderait.

## Trou dans la référence

Aucun nouveau.

## Données de test

- Offre « TEST secrétaire dégustation lieu » : archivée (avec ses créneaux de 16:30).
- Réservations N° 1025 (TEST secrétaire Weber) et N° 1026 (TEST secrétaire Dupont) : annulées, motif « Doublon ou erreur de saisie », sans message.
- Visiteurs « TEST secrétaire Dupont » (+41 79 000 00 03) et « TEST secrétaire Weber » : restent dans la liste, l'interface ne supprime pas ; repérables par le préfixe.
- Aucun envoi réel : tous les messages en « Mode essai ».
