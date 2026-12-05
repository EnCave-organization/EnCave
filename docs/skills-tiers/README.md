# Skills tiers installés dans le repo

Ces skills viennent de dépôts publics (licence MIT, ou Apache 2.0 pour Impeccable). Ils sont copiés dans `.claude/skills/` pour que chaque thread cloud les charge (D-031). Chaque fichier a été relu avant commit : que du texte de méthode, aucun script, aucun appel réseau, aucune instruction cachée.

| Skill | Source | Commit | À quoi il sert chez EnCave |
|---|---|---|---|
| `grilling` | [mattpocock/skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` | `fe3b143d` | Passer un plan au crible par rounds de questions, avec une réponse recommandée à chaque fois |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) (v4.0.0) | `a32f2440` | Enlever les tics d'écriture IA des textes visibles (offres, messages aux visiteurs) |
| `impeccable` | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) `.claude/skills/impeccable` (v4.13.0), texte seulement | `4832897c` | Direction design : planifier, critiquer, auditer, polir une interface (D-035) |
| `apple-design` | [emilkowalski/skills](https://github.com/emilkowalski/skills) `skills/apple-design` | `f2a50de0` | Interfaces fluides, typographie, sobriété |
| `animation-performance` | même dépôt, `skills/animation-performance` | `f2a50de0` | Animations fluides sans saccade |
| `high-end-visual-design` | [Leonxlnx/taste-skill-classics](https://github.com/Leonxlnx/taste-skill-classics) `skills/soft-skill`, `SKILL.md` seulement | `5e08c938` | Look haut de gamme (contraste doux, beaucoup d'air, mouvement à ressort) : seul skill de design de l'agent `ux-ui` (D-085) |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`, `gsap-react`, `gsap-frameworks` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) `skills/` (officiel) | `aed9cfd3` | Animations avec GSAP (gratuit, plugins compris) |
| `publish`, `broll`, `outliers`, `insta-audit`, `studio-script` | [Melvynx/video-agent-skills](https://github.com/Melvynx/video-agent-skills) `skills/`, texte seulement | `e431aef8` | Réseaux sociaux (D-098, D-101) : publier par Treg, trier les photos et vidéos de Sam, trouver ce qui marche chez les comptes vin, auditer @encave, écrire les scripts |
| `social`, `video` | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) `skills/`, sans `evals/` | `7f27586a` | Posts, carrousels, calendrier (`social`) ; vidéos rendues en code avec HyperFrames (`video`) |

Commits complets : mattpocock/skills `fe3b143d813e0d9f0b22531e4e4c5f239745d643`, blader/humanizer `a32f24407364c74c812b43c15926d638bee1e072`, pbakaus/impeccable `4832897cc8393c2000e5f0c6d92b85bb1cd7940a`, emilkowalski/skills `f2a50de0df80919bea4a498af1c7d2b38bce5ebf`, greensock/gsap-skills `aed9cfd3277740755f6bfc1155c7aa645403b760`, Leonxlnx/taste-skill-classics `5e08c9383dc4ad7fc0df70e1ac8cfa09ec356305`, Melvynx/video-agent-skills `e431aef86b707e88045fa6f3c83fd028992e60be`, coreyhaines31/marketingskills `7f27586ad939437a79600c5643278073cdbc089d`. Licences dans `licences/`.

## Ce qui a été retiré ou laissé de côté
- Retirés le 2.12.2026 (D-038) : `grill-me` (doublon de `grilling`) et les 7 skills marketing de coreyhaines31/marketingskills (`product-marketing`, `copywriting`, `copy-editing`, `emails`, `content-strategy`, `pricing`, `launch`). À reprendre depuis l'historique git ou la source le jour où on vend.
- **Impeccable, sans ses scripts (D-035)** : seuls `SKILL.md` et `reference/` sont copiés. Son lanceur télécharge un moteur binaire depuis GitHub, installe un hook et pousse une connexion à un compte Impeccable. Seule modification locale : un encadré en tête de `SKILL.md` qui l'interdit à l'agent. Le skill prévoit ce cas (« Launcher unavailable »).
- Les autres skills d'Emil Kowalski (`animate`, `gestures`, `review-animations`…) et les exemples de code GSAP : à ajouter si un besoin réel apparaît. `fix-layout-shift` contient un script, à relire avant.
- **high-end-visual-design, sans `npx skills add` (D-084)** : Sam a donné la commande `npx skills add https://github.com/Leonxlnx/taste-skill-classics --skill "high-end-visual-design"`. Elle n'est pas lancée : on copie le seul `SKILL.md` du dossier `skills/soft-skill` (le skill s'y appelle ainsi), comme pour les autres. `agents/openai.yaml` (réglage pour Codex) est laissé de côté. Seule modification locale : un encadré en tête qui le limite à la landing page et fait passer les règles du repo avant les siennes. Les six autres styles du dépôt (`taste-skill`, `minimalist-skill`, `brutalist-skill`…) ne sont pas installés.
- **Melvynx/video-agent-skills, sans moteur (D-101)** : 5 skills sur 14, texte seulement. Écartés : `short-editing` (moteur de 12 Mo en JavaScript avec binaires, fait pour une personne qui parle face caméra, et qui appelle OpenAI et Gemini pour les images), `studio-setup` (installe des outils), `editing` (aiguille vers les skills écartés), `youtube-editing`, `steal`, `clips`, `vox`, `short-translate` (ElevenLabs payant), `codex-images` (compte ChatGPT), `pourquoi-acheter-editing-ia-pro` (publicité pour la version payante). Le montage passe par HyperFrames. Encadré EnCave en tête de chaque skill.
- **coreyhaines31/marketingskills** : `social` et `video` seulement, sans `evals/`. Les 7 skills retirés en D-038 restent dehors. Encadré EnCave en tête.
- Les plugins ne sont pas installés via `/plugin` : les threads cloud ne chargent que `.claude/skills/` du repo.

## À savoir en les utilisant
- `grilling` interroge l'utilisateur. Il ne se lance que si Sam le demande : par défaut, les agents ne posent pas de question technique à Sam (D-012).
- `impeccable` : ne jamais lancer `npx impeccable` (installation, `login`, `update`) ni `/impeccable hooks on`. Ses commandes `critique`, `audit`, `polish`, `typeset`… restent utilisables en lisant le fichier de `reference/` correspondant.
- `high-end-visual-design` ne se lance jamais seul (`disable-model-invocation: true`) : il faut l'appeler par son nom. Depuis D-085 (Sam, 4.12.2026), c'est le seul skill de design de l'agent `ux-ui`, qui le lit lui-même, pour l'application et la landing page. Il pousse vers un style « agence » (grands espaces, cartes à double bord, animations d'entrée, polices et icônes « premium ») qui remplace le style sobre du design system (D-043). Son encadré liste ce que le repo garde (marque, tokens, polices et bibliothèques gratuites, budgets de performance, confort du pouce).
- Pile design de Sam (D-035, remplacée pour l'agent `ux-ui` par D-085) : direction `impeccable`, mouvement `apple-design` + `animation-performance` + GSAP, contrôle par Playwright (déjà installé dans les threads cloud, sans MCP), références par Claude Design et captures Playwright. L'agent `ux-ui` s'en sert.

## Mettre à jour
Recloner le dépôt source, relire le diff depuis le commit noté ci-dessus, recopier le dossier du skill, mettre à jour le commit dans ce tableau.
