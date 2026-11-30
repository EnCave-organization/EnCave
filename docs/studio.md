---
type: reference
maj: 2026-11-30
---

# Le studio de dev (niveau 2)

> Comment une fonctionnalité va de la demande à `main` sans que Sam code.
> Famille A (les agents qui construisent EnCave). Se lance avec `/studio`.

## La chaîne en une image
```
demande ─▶ planificateur ─▶ spec (docs/specs/NNN-*.md)
                               │
                               ▼
                 codeur (scripts/studio.py, hooks actifs)
                 tests rouges ─▶ code ─▶ tests verts
                               │
                               ▼
              vérificateur (contexte vierge) ─▶ verdict
                               │
                               ▼
               PR ─▶ CI « Vérification » ─▶ merge = en ligne
```

## Les trois agents (`.claude/agents/`)
| Agent | Rôle | Peut écrire ? | Modèle |
|---|---|---|---|
| [planificateur](../.claude/agents/planificateur.md) | Demande → spec avec critères vérifiables (entrée → sortie attendue) | la spec seulement | Sonnet |
| [codeur](../.claude/agents/codeur.md) | Spec → tests d'abord, puis code minimal | code et tests, pas de git | Sonnet |
| [vérificateur](../.claude/agents/verificateur.md) | Relit sans avoir vu le travail : tests, couverture critère par critère, périmètre, règles | rien | Sonnet |

L'orchestrateur (le thread, « chef de cave ») enchaîne les trois, ouvre la PR, attend la CI et merge.

## Les garde-fous qui imposent les tests d'abord
1. **Hook `garde_tests.py`** (avant chaque Write/Edit) : refuse d'écrire `scripts/x.py` ou `.claude/hooks/x.py` tant que `tests/test_x.py` n'existe pas.
2. **Hook `lance_tests.py apres-modif`** (après chaque Write/Edit d'un `.py`) : relance toute la suite ; si elle est rouge, l'agent voit l'échec immédiatement.
3. **Hook `lance_tests.py avant-fin`** (à la fin d'un tour) : si du code a changé et que les tests sont rouges, l'agent ne peut pas s'arrêter (une fois, pour éviter une boucle).
4. **CI** (`.github/workflows/verifier.yml`) : `scripts/verifier.py` exige un test pour chaque script, puis toute la suite tourne. C'est le filet si un agent contourne les hooks (par exemple en écrivant un fichier par le shell).

Les hooks sont eux-mêmes testés (`tests/test_garde_tests.py`, `tests/test_lance_tests.py`).

## Pourquoi un lanceur (`scripts/studio.py`)
Constat du 30.11.2026 : dans les threads cloud du Project, les hooks déclarés dans `.claude/settings.json` ne se chargent pas (ni dans la session du thread, ni dans une session `claude -p` lancée depuis le thread). Passés explicitement avec `--settings`, ils marchent : essai réel, le hook a refusé `scripts/bonjour.py` sans test. D'où le lanceur, qui démarre le codeur ainsi :

```
claude -p "<consigne>" --agent codeur --settings .claude/settings.json \
  --model sonnet --permission-mode acceptEdits --allowedTools "<liste courte>"
```

Le shell du codeur est limité à lancer les tests et à lire git : il écrit le code par Write/Edit, donc sous les hooks. Dans une session locale (app desktop), les hooks du repo devraient se charger (non vérifié) ; le lanceur reste la voie standard pour avoir le même comportement partout. Voir D-021.

## Ce que « en ligne » veut dire
- **Pour le QG (ce repo)** : la PR est mergée sur `main`, la CI y est verte, et les skills ou la CI utilisent la nouveauté.
- **Pour le produit (niveau 4)** : un déploiement réel (Vercel prévu par D-010), à brancher sur la même chaîne le moment venu.

## Le niveau 2 est terminé quand…
Une fonctionnalité va de la spec à `main` sans que Sam code. Preuve : la spec 001 (index des caves généré, PR #4) puis la spec 002 (journal des dépenses) ont suivi toute la chaîne le 30.11.2026, voir [[progression]].

## Ce que ça apprend (et qui se vendra)
- Encadrer un agent de code avec des hooks déterministes plutôt qu'avec des consignes.
- Séparer qui écrit et qui juge (contexte vierge pour le vérificateur).
- Écrire des specs testables : la compétence la plus utile pour déléguer à des agents.
