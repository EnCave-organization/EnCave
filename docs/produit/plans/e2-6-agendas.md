---
type: plan
epic: E2
maj: 2026-12-05
---

# Plan E2.6 — Synchronisation avec Outlook et Google Agenda

> Préparé par le `planificateur` le 5.12.2026. Sources : [[produit/reference-encave]] (E2, E2.6 et ses critères), D-061 (abonnement iCal, pas d'OAuth), D-049 (cloisonnement), D-056 et D-057 (performance), D-064 (garde-fou des envois), [[produit/plans/e2-calendrier]] (le code fait foi). Maquettes : `docs/maquettes/livraison-1.html` (O3, O4, T4), `docs/maquettes/app/e-agenda.js` et `e-reglages.js`.

**But :** un rendez-vous noté dans l'agenda Outlook ou Google de la cave rend le créneau indisponible dans EnCave en moins de 5 minutes, et les réservations d'EnCave se retrouvent dans Google ou Outlook, sans compte OAuth au nom de Sam.

## Choix tranchés (D-061)
- Aucun OAuth. Deux sens, tous deux par iCal :
  - **Entrée :** la cave colle l'adresse iCal secrète de chacun de ses agendas (un par personne). EnCave la lit.
  - **Sortie :** EnCave publie un flux iCal privé de ses réservations, que la cave ajoute à Google ou Outlook « par URL ».
- Vercel Hobby n'a qu'un cron par jour : la relecture se fait à la demande (voir « Fraîcheur »).

## Choix du chef de cave (D-100)
1. **Parseur `ical.js`, côté serveur seulement.** Sans dépendance, maintenu, fait RRULE, EXDATE, RECURRENCE-ID, VTIMEZONE et journées entières. Un parseur maison serait long et risqué ; `node-ical` est plus lourd. Version épinglée, importée seulement sous `src/domaine/agendas/` et `src/connecteurs/agendas/`.
2. **Nouvel état de créneau `externe`**, distinct de `occupe` (offre incompatible réservée).
   - Priorité : `ferme` > `bloque` > `passe` > `externe` > `complet` > `occupe` > `trop_proche` > `ouvert`.
   - Un créneau `externe` n'est pas « à venir » (comme `bloque`).
   - La cave peut forcer une réservation sur un créneau `externe`, comme sur un blocage. Le visiteur, jamais.
   - Les offres `sur_demande` ne sont pas bloquées (la cave valide la date elle-même).
3. **Un rendez-vous externe n'annule rien.** Les réservations déjà prises restent ; les deux se voient dans l'Agenda.
4. **Échec de lecture : on ne bloque pas les réservations.** On garde les derniers événements connus et on le dit dans Réglages et dans l'Agenda.
5. **Adresses secrètes en clair en base**, derrière RLS, comme le jeton des réservations. Jamais dans les journaux ni dans les props d'un composant client, masquées à l'affichage.
6. **Rôles : propriétaire et bureau** relient, retirent et voient l'adresse du flux (la référence, section 9 : le bureau gère réservations et offres ; chacun relie son propre agenda). Nouvelle partie `agendas` dans `src/domaine/connexion/choix.ts`. L'accueil n'a pas l'onglet et voit « Occupé » sans titre dans l'Agenda. Un rendez-vous `CLASS:PRIVATE` ou `CONFIDENTIAL` montre « Occupé » à tout le monde.
7. **Pas de boucle.** Un événement dont l'UID finit par `@encave` est ignoré à la lecture.
8. **Plafonds :** 5 agendas par cave, 2 000 événements par agenda (au-delà : tronqué et signalé). Constantes nommées dans `src/domaine/agendas/choix.ts`.

## Fraîcheur : « moins de 5 minutes » sans cron
- **Seuil :** `PEREMPTION_MINUTES = 5`.
- **Pages visiteur** (/r/, module E5) **et création d'une réservation** (visiteur, module, assistant E6) : relecture **synchrone, hors transaction**, si la dernière tentative a plus de 5 minutes. Délai court : 2,5 s à l'affichage, 4 s à la création. Au-delà : on continue avec les derniers événements connus.
- **Back-office** (Agenda, Réglages) : `after()` de Next 16. L'affichage n'attend pas.
- **Une seule lecture à la fois par agenda** : verrou atomique (`verrou_jusqua`, 30 s) par `UPDATE … WHERE verrou_jusqua IS NULL OR verrou_jusqua < now()`.
- **Limite honnête.** Google et Outlook publient leur flux avec un décalage qu'EnCave ne contrôle pas (hypothèse à mesurer, H-…). L'écran le dit.

## Données (migration `agendas_relies`, RLS activée et forcée, droits de `encave_app`)

| Table / colonne | Contenu |
|---|---|
| `agendas_externes` | `id`, `cave_id`, `nom` (≤ 80), `url` (https, ≤ 2048, unique par cave), `cree_le`, `derniere_tentative`, `derniere_lecture_ok`, `derniere_erreur` (clé : `adresse`, `introuvable`, `refusee`, `trop_lent`, `trop_gros`, `pas_un_agenda`, `indisponible`), `nb_evenements`, `tronque`, `verrou_jusqua` |
| `evenements_externes` | `id`, `cave_id`, `agenda_id` (cascade), `uid`, `debut`, `fin` (`fin >= debut`), `journee_entiere`, `titre` (null si privé). Unique (`agenda_id`, `uid`, `debut`). Index (`cave_id`, `debut`). Occurrences développées dans la fenêtre |
| `flux_jetons` (migration 0025, avant : `caves.flux_jeton`) | `cave_id` (clé, cascade), `jeton` (text, défaut comme `reservations.jeton`), `cree_le`. Régénérable. L'ancienne colonne est retirée (migration 0026, accord de Sam du 25.12.2026) |

- **Fenêtre :** de la veille à `horizon_jours` + 1 jour.
- **Lecture réussie :** une transaction remplace les événements de l'agenda et met à jour son état. Un échec ne touche aucun événement.
- **Journal :** `objet = 'agenda'`, actions `relie`, `retire`, `flux_regenere`, sans adresse ni jeton.

## Fichiers
**Nouveaux :** `src/domaine/agendas/{choix,adresse,lire-ics,regles}.ts`, `src/connecteurs/agendas/lire.ts`, `src/db/agendas.ts`, `src/app/cave/[slug]/reglages/agenda/`, `src/app/flux/[slug]/[jeton]/reservations.ics/route.ts`, tests.
**Modifiés :** `src/db/schema.ts`, `src/domaine/calendrier/regles.ts` (état `externe`, `Disponibilites.externes`, index par jour), `format.ts`, `src/db/calendrier.ts` (`lireDisponibilites` : une requête de plus), `src/domaine/notifications/ics.ts` (`fluxAgenda()`), `src/domaine/connexion/choix.ts`, Réglages (onglet, actions), Agenda (tuile, bloc, bandeaux, légende, `after()`), tous les points d'entrée visiteur (appelants de `lireDisponibilites` côté visiteur et création de réservation).

## Lecture protégée (`src/connecteurs/agendas/lire.ts`)
- `webcal://` devient `https://` ; `http://` refusé ; pas d'identifiant, port 443, 2 048 caractères au plus.
- **SSRF :** résolution DNS, contrôle de chaque adresse, connexion à l'adresse contrôlée (`lookup`). Refusées : boucle locale, `0.0.0.0`, 10/8, 172.16/12, 192.168/16, 169.254/16, 100.64/10, `::1`, `fc00::/7`, `fe80::/10`, IPv4 encapsulée, `localhost`, `*.local`, `*.internal`, IP décimales ou hexadécimales.
- **Redirections :** 3 au plus, chacune revalidée, https seulement.
- **Taille et délai :** 2 Mo, délai passé par l'appelant. Le corps doit commencer par `BEGIN:VCALENDAR`.
- **Aucune adresse** dans les erreurs, journaux ou traces : une clé d'erreur.
- **Tests :** `E2E_AGENDAS_LOCAL=1` autorise la boucle locale, seulement si `VERCEL` n'est pas défini.

## Lecture d'un agenda (`lire-ics.ts`)
- Fuseaux : UTC, IANA, noms Windows d'Outlook (VTIMEZONE du fichier, sinon table vers Europe/Zurich), heure flottante ou inconnue = heure suisse.
- Journée entière : de minuit local au minuit local suivant le dernier jour.
- Durée : `DTEND`, sinon `DURATION`, sinon 0 (horaire) ou un jour (journée).
- Récurrence : RRULE développée avec EXDATE et RECURRENCE-ID, garde-fou d'itérations.
- Ignorés : `TRANSP:TRANSPARENT`, `X-MICROSOFT-CDO-BUSYSTATUS:FREE`, `STATUS:CANCELLED`, UID `@encave`. `TENTATIVE` bloque.
- Un événement mal formé est écarté sans faire échouer le reste.

## Écrans
**Réglages, « Agenda relié »** (390 px d'abord) : agendas lus (nom, source, « synchronisé il y a 2 min », nombre de rendez-vous, erreur en une phrase, « Retirer ») ; relier un agenda (nom, adresse secrète, étapes Google et Outlook repliables, lecture d'essai de 6 s avant d'enregistrer) ; « Tes réservations dans ton agenda » (« Ajouter à Google Agenda », « Copier l'adresse pour Outlook », « Générer une nouvelle adresse », texte de limite : Google et Outlook relisent toutes les quelques heures, jusqu'à 24 h).
**Agenda :** tuile `externe` « Occupé dans Outlook / Google », bloc « Dans tes autres agendas » en vue jour, rendez-vous en vue semaine, légende, bandeau « Pour libérer le créneau, déplace le rendez-vous dans … », « Agendas reliés lus il y a … » et avertissement si plus d'une heure sans lecture réussie.

## Flux de sortie (`/flux/<slug>/<jeton>/reservations.ics`)
- Jeton comparé en temps constant ; slug inconnu et mauvais jeton : même 404 vide, sans cookie.
- Réservations non annulées, de 30 jours en arrière au futur, sans les « à payer » expirées.
- `UID:reservation-<identifiant de la réservation>@encave` (jamais le numéro, propre à chaque cave : D-172), `DTSTART` UTC, `DTEND` si durée connue, `SUMMARY` « Dégustation · Famille Dupont · 4 pers. » (« À confirmer · » pour une demande), `DESCRIPTION` « N° 1001 », `LOCATION`. Ni e-mail, ni téléphone, ni remarques, ni lien personnel.
- `X-WR-CALNAME`, `REFRESH-INTERVAL:PT1H`, en-têtes `no-store`, `noindex`, `no-referrer`.
- Les événements externes n'y figurent jamais. Une transaction, deux requêtes.

## Exemples vérifiables (résumé)
- **Adresse (D) :** webcal → https ; http, ftp, file, identifiants, port, IP privées et écritures détournées refusés ; source devinée par l'hôte ; affichage de l'hôte seul.
- **Lecture iCal (D) :** UTC, Zurich, noms Windows avec et sans VTIMEZONE, flottant ; journées entières (y compris 28.3.2027 et 31.10.2027) ; DURATION ; RRULE (COUNT, UNTIL, INTERVAL, sans fin, à travers le changement d'heure) ; EXDATE ; RECURRENCE-ID (déplacée, annulée) ; transparent, libre, annulé ignorés ; privé sans titre ; UID `@encave` ignoré ; repli de ligne, échappements, accents, LF, BOM ; fenêtre ; mal formé ; plafond ; HTML = `pas_un_agenda`.
- **Créneau (D) :** chevauchements (fin exclue), durée 0, journée entière, priorités avec fermé, bloqué, passé, réservations conservées, `sur_demande` non bloquée, `externe` hors « à venir », index par jour.
- **Réseau (B) :** rebinding, redirections, taille, délai, codes HTTP, aucune adresse dans les erreurs, seam `E2E_AGENDAS_LOCAL`.
- **Base (B) :** relier (lisible, illisible, doublon, sixième), remplacement atomique, échec qui garde les événements, fraîcheur 4 et 6 min, verrou, visiteur refusé après relecture, source lente, retirer, cloisonnement et RLS.
- **Flux (D, R) :** contenu, titres, rien de personnel, annulation qui disparaît, repli 75 octets, 404 identiques, régénération, en-têtes, nombre de requêtes.
- **Parcours (P, 390 px) :** onglet selon le rôle, relier un agenda de test, Agenda jour, semaine et mois, /r/ sans le créneau occupé, nouveau rendez-vous vu après 6 min sans action, source lente sans ralentir l'Agenda, source en panne, flux et régénération.

## Hors périmètre
OAuth, Google Calendar API, Microsoft Graph ; écrire dans l'agenda de la cave autrement que par le flux ; cron plus fréquent (payant) ; annuler une réservation à cause d'un rendez-vous ; ressources (salles, personnel) ; chiffrement des adresses.

## Risque principal
Fuseaux et récurrences autour des changements d'heure : tests écrits avant le code sur des fichiers réels de Google et d'Outlook, un seul module d'heure (`heure.ts`).

## À trancher par Sam
Rien : pas de compte au nom de Sam, aucune dépense. Libellés exacts des menus Google et Outlook et délai de publication à vérifier avec une vraie cave.
