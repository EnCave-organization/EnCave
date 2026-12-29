---
type: infrastructure
maj: 2026-12-29
---

# Tenir la roadmap en ligne à jour

> Sam suit l'avancement sur [Roadmap EnCave : v1, v2 et la suite](https://claude.ai/artifact/D46mfqZDHntEyEGGpUEEg9). Chaque nouveauté mergée la met à jour, à la même adresse (D-176).

## Quand
- **Après le merge dans `main`** d'une PR qui change ce que voit ou fait une cave, un visiteur ou Sam : le thread qui l'a mergée fait la mise à jour, une fois dev.encave.ch contrôlé.
- **Après une mise en production** : le thread qui l'a faite.
- **À l'ouverture d'une PR, si tu veux** : passe ta ligne en `wip`, sauf si elle est déjà `ok` ou `try` (elle garde son état, voir plus bas). Tu en deviens responsable : `dev` après le merge, ou son état d'avant si la PR est abandonnée.
- **Pas pour** la doc seule, les tests, l'outillage ou un ménage invisible.

## Comment
Plusieurs threads écrivent sur cette page. Repars toujours de la version en ligne, jamais d'une copie gardée dans ton thread ou ta conversation.

1. **Lis la page** avec l'outil `read_artifact` du connecteur `claude-artifacts` (slug `619c7383-348a-4c72-9d61-337e067eb50a`). Note sa `version`.
2. **Change seulement tes lignes** avec `edit_version` et `base_version` égal à cette version. Ne republie pas la page entière. Si Sam a partagé la page, l'outil demande aussi `shared_live`, pour confirmer que tu sais qui la voit : recopie la valeur `read` donnée par `get_artifact`.
3. **Refusé pour conflit (erreur 409) :** un autre thread est passé avant toi, et rien n'a été écrit. Relis la page, refais ta modification sur la nouvelle version, réessaie.
4. **Relis la page** après, et vérifie que ta ligne y est.

Les données sont dans le script de la page :
- `E`, les epics : une ligne par fonctionnalité, `[état, texte, précision facultative]`. Change l'état de la ligne qui existe ; n'en ajoute une que si la fonctionnalité est nouvelle. Retire la précision quand elle n'est plus vraie.
- **Amélioration d'une ligne déjà `ok` ou `try` :** elle garde son état, puisque l'ancienne version tourne toujours sur encave.ch. Écris « Amélioration sur le dev » dans sa précision, et mets la nouveauté en `dev` dans `N`.
- `N`, les nouveautés : ajoute la tienne en haut, `[date, état, texte]`, et garde dix lignes au plus.
- `V`, la v2 (depuis le 29.12.2026) : mêmes lignes, avec ses propres états. `la` déjà dans la v1, `maq` maquette à valider, `val` maquette validée, `des` à dessiner. Une ligne codée quitte `V` pour `E`, en `dev`.
- `U`, la suite (D-191) : `exe` essayé sur des exemples, `cav` à essayer avec une cave, `acc` attend un accord, `ide` idée gardée. Le détail est dans [[produit/suite-agents]] : change les deux ensemble.
- `C`, les caves : appelées, rencontrées, en service, qui paient (D-190). Se compte à la main, dès que Sam raconte un appel ou une visite.
- Les autres compteurs, les barres et la phrase du haut se calculent seuls. Les étapes, « Ce qu'il faut avant ton go » et « Pendant ce temps, et après » sont du texte : corrige-les quand ton travail les rend faux.

| État | Veut dire |
|---|---|
| `ok` | sur encave.ch |
| `dev` | nouvelle fonctionnalité mergée dans `main`, donc sur dev.encave.ch, pas encore sur encave.ch |
| `wip` | PR ouverte |
| `try` | déjà sur encave.ch, mais demande un essai réel (vraie voix, vraie boîte e-mail, vraie cave) |
| `do` | à faire dans la v1 |
| `no` | hors de la v1 |

**Mise en production :** passe de `dev` à `ok` les lignes que la PR embarque, dans `E` et dans `N`. Dans `E`, une ligne dont la précision annonce un essai réel à faire passe à `try`. Retire les « Amélioration sur le dev » embarquées. Compare `git log origin/production..origin/main` : ce qui y reste est encore `dev`.

**Le texte** est pour Sam, sur son téléphone : ce que la cave ou le visiteur peut faire, en quelques mots, sans numéro de PR, sans nom de fichier, sans donnée de client. Écris « fait » seulement pour ce qui est mergé.

**Si l'outil manque ou refuse,** le merge reste valable. Note la ligne à changer dans « Mémoire de pilotage » de `docs/progression.md` (petite PR), et dis-le dans ton dernier message. Le prochain thread qui met la page à jour la reprend et efface la note.
