# EnCave sur Windows

Les fichiers se trouvent dans C:\Dev\EnCave\T3. Voir [les dix rôles](EQUIPE.md) et [le deuxième cerveau](../docs/cerveau/README.md).

## Activer dans T3 Code

1. Ouvrir le projet C:\Dev\EnCave dans le client T3 Code sur le PC. Choisir le serveur Windows local. Ajouter le dossier racine du projet, sans le sous-dossier T3.
2. Dans **Settings → Labs**, activer **Workflows**. La configuration est prévue pour T3 Code 0.1.17.
3. Double-cliquer sur **Activer-T3.cmd** dans ce dossier. Cela copie le modèle encave.ts.txt sous le nom encave.ts dans le dossier des workflows T3 du compte Windows. Par défaut, il s’agit de %USERPROFILE%\.t3\workflows. Si un fichier différent s'y trouve, il est d'abord sauvegardé dans %USERPROFILE%\.t3\workflows-sauvegardes, puis remplacé. Le script refuse un modèle dont l'empreinte ne correspond pas. Le fichier du projet finit par .txt pour rester hors de la compilation TypeScript de Next.js.
4. Dans **Settings → Providers**, connecter Claude Code, Codex et Antigravity si nécessaires. Vérifier les modèles affichés pour chaque compte. Aucun identifiant ni abonnement n'est inclus.
5. Depuis **Open workflows**, chercher encave. Pour un essai sans modèle, utiliser le mode simulation avec le sujet « Vérification Windows ». Pour la première mission réelle, donner à l’agent T3 la consigne ci-dessous.

> Reprends EnCave. Où en sommes-nous, et quelle est la prochaine priorité ?

La mémoire active de T3 est propre au serveur. La mémoire de référence est dans le dépôt : `docs/cerveau/`. Ce dossier ne contient ni copie du serveur cloud, ni base de données, ni installation des fournisseurs. Les tests navigateur nécessitent l’application locale en mode démonstration.

## Lancer depuis une conversation (v4, D-117)

Sam parle au chef de cave en langage naturel. Le chef de cave lance le workflow par la CLI, depuis son terminal PowerShell ou Git Bash (`t3.cmd`) :

```
t3 workflow start encave --key <nom-unique> --input '{"mode":"plan","sujet":"…"}' --json
t3 workflow show <identifiant> --json
t3 workflow list
t3 workflow cancel <identifiant>
```

- `"skills": ["…"]` transmet aux agents les skills conditionnels choisis dans [SKILLS.md](SKILLS.md) ; les obligatoires de chaque rôle sont lus d'office, et chaque rapport se termine par une section « Skills ».
- `--key` nomme l'exécution : relancer avec la même clé ne crée pas de doublon.
- Aucun outil MCP ne lance un workflow ; la CLI est le seul chemin.
- Le chef de cave donne à Sam l'identifiant de chaque exécution et son résultat réel, puis note le résumé dans le carnet.
- Une seule exécution `encave` à la fois. Une exécution annulée se relance, elle ne se reprend pas.

| Sam dit | Le chef de cave lance |
|---|---|
| Analyse cette fonctionnalité | `plan` (avec `"ux": true` si un écran est en jeu) |
| Implémente cette fonctionnalité | maquette validée, branche, puis `developpement` avec `travailLocal` et `maquette` ; ensuite PR et relecture |
| Fais une revue UX | `ux` |
| Challenge cette décision | `revue` |
| Fais un audit complet | `revue`, puis `secretaire-cave`, `vigneron-novice`, `tech-lead` |
| Où en sommes-nous ? | `memoire`, `docs/progression.md`, le carnet, `t3 workflow list` |
| Quelle est la prochaine priorité ? | il tranche depuis ces fichiers, ou `pilote` |

Une petite correction ou une question ne passe pas par un workflow.

## Missions

- **reprendre.json** lance le chef de cave autonome.
- **premier-essai.json** confronte les analyses de Claude et Codex.
- **revue-ux.json** demande à Gemini 4 Carbon de vérifier la réservation.
- **revue.json** lance une revue collective à trois modèles.
- **captures** contient quatre exemples issus de la démo cloud à 390 et 1 280 px.

Le mode `ux` lance Carbon seul. Pour un travail collectif, utiliser `"ux": true` avec `plan`, `developpement` ou `relecture`. Une valeur non vide de `maquette` active aussi la revue par défaut. Si ce champ justifie une tâche sans interface, préciser `"ux": false`. Le chef de cave doit préciser les écrans et le geste à vérifier dans le sujet.

- **En amont**, Carbon lit la fiche `ux-ui` et le guide de design prévu par EnCave. Il examine la maquette ou l'écran existant dans un fil séparé. Codex examine ses objections et Claude arbitre le plan.
- **Après chaque intervention du codeur**, Carbon ouvre un nouveau fil, examine le rendu et fournit des observations au vérificateur. Claude contrôle ces observations indépendamment. Si la vérification échoue, le codeur reçoit les points à corriger. Le chef de cave conserve les décisions de publication.
- **Avant la fusion**, activer la revue UX sur la relecture de la PR si elle touche l'interface. Carbon fournit une expertise, le verdict de fusion appartient au vérificateur.

L'audit demande des captures des deux largeurs, une priorité mobile pour les visiteurs et vignerons, une priorité ordinateur pour le bureau, des cibles de 44 px et un contraste du texte de 4,5:1. Le workflow contrôle la déclaration des deux chemins distincts. L'agent doit réellement ouvrir les images et justifier ses conclusions. Un rapport incomplet suspend la validation UX.

## Revue collective (mode `revue`)

Sept appels, en lecture seule, pour challenger une décision ou auditer un sujet.

1. **Trois analyses indépendantes**, en parallèle : Claude Fable 5.2, GPT-6.3 Astra, Gemini 4 Carbon. Aucun ne voit les autres.
2. **Trois contradictions croisées** : chacun reçoit les deux autres analyses, anonymes (A, B, C, tirées au sort par exécution), et doit citer une règle ou un fichier et un test par objection.
3. **Une synthèse** par Fable 5.2 : accords, désaccords tranchés avec preuve, désaccords ouverts, recommandation, ce qui revient à Sam.

Un désaccord sans preuve reste ouvert et va dans le carnet. Si une voix manque, la revue s'arrête : pas de repli sur deux voix ni sur un autre modèle. Après chaque revue, le chef de cave vérifie que le modèle exécuté est bien le modèle demandé : dans les fils T3 pour Claude et Gemini, dans le journal de session de Codex pour Astra (D-123).

## Modèle demandé, modèle vérifié (D-123)

Après chaque exécution, le chef de cave note pour chaque agent le modèle demandé et le modèle vérifié, avec la source. Sans source : « non vérifié ».

| Fournisseur | Où lire le modèle exécuté |
|---|---|
| Claude Code | T3 : champ `executedModel` du fil (outil `t3_thread_read`) |
| Antigravity | T3 : champ `executedModel` du fil (par exemple `gemini-4-carbon-high`) |
| Codex | T3 ne le rapporte pas. Journal de Codex : `%USERPROFILE%\.codex\sessions\<année>\<mois>\<jour>\rollout-<heure>-<id>.jsonl`, champs `model` et `model_provider` ; on retrouve la session par l'heure de début de l'étape (`t3 workflow show <id> --json`) |

Le journal de Codex est écrit par le client sur ce PC : c'est une preuve locale, pas une attestation du fournisseur. Il donne aussi le bac à sable réel (`workspace-write` en mode `auto`).

## Ce qui reste à la charge du chef de cave

Un sujet, une branche, une PR. Le chef de cave garde la coordination, les décisions, les maquettes validées par Sam, la mémoire du projet et les agents spécialisés. Les consignes existantes de `CLAUDE.md`, `.claude/agents/` et `.claude/rules/` restent la référence. Les rôles UX, secrétaire, vigneron, tech lead et Treg ne sont pas lancés systématiquement.

| Moment | Agent dans T3 | Ce qu'il doit rendre |
|---|---|---|
| Plan, en parallèle | Claude et Codex lisent chacun la fiche du planificateur | Claude propose une étape. Codex cherche des contre-exemples sans voir cette proposition. |
| Contradiction | Codex reçoit les deux premiers avis | Une règle du produit et un test pour chaque objection. |
| Arbitrage | Claude reçoit les avis et les objections | Réfutation ou acceptation étayée de chaque objection. Tout point déterminant non résolu bloque la suite. |
| Revue UX si activée | Gemini 4 Carbon via Antigravity | Diagnostic indépendant sur la maquette et les écrans réalisés. |
| Développement | Codex applique la fiche du codeur | Une seule étape. Tests rouges, correction minimale, tests verts, simplification. |
| Contrôle | Claude applique la fiche du vérificateur dans un fil neuf | Le plan et le diff, sans le récit du codeur. Un tableau exemple, test et résultat. |
| PR | Chef de cave et vérificateur | Relecture du diff final, commentaire sur la PR, CI verte et verdict « OK pour merge » avant fusion. |

Une relecture bloquante déclenche une correction et une nouvelle relecture indépendante. Si le problème persiste, le workflow rend la main au chef de cave. Il ne crée ni commit, ni PR, ni commentaire, ni fusion. Les règles du dépôt continuent à s'appliquer après cette remise de travail, y compris `/fin-de-session`. Le second avis GitHub existant conserve son rôle.

**Permissions (v4)** · Tous les agents du workflow tournent en mode `auto`, jamais en `full-access` : Claude Code applique son mode automatique, Codex un bac à sable qui n'écrit que dans le dépôt. Les commandes locales courantes ne demandent plus d'approbation. Les restrictions de rôle et de lecture seule restent des consignes données aux agents, pas une isolation du système de fichiers : le chef de cave contrôle `git status` après chaque exécution. Commit, push et PR reviennent au chef de cave ; merge, déploiement, dépense et opération irréversible à Sam (D-118).

**Accents** · Hors du harnais de Claude, PowerShell 5.1 écrit en page de codes 850. Les consignes du workflow demandent `chcp 65001` en première commande, ou une lecture par `git show` et `rg`. Aucun réglage global de Windows n'est touché. Le plafond de dépense du projet reste à suivre par le chef de cave. Aucun contrôle de facturation automatique.
