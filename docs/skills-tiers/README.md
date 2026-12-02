# Skills tiers installés dans le repo

Ces skills viennent de dépôts publics (licence MIT, ou Apache 2.0 pour Impeccable). Ils sont copiés dans `.claude/skills/` pour que chaque thread cloud les charge (D-031). Chaque fichier a été relu avant commit : que du texte de méthode, aucun script, aucun appel réseau, aucune instruction cachée.

| Skill | Source | Commit | À quoi il sert chez EnCave |
|---|---|---|---|
| `grilling` | [mattpocock/skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` | `fe3b143d` | Passer un plan au crible par rounds de questions, avec une réponse recommandée à chaque fois |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) (v4.0.0) | `a32f2440` | Enlever les tics d'écriture IA des textes visibles (offres, messages aux visiteurs) |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `.claude/skills/impeccable` (v4.13.0), texte seulement | `4832897c` | Direction design : planifier, critiquer, auditer, polir une interface (D-035) |
| `apple-design` | [emilkowalski/skills](https://github.com/emilkowalski/skills) `skills/apple-design` | `f2a50de0` | Interfaces fluides, typographie, sobriété |
| `animation-performance` | même dépôt, `skills/animation-performance` | `f2a50de0` | Animations fluides sans saccade |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`, `gsap-react`, `gsap-frameworks` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) `skills/` (officiel) | `aed9cfd3` | Animations avec GSAP (gratuit, plugins compris) |

Commits complets : mattpocock/skills `fe3b143d813e0d9f0b22531e4e4c5f239745d643`, blader/humanizer `a32f24407364c74c812b43c15926d638bee1e072`, pbakaus/impeccable `4832897cc8393c2000e5f0c6d92b85bb1cd7940a`, emilkowalski/skills `f2a50de0df80919bea4a498af1c7d2b38bce5ebf`, greensock/gsap-skills `aed9cfd3277740755f6bfc1155c7aa645403b760`. Licences dans `licences/`.

## Ce qui a été retiré ou laissé de côté
- Retirés le 2.12.2026 (D-038) : `grill-me` (doublon de `grilling`) et les 7 skills marketing de coreyhaines31/marketingskills (`product-marketing`, `copywriting`, `copy-editing`, `emails`, `content-strategy`, `pricing`, `launch`). À reprendre depuis l'historique git ou la source le jour où on vend.
- **Impeccable, sans ses scripts (D-035)** : seuls `SKILL.md` et `reference/` sont copiés. Son lanceur télécharge un moteur binaire depuis GitHub, installe un hook et pousse une connexion à un compte Impeccable. Seule modification locale : un encadré en tête de `SKILL.md` qui l'interdit à l'agent. Le skill prévoit ce cas (« Launcher unavailable »).
- Les autres skills d'Emil Kowalski (`animate`, `gestures`, `review-animations`…) et les exemples de code GSAP : à ajouter si un besoin réel apparaît. `fix-layout-shift` contient un script, à relire avant.
- Les plugins ne sont pas installés via `/plugin` : les threads cloud ne chargent que `.claude/skills/` du repo.

## À savoir en les utilisant
- `grilling` interroge l'utilisateur. Il ne se lance que si Sam le demande : par défaut, les agents ne posent pas de question technique à Sam (D-012).
- `impeccable` : ne jamais lancer `npx impeccable` (installation, `login`, `update`) ni `/impeccable hooks on`. Ses commandes `critique`, `audit`, `polish`, `typeset`… restent utilisables en lisant le fichier de `reference/` correspondant.
- Pile design de Sam (D-035) : direction `impeccable`, mouvement `apple-design` + `animation-performance` + GSAP, contrôle par Playwright (déjà installé dans les threads cloud, sans MCP), références par Claude Design et captures Playwright. L'agent `ux-ui` s'en sert.

## Mettre à jour
Recloner le dépôt source, relire le diff depuis le commit noté ci-dessus, recopier le dossier du skill, mettre à jour le commit dans ce tableau.
