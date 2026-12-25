# Skills tiers installés dans le repo

Ces skills viennent de dépôts publics (licence MIT). Ils sont copiés dans `.claude/skills/` pour que chaque thread cloud les charge (D-031). Chaque fichier a été relu avant commit : que du texte de méthode, aucun script, aucun appel réseau, aucune instruction cachée.

| Skill | Source | Commit | À quoi il sert chez EnCave |
|---|---|---|---|
| `grilling` | [mattpocock/skills](https://github.com/mattpocock/skills) `skills/productivity/grilling` | `fe3b143d` | Passer un plan au crible par rounds de questions, avec une réponse recommandée à chaque fois |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) (v4.0.0) | `a32f2440` | Enlever les tics d'écriture IA des textes visibles (offres, messages aux visiteurs). Modifications locales : encadré en tête, description, et `francais.md`, écrit pour EnCave (D-133) |
| `high-end-visual-design` | [Leonxlnx/taste-skill-classics](https://github.com/Leonxlnx/taste-skill-classics) `skills/soft-skill`, `SKILL.md` seulement | `5e08c938` | Look haut de gamme (contraste doux, beaucoup d'air, mouvement à ressort) : seul skill de design de l'agent `ux-ui` (D-085) |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-performance` | [greensock/gsap-skills](https://github.com/greensock/gsap-skills) `skills/` (officiel) | `aed9cfd3` | Animations GSAP de la vitrine et du film de démo. Modification locale : renvois vers les skills retirés enlevés |
| `video` | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) `skills/`, sans `evals/` | `7f27586a` | Vidéos rendues en code avec HyperFrames. Modification locale : encadré EnCave, renvois vers d'autres skills enlevés |

Commits complets : mattpocock/skills `fe3b143d813e0d9f0b22531e4e4c5f239745d643`, blader/humanizer `a32f24407364c74c812b43c15926d638bee1e072`, greensock/gsap-skills `aed9cfd3277740755f6bfc1155c7aa645403b760`, Leonxlnx/taste-skill-classics `5e08c9383dc4ad7fc0df70e1ac8cfa09ec356305`, coreyhaines31/marketingskills `7f27586ad939437a79600c5643278073cdbc089d`. Licences dans `licences/`.

## Ce qui a été retiré ou laissé de côté
- **Retirés le 25.12.2026 (D-133, Sam)**, à reprendre depuis l'historique git (dernier commit qui les contient : `70a5d66`) ou la source :
  - réseaux sociaux : `social` (coreyhaines31/marketingskills), `publish`, `studio-script`, `broll`, `insta-audit`, `outliers` (Melvynx/video-agent-skills) ;
  - design : `impeccable` (pbakaus/impeccable), `apple-design`, `animation-performance` (emilkowalski/skills) ;
  - GSAP : `gsap-frameworks`, `gsap-react`, `gsap-plugins`, `gsap-utils`.
- Retirés le 2.12.2026 (D-038) : `grill-me` (doublon de `grilling`) et les 7 skills marketing de coreyhaines31/marketingskills (`product-marketing`, `copywriting`, `copy-editing`, `emails`, `content-strategy`, `pricing`, `launch`). À reprendre depuis l'historique git ou la source le jour où on vend.
- **high-end-visual-design, sans `npx skills add` (D-084)** : Sam a donné la commande `npx skills add https://github.com/Leonxlnx/taste-skill-classics --skill "high-end-visual-design"`. Elle n'est pas lancée : on copie le seul `SKILL.md` du dossier `skills/soft-skill` (le skill s'y appelle ainsi), comme pour les autres. `agents/openai.yaml` (réglage pour Codex) est laissé de côté. Seule modification locale : un encadré en tête qui le limite à la landing page et fait passer les règles du repo avant les siennes. Les six autres styles du dépôt (`taste-skill`, `minimalist-skill`, `brutalist-skill`…) ne sont pas installés.
- **coreyhaines31/marketingskills** : `video` seulement, sans `evals/`. Encadré EnCave en tête.
- Les plugins ne sont pas installés via `/plugin` : les threads cloud ne chargent que `.claude/skills/` du repo.

## À savoir en les utilisant
- `grilling` interroge l'utilisateur. Dans sa version d'origine, il ne se lance que si Sam le demande : par défaut, les agents ne posent pas de question technique à Sam (D-012). Confié à un agent, il s'applique « sans interlocuteur » : l'agent répond lui-même par les preuves du dépôt (D-123).
- `high-end-visual-design` ne se lance jamais seul (`disable-model-invocation: true`) : il faut l'appeler par son nom. Depuis D-085 (Sam, 4.12.2026), c'est le seul skill de design de l'agent `ux-ui`, qui le lit lui-même, pour l'application et la landing page. Il pousse vers un style « agence » (grands espaces, cartes à double bord, animations d'entrée, polices et icônes « premium ») qui remplace le style sobre du design system (D-043). Son encadré liste ce que le repo garde (marque, tokens, polices et bibliothèques gratuites, budgets de performance, confort du pouce).

## Mettre à jour
Recloner le dépôt source, relire le diff depuis le commit noté ci-dessus, recopier le dossier du skill, remettre les modifications locales notées dans le tableau, mettre à jour le commit dans ce tableau.
