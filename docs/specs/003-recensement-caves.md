---
type: spec
numero: 003
statut: en-cours
demande_par: agent
maj: 2026-11-30
---

# 003 · Recensement des caves du Valais (registre léger)

## Pourquoi
Niveau 3 (« l'intelligence terroir ») : la carte et la segmentation des caves ont besoin de la liste de toutes les caves du Valais, pas seulement des fiches détaillées. L'annuaire de Swiss Wine Valais (l'interprofession) donne gratuitement 343 caves sur https://swisswinevalais.ch/deguster/caves/ (robots.txt ne l'interdit pas). Un script les relève en un fichier CSV propre.

## Ce qui change pour l'utilisateur
- `python3 scripts/recensement.py` produit `caves/registre.csv` : une ligne par cave (registre léger).
- Les fiches `caves/*.md` restent pour les caves prioritaires seulement. `caves.py`, `verifier.py` et les fiches ne sont pas touchés.
- Le registre ne contient jamais de téléphone ni d'email (les pages en contiennent : on ne les extrait pas).

## Comportement
- Colonnes de `caves/registre.csv`, dans cet ordre : `slug,nom,commune,hectares,nb_vins,oenotourisme,certifications,associations,capacite,langues,site,facebook,instagram,source,releve`. UTF-8, module `csv`, valeurs absentes = chaîne vide, lignes triées par slug.
- `source` = URL de la page cave (`https://swisswinevalais.ch/deguster/caves/<slug>/`) ; `releve` = date AAAA-MM-JJ (option `--date`, défaut aujourd'hui).
- **Page liste** (`liste.html`). Dans chaque `<div class="info-card info-card--is-cave">` : commune = texte après l'icône `icon__map-pin` dans `<p class="info-card__section-name ...">` ; `nb_vins` = entier de `<span class="info-card__infos-read-time">14 vins produits par cette cave</span>` ; `nom` = `<h5 class="info-card__title">` (entités HTML décodées) ; `slug` = dernier segment du lien `href="/deguster/caves/<slug>/"`.
- **Page cave** :
  - `hectares` : premier nombre suivi de « ha » ou « hectare(s) » dans les paragraphes qui suivent `<h4>À propos</h4>` ; virgule décimale → point (« 5,2 ha » → `5.2`) ; entier sans « .0 » (« 3 » ).
  - Liste « Particularités » (`<li class="list-with-icons__item">` avec `<p class="list-with-icons__item-name">NOM</p>`) : on ne garde que `Oenotourisme` et `Certification(s)` (items `<li>` de la sous-liste joints par « ; ») et `Association(s)` (textes des liens `<p><a>` joints par « ; »). Les autres noms (Blanc, Rouge, Autres…) sont ignorés.
  - Cartes `<p class="icon-card__name">` puis `<div class="icon-card__text ...">` : `Capacité d'accueil` → entier (« 30 Personnes » → `30`) ; `Langue(s)` → texte tel quel. Les autres cartes (Horaires, Informations pratiques…) sont ignorées.
  - `site` : `href` du lien `<a>` qui contient `<span class="btn__label">Visiter le site web</span>` ; `facebook` / `instagram` : `href` des `<a class="info-block__social-item" ...>` contenant `facebook.com` / `instagram.com`.
- **Fonctions pures** (testables sans réseau) : `lire_liste(html) -> list[dict]`, `lire_page_cave(html) -> dict`, `ecrire_registre(lignes, racine, date)` (écrit `racine/caves/registre.csv`, renvoie le chemin).
- **Téléchargement** : fonction `telecharger(url) -> str` (urllib, en-tête `User-Agent: EnCave-recensement`, délai max 30 s). Pause de 0,5 s entre deux requêtes.
- **`python3 scripts/recensement.py [--pages DOSSIER] [--date AAAA-MM-JJ]`** : lit la liste puis chaque page cave. Avec `--pages DOSSIER` : la liste est lue dans `DOSSIER/liste.html`, chaque cave dans `DOSSIER/<slug>.html` si le fichier existe ; sinon elle est téléchargée puis enregistrée là (cache). Sans réseau tant que tout est en cache. Une page qui échoue au téléchargement : la cave est gardée avec les seuls champs de la liste, un message part sur stderr, le script continue. À la fin il affiche « N caves écrites dans caves/registre.csv ».
- Python standard uniquement (`html.parser` ou `re`, `urllib`, `csv`, `argparse`). `main` prend une `racine` (par défaut la racine du repo) pour être testable sur un dossier temporaire.

## Critères d'acceptation
> Un test par critère, sur les fichiers de `tests/donnees/swv/` (jamais de réseau). Si une valeur attendue est fausse sur les fixtures, le codeur le signale au lieu de tordre le code.

1. **C1 — Liste.** Étant donné `tests/donnees/swv/liste.html`, `lire_liste` renvoie, dans l'ordre de la page, `(slug, nom, commune, nb_vins)` = `(2-rives, Cave des 2 Rives, Nendaz, 14)`, `(balcon-de-la-lienne, Cave Balcon de la Lienne, Ayent, 5)`, `(caroline-frey, Domaine Caroline Frey, Fully, 9)` ; `nb_vins` est un entier ou son texte numérique, cohérent avec l'écriture CSV.
2. **C2 — Entités.** Étant donné un extrait de liste avec `<h5 class="info-card__title">Cave A &amp; B</h5>`, le nom lu est `Cave A & B`.
3. **C3 — Page 2-rives.** `lire_page_cave(2-rives.html)` donne hectares `3`, oenotourisme `Visite de la cave ; Forfait dégustation`, certifications vide, associations vide, capacite `30`, langues `FR`, site `https://www.2Rives.ch`, facebook `https://www.facebook.com/cave2rives/`, instagram `https://www.instagram.com/cave2rives/?hl=fr`.
4. **C4 — Page balcon-de-la-lienne.** hectares vide, oenotourisme `Visite de cave ; Forfait dégustation`, capacite `20`, langues `FR / IT`, site vide, facebook `https://www.facebook.com/balcondelalienne/`, instagram vide.
5. **C5 — Page caroline-frey.** hectares `6` (texte « domaine de 6 hectares »), oenotourisme `Visite de cave`, certifications `Bio Bourgeon`, associations `Les Petites Arvines de Fully ; Mémoire des Vins suisses`, capacite `15`, langues vide (pas de carte Langue(s)), site `http://www.carolinefrey.ch`, facebook vide, instagram `https://www.instagram.com/caroline__frey?igsh=Mnc2c3A0Zmh1aHVk`.
6. **C6 — Hectares décimaux.** Étant donné un HTML minimal `<h4>À propos</h4><p>Un domaine de 5,2 ha au cœur du vignoble.</p>`, hectares = `5.2` ; avec « 12 hectares », `12` ; sans nombre suivi de ha/hectare, vide.
7. **C7 — Ni téléphone ni email.** Aucune valeur des dictionnaires lus sur les trois pages, ni aucune ligne du CSV produit en C8, ne contient `@`, `tel:`, `mailto:` ; les clés du dict de `lire_page_cave` sont un sous-ensemble des colonnes du registre (pas de clé téléphone/email).
8. **C8 — Écriture.** Étant donné trois lignes fournies dans le désordre (slugs `caroline-frey`, `2-rives`, `balcon-de-la-lienne`) et la date `2026-11-30`, `ecrire_registre` crée `caves/registre.csv` sous une racine temporaire ; la première ligne est exactement `slug,nom,commune,hectares,nb_vins,oenotourisme,certifications,associations,capacite,langues,site,facebook,instagram,source,releve` ; les lignes de données sont dans l'ordre `2-rives`, `balcon-de-la-lienne`, `caroline-frey` ; `source` de la première vaut `https://swisswinevalais.ch/deguster/caves/2-rives/` et `releve` vaut `2026-11-30` ; une valeur contenant virgule ou guillemet (ex. nom `Cave "X", Y`) est relue à l'identique par `csv.reader`.
9. **C9 — `main` hors réseau.** Étant donné un dossier temporaire contenant copies de `liste.html` et des trois pages cave, et une racine temporaire, `main(["--pages", dossier, "--date", "2026-11-30"], racine)` (la fonction `telecharger` remplacée par une fonction qui lève une erreur) écrit un registre de 3 lignes dont les valeurs de C3 à C5 et affiche « 3 caves écrites dans caves/registre.csv ».
10. **C10 — Échec de téléchargement toléré.** Étant donné le même dossier mais sans `caroline-frey.html`, et `telecharger` remplacée par une fonction qui lève `OSError` pour cette page, alors `main` termine sans exception (code 0), le registre a 3 lignes, la ligne `caroline-frey` a `nom` = `Domaine Caroline Frey`, `commune` = `Fully`, `nb_vins` = 9 et tous les autres champs de page vides, et stderr mentionne `caroline-frey`.
11. **C11 — Cache.** Étant donné un dossier `--pages` sans `2-rives.html` et `telecharger` remplacée par une fonction qui renvoie le contenu de la fixture, alors après `main` le fichier `DOSSIER/2-rives.html` existe avec ce contenu ; un second `main` n'appelle plus `telecharger` pour cette cave.
12. **C12 — Dépendances et `verifier.py`.** `scripts/recensement.py` n'importe que la bibliothèque standard ; il n'est jamais appelé avec accès réseau dans les tests ; `python3 scripts/verifier.py` reste vert (un `tests/test_recensement.py` existe).

13. **C13 — Erreurs de page tolérées (retour du vérificateur).** Étant donné `telecharger` remplacée par une fonction qui lève `UnicodeDecodeError` (ou `http.client.IncompleteRead`, ou `ValueError`) pour `caroline-frey`, alors `main` termine avec le code 0 et la ligne `caroline-frey` garde les seuls champs de la liste (comme C10). Après un échec, la pause de 0,5 s s'applique aussi avant la requête suivante. Le code mort (`CHAMPS_PAGE` s'il n'est pas utilisé) est retiré.

## Hors périmètre
- Segmentation, régions, carte, contrôles en CI du registre (spec 004).
- Création de fiches `caves/*.md` ; modification de `caves.py`, `verifier.py` ou des fiches.
- Autres sources (Caves Ouvertes, vinici).
- Extraction des listes de vins, horaires, adresses, téléphones, emails ; filtres bio / Grand Cru de l'annuaire.
- Options supplémentaires (reprise, parallélisme, nouvelle tentative) ; modification des fichiers de `tests/donnees/swv/`.

## Fichiers prévus
- `scripts/recensement.py`
- `tests/test_recensement.py` (un test par critère, exigé par `verifier_tests_presents`)
- `caves/registre.csv` (généré avec le vrai annuaire, relevé du 30.11.2026)

## Mise en ligne
Mergé sur `main`, `caves/registre.csv` généré avec le vrai annuaire (relevé du 30.11.2026, environ 343 lignes) et commité, tests verts en CI. Décision à noter avec `/decision` : registre léger pour toutes les caves du Valais, fiches détaillées seulement pour les caves prioritaires.

## Risques
- Le HTML réel des 343 pages peut varier (sections absentes, autre ordre) : le parseur doit tolérer l'absence de chaque champ (valeur vide) sans planter.
- Le site peut limiter ou bloquer les requêtes : d'où la pause, le cache et la tolérance aux échecs.
