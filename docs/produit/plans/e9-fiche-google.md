---
type: plan
epic: E9
maj: 2026-12-18
---

# Plan E9 — La fiche Google de la cave, tenue par EnCave

> Préparé le 18.12.2026 (D-114). Sources : [[produit/reference-encave]] (E9, section 10), D-112 (caves lisibles par les assistants IA), D-049 (cloisonnement), D-064 (garde-fou des envois), D-113 (jeton chiffré), documentation Google citée en bas. Aucune maquette encore : l'écran de l'étape 0 passe par `ux-ui` puis Sam avant le code.

**But :** la fiche Google de la cave a un bouton « Réserver » qui mène à sa page EnCave, des horaires justes (fermetures comprises), une description et des photos, sans que la cave ressaisisse quoi que ce soit. La cave relit avant la première publication.

**Réponse à Sam (« automatisable ? ») :** oui, presque tout, par l'API Google Business Profile, gratuite. Il faut d'abord que Google ouvre l'accès à EnCave ([[acces-api-google-business]]), ce qui prend au moins quelques semaines. En attendant, EnCave prépare tout et la cave colle elle-même en 5 minutes (étape 0).

## Ce que l'API permet (vérifié le 18.12.2026)

| Sur la fiche | API Google | Remarque |
| --- | --- | --- |
| Bouton « Réserver » | Place Actions API, `locations.placeActionLinks.create`, type `APPOINTMENT`, `isPreferred: true` | Les types permis dépendent de la catégorie de la fiche : on lit `placeActionTypeMetadata.list` pour chaque cave (H-43). EnCave est un lien du marchand (`MERCHANT`), pas un partenaire « Reserve with Google ». |
| Horaires et fermetures | Business Information API, `locations.patch` sur `regularHours` et `specialHours` | Une fermeture d'EnCave devient une journée fermée sur Google. |
| Description | Business Information API, `profile.description` | 750 signes au plus, sans lien. |
| Photos | API v4, `accounts.locations.media.create` avec `sourceUrl` | Photos publiques des offres (Vercel Blob), JPG ou PNG, 10 Ko à 5 Mo. |
| Avis (plus tard) | API v4, `reviews.list` et `reviews.updateReply` | Réponses préparées par l'IA, validées par la cave (périmètre E9 de la référence). |
| Modifications faites par Google | Business Information API, `getGoogleUpdated` | Google peut changer une fiche sur suggestion d'un internaute : on le montre à la cave, on n'écrase rien sans elle. |

Autorisation : la cave se connecte à Google une fois (OAuth, scope `https://www.googleapis.com/auth/business.manage`) et choisit son établissement.

## Étapes

### Étape 0 — « Ta fiche Google » sans API (après la porte du rang 1 et la maquette ; d'ici là, préparée seulement, D-142)
Une carte dans Réglages (et dans « Pour aller plus loin ») prépare, prêts à copier :
1. **Le lien « Réserver »** : `https://<domaine>/r/<cave>?utm_source=google_fiche`. On élargit l'origine notée au journal (`src/domaine/visibilite-ia/regles.ts`, D-112, aujourd'hui les seuls assistants IA) à `google_fiche`, dans un type d'origine distinct de `AssistantIa` pour ne pas mêler la fiche Google à la mesure de H-34 : chaque réservation venue de la fiche est notée (H-43).
2. **Les horaires** : déduits des jours d'ouverture (`caves.jours_ouverture`) et des horaires des offres publiées (première arrivée, dernière fin), puis les fermetures à venir.
3. **La description** : rédigée par l'IA en français à partir des offres publiées (750 signes, sans lien, sans superlatif), modifiable.
4. **Les photos** : celles des offres, à télécharger d'un toucher.

Et quatre étapes en mots simples : ouvrir Google Maps ou la recherche, « Modifier le profil », coller. Rien ne touche Google : c'est la cave qui colle.

### Étape 1 — Relier la fiche (quand l'accès Google est ouvert)
- Bouton « Relier ma fiche Google » (propriétaire seulement). Connexion Google, liste des établissements de son compte, la cave en choisit un.
- Jeton de rafraîchissement **chiffré** (AES-256-GCM comme D-113, clé `GOOGLE_FICHE_CLE`), table à part `google_fiches` (cave, compte, établissement, jeton, dernière publication, état), cloisonnée par cave (D-049).
- Variables Vercel : `GOOGLE_FICHE_CLIENT_ID`, `GOOGLE_FICHE_CLIENT_SECRET`, `GOOGLE_FICHE_CLE`, `GOOGLE_FICHE_MODE`.

### Étape 2 — Première publication, relue par la cave
- EnCave lit la fiche actuelle et montre, champ par champ, **« Aujourd'hui sur Google »** et **« Ce qu'EnCave propose »** (lien, horaires, description, photos).
- La cave coche ce qu'elle veut et touche « Publier sur Google ». Ce qu'elle ne coche pas n'est jamais touché.
- Garde-fou `GOOGLE_FICHE_MODE` (comme D-064) : `essai` par défaut (rien n'est écrit chez Google, la cave voit ce qui partirait), `reel` seulement sur décision de Sam.

### Étape 3 — Tenir la fiche à jour
- Après la première publication, une fermeture ajoutée ou retirée, un changement d'horaires ou de description repart sur Google, hors transaction (D-057), avec une ligne au journal.
- Si Google a changé la fiche de son côté, EnCave le signale et ne réécrit pas ce champ sans la cave.
- Si le jeton est refusé (accès retiré par la cave), la carte dit « Relier à nouveau » ; les réservations ne sont jamais bloquées.

### Étape 4 — Avis (ensuite)
Les nouveaux avis arrivent dans Demandes ; l'IA prépare une réponse dans la langue de l'avis ; la cave valide. Rien ne part sans elle.

## Tests (exemples vérifiables)
- Une cave ouverte du mardi au samedi, offres de 10:00 à 18:00 : horaires proposés « mar–sam 10:00–18:00 », dimanche et lundi fermés.
- Une fermeture du 24 au 26 décembre devient trois `specialHours` fermés ; la retirer les retire.
- La description proposée fait 750 signes au plus et ne contient aucune adresse web.
- En mode `essai`, « Publier sur Google » n'appelle aucune adresse Google et la fiche montre ce qui serait parti.
- Une cave ne peut ni lire ni publier la fiche d'une autre cave (RLS).
- Un champ non coché à la première publication n'apparaît dans aucun appel.
- Le jeton n'apparaît jamais en clair en base, dans un journal ni dans un composant client.
- `placeActionTypeMetadata` sans `APPOINTMENT` : la carte le dit et propose le lien à coller par la cave (étape 0).

## Hors périmètre
- Devenir partenaire « Reserve with Google » (réservation sans quitter Google) : programme fermé, flux de disponibilités, autre ampleur. À revoir si H-43 montre que la fiche amène des réservations.
- Créer une fiche Google pour une cave qui n'en a pas : la cave le fait elle-même (vérification par Google à son nom).

## Sources
- Conditions d'accès : https://developers.google.com/my-business/content/prereqs
- Place Actions API : https://developers.google.com/my-business/reference/placeactions/rest
- Types d'action et fournisseurs : https://pkg.go.dev/google.golang.org/api/mybusinessplaceactions/v1
