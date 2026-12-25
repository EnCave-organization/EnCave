---
type: guide
maj: 2026-12-25
---

# Relecture des PR

> Décisions : [[decisions]] D-039, D-132, D-138. Règle des threads : `.claude/rules/git.md`. Ce que les relecteurs cherchent : `REVIEW.md`.

| Qui | Quand | Son poids |
|---|---|---|
| **Le `verificateur`** (Opus 5.6) | avant le merge, une fois les tests verts | son OK est obligatoire |
| **Claude sur GitHub** (Sonnet 5.6) | à l'ouverture et à chaque push | un avis, chaque remarque reçoit une suite |
| **Codex** (OpenAI) | à l'ouverture et à chaque push | un avis, chaque remarque reçoit une suite |

Les trois relisent la PR en entier. Aucun n'approuve la PR dans GitHub : le chef de cave merge (D-124).

## Le `verificateur`
Il travaille dans le thread. Son verdict est posté en commentaire avec le compte de Sam (« Relecture du vérificateur »), donc il n'apparaît pas dans « Reviewers ».

## Claude sur GitHub (actif depuis le 2.12.2026)
Le fichier `.github/workflows/relecture-claude.yml` tourne avec l'abonnement Claude de Sam (secret `CLAUDE_CODE_OAUTH_TOKEN`) : 0 $ de plus, mais ça compte dans les limites de l'abonnement.
- Il poste une vraie review, visible dans « Reviewers », avec ses remarques sur les lignes.
- Tu peux écrire « @claude explique-moi ce changement » dans un commentaire de PR, il répond.
- Une PR qui modifie ce fichier n'est pas relue par Claude : l'action le refuse par sécurité.

**Si les relectures s'arrêtent :** ouvre l'onglet **Actions** du repo, l'erreur y est. Le jeton a pu expirer. Dis-le dans un thread : on en crée un avec `claude setup-token`, et tu le colles dans <https://github.com/EnCave-organization/EnCave/settings/secrets/actions> sous le même nom.

## Codex
L'application GitHub « ChatGPT Codex Connector » relit chaque PR, et sur demande avec « @codex review ». C'est son seul rôle dans EnCave (D-132).
- Ses consignes viennent de `AGENTS.md`, qui renvoie à `REVIEW.md`.
- Ses réglages sont chez OpenAI : <https://chatgpt.com/settings/code-review>. En place le 25.12.2026 : toutes les PR, à chaque push, revue exhaustive, revue de sécurité à chaque relecture.
- Le modèle ne s'y choisit pas. Sans remarque, il met un 👍 et n'apparaît pas dans « Reviewers ».

## Écarté
- **Rendre ces deux avis bloquants dans GitHub** : le `verificateur` tient déjà ce rôle.
- **Le Code Review géré d'Anthropic** : réservé aux forfaits Team et Enterprise, facturé en plus.
