---
type: reference
maj: 2026-12-23
---

# Le deuxième cerveau d'EnCave

> Tout ce qu'il faut pour piloter EnCave vit dans ce dépôt. Rien ne dépend d'un modèle, d'un fournisseur ou d'une conversation : un nouveau chef de cave, humain ou IA, reprend ici (D-119).

## Reprendre le pilotage en dix minutes

1. Lis `CLAUDE.md` : qui est Sam, la vision, les garde-fous, qui décide quoi.
2. Lis `docs/progression.md` : où on en est, les prochaines actions, ce qui attend Sam.
3. Lis le carnet vivant : `git fetch origin`, puis `git show origin/carnet:docs/cerveau/carnet.md`. Si la branche `carnet` n'existe pas, lis `docs/cerveau/carnet.md`.
4. Regarde ce qui tourne : `t3 workflow list` (exécutions), `t3 workflow store list` (transmissions), `gh pr list` (PR ouvertes).
5. Avant tout développement : `docs/produit/reference-encave.md`, puis `T3/GUIDE.md` pour lancer la factory.

## Où vit chaque chose

| Ce qu'on cherche | Où | Qui l'écrit |
|---|---|---|
| Vision produit, promesse, garde-fous | `CLAUDE.md`, `docs/produit/reference-encave.md` (sections 1 à 4) | Sam |
| Vision à 5 ans, vision IA 2031 | `docs/produit/roadmap-5-ans.md`, `docs/produit/vision-ia-2031.md` | `tech-lead`, relu par Sam |
| Objectifs business, formules, indicateurs | référence (section 13), `CLAUDE.md` (garde-fou 6) | Sam |
| État actuel du produit | `docs/progression.md`, « Où on en est » | `/fin-de-session` |
| Priorités et prochaines actions | `docs/progression.md`, « Prochaines actions » et « À trancher par Sam » | `/fin-de-session` |
| Décisions et leurs raisons | `docs/decisions.md` (ajout seulement) | `/decision` |
| Hypothèses à valider | `docs/hypotheses.md` | `/fin-de-session` |
| Risques du produit | référence (section 13, « Risques ») | Sam |
| Risques de pilotage, problèmes connus | carnet | chef de cave |
| Préférences et arbitrages de Sam | carnet (les décisions formelles restent dans `docs/decisions.md`) | chef de cave |
| Missions en cours | carnet | chef de cave |
| Résultats des agents | carnet (résumé, identifiant T3, PR) ; rapports complets dans les fils T3 et les PR | chef de cave |
| Dette technique | carnet | chef de cave |
| Désaccords entre agents | carnet | chef de cave |
| Enseignements des missions | carnet | chef de cave |
| Skills des agents, par rôle et par fournisseur | `T3/SKILLS.md` | chef de cave |
| Caves et contacts | `caves/` | `/fiche-cave` |

## Trois couches

1. **Git, la référence.** Les fichiers ci-dessus. C'est la seule couche qui fait foi.
2. **Stockage des workflows T3** (`t3 workflow store list`) : les 12 dernières transmissions du workflow `encave`, sur ce PC. Sert à répondre vite à « Où en sommes-nous ? ». Se reconstruit depuis Git.
3. **Mémoire automatique de l'outil du chef de cave** (aujourd'hui Claude Code) : ses consignes de travail seulement. Aucun état du projet n'y vit.

## Le carnet sans salir la copie de travail

Le carnet change plusieurs fois par jour. Pour que `git status` reste propre dans la copie de travail (le codeur et le vérificateur refusent une copie sale) :

- Le carnet vivant est sur la branche **`carnet`**, ouverte dans une copie à part : `git worktree add ../EnCave-carnet carnet`.
- Le chef de cave y écrit, puis `git commit` et `git push origin carnet` tout de suite. La copie de travail principale ne bouge pas.
- Le carnet de `main` est un instantané : la branche `carnet` y revient par une petite PR « Carnet », quand Sam valide un merge.
- Avant d'écrire : `git -C ../EnCave-carnet merge origin/main` pour rester à jour.

## Règles d'écriture

- Celles de `.claude/rules/notes.md` : relire avant de modifier, ajouter au lieu de régénérer, sourcer, écrire `inconnu` plutôt qu'inventer.
- Une entrée du carnet porte sa date, sa source (commit, fichier, identifiant T3, PR) et sa suite.
- Une note n'est jamais un accord de Sam. Un accord de Sam se cite avec sa date.
- Pas de secret ni de donnée de visiteur.
