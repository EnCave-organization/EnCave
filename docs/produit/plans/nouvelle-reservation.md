---
type: plan
epic: E3.1 (sujet P2)
maj: 2026-12-30
statut: en cours
---

# Plan : « Nouvelle réservation », on choisit un événement puis sa date

> Maquette validée telle quelle par Sam le 29.12.2026 : `docs/maquettes/nouvelle-reservation/`. Sa section « Pour le codeur » vaut règle.

**But :** la cave inscrit quelqu'un à un événement d'un toucher sur une date, relit une phrase, et retrouve cette phrase dans le message après l'enregistrement. La base, les champs postés et les règles du serveur ne changent pas. `R/` = `src/app/cave/[slug]/reservations/`.

## Choix
1. **« Modifier » prend la nouvelle liste de dates**, sans liste d'événements, sans phrase, sans repli, champs dans l'ordre actuel. Garder l'ancien écran laisserait deux sélecteurs et deux façons de poster l'heure à entretenir.
2. **« 10 h » dans tout le formulaire et dans le message**, par une seule fonction `heureParlee`. La feuille de l'heure garde « 14:30 ». L'agenda, la fiche, les listes et `placesInsuffisantes` restent en « 10:00 ». Règle : « 10 h » dans une phrase qu'on dit, « 15:00 » dans une grille, une liste ou un champ.
3. **Le jour et l'heure après un changement d'événement.**
   - Le jour ne se garde que si la cave l'a choisi elle-même : une date ou une heure touchée, le calendrier, l'adresse (agenda, demande) ou un brouillon. Un jour proposé d'office, à l'ouverture ou par un toucher sur un événement, ne se garde pas : l'événement touché prend son prochain rendez-vous libre.
   - Un jour choisi reste dès que l'événement a des heures ce jour-là, même s'il est fermé, bloqué ou pris ailleurs : l'alerte le dit et « Inscrire quand même » décide.
   - L'heure est la même si l'événement l'a ce jour-là, sinon la première qui a assez de places. « L'heure a changé » disparaît.
   - La ligne de l'événement annonce toujours ce que son toucher prend.
4. **L'heure tapée (« Autre heure ») reste** quand on change d'événement ou de jour au calendrier, même si elle fait partie de l'horaire du jour courant. `libre` n'est posté que si elle n'est pas dans l'horaire du jour choisi. Toucher une ligne prend exactement ce jour et cette heure. « Choisir l'heure », sur la ligne d'un jour sans horaire, vaut pour le jour de cette ligne.
5. **La première date d'un événement se cherche dans ses sept jours affichés** ; si aucun n'a assez de places, le premier, et l'alerte propose « Prendre plutôt » (jusqu'à 60 jours ouverts, pour l'événement courant seulement).
6. **Passer à un événement sur demande vide le jour et l'heure** ; un jour choisi par la cave (choix 3) reste en mémoire pour l'événement suivant, un jour proposé d'office non. Venir de l'agenda ou d'une demande avec `d` et `h` les garde.
7. **Les textes du serveur restent** : `placesInsuffisantes`, `MESSAGES_RESERVATION`, `deja`, `creee-connu`.
8. **Libellé « Téléphone, e-mail ou les deux »** ; aide « De 2 à 12 personnes. » (« 1 personne » pour une offre individuelle).
9. **Liste d'événements à plat**, dans l'ordre actuel. Plus de `<select>` ni de groupe.
10. **Message en texte simple, 7 secondes** : `Toast` reçoit une `duree` facultative.
11. **Le repli est décidé par la page** : prop `etape` (« tout », « quand », « fait »). C'est du style sous 900 px ; sans effet à l'ordinateur.
12. **Next garde l'écran quitté.** Arriver avec un autre `o`, `d` ou `h` ouvre une saisie neuve sur ce rendez-vous ; revenir à la même adresse, sans être passé par une autre, garde la saisie en cours. La clé d'un envoi resté sans réponse survit au changement de créneau, pour ne jamais faire de doublon.
13. **Bouton gris faute de jour ou d'heure** : une ligne sous le total le dit (« Il manque le jour et l'heure. »).

## Étape 1 : les mots et les rendez-vous (rien de visible)
`src/domaine/calendrier/format.ts` (`heureParlee`, `quandParle(date, heure, aujourdhui)`, espaces insécables, année au-delà de dix mois ; `personnesParlees`), `src/domaine/offres/article.ts` (`avecArticle`), `src/domaine/reservations/phrase.ts` (`phraseInscription` rend des segments `{texte, fort?, trou?}`, servis au formulaire et au message), `src/domaine/reservations/rendez-vous.ts` (`rendezVousDe(offre, offres, dispo, ctx, depuis, fin, combien)`, même filtre que `joursOuverts` mais `heuresDuJour` d'abord ; `rendezVousPour(liste, {jour, heure, libre}, n)` ; `suivantAvecPlaces`).

Tests :
- « 10:00 » → « 10 h » ; « 14:30 » → « 14 h 30 » ; « 09:05 » → « 9 h 05 ».
- « Dégustation… » → « à la » ; « Atelier… » → « à l' » ; « Repas » → « au » ; « Caves ouvertes » → « aux » ; mot inconnu → à « Titre ».
- Laura Bonvin, vignes, 2027-01-09 10:00, 2 adultes, vu du 2026-12-29 → « Inscrire Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes. »
- Nom vide → trou « qui ? » ; sans date ni heure → « quel jour ? », « quelle heure ? » ; 2 adultes et 1 enfant ; demain → « demain, mercredi 30 décembre à 10 h ».
- À onze mois → l'année ; à neuf mois, une autre année → pas d'année.
- Date unique au-delà de l'horizon des visiteurs → rendue avec la borne `dernierJour`.
- Jour fermé, bloqué ou pris ailleurs → absent ; aujourd'hui avec une heure passée et une à venir → présent ; aucune date sur 730 jours → liste vide.
- Jour choisi : même heure si elle existe, sinon la première avec assez de places ; un jour fermé, bloqué ou pris ailleurs reste ; sans cet événement → première date des sept avec assez de places, sinon la première. Heure tapée → rien ne bouge.
- `suivantAvecPlaces` : le suivant qui en a 12 ; aucun en 60 jours → rien.
- Mêmes libellés avec `TZ` à New York.

## Étape 2 : l'écran, sans repli
`R/saisie.tsx` (pastilles et `<select>` retirés ; champs cachés `date`, `heure`, `libre` ; radios `choix-evenement` et `choix-rdv` ; nom avant le nombre ; « Prendre plutôt » dans le bandeau), nouveau `R/rendez-vous.tsx` (`Phrase`, `ListeEvenements`, `ListeDates`), `selecteur-date.tsx` (prop `depart`), `selecteur-heure.tsx` (exporter la feuille, titre « Heure du samedi 9 janvier »), `src/styles/reservations.css` (classes `nr-…`, retirer celles devenues inutiles). Un `useMemo` sur `calendrier`, borne `dernierJour`.

Tests :
- À l'ouverture, le premier rendez-vous libre est coché, dit par la phrase et posté, aussi dans le HTML du serveur.
- Toucher une date poste ce jour et cette heure, sans `libre`.
- Un jour affiché a deux heures → une ligne par jour ; sinon une ligne par date.
- La ligne d'un événement annonce la date que son toucher prend, même pendant la frappe du nombre ; elle suit le minimum de l'événement tant que rien n'est saisi.
- Nombre saisi (même retapé à l'identique) → il ne bouge plus ; changer le nombre ne déplace jamais la date.
- Changer d'événement garde le jour choisi par la cave s'il a lieu ce jour-là, aussi après un événement sur demande. Un jour proposé d'office ne se garde pas : toucher un autre événement puis revenir rend le prochain rendez-vous libre.
- Jour choisi fermé, bloqué ou pris ailleurs pour l'autre événement → il reste, sa ligne l'annonce, l'alerte et « Inscrire quand même ».
- Sur demande : phrase à trous, bouton désactivé tant qu'il manque le jour ou l'heure.
- Huit événements → cinq lignes et « Voir les 3 autres événements » ; le choisi est toujours visible.
- Titre de 120 caractères, nom de 60 → aucun débordement à 390 px.
- Complet → `forcer` exigé ; « Prendre plutôt le … » prend la date et retire `forcer`.
- `bloqué`, `fermé`, `occupé`, `occupé ailleurs`, `passé` : libellé, message et `forcer` comme avant.
- « Autre heure » 14:30 → « hors horaire », `libre=oui`, avertissements d'avant ; heure vide ou fausse → bouton désactivé.
- Une heure tapée qui est dans l'horaire du jour → pas de `libre` ; elle reste au changement de jour ou d'événement, avec `libre` là où elle n'est plus dans l'horaire.
- Jour sans horaire → « Choisir l'heure » ; pas d'enregistrement sans heure.
- Il manque le jour, l'heure ou les deux → une ligne le dit, reliée au bouton par `aria-describedby`.
- « 1er janvier » dans le titre de la feuille de l'heure, le calendrier, le champ de date et l'alerte de doublon.
- « Autre date » s'ouvre après la dernière date affichée ; un jour hors liste se place en haut.
- Contact d'une autre fiche → la phrase prend le nom de la fiche.
- Visite passée, brouillon, carnet, langues pas relues, textes d'envoi, bouton : inchangés.
- Modifier : ni événements ni phrase ; la date de la réservation en haut, cochée ; total, acompte et `version` inchangés. « Choisir l'heure » sur la ligne d'un autre jour ouvre la feuille de ce jour ; la fermer sans choisir garde le rendez-vous d'avant.

## Étape 3 : le repli au téléphone, le focus, l'arrivée
`R/saisie.tsx` (`etape`, « Changer », annonce cachée du seul rendez-vous), `R/nouvelle/page.tsx` (prop `etape`, lien « Le dire à l'assistant » à l'ordinateur), `reservations.css`.

Tests :
- 390 px : toucher un événement montre ses dates ; toucher une date replie, focus sur la phrase ; « Changer » rouvre. Toucher l'événement déjà coché replie aussi et garde l'heure. Les flèches du clavier ne replient pas.
- 1280 px : tout reste visible.
- `?o&d&h` valides → replié ; `?o` ou `?o&d` → les dates ; rien → tout. Offre archivée ou inconnue → jamais replié.
- Demande complète ou brouillon → replié. Après un enregistrement, l'écran rouvre à neuf.
- Autre `o`, `d` ou `h` sur l'écran gardé → saisie neuve ; même adresse → saisie gardée. Envoi sans réponse, autre créneau, retour au même → la même clé de soumission.
- Taper le nom n'annonce rien ; changer de date annonce une fois.

## Étape 4 : le message, les parcours, la mesure
`R/[id]/page.tsx` (`creee` et `creee-connu` : la phrase vient de la réservation lue, jamais de l'adresse ; demande → « C'est noté : … demande … »), `toast.tsx` (`duree`), `tests/e2e/*`, `docs/design-system/project/README.md`.

Tests :
- « Tu as inscrit Laura Bonvin à la Dégustation dans les vignes, samedi 9 janvier à 10 h, 2 personnes. » ; un paramètre de plus dans l'adresse n'y change rien ; `deja` inchangé ; autre cave → 404 ; rechargement → plus de message.
- Vitesse avant et après (D-057).

## Hors sujet
Agenda, création d'offre, page du visiteur, reste de la fiche, « 10 h » ailleurs, migration, règles du serveur, e-mails.

## Risques
1. `saisie.tsx` a un état dense (heure libre, brouillon, carnet, coupure) : tests existants adaptés avant le code, machine d'état inchangée hors choix 3 et 6.
2. « Modifier » n'est pas dessiné : à regarder en capture avant le merge.
3. Vitesse : si le premier rendu dépasse le budget, calculer les autres événements au premier toucher.
