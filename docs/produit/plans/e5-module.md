---
type: plan
epic: E5
maj: 2026-12-03
---

# Plan E5 — Module pour le site

> Préparé et développé par le chef de cave le 3.12.2026 (D-072). Source : [[produit/reference-encave]], section E5, maquettes `docs/maquettes/app/e-visiteur.js` (module, page hébergée) et `e-reglages.js` (Réglages, Module du site).

**But :** le visiteur réserve seul, sur le site de la cave, sans quitter ce site.

**Garde-fou de Sam :** aucun message ne part. Les confirmations et accusés de réception du module passent par le garde-fou d'E4 (`EMAILS_MODE`, essai par défaut).

## Choix tranchés
- **Une seule page, deux habits.** Le module est la page `/r/<cave>` d'EnCave. Sur le site de la cave, elle vit dans un cadre (iframe) ; sans site, elle s'ouvre telle quelle (lien Instagram, code QR au caveau, E5.6). Pas de second code à maintenir.
- **Code à coller (E5.1, E5.2) :** une ligne `<script src=".../module.js" data-cave="<adresse>" async>`, sans dépendance. Par défaut un bouton « Réserver » qui ouvre une fenêtre (`<dialog>`) ; avec `data-forme="calendrier"`, le module dans la page, dont la hauteur suit le contenu (message `postMessage` d'EnCave, origine vérifiée). Le formulaire ne se charge qu'à l'ouverture : le site de la cave reste rapide. Fonctionne sur WordPress, Wix (bloc « Code personnalisé ») et HTML simple ; le guide de l'écran Réglages tient en quatre étapes par plateforme.
- **Encadrement autorisé seulement pour `/r`** (`frame-ancestors *`) ; le reste de l'application refuse d'être encadré (`SAMEORIGIN`).
- **Parcours en quatre étapes (E5.3), porté par l'adresse.** Offre, date et heure, personnes et options, coordonnées. Chaque étape est un lien ou un formulaire GET : pas d'état dans le navigateur, retour arrière juste, page servie par le serveur. Seul code navigateur : la hauteur du cadre.
- **Créneaux :** seuls les créneaux ouverts dans l'horizon de la cave et après le délai minimum de l'offre sont touchables ; « complet » est montré, pas touchable. À la validation, le créneau est revérifié sous verrou (`for update` sur l'offre), comme en E3 : deux visiteurs ne prennent jamais la même dernière place.
- **Ce que le visiteur obtient dépend de l'offre :** confirmation immédiate → réservation confirmée et confirmation (E4) ; confirmation par la cave ou offre sur demande → demande, places tenues le délai de la cave, message « Demande reçue » ; sur devis → demande à chiffrer (E3.8). La cave reçoit une alerte « nouvelle réservation » ou « nouvelle demande en ligne, à traiter ».
- **Langue (E5.4) :** `?lang=` posé par le code à coller depuis la langue de la page, sinon `Accept-Language`, et seulement parmi les langues de la cave ; sinon la première de la cave. Un visiteur déjà connu garde sa langue mémorisée pour les messages.
- **Couleurs (E5.5) :** couleur principale et logo réglés par la cave (Réglages, Module du site). Le texte posé sur la couleur est clair ou foncé selon le contraste WCAG, choisi par le code, jamais par la cave.
- **Accord nouvelles (E5.7) :** case non cochée ; chaque accord est gardé à part (table `accords_nouvelles`, ajout seulement), avec le texte montré et la langue (nLPD).
- **Protection (E5.8), sans captcha :** champ piège invisible (le robot reçoit la même réponse, rien n'est écrit) ; jeton signé avec l'heure d'affichage de l'étape des coordonnées (trop vite ou trop vieux : refusé) ; limites par e-mail et par adresse IP sur une fenêtre glissante, comptées sur une empreinte HMAC propre à la cave (aucune adresse en clair). Tous les seuils sont des colonnes de `caves` (départ : 3 s, 120 min, 3 par visiteur, 20 par adresse, 60 min).
- **Clé de signature :** `ENCAVE_SECRET_FORMULAIRE` si elle existe, sinon dérivée de `DATABASE_URL` (déjà secrète) : rien à régler dans Vercel pour démarrer.
- **Mention d'âge (section 12) :** « Offres réservées aux personnes de 16 ans et plus » (âge légal du vin en Suisse, LDAl art. 14 al. 1, https://www.bag.admin.ch/fr/interdiction-de-remettre-de-lalcool ; seule la mention est montrée au visiteur, pas l'article).
- **Visiteur :** retrouvé par son e-mail dans la cave ; un inconnu en ligne ne modifie jamais une fiche existante (nom, téléphone). Canal de la réservation : « site ».

## Tables (migration `0008_module_site.sql`)
- `caves` : + `couleur` (format `#rrggbb` contrôlé en base), `logo_url`, `module_delai_min_secondes`, `module_delai_max_minutes`, `module_max_par_visiteur`, `module_max_par_adresse`, `module_fenetre_minutes`.
- `tentatives_en_ligne` (empreintes, purgées à chaque tentative au-delà de la fenêtre) et `accords_nouvelles` : cloisonnées par cave (RLS forcée), comme les autres.
- Type de message `demande_recue`.

## Exemples vérifiables
**D** règle pure, **B** base, **P** Playwright 390 px.

| Exemple | Résultat |
|---|---|
| D : offre immédiate / par la cave / sur demande / sur devis | confirmée / demande / demande / demande à chiffrer |
| D : créneau complet, bloqué, hors horizon, trop de personnes | refusé avec la bonne raison |
| D : `?lang=de` sur une cave fr+de / `?lang=it` / navigateur `de-CH` | de / première langue / de |
| D : couleur claire / foncée | texte foncé / clair |
| D : jeton signé il y a 1 s / 10 min / 3 h / modifié | trop vite / ok / expiré / faux |
| B : la liste ne montre que les offres publiées, avec un titre dans la langue | oui |
| B : deux visiteurs, une dernière place | un seul passe |
| B : champ piège rempli | réponse « ok », rien d'écrit |
| B : 4e tentative du même e-mail dans la fenêtre | refusée |
| B : réservation en ligne, mode essai | message « simulé », alerte à la cave, rien envoyé |
| B : visiteur connu, autre nom saisi | fiche inchangée |
| B : accord coché | ligne d'accord avec texte et langue |
| P : réserver une dégustation en français sur la page hébergée | confirmée en moins de 2 minutes |
| P : parcours en allemand à 390 px | aucun mot français de l'interface, pas de défilement horizontal |
| B : demande sur devis ou sur demande | demande à chiffrer à la date souhaitée |
| P : formulaire envoyé trop vite | refusé, rien de réservé |
| P : la réservation en ligne | visible dans le back-office |
| P : le code à coller sur un faux site de la cave (bouton, puis calendrier) | fenêtre ouverte, cadre qui grandit |
| P : couleur de la cave | habille la page hébergée ; le back-office refuse d'être encadré |

## Campagnes du 3.12.2026 (D-073)
Secrétaire de cave et vigneron novice sur l'application en ligne. Corrigé : saisie gardée après un refus et visiteur rapide accepté, calendrier intégré qui suit chaque étape, offres non traduites montrées en français, accord et alerte visibles pour la cave, « Du site » dans la liste, QR à télécharger, guide Wix par un lien, cibles de 44 px, `/cave/<slug>` vers les réservations.

## Reste
- **Les options et l'adresse de la cave ne se traduisent pas encore** : un visiteur allemand voit « Planchette valaisanne » et « Au caveau, … ». À traiter avec la traduction des options (E1) quand la cave pilote le demande.
- **Connexion (Better Auth) avant la première vraie cave** : les réglages du module sont, comme tout le back-office, ouverts à qui connaît l'adresse (D-050).
- **Code à coller essayé sur un faux site seulement** : à essayer sur un vrai WordPress avec la cave pilote (Wix passe désormais par un simple lien).
- **Pas encore fait après les campagnes** : un chiffre « nouvelles » sur la barre du bas ; l'agenda qui s'ouvre sur ce qui vient plutôt que sur les heures passées ; un jour complet distinct d'un jour fermé dans le calendrier du visiteur ; champs société et facture pour les groupes (trou de la référence).
- **Poser `ENCAVE_SECRET_FORMULAIRE` dans Vercel avant la cave pilote** (relecture Claude de la PR #63) : la clé dérivée de `DATABASE_URL` change si l'adresse de la base change, et les formulaires ouverts à ce moment sont refusés.
- **Une réservation au nom d'un tiers** : quelqu'un peut taper l'e-mail d'une autre personne, qui reçoit alors la confirmation. Les limites bornent l'abus ; une confirmation par lien est à revoir avant le lancement si la cave pilote le voit arriver (H-22).
- Paiement en ligne au moment de réserver : E8 (D-066).
