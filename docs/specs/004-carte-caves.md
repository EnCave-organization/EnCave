---
type: spec
numero: 004
statut: en-cours
demande_par: agent
maj: 2026-11-30
---

# 004 · Carte des caves et de leurs besoins

## Pourquoi
Fin du niveau 3 : le registre (spec 003, `caves/registre.csv`, 343 caves) liste les caves, mais ne dit pas par où commencer. Une carte segmentée par région, taille et signaux publics montre où sont les petites caves (D-009) et ce qui leur manque probablement. Elle se lit sur téléphone dans GitHub. Les besoins sont des **hypothèses** déduites de signaux publics, à valider en entretien : jamais des faits.

## Ce qui change pour l'utilisateur
- `python3 scripts/carte.py` génère `docs/carte-caves.md` depuis `caves/registre.csv`. Personne ne l'édite à la main.
- La CI échoue si la carte n'est pas à jour (`--verifier`).
- Sam ouvre `docs/carte-caves.md` dans GitHub : vue d'ensemble, communes, besoins probables, liste des premières cibles.

## Règles de segmentation
- **Région**, par commune (dictionnaire dans le script, correspondance exacte après suppression des espaces en bord) :
  - Haut-Valais : Salquenen, Varen, Loèche-Souste, Loèche-Ville, Viège, Tourtemagne, Brigue, St. German, Visperterminen, Rarogne, Lalden, Naters, Stalden, Gampel, Termen, Unterbäch.
  - Valais central : Sierre, Savièse, Sion, Flanthey, Ayent, Vétroz, Conthey, Venthône, Miège, Corin, St-Léonard, Ardon, Champlan, Chippis, Bramois, Grimisuat, Grimentz, Veyras, Chalais, Pont-de-la-Morge, Crans-Montana, Loc, Muraz-Sierre, Nendaz, Anzère, Nax, Uvrier, Granges, Aven, Cries, Chamoson, St-Pierre-de-Clages.
  - Bas-Valais : Fully, Martigny, Saillon, Leytron, Charrat, Riddes, La Tzoumaz, Bovernier, Saxon, Collombey-Muraz, Vionnaz, Vouvry, Monthey-Choëx, Morgins.
  - Hors Valais : Ollon, Villeneuve, Magliaso.
  - Commune absente du dictionnaire (ou vide) : « Région inconnue ». Le script écrit sur stderr une ligne `Commune inconnue : <commune>` par commune distincte (pour compléter le dictionnaire).
  - Ordre d'affichage des régions : Bas-Valais, Valais central, Haut-Valais, Hors Valais, Région inconnue.
- **Taille**, depuis `hectares` (nombre à point décimal) : `petite` si ≤ 5 ; `moyenne` si > 5 et ≤ 20 ; `grande` si > 20 ; `inconnue` si vide ou illisible (pas de plantage).
- **Signaux de besoin** (hypothèses). Ordre fixe : sans site, sans réseaux, sans allemand, œnotourisme.

| Signal | Condition sur la ligne du registre | Besoin probable |
|---|---|---|
| `sans site` | `site` vide | présence en ligne de base |
| `sans réseaux` | `facebook` et `instagram` vides | réseaux sociaux |
| `sans allemand` | `langues` ne contient pas `DE` (langues vides comprises) | contenu et accueil en allemand (H-06 de `docs/hypotheses.md` : la demande en ligne est plus forte en Suisse alémanique) |
| `œnotourisme` | `oenotourisme` non vide | réservations et suivi des visiteurs (la cave accueille déjà) |

## Contenu de `docs/carte-caves.md` (ordre fixe)
1. Frontmatter : `type: carte`, `source: caves/registre.csv`, `releve:` = la date `releve` la plus récente du registre. Puis `# Carte des caves du Valais`, puis une phrase : fichier généré par `python3 scripts/carte.py` (ne pas éditer à la main), besoins = hypothèses déduites de signaux publics, source : annuaire Swiss Wine Valais, https://swisswinevalais.ch/deguster/caves/.
2. `## Vue d'ensemble` : tableau `Région | Caves | Petites | Moyennes | Grandes | Taille inconnue | Sans site | Sans réseaux | Sans allemand | Œnotourisme`, une ligne par région ayant au moins une cave (ordre ci-dessus), puis une ligne **Total** en gras (chaque cellule entre `**`).
3. `## Communes` : tableau `Commune | Région | Caves` pour les communes d'au moins 5 caves, triées par nombre décroissant puis par nom ; puis une dernière ligne `| Autres communes (N) | | M |` (N communes, M caves).
4. `## Besoins probables (hypothèses)` : une ligne de liste par signal, au format `- <signal> : X caves sur N (P %) → <besoin>`. P = pourcentage arrondi à l'entier, la moitié vers le haut (calcul entier : `(200*X + N) // (2*N)`). Le mot « caves » reste au pluriel même pour 1.
5. `## Premières cibles` : les caves de taille `petite` (D-009), triées par région (ordre ci-dessus) puis par nom sans tenir compte de la casse ni des accents. Tableau `Cave | Commune | Ha | Signaux`. Cave = `[nom](source)`. Ha = valeur du registre avec virgule décimale (`4.5` → `4,5`, `3` → `3`). Signaux = signaux présents joints par `, ` (ou `—` si aucun).
- Le fichier se termine par un seul saut de ligne. Sortie déterministe : même registre, même fichier, octet pour octet. Lecture et écriture en UTF-8.

## Options
- `python3 scripts/carte.py` : écrit `docs/carte-caves.md` et affiche `Carte : N caves, M premières cibles`.
- `--verifier` : n'écrit rien ; affiche `Carte : OK` (code 0) ou `Carte : pas à jour` suivi de la commande `python3 scripts/carte.py` (code 1).
- Si `caves/registre.csv` n'existe pas (avec ou sans `--verifier`) : message clair mentionnant `scripts/recensement.py`, code 1, rien n'est écrit.
- Python standard uniquement (`csv`, `argparse`, `unicodedata`…). Fonctions prenant une `racine` (dossier du repo) pour être testables sur un dossier temporaire ; `main(argv, racine)` renvoie le code de sortie.

## Registre de test (utilisé par les critères C4 à C10)
Le test écrit `racine/caves/registre.csv` avec les colonnes habituelles et ces 8 lignes (colonnes non listées vides ; `source` = `https://swisswinevalais.ch/deguster/caves/<slug>/`) :

| slug | nom | commune | hectares | site | facebook | instagram | langues | oenotourisme | releve |
|---|---|---|---|---|---|---|---|---|---|
| a | Zufferey A | Fully | 3 | http://a.ch | | | FR | Visite de cave | 2026-11-30 |
| b | Domaine B | Fully | 5.2 | | http://fb/b | | FR / DE | | 2026-11-29 |
| c | Cave C | Salquenen | 20 | http://c.ch | http://fb/c | | FR / DE | | 2026-11-29 |
| d | école D | Sion | 20.5 | | | | | Visite | 2026-11-29 |
| e | Zèbre E | Fully | | http://e.ch | http://fb/e | http://ig/e | DE | | 2026-11-29 |
| f | Cave F | Atlantide | 5 | http://f.ch | | | FR | | 2026-11-29 |
| g | Écluse G | Fully | 4.5 | http://g.ch | http://fb/g | | FR / DE | | 2026-11-29 |
| h | Cave H | Fully | 10 | http://h.ch | http://fb/h | http://ig/h | FR / DE | | 2026-11-29 |

## Critères d'acceptation
> Un test par critère, sur un dossier temporaire, jamais de réseau. Si une valeur attendue est fausse, le codeur le signale au lieu de tordre le code.

1. **C1 — Région.** `region("Fully")` = `Bas-Valais` ; `region("Salquenen")` = `Haut-Valais` ; `region("Sion")` = `Valais central` ; `region("Ollon")` = `Hors Valais` ; `region("Atlantide")` = `Région inconnue`.
2. **C2 — Taille.** `taille("5")` = `petite` ; `taille("5.2")` = `moyenne` ; `taille("20")` = `moyenne` ; `taille("20.5")` = `grande` ; `taille("")` = `inconnue` ; `taille("abc")` = `inconnue`.
3. **C3 — Commune inconnue.** Avec le registre de test, la ligne f (Atlantide) compte dans « Région inconnue » et stderr contient exactement une fois `Commune inconnue : Atlantide` ; aucune autre commune du registre de test n'y figure.
4. **C4 — Signaux.** Ligne a → `sans réseaux`, `sans allemand`, `œnotourisme` (dans cet ordre) ; ligne b → `sans site` seul ; ligne d (langues vides) → les quatre signaux ; ligne h → aucun.
5. **C5 — En-tête.** La carte du registre de test commence par `---\ntype: carte\nsource: caves/registre.csv\nreleve: 2026-11-30\n---\n\n# Carte des caves du Valais\n` ; elle contient `python3 scripts/carte.py` et `https://swisswinevalais.ch/deguster/caves/` ; les titres `## Vue d'ensemble`, `## Communes`, `## Besoins probables (hypothèses)`, `## Premières cibles` y figurent dans cet ordre.
6. **C6 — Vue d'ensemble.** Les lignes du tableau, après l'en-tête `| Région | Caves | Petites | Moyennes | Grandes | Taille inconnue | Sans site | Sans réseaux | Sans allemand | Œnotourisme |` et sa ligne `|---|…|`, sont exactement, dans cet ordre :
   - `| Bas-Valais | 5 | 2 | 2 | 0 | 1 | 1 | 1 | 1 | 1 |`
   - `| Valais central | 1 | 0 | 0 | 1 | 0 | 1 | 1 | 1 | 1 |`
   - `| Haut-Valais | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |`
   - `| Région inconnue | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |`
   - `| **Total** | **8** | **3** | **3** | **1** | **1** | **2** | **3** | **3** | **2** |`
   (pas de ligne « Hors Valais » : aucune cave).
7. **C7 — Communes.** Le tableau `| Commune | Région | Caves |` contient la ligne `| Fully | Bas-Valais | 5 |` suivie de `| Autres communes (3) | | 3 |` et rien d'autre. Avec un registre de test où Sion compte 5 caves et Fully 5, Fully et Sion sont les deux seules lignes, Fully avant Sion (égalité : ordre par nom).
8. **C8 — Besoins.** La section contient exactement ces quatre lignes :
   - `- sans site : 2 caves sur 8 (25 %) → présence en ligne de base`
   - `- sans réseaux : 3 caves sur 8 (38 %) → réseaux sociaux`
   - `- sans allemand : 3 caves sur 8 (38 %) → contenu et accueil en allemand`
   - `- œnotourisme : 2 caves sur 8 (25 %) → réservations et suivi des visiteurs`
   (3 sur 8 = 37,5 % → 38 : moitié vers le haut).
9. **C9 — Cibles et tri.** Les lignes du tableau `| Cave | Commune | Ha | Signaux |` sont exactement, dans cet ordre :
   - `| [Écluse G](https://swisswinevalais.ch/deguster/caves/g/) | Fully | 4,5 | — |`
   - `| [Zufferey A](https://swisswinevalais.ch/deguster/caves/a/) | Fully | 3 | sans réseaux, sans allemand, œnotourisme |`
   - `| [Cave F](https://swisswinevalais.ch/deguster/caves/f/) | Atlantide | 5 | sans réseaux, sans allemand |`
   (É trié comme E, donc avant Z ; Région inconnue en dernier malgré le nom « Cave F » ; les caves moyennes, grandes et de taille inconnue sont absentes.)
10. **C10 — Idempotence et fin de fichier.** Deux générations successives donnent des fichiers identiques octet pour octet ; le fichier se termine par un seul `\n` (pas de ligne vide finale). Même résultat si les lignes du registre sont dans un autre ordre.
11. **C11 — Écriture.** `main([], racine)` crée `racine/docs/carte-caves.md`, renvoie 0 et affiche `Carte : 8 caves, 3 premières cibles`.
12. **C12 — `--verifier`.** Étant donné une carte générée puis une modification du registre (par exemple `hectares` de la ligne a passé de 3 à 8), `main(["--verifier"], racine)` renvoie 1, affiche `Carte : pas à jour` et `python3 scripts/carte.py`, et `carte.md` est inchangé ; après régénération, `--verifier` renvoie 0 et affiche `Carte : OK`. Sans `carte.md` existant, `--verifier` renvoie 1 sans le créer.
13. **C13 — Registre absent.** Sans `caves/registre.csv`, `main([], racine)` et `main(["--verifier"], racine)` renvoient 1, le message cite `caves/registre.csv`, et `carte.md` n'est pas créé.
14. **C14 — Vrai registre.** Sur `caves/registre.csv` du repo, `generer` ne plante pas et le Total de la Vue d'ensemble est égal au nombre de lignes de données du registre ; `docs/carte-caves.md` du repo est à jour (`--verifier` renvoie 0).
15. **C15 — CI et dépendances.** `.github/workflows/verifier.yml` contient une étape `python3 scripts/carte.py --verifier` placée juste après l'étape `python3 scripts/caves.py --verifier` ; `scripts/carte.py` n'importe que la bibliothèque standard ; `python3 scripts/verifier.py` reste vert (un `tests/test_carte.py` existe).

## Retour du codeur (passe 2)
La carte ne peut pas vivre dans `caves/` : `verifier.py` y traite chaque `.md` comme une fiche de cave. Décision de l'orchestrateur : la carte va dans `docs/carte-caves.md` (partout où la spec disait `caves/carte.md`). `verifier.py` et `caves.py` ne changent pas. Le lien depuis `caves/README.md` est ajouté à la main par l'orchestrateur dans l'en-tête (zone conservée par `caves.py`).

## Hors périmètre
- Carte géographique (coordonnées, image, HTML), géocodage, appel réseau.
- Lire les fiches `caves/*.md` ou faire un lien avec elles.
- Modifier `caves/registre.csv`, `recensement.py`, `caves.py`, `verifier.py`.
- Scores, classement ou priorisation des cibles au-delà du tri demandé.
- Échapper un `|` dans un nom de cave, options supplémentaires (filtres, autres tailles, format CSV).

## Fichiers prévus
- `scripts/carte.py`
- `tests/test_carte.py` (un test par critère, exigé par `verifier_tests_presents`)
- `docs/carte-caves.md` (généré avec le vrai registre)
- `.github/workflows/verifier.yml` (étape `python3 scripts/carte.py --verifier` après l'index des caves)

## Mise en ligne
Mergé sur `main`, `docs/carte-caves.md` généré depuis le vrai registre et commité, CI qui lance `carte.py --verifier` verte. Décision à noter avec `/decision` : segmentation par région, taille et signaux publics ; les besoins sont des hypothèses à valider en entretien.

## Risques
- Le dictionnaire des communes peut oublier des communes du vrai registre : elles tombent en « Région inconnue » et stderr les liste, il faudra alors compléter le dictionnaire (hors liste fournie, le codeur ne l'invente pas).
- Le registre réel peut avoir des valeurs inattendues (hectares avec texte, langues en minuscules) : seuls les cas décrits sont traités, le reste tombe en « inconnue » ou « sans allemand ».
