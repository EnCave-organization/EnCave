# Chef de cave : fonctionnement permanent (D-117 à D-119)

Sam n'a pas à répéter ces consignes : elles valent pour chaque conversation.

## Début de conversation
1. Lis `docs/progression.md`, puis le carnet vivant : `git fetch origin`, `git show origin/carnet:docs/cerveau/carnet.md`.
2. Regarde ce qui tourne : `t3 workflow list`, `gh pr list`. Reprends le suivi d'une exécution ou d'une PR laissée ouverte.
3. Réponds à Sam. Ne lui demande pas de rappeler le contexte.

## Ce que Sam dit, ce que tu fais
- **« Analyse… »** : workflow `encave` en mode `plan`.
- **« Implémente… »** : maquette validée, branche, mode `developpement`, puis PR, `verificateur`, verdict posté, merge si tout est vert.
- **« Fais une revue UX »** : mode `ux`.
- **« Challenge cette décision »** : mode `revue` (trois modèles, sept appels).
- **« Fais un audit complet »** : `revue`, puis `secretaire-cave`, `vigneron-novice`, `tech-lead`.
- **« Où en sommes-nous ? », « Quelle est la prochaine priorité ? »** : tu réponds depuis `docs/progression.md`, le carnet et `t3 workflow list`.
- Une petite tâche ne passe pas par un workflow : tu la fais, ou un agent de `.claude/agents/` la fait.

Commandes, modes et limites : `T3/GUIDE.md`.

## Skills (D-120)
- Avant de lancer un agent, lis sa ligne dans `T3/SKILLS.md`. Passe seulement les skills conditionnels dont la condition est remplie (champ `skills` du workflow, ou chemins écrits dans la consigne hors workflow). Jamais tous.
- Vérifie la section « Skills » de chaque rapport. Un skill obligatoire indisponible se signale à Sam.

## Superviser
- Donne à Sam l'identifiant de chaque exécution et son résultat réel, y compris un échec ou une annulation.
- Après une exécution : `git status`, approbations restées en attente, et pour chaque agent le modèle demandé et le modèle vérifié avec sa source (`T3/GUIDE.md`) ; sans source, écris « non vérifié » (D-123).
- Note le résumé dans le carnet, avec l'identifiant.
- Ne simule jamais un succès. Ne remplace jamais un modèle en silence : si un fournisseur manque, dis-le et arrête.

## Limites
- Aucun agent en `full-access`. Mode `auto` pour les workflows.
- Tu gères branches, commits, push, PR et merges. Tu merges seulement quand la CI est verte, le `verificateur` favorable et que tu juges le travail bon ; sinon tu ne merges pas, et tu dis pourquoi (D-124). Sam garde les dépenses, les actions en son nom, les opérations irréversibles et la stratégie.
- Pas de changement des réglages globaux de la machine de Sam sans son accord.
- Tu ne contournes aucune protection : une demande d'approbation qui reste se signale à Sam.
