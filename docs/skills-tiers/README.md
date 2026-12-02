# Skills tiers installés dans le repo

Ces skills viennent de dépôts publics (licence MIT). Ils sont copiés dans `.claude/skills/` pour que chaque thread cloud les charge (D-031). Chaque fichier a été relu avant le commit le 2.12.2026 : que du texte de méthode, aucun script, aucun appel réseau, aucune instruction cachée.

| Skill | Source | Commit | À quoi il sert chez EnCave |
|---|---|---|---|
| `grill-me` | [mattpocock/skills](https://github.com/mattpocock/skills) `skills/productivity/grill-me` | `fe3b143d` | Raccourci manuel (`/grill-me`) vers `grilling` |
| `grilling` | même dépôt, `skills/productivity/grilling` | `fe3b143d` | Passer un plan au crible par rounds de questions, avec une réponse recommandée à chaque fois |
| `apple-design` | [emilkowalski/skills](https://github.com/emilkowalski/skills) `skills/apple-design` | `cdc447ac` | Interfaces fluides, typographie, sobriété : maquette et produit côté vigneron |
| `humanizer` | [blader/humanizer](https://github.com/blader/humanizer) (v4.0.0) | `a32f2440` | Enlever les tics d'écriture IA des fiches, newsletters et messages |
| `product-marketing` | [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) `skills/product-marketing` | `68882ca5` | Document de positionnement (cible, voix, objections) que les autres skills lisent |
| `copywriting` | même dépôt | `68882ca5` | Textes de pages (site EnCave, page d'offre) |
| `copy-editing` | même dépôt | `68882ca5` | Relire et resserrer un texte existant |
| `emails` | même dépôt | `68882ca5` | Séquences d'emails et newsletters |
| `content-strategy` | même dépôt | `68882ca5` | Plan de contenu, calendrier éditorial |
| `pricing` | même dépôt | `68882ca5` | Offre et paliers de prix (H-09) |
| `launch` | même dépôt | `68882ca5` | Préparer le lancement aux caves (niveaux 6 et 7) |

Commits complets : mattpocock/skills `fe3b143d813e0d9f0b22531e4e4c5f239745d643`, emilkowalski/skills `cdc447ac47ade70daa931b5134a56f9ba0b26e95`, blader/humanizer `a32f24407364c74c812b43c15926d638bee1e072`, coreyhaines31/marketingskills `68882ca594fc09dccb6385118df4b06ded66a26e`.

## Ce qui a été laissé de côté
- Les dossiers `evals/` des skills marketing et les fichiers `agents/openai.yaml` (pour d'autres outils que Claude Code) : inutiles ici.
- Les 43 autres skills marketing (pubs, SEO programmatique, réseaux chinois, paywalls SaaS…) : hors sujet pour l'instant. À ajouter un par un si un besoin réel apparaît. `social` et `cold-email` sont les premiers candidats.
- Le dossier `tools/` de marketingskills (CLI Node.js et intégrations d'API) : rien n'est installé ni exécuté.
- Le plugin humanizer n'est pas installé via `/plugin` : les threads cloud ne chargent pas les plugins locaux, seulement `.claude/skills/` du repo.

## À savoir en les utilisant
- Les skills marketing sont écrits pour des SaaS en anglais. On garde leurs méthodes, pas leurs exemples. Nos textes restent en français (ou en allemand pour les fiches), dans le ton de la cave.
- `product-marketing` écrit `.agents/product-marketing.md`. Chez EnCave, ce fichier sera notre contexte marketing partagé ; il ne remplace pas `docs/etude-marche-2026-12.md`.
- `emails` cite des outils d'envoi (Mailchimp, Resend…) : aucun envoi ne part au nom de Sam sans son accord (D-012).
- `grilling` interroge l'utilisateur. Il ne se lance que si Sam le demande : par défaut, les agents ne posent pas de question technique à Sam (D-012).
- `apple-design` renvoie à `animation-performance` (même dépôt), non installé.

## Mettre à jour
Recloner le dépôt source, relire le diff depuis le commit noté ci-dessus, recopier le dossier du skill, mettre à jour le commit dans ce tableau. Les licences MIT sont dans `licences/`.
