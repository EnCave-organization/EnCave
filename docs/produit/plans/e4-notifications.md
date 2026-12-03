---
type: plan
epic: E4
maj: 2026-12-03
---

# Plan E4 — Notifications

> Préparé et développé par le chef de cave le 3.12.2026 (D-064). Source : [[produit/reference-encave]], section E4, maquettes `docs/maquettes/app/e-messages.js`, `e-reglages.js` (Réglages, Messages) et `e-visiteur.js` (lien personnel).

**But :** le visiteur et la cave savent toujours où en est une réservation, sans que personne n'écrive de message.

**Garde-fou de Sam :** aucun message ne part à une vraie adresse sans son accord. Le code le garantit (ci-dessous) ; la production reste en mode essai tant que Sam n'a pas dit oui.

## Choix tranchés
- **Garde-fou des envois (variable `EMAILS_MODE`)** : `essai` par défaut, chaque message est rendu, gardé et visible dans EnCave, rien ne part ; `test`, seuls les messages vers `EMAILS_ADRESSES_TEST` partent, les autres sont « retenus » ; `reel`, tout part (décision de Sam). Un réglage incomplet (sans `BREVO_API_KEY` ou `EMAILS_EXPEDITEUR`) retombe en essai. Le mode « bac à sable » de Brevo n'est pas utilisé comme garde-fou : un développeur signale qu'il envoie quand même.
- **Envoi** : Brevo (D-040), au nom de la cave (`sender.name`), réponses à l'adresse de la cave. Appel hors transaction (D-057), délai maximal nommé (10 s).
- **Moins d'une minute** : l'action de la cave (ou du visiteur) prépare le message dans sa transaction, puis `after()` l'envoie juste après la réponse. La tâche du soir reprend ce qui a été interrompu (`en_cours` depuis 15 min, `echec` jusqu'à 3 tentatives). Deux envois simultanés ne partent jamais deux fois : les messages sont réservés par un `update … returning`.
- **Tâche du soir (Vercel Cron, 17:00 UTC, une fois par jour en Hobby)** : rappels de demain, résumé de demain pour la cave, alerte pour une demande restée sans réponse après le délai de la cave. Protégée par `CRON_SECRET`. Jamais deux fois la même chose.
- **Langue (règle E4)** : tout le message est dans la langue du visiteur. Le titre d'offre vient de sa langue s'il est relu, sinon le type de l'offre traduit (« Degustation »), jamais le titre français. Les motifs d'annulation proposés sont traduits ; un motif ou un mot libre de la cave (en français) n'est montré qu'à un francophone.
- **Rappel** : réservation confirmée pour demain, prise au moins 24 h avant la visite (règle E4).
- **Lien personnel** : jeton de 64 caractères au hasard par réservation, valable seulement dans sa cave. Annuler tant que l'annulation gratuite de l'offre court ; changer d'heure le même jour vers une heure ouverte avec assez de places ; accepter un prix (E3.8). Au-delà : « appelez la cave ». Page ni indexée ni transmise par Referer.
- **Alertes à la cave (E4.4)** : seulement pour ce qu'elle n'a pas fait elle-même (le visiteur par son lien, la demande en retard). Par e-mail ; WhatsApp viendra par le numéro d'EnCave (compte Meta d'EnCave, pas de la cave) dès sa validation (D-065).
- **Modèles (E4.6)** : sujet et paragraphe par message et par langue, réécrits par la cave ; `{offre}`, `{date}`, `{cave}` remplacés. Le reste (date, lieu, montant, lien) est ajouté par EnCave. Sans ligne en base : le texte de départ (`src/domaine/notifications/textes.ts`, repris de la maquette).

## Tables (migration `0006_notifications.sql`)
- `caves` : + `email`, `telephone`, `signature`, `alertes` (liste).
- `reservations` : + `jeton` (unique, rempli pour les réservations existantes).
- `messages_visiteur` : + `etat`, `destinataire`, `sujet`, `erreur`, `tentatives`, `tente_le` ; type `rappel`.
- `messages_cave` (alertes et résumé, un résumé par cave et par jour), `modeles_messages` : cloisonnées comme les autres.

## Exemples vérifiables
**D** règle pure, **B** base, **P** Playwright 390 px.

| Exemple | Résultat |
|---|---|
| D : aucun réglage, ou `test` sans clé | mode essai, rien ne part |
| D : mode test, adresse de la liste (majuscules comprises) / autre adresse | envoyé / retenu |
| D : confirmation en allemand | « Ihre Buchung ist bestätigt », « Samstag, 19. Dezember 2026, 15:00 Uhr », aucun mot français |
| D : annulation en allemand, motif « Météo » et mot libre | « Grund: Wetter », mot omis |
| D : rappel, réservation prise 23 h avant | pas de rappel |
| D : lien, 25 h avant avec 24 h d'annulation gratuite / 22 h avant | modifiable / trop tard |
| D : fichier d'agenda | heures UTC, `;` et `,` échappés, lignes de 75 caractères au plus |
| B : réservation en allemand, mode essai | message « simulé », sujet allemand gardé, rien envoyé |
| B : mode test, deux visiteurs | un envoi avec le fichier d'agenda, l'autre retenu ; relancer n'envoie rien de plus |
| B : service en panne | « échec », repris, abandonné après 3 tentatives |
| B : tâche du soir lancée deux fois | un rappel, un résumé |
| B : jeton d'une autre cave, jeton faux | rien |
| B : le visiteur annule, change d'heure, accepte un prix | statut, message au visiteur, alerte à la cave |
| B : la cave annule elle-même | pas d'alerte |
| P : confirmation allemande visible depuis la fiche, rien ne part | « Mode essai : rien n'est parti » |
| P : le visiteur annule en allemand par son lien | la fiche dit « Annulée par le visiteur » |
| P : réécrire la confirmation allemande, puis revenir au texte de départ | aperçu à jour |

## Reste
- **Brevo à ouvrir par Sam**, puis passer en mode `test` avec ses adresses, puis `reel` sur sa décision. Domaine `encave.ch` à authentifier chez Brevo (SPF, DKIM) pour l'adresse d'envoi.
- **Lieu et signature restent tels que la cave les écrit** : un lieu « Au caveau, Chemin des Murets 3 » garde son « Au caveau » en allemand. À traiter avec la traduction des offres (le lieu traduit comme le titre) si la cave pilote le demande ; d'ici là, conseiller une adresse postale simple.
- WhatsApp pour les alertes (compte Meta d'EnCave, D-065). Messages « demande reçue » (E5, réservation en ligne), remerciement et reçu (E7, E8).
