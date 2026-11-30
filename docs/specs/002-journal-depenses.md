---
type: spec
numero: 002
statut: livree
demande_par: agent
maj: 2026-11-30
---

# 002 · Journal des dépenses et contrôle du seuil de 10 $

## Pourquoi
D-012 : toute dépense de plus de 10 $ (cumulée par tâche) passe par Sam. Aujourd'hui rien ne le contrôle : l'agent `treg` est censé noter ses appels dans `docs/depenses.md`, mais ce journal n'existe pas et personne ne fait l'addition. Un journal lisible plus un contrôle en CI rendent le garde-fou vérifiable, pas seulement écrit.

## Ce qui change pour l'utilisateur
- Sam (et les agents) lisent `docs/depenses.md` : une ligne par série d'appels payants. La première : la fiche Maison Gilliard, 0,003 $.
- `python3 scripts/depenses.py` affiche le total général et le total par tâche, du plus cher au moins cher.
- La CI échoue si une tâche dépasse 10 $ sans qu'une de ses lignes porte l'accord de Sam, ou si une ligne est illisible. Sam consent en remplissant « Accord de Sam » (ex. « oui, PR #12 »).

## Comportement
- **Journal** `docs/depenses.md` : frontmatter `type: registre` et `maj: 2026-11-30`, une courte phrase d'explication (en ajout seulement, seuil de 10 $, D-012), puis un tableau avec exactement cet en-tête :
  `| Date | Tâche | Outil | Appels | Coût USD | Accord de Sam |`
  Première ligne réelle : `| 30.11.2026 | Fiche Maison Gilliard | Treg (google.serp.maps + google.maps.reviews) | 2 | 0,003 | |`
- **Lecture** : le script prend les lignes du tableau qui suivent la ligne d'en-tête (celle qui commence par `| Date`) ; il saute la ligne `|---|…`. Chaque ligne a 6 cellules, espaces autour ignorés. Le reste du fichier est ignoré.
  - `Date` : `JJ.MM.AAAA`, date réelle du calendrier.
  - `Tâche` : texte non vide ; deux lignes sont de la même tâche si leur texte est identique (après suppression des espaces autour). Le cumul ne dépend pas de la date.
  - `Appels` : entier ≥ 0.
  - `Coût USD` : nombre ≥ 0, virgule ou point décimal (`0,003` = `0.003`). Pas de `nan`, `inf`, ni de notation scientifique.
  - `Accord de Sam` : texte libre ; vide = pas d'accord.
- **Calculs** en `decimal.Decimal` (pas de flottants : 10 exactement ne doit pas devenir 10,000000001).
- **Constante** `SEUIL_USD = Decimal("10")` en tête de `scripts/depenses.py`, utilisée partout. Une tâche dépasse le seuil si son total est **strictement supérieur** à `SEUIL_USD`.
- **Sans option** : affiche le résumé, code 0, même si une tâche dépasse (c'est `--verifier` qui juge). Une ligne illisible est signalée par un avertissement et ignorée des totaux.
- **Format du résumé** (nombres : virgule décimale, zéros inutiles supprimés, `10` et non `10,0` ; `0` pour zéro) :
  ```
  Total général : 12,5 USD
  Par tâche (du plus cher au moins cher) :
  - Veille avis : 12,5 USD (3 appels)
  - Fiche X : 0,003 USD (2 appels)
  ```
  Tri par coût décroissant, à égalité par nom de tâche (ordre alphabétique). Journal sans ligne : `Total général : 0 USD` et `Aucune dépense.`
- **`--verifier`** : n'écrit rien.
  - Tout est bon : affiche `Dépenses : OK`, code 0.
  - Sinon : affiche `Dépenses : ÉCHEC` puis une ligne `- …` par problème, code 1. Messages :
    - Dépassement : `- Tâche « Veille avis » : 12,5 USD cumulés, au-dessus de 10 USD, sans accord de Sam (remplir « Accord de Sam » sur une de ses lignes).`
    - Ligne illisible : `- Ligne 9 : coût illisible « abc » (nombre ≥ 0 attendu).` Même forme pour `date`, `appels`, `tâche vide` et `nombre de cellules`. Le numéro est celui de la ligne dans le fichier (la première ligne du fichier est la ligne 1).
  - Journal absent : `Dépenses : ÉCHEC` + `- docs/depenses.md est manquant`, code 1.
- Une tâche au-dessus du seuil est acceptée dès qu'**au moins une** de ses lignes a un « Accord de Sam » non vide.
- Fonctions qui prennent le chemin du journal en paramètre, pour être testables sur un dossier temporaire. Bibliothèque standard seulement.

## Critères d'acceptation
> Chaque critère = un exemple vérifiable (entrée → sortie attendue). Un test par critère, sur un journal temporaire.

1. **C1 — Résumé trié.** Étant donné un journal avec : `Fiche X` 2 appels 0,003 ; `Veille avis` 1 appel 4,5 puis `Veille avis` 2 appels 8 (dates différentes), quand on lance le script sans option, alors la sortie contient, dans cet ordre, `Total général : 12,503 USD`, `- Veille avis : 12,5 USD (3 appels)`, `- Fiche X : 0,003 USD (2 appels)`, et le code de sortie est 0.
2. **C2 — Virgule ou point.** Étant donné deux lignes de la même tâche, coûts `0,003` et `0.002`, alors le total de la tâche est `0,005 USD` ; et `1e1`, `nan`, `-1` sont refusés (voir C5).
3. **C3 — Seuil strict.** Étant donné une tâche à exactement `10` (par exemple `4,5` + `5.5`), sans accord, quand on lance `--verifier`, alors `Dépenses : OK` et code 0 ; avec une ligne en plus à `0,01` (total 10,01), alors code 1 et la sortie contient exactement `- Tâche « T » : 10,01 USD cumulés, au-dessus de 10 USD, sans accord de Sam (remplir « Accord de Sam » sur une de ses lignes).`
4. **C4 — Accord sur une ligne suffit.** Étant donné la tâche de C3 à 10,01 USD en trois lignes dont une seule a `oui, PR #12` en « Accord de Sam », quand on lance `--verifier`, alors `Dépenses : OK`, code 0. Étant donné deux tâches dépassant le seuil, dont une seulement avec accord, alors le code est 1 et le message ne nomme que l'autre.
5. **C5 — Lignes illisibles.** Étant donné quatre journaux, chacun avec une ligne fautive, `--verifier` sort en code 1 avec le message de ligne correspondant : date `31.02.2026` ; appels `deux` (et `1,5`, et `-1`) ; coût `abc` (et `-0,5`, `nan`, `1e1`) ; tâche vide. Le numéro de ligne cité est celui de la ligne fautive dans le fichier. Sans option, la même ligne donne un avertissement, est exclue des totaux, code 0.
6. **C6 — Cas limites du journal.** Un journal avec en-tête et sans ligne : sans option `Total général : 0 USD` et `Aucune dépense.`, `--verifier` code 0. Un fichier `docs/depenses.md` absent : `--verifier` code 1 avec `docs/depenses.md est manquant`.
7. **C7 — Journal réel** (révisé le 30.11.2026, voir « Retour » plus bas). Sur le repo : `docs/depenses.md` a pour frontmatter `type: registre` et `maj`, l'en-tête exact des six colonnes, et la ligne Maison Gilliard ci-dessus ; `python3 scripts/depenses.py` affiche `Total général : 0,003 USD` et `- Fiche Maison Gilliard : 0,003 USD (2 appels)` ; `--verifier` sort en code 0.
8. **C8 — Constante, dépendances, CI.** `scripts/depenses.py` définit `SEUIL_USD` (Decimal 10) et n'a pas d'autre `10` codé en dur pour le seuil ; il n'importe que la bibliothèque standard ; `.github/workflows/verifier.yml` contient une étape qui lance `python3 scripts/depenses.py --verifier` ; `python3 scripts/verifier.py` reste vert (le test `tests/test_depenses.py` existe).
9. **C9 — L'agent Treg suit le même format.** `.claude/agents/treg.md`, étape 6, demande une ligne `| Date (JJ.MM.AAAA) | Tâche | Outil | Appels | Coût USD | Accord de Sam |` (accord laissé vide) ; l'étape 4 renvoie à `python3 scripts/depenses.py` pour connaître le cumul de la tâche ; le reste du fichier est inchangé.


## Retour du 30.11.2026 (niveau 3)
Le test de C7 figeait le total du journal réel (`0,003 USD`) : il casse dès qu'une dépense est ajoutée, ce qui est le fonctionnement normal du journal. **C7 révisé :** sur le repo, `docs/depenses.md` a le frontmatter et l'en-tête exacts, contient la ligne Maison Gilliard ; `python3 scripts/depenses.py` affiche une ligne `Total général : X USD` dont X est égal à la somme des coûts de toutes les lignes du journal (calculée par le test depuis le fichier), et la ligne `- Fiche Maison Gilliard : 0,003 USD (2 appels)` ; `--verifier` sort en code 0. Seul le test change ; `scripts/depenses.py` ne change pas.

## Hors périmètre
- Remplir automatiquement le journal (c'est l'agent `treg` qui le fait à la main, comme prévu) ; dépenses autres que Treg ne sont pas interdites mais rien ne les détecte.
- Autres devises, conversion en CHF, budget mensuel, abonnements récurrents, alertes avant le seuil (par exemple à 8 $).
- Dire à un agent de s'arrêter en cours d'appel : le contrôle est a posteriori (CI) ; l'arrêt avant l'appel reste dans `treg.md`.
- Valider que l'accord est réel (c'est Sam qui remplit la colonne ; le script ne vérifie que sa présence).
- Réécrire ou trier le journal ; options supplémentaires ; dépendances externes ; changer `scripts/verifier.py`.
- Archivage des anciennes lignes.

## Fichiers prévus
- `scripts/depenses.py`
- `tests/test_depenses.py` (un test par critère ; exigé par `verifier_tests_presents`)
- `docs/depenses.md` (nouveau)
- `.github/workflows/verifier.yml` (étape « Dépenses sous le seuil »)
- `.claude/agents/treg.md` (étapes 4 et 6 seulement)

## Mise en ligne
Mergé sur `main`, CI verte avec la nouvelle étape `python3 scripts/depenses.py --verifier`. À noter avec `/decision` : le seuil de D-012 est contrôlé en CI à partir de `docs/depenses.md` ; un accord de Sam s'écrit dans la colonne « Accord de Sam ». Ajouter `docs/depenses.md` à la structure du repo dans `CLAUDE.md` si la place le permet.
