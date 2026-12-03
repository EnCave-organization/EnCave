---
type: plan
epic: E2
maj: 2026-12-03
---

# Plan E2 — Calendrier et disponibilités

> **Fait le 3.12.2026 en une seule PR** (données, règles, écran Disponibilités, Agenda). Décisions : D-060, D-061 (E2.6 reporté). Écarts au plan, le code fait foi : un état `occupe` (offre incompatible réservée) ; noms en base `mode_disponibilite`, `jour`, `bloque_le`, `offres_incompatibles` ; heure stockée en texte « HH:MM » avec contrôle ; validations dans `regles.ts` ; `compterCreneauxAVenir` remplacé par `chargerCalendrier` + `resumerCalendrier`.

> Préparé par le `planificateur` le 3.12.2026, choix du chef de cave inclus. Source : [[produit/reference-encave]], section E2, et les maquettes `docs/maquettes/app/e-offres.js` (offres/:id/disponibilites) et `e-agenda.js`.

**But :** la cave dit quand chaque offre est possible ; les créneaux se calculent à la volée, et une offre publiée avec au moins un créneau devient réservable.

**Règle de Sam : aucune valeur codée en dur.** Horizon, délai, capacité, durée viennent de la base (cave, offre) ; le mode par défaut vient d'une règle nommée dans `src/domaine/calendrier/`.

## Choix tranchés (ne pas rediscuter)
- Aucun créneau stocké. Source : horaires réguliers, dates ponctuelles, fermetures, blocages. Heures locales Europe/Zurich, calcul par `Intl` (zéro dépendance). Un créneau = (offre, date `YYYY-MM-DD`, heure `HH:MM`) locale ; l'instant UTC se calcule seulement pour comparer (délai, passé, chevauchement).
- Capacité d'un créneau = `personnesMax` de l'offre. Places prises viendront d'E3 : les fonctions reçoivent une liste de réservations (vide aujourd'hui).
- Mode par offre : `reguliers`, `dates`, `sur_demande`. Défaut : événement → `dates`, groupe → `sur_demande`, sinon `reguliers` (règle `modeDisponibiliteParDefaut(type)`).
- Offre `sur_demande` publiée : réservable sans créneau.
- Hors périmètre de la réservation : un créneau plus proche que `delaiMinHeures` (E1.9) n'est plus réservable.

## Tables (toutes avec `cave_id`, RLS activée et forcée, migration `0004_calendrier.sql`, comme `0001`)
- `caves` : + `horizon_jours` (integer, not null) = jusqu'où l'on calcule les créneaux « à venir ». Rempli par le seed ; modifiable par la cave.
- `offres` : + `mode_dispo` (enum `mode_dispo`, not null). Valeur de départ posée par `nouvelleOffre` via la règle nommée. Migration : offres existantes → règle appliquée à leur type.
- `offre_horaires` : `id`, `cave_id`, `offre_id` (cascade), `jour_semaine` (1 = lundi à 7 = dimanche, check), `heure` (time). Unique (`offre_id`, `jour_semaine`, `heure`).
- `offre_dates` : `id`, `cave_id`, `offre_id` (cascade), `date`, `heure`. Unique (`offre_id`, `date`, `heure`).
- `fermetures` : `id`, `cave_id`, `du` (date), `au` (date, check `au >= du`), `motif` (text, not null). Pour toute la cave.
- `creneaux_bloques` : `id`, `cave_id`, `offre_id` (cascade), `date`, `heure`, `motif` (text, not null), `par` (text, null tant qu'il n'y a pas de connexion), `cree_le`. Unique (`offre_id`, `date`, `heure`).
- `offre_incompatibles` : `cave_id`, `offre_a`, `offre_b` (cascade), paire ordonnée (`offre_a < offre_b`, check) pour ne stocker qu'une fois. Clé primaire (`offre_a`, `offre_b`). Les deux offres doivent être de la même cave (clé étrangère composite ou contrôle en écriture, testé).
- Journal : chaque écriture note une ligne (`objet` = `offre` ou `fermeture`).

## Fonctions du domaine (`src/domaine/calendrier/`, pures, sans base)
- `heure.ts` : `instantDepuis(date, heure)` (local → UTC via `Intl`), `dateLocale(instant)`, `ajouterJours(date, n)`, `jourDeSemaine(date)`. Une heure inexistante (saut du printemps) est **refusée** ; une heure répétée (automne) vaut la **première** occurrence.
- `regles.ts` : `modeDisponibiliteParDefaut(type)`, `creneauxDuJour(offre, date, donnees)`, `creneauxSurPlage(offre, du, au, donnees)`, `etatCreneau(creneau, donnees, maintenant)` → `ouvert | complet | bloque | ferme | trop_proche | passe`, `placesRestantes`, `chevauche(a, b)` (selon `dureeMinutes`, durée vide = fenêtre par défaut tirée de la cave : réglage `offreDureeMinutesDefaut`, sinon l'offre est traitée comme occupant son heure de début seulement), `offreProposable(creneau, incompatibles, occupes)`, `creneauxAVenir(offre, donnees, maintenant, horizonJours)`, `estReservableOffre(...)`.
- `validation.ts` : heure valide, plage de fermeture (`au >= du`), paire incompatible (pas avec soi-même).
- `etatOffre` (E1) reçoit désormais `creneauxAVenir` calculé ; une offre `sur_demande` publiée compte comme réservable (nouveau paramètre `surDemande`, E1 inchangé pour les autres cas).

## Accès aux données (`src/db/calendrier.ts`, via `avecCave`)
`lireDisponibilites(caveId, offreId)`, `enregistrerMode`, `ajouterHoraire`/`retirerHoraire` (bascule d'une case jour × heure), `ajouterDate`/`retirerDate`, `ajouterFermeture`/`retirerFermeture`, `definirIncompatibles(offreId, [ids])`, `bloquerCreneau`/`debloquerCreneau`, `creneauxDeLaCave(caveId, du, au)`, `compterCreneauxAVenir(caveId)` (alimente la liste des offres : une seule requête par table, aucun appel dans une boucle).

## Étapes
| PR | Contenu |
|---|---|
| A1 | Migration, schéma, seed (horizon, horaires, dates, fermetures de la maquette `data.js`), règles pures + tests D |
| A2 | `src/db/calendrier.ts` + tests B (dont cloisonnement) |
| A3 | Écran `/cave/<slug>/offres/<id>/disponibilites` (mode, grille jours × heures, dates, incompatibilités, fermetures, « Prochains créneaux »), liste des offres : état « réservable » et colonne « Prochain créneau » calculés, tests P |
| B | Onglet « Agenda » dans le menu, vues jour/semaine/mois (E2.5), bloquer/débloquer (E2.7), tests D/B/P |

(A1 à A3 forment la PR A du chef de cave ; livrables en commits séparés.)

## Exemples vérifiables
Niveau : **D** règle pure, **B** base, **P** Playwright 390 px.

### Heures et DST (D)
| Exemple | Résultat |
|---|---|
| Horaire lundi 10:00, date 28.3.2027 (dimanche) | aucun créneau (jour ≠ lundi) ; le lundi 29.3 → créneau à 10:00 locale = 08:00 UTC (été) |
| Créneau mardi 10:00 le 23.3.2027 (hiver) | instant 09:00 UTC |
| 31.3.2027, 10:00 | 08:00 UTC (été) |
| Date ponctuelle 28.3.2027 à 02:30 (heure inexistante) | refusée, « cette heure n'existe pas ce jour-là » |
| Horaire dimanche 02:30, jour du 28.3.2027 | créneau écarté ce jour-là, pas d'erreur |
| Date 31.10.2027 à 02:30 (heure répétée) | un seul créneau, première occurrence (00:30 UTC) |
| Horaire dimanche 10:00 le 31.10.2027 | 09:00 UTC (hiver), 10:00 locale affichée |
| Créneau samedi 30.10.2027 18:00, délai min 24 h, maintenant = 29.10.2027 18:30 locale | plus réservable (`trop_proche`) |
| Même créneau, maintenant = 29.10.2027 17:59 locale | réservable (la nuit du changement d'heure compte 25 h : le délai est mesuré en instants, pas en heures locales) |
| Créneau le 28.3.2027 18:00, délai 24 h (nuit de 23 h) | réservable jusqu'à 17:00 locale le 27.3, `trop_proche` à 17:01 (corrigé pendant le développement) |

### Règles de gestion (D)
| Exemple | Résultat |
|---|---|
| E2.1 « mardi au samedi, 10h et 15h », semaine du 7.12.2026 | 10 créneaux, aucun lundi ni dimanche |
| E2.2 Date ponctuelle 18.12.2026 19:00, mode `dates` | un seul créneau ce jour-là, rien les autres jours |
| Mode `dates` avec des horaires réguliers en base | horaires ignorés (le mode décide) |
| Mode `reguliers` avec des dates ponctuelles en base | dates ignorées |
| E2.3 Mode `sur_demande`, publiée, 0 créneau | réservable, hors « À régler » |
| Mode `sur_demande`, brouillon ou archivée | non réservable |
| `modeDisponibiliteParDefaut` : événement / groupe / dégustation, visite, forfait | `dates` / `sur_demande` / `reguliers` |
| E2.4 Fermeture 24.12.2026 au 4.1.2027 + horaire régulier mardi 29.12.2026 | créneau `ferme`, motif visible |
| **La fermeture l'emporte** : date ponctuelle dans la plage, ou créneau bloqué à la main dans la plage | `ferme` (jamais `ouvert` ni `bloque`) |
| Fermeture un seul jour (`du` = `au`) | ce jour seulement, bornes incluses |
| Fermeture `au` avant `du` | refusée, message en français |
| Fermeture sans motif | refusée |
| Capacité : `personnesMax` 10, 0 réservation | 10 places restantes |
| Capacité : liste de réservations de 10 personnes sur ce créneau (fonction reçoit la liste) | `complet` |
| Capacité : réservations sur un autre créneau de la même offre | sans effet |
| E2.7 Créneau bloqué (offre, date, heure) | `bloque` pour cette offre seulement, les autres offres à la même heure restent ouvertes |
| Débloquer | de nouveau `ouvert` |
| Créneau dans le passé | `passe`, jamais compté « à venir » |
| Horizon 42 jours, dernier horaire à J+43 | non compté ; à J+42 compté |
| Offre publiée, tous ses créneaux à venir fermés | 0 créneau, « publiée, sans créneau », « À régler » |
| Offre publiée, 1 créneau à venir ouvert | réservable (E1 : `etatOffre`) |
| Incompatibles A (90 min) à 10:00 occupée (au moins une réservation), B à 10:30 | B non proposée (chevauchement) |
| Idem, B à 11:30 (A finit à 11:30) | B proposée (fin exclusive) |
| A à 10:00 libre (aucune réservation, aucun blocage) | B proposée : « occupé » veut dire réservé, pas simplement existant |
| A bloquée à la main, B incompatible à la même heure | B proposée (un blocage n'est pas une occupation) |
| Paire A-B déclarée dans un sens | symétrique : A non proposée quand B occupée |
| Offre incompatible avec elle-même | refusée |
| Durée vide (variable) | l'offre occupe sa durée par défaut de la cave, pas une constante |

### Base (B)
| Exemple | Résultat |
|---|---|
| Ajouter deux fois le même horaire / la même date / le même blocage | une seule ligne, pas d'erreur |
| Retirer une offre (archivage E1) | ses horaires, dates, blocages restent (offre archivée jamais supprimée) ; ses créneaux disparaissent du calcul |
| Une fermeture s'applique à toutes les offres de la cave | vérifié sur 2 offres |
| `compterCreneauxAVenir` pour 3 offres | une requête par table (compte de requêtes dans le test) |
| Horizon modifié dans `caves` | le nombre de créneaux à venir change sans toucher au code |
| Paire incompatible entre offre de A et offre de B | refusée |
| Chaque écriture | une ligne dans `journal` |
| Nouvelle offre de type événement | `mode_dispo = 'dates'` ; type groupe → `sur_demande` ; dégustation → `reguliers` |

### Cloisonnement entre caves (B)
| Exemple | Résultat |
|---|---|
| Contexte A : lister horaires, dates, fermetures, blocages, incompatibles | rien de B |
| Contexte A : modifier, retirer, bloquer sur une offre de B | « introuvable », B intacte |
| Contexte A : insérer une ligne avec `cave_id` de B | refusé |
| Aucune cave déclarée | 0 ligne |
| Les cinq nouvelles tables | RLS activée et forcée (test qui parcourt toutes les tables avec `cave_id`) |
| `/cave/<slug>/offres/<id de B>/disponibilites` sous l'adresse de A | 404 (P) |

### Parcours (P, 390 px)
| Exemple | Résultat |
|---|---|
| Ouvrir « Disponibilités » d'une offre `reguliers` | grille jours × heures ; cocher mardi 10:00 enregistre en moins de 500 ms |
| Cocher un horaire sur une offre publiée sans créneau | le toast « est maintenant réservable » apparaît ; dans la liste des offres elle passe de « À régler » à « Réservables » |
| Changer le mode en « Sur demande » | bandeau « Pas de créneau fixe », offre réservable |
| Ajouter une date puis la retirer | « Prochains créneaux » reflète l'état sans recharger |
| Ajouter une fermeture couvrant un horaire | le créneau sort des « Prochains créneaux » |
| Cocher une offre incompatible | enregistrée et visible au rechargement |
| Pas de défilement horizontal de la grille à 390 px | vérifié (page entière) |
| **PR B** Onglet « Agenda », vue jour : créneau ouvert « 0 / 10 », fermeture « Fermé : motif » | conforme à la maquette |
| **PR B** Vues semaine, mois, changement de vue et de période | navigation conservée, « Aujourd'hui » ramène à la date du jour |
| **PR B** Bloquer d'un geste : créneau → « Bloquer » | un seul toucher, puis « Annuler » dans le toast le débloque |

## Hors périmètre
- E2.6 Outlook/Google dans les deux sens. Piste simple pour plus tard : abonnement iCal en lecture (adresse secrète de l'agenda de la cave, lue toutes les 5 minutes, les rendez-vous deviennent des blocages `externes`). Non fait ici.
- Réservations et places réellement prises (E3), paiement (E8), page visiteur (E5), authentification (fil à part).
- Demandes « sur demande » à traiter (E3), jours fériés automatiques, répétitions « toutes les 2 semaines », heures de fin des créneaux, fermeture par offre.
- Les « Plus tard » de l'epic.

## Risque principal
Les changements d'heure (29.3 et 31.10.2027) et la comparaison en instants : une erreur décale un créneau d'une heure ou ouvre un créneau déjà passé. Parade : un seul module `heure.ts`, aucun `Date` local ailleurs, tests DST ci-dessus écrits avant le code. Risque secondaire : recalcul à chaque affichage ; parade : calcul sur horizon borné, une requête par table, et mesure avant/après de `scripts/mesurer-navigation.mjs` sur la liste des offres (budget 300 ms) dans la PR.

## À trancher par Sam
Rien : aucun garde-fou, dépense ni action externe touchés.
