---
type: spec
numero: 001
statut: en-cours
demande_par: agent
maj: 2026-11-30
---

# 001 · Index des caves généré par script

## Pourquoi
L'index `caves/README.md` est tenu à la main par `/fiche-cave` (étape 4) : il peut dériver des fiches (commune changée, statut mis à jour, avis Google périmé). Les fiches sont la source de vérité, l'index doit en être le reflet exact. Le même script produit un CSV, base de départ du niveau 3 (carte segmentée des caves).

## Ce qui change pour l'utilisateur
- Plus personne n'édite le tableau de `caves/README.md` : `/fiche-cave` lance `python3 scripts/caves.py` et le tableau se régénère.
- La CI échoue si l'index n'est pas à jour (`--verifier`), au lieu de seulement vérifier que chaque fiche y figure.
- `python3 scripts/caves.py --csv` donne `caves/caves.csv`, exploitable dans un tableur ou pour la carte.

## Comportement
- `python3 scripts/caves.py` : lit les fiches `caves/*.md` (sauf `README.md`), réécrit le tableau de `caves/README.md`. Tout ce qui précède la ligne d'en-tête du tableau (`| Cave | Commune |…`) est gardé tel quel, octet pour octet ; la ligne d'en-tête, la ligne `|---|…` et les lignes de cave sont régénérées. Le fichier se termine par un seul saut de ligne.
- `--verifier` : n'écrit rien ; affiche « Index : OK » (code 0) ou « Index : pas à jour » plus la commande à lancer (code 1).
- `--csv` : écrit `caves/caves.csv` seulement (pas l'index). Colonnes : `fichier` (nom du fichier, ex. `maison-gilliard-sion.md`), puis tous les champs du frontmatter, valeurs brutes (non formatées). Ordre : les champs connus de `verifier.CHAMPS`, puis les champs en plus par ordre alphabétique. Lignes triées par `fichier`. UTF-8, séparateur virgule, module `csv`.
- La lecture du frontmatter réutilise `frontmatter` de `scripts/verifier.py` (import, pas de copie).
- Règles d'affichage (colonnes du tableau, dans cet ordre) :
  - **Cave** : `[nom](fichier.md)`.
  - **Commune** : valeur du champ, sinon « inconnu ».
  - **Type** : valeur ; `grande-structure` devient `grande-structure (hors cible)` ; vide ou « inconnu » → « inconnu ».
  - **Statut**, **Œnotourisme**, **Webshop** : valeur, vide → « inconnu ».
  - **Avis Google** : `4.8/5 (289 avis, 30.11.2026)` → `4,8 (289)` ; vide, « inconnu » ou format illisible → « inconnu ».
  - **Maj** : `sources_maj` `2026-11-30` → `30.11.2026` ; vide ou illisible → « inconnu ».
- Tri : par nom de cave, sans tenir compte de la casse ni des accents.
- Note : la ligne actuelle de Maison Gilliard (« grande-structure (cave étalon, hors cible) ») sera réécrite par la première exécution ; c'est voulu.

## Critères d'acceptation
> Chaque critère = un exemple vérifiable (entrée → sortie attendue). Un test par critère, sur un dossier temporaire.

1. **C1 — Ligne type.** Étant donné la fiche `maison-gilliard-sion.md` du repo (nom Maison Gilliard, commune Sion, type grande-structure, statut a-contacter, oenotourisme oui, webshop oui, `avis_google: 4.8/5 (289 avis, 30.11.2026)`, `sources_maj: 2026-11-30`), quand on génère l'index, alors la ligne est exactement `| [Maison Gilliard](maison-gilliard-sion.md) | Sion | grande-structure (hors cible) | a-contacter | 4,8 (289) | oui | oui | 30.11.2026 |`.
2. **C2 — Valeurs vides.** Étant donné une fiche avec `commune:` vide, `type: inconnu`, `avis_google:` vide, `sources_maj:` vide et `webshop: inconnu`, alors ces cinq cellules valent « inconnu » ; une fiche avec `avis_google: bof` affiche aussi « inconnu » (pas de plantage).
3. **C3 — Type sans suffixe.** Une fiche `type: vigneron-seul` s'affiche `vigneron-seul` ; une fiche `type: cave-moyenne` s'affiche `cave-moyenne` (le suffixe « hors cible » ne concerne que `grande-structure`).
4. **C4 — Tri.** Étant donné trois fiches dont les noms sont « Zufferey », « Domaine des Muses » et « école de Fully », alors l'ordre des lignes est Domaine des Muses, école de Fully, Zufferey.
5. **C5 — En-tête gardé.** Étant donné un `README.md` dont l'en-tête (titre et citations avant le tableau) contient une phrase ajoutée à la main, quand on génère, alors tout le texte avant `| Cave |` est identique à l'original et le tableau est remplacé : une ligne obsolète disparaît, une fiche nouvelle apparaît.
6. **C6 — Idempotence.** Quand on lance le script deux fois de suite, alors le second passage ne modifie pas le fichier (contenu identique).
7. **C7 — `--verifier`.** Étant donné un index généré puis une fiche dont le statut passe de `a-contacter` à `contactee`, quand on lance `--verifier`, alors le code de sortie est 1, le message contient « pas à jour » et `README.md` n'a pas été modifié ; après régénération, `--verifier` sort avec le code 0.
8. **C8 — `--csv`.** Étant donné la fiche Maison Gilliard, quand on lance `--csv`, alors `caves/caves.csv` a pour première ligne `fichier,nom,commune,type,statut,dernier_contact,oenotourisme,hebergement,webshop,avis_google,sources_maj`, et pour deuxième ligne `maison-gilliard-sion.md,Maison Gilliard,Sion,grande-structure,a-contacter,,oui,non,oui,4.8/5 (289 avis, 30.11.2026),2026-11-30` (valeurs brutes, `dernier_contact` vide) ; `README.md` n'est pas modifié.
9. **C9 — Réutilisation et dépendances.** `scripts/caves.py` contient `from verifier import frontmatter` (ou équivalent) et aucun `re.match` de frontmatter propre ; il n'importe que la bibliothèque standard ; `python3 scripts/verifier.py` reste vert sur le repo après la première régénération (le contrôle « fiche absente de l'index » continue de passer).

## Hors périmètre
- Modifier le format du frontmatter, ajouter des colonnes au tableau ou changer `verifier.py` (y compris retirer son contrôle de présence dans l'index).
- Valider les valeurs des fiches (c'est `verifier.py`) : le script affiche ce qu'il lit.
- Vérifier la fraîcheur de `caves.csv` en CI ; commit automatique du CSV ; filtres, carte, géocodage (niveau 3).
- Lire d'autres dossiers que `caves/`, options supplémentaires, dépendances externes.
- Réécrire le texte de l'en-tête de `caves/README.md` (il est conservé tel quel).

## Fichiers prévus
- `scripts/caves.py` (importe `frontmatter` depuis `scripts/verifier.py` ; fonctions prenant une `racine` pour être testables)
- `tests/test_caves.py` (un test par critère ; exigé par `verifier_tests_presents`)
- `caves/README.md` (régénéré par la première exécution)
- `.github/workflows/verifier.yml` (étape `python3 scripts/caves.py --verifier`)
- `.claude/skills/fiche-cave/SKILL.md` (étape 4 : lancer le script au lieu d'éditer l'index)

## Mise en ligne
Mergé sur `main` avec : `caves/README.md` régénéré, CI qui lance `python3 scripts/caves.py --verifier` et reste verte, étape 4 de `/fiche-cave` remplacée par « lance `python3 scripts/caves.py` » (plus aucune édition manuelle de l'index). Décision à noter avec `/decision` : l'index est généré, les fiches sont la source de vérité.
