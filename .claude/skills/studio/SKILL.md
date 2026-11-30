---
name: studio
description: Fait passer une fonctionnalité de la demande à main par le studio de dev (planificateur, codeur sous hooks « tests d'abord », vérificateur, PR, CI, merge). À utiliser dès qu'une demande implique d'écrire ou de modifier du code (scripts/, .claude/hooks/), ou quand Sam lance /studio.
---

# Studio de dev

Référence : `docs/studio.md`. Tu es l'orchestrateur : tu n'écris pas le code toi-même.

## Étapes
1. **Spec.** Prends le prochain numéro libre dans `docs/specs/`. Lance un sous-agent (Sonnet) qui joue `.claude/agents/planificateur.md` : donne-lui la demande, le numéro, et dis-lui de lire ce fichier d'abord. Relis la spec : chaque critère doit être un exemple vérifiable. Passe `statut: en-cours`. Commit.
2. **Code.** Lance `python3 scripts/studio.py docs/specs/NNN-nom.md` (en arrière-plan : quelques minutes). Il démarre le codeur avec les hooks imposés. Ne l'appelle pas avec un autre outil : c'est ce lanceur qui garantit les tests d'abord.
3. **Contrôle rapide.** `python3 -m unittest discover -s tests` et `python3 scripts/verifier.py` doivent être verts. Sinon, relance l'étape 2 avec la sortie d'erreur ou corrige la spec si elle est fausse.
4. **Vérification.** Lance un sous-agent (Sonnet) à contexte vierge qui joue `.claude/agents/verificateur.md`, avec seulement le chemin de la spec et `git diff origin/main...HEAD --stat`. S'il répond `BLOQUANT`, renvoie les points au codeur (étape 2) et recommence ; au plus deux tours, puis la PR reste ouverte et le point va à Sam.
5. **PR.** Commit, push, PR (titre en français, résumé en 3 lignes). Colle le verdict du vérificateur sous « Relecture ». Passe la spec à `statut: livree`.
6. **En ligne.** CI « Vérification » verte → merge. Vérifie que la CI de `main` passe aussi.
7. **Trace.** Enregistre les choix structurants avec `/decision`, puis `/fin-de-session`.

## Règles
- Un thread = une spec = une PR. Une deuxième fonctionnalité = une deuxième spec.
- Rien qui relève de Sam dans le code (dépense de plus de 10 $, action externe en son nom) : le planificateur s'arrête et le signale.
- Si le lanceur échoue (CLI `claude` absente, quota), note-le dans la PR et ne code pas à la place du codeur sans le dire.
