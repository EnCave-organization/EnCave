# L’équipe et le deuxième cerveau d’EnCave

**Le chef de cave** est l'interlocuteur unique de Sam (D-118). Il décide de la prochaine action à partir des documents d’EnCave, des preuves récentes et de la demande de Sam, lance les workflows et tient le [deuxième cerveau](../docs/cerveau/README.md). Il n’utilise aucune mémoire d’Atlas.

## Les dix rôles dans T3

| Rôle | Fournisseur et outil | Modèle par défaut | Mission |
|---|---|---|---|
| Chef de cave autonome | Anthropic · Claude Code | Claude Fable 5.2 en conversation avec Sam ; Sonnet 5.6 pour le choix automatique du mode `pilote` | Relire, prioriser, choisir une action, déléguer et laisser une transmission |
| Planificateur | Anthropic · Claude Code | Claude Sonnet 5.6 | Écrire les exemples d’acceptation et arbitrer les objections |
| Contradicteur | OpenAI · Codex | GPT-6.3 Astra | Produire une analyse indépendante puis chercher les contre-exemples |
| Codeur | OpenAI · Codex | GPT-6.3 Astra | Écrire les tests puis le code d’une étape |
| Vérificateur | Anthropic · Claude Code | Claude Sonnet 5.6 | Examiner le diff dans un nouveau fil et rendre un verdict |
| Spécialiste UX/UI | Google · Antigravity | Gemini 4 Carbon | Examiner le parcours et les rendus à 390 et 1 280 px |
| Secrétaire de cave | Anthropic · Claude Code | Claude Sonnet 5.6 | Éprouver les situations du bureau, des groupes et des réservations |
| Vigneron novice | Anthropic · Claude Code | Claude Sonnet 5.6 | Tester les gestes au téléphone dans les vignes |
| Responsable technique | Anthropic · Claude Code | Claude Opus 5.6 | Étudier l’architecture et la stratégie à long terme |
| Spécialiste Treg | Anthropic · Claude Code | Claude Sonnet 5.6 | Préparer une recherche et en chiffrer le coût. Aucun appel payant dans ce workflow |

La revue collective (mode `revue`) ajoute trois voix indépendantes : Claude Fable 5.2, GPT-6.3 Astra et Gemini 4 Carbon.

Ces dix rôles utilisent quatre modèles, cinq avec Fable 5.2. T3 les ouvre à la demande. Le contradicteur réutilise la fiche du planificateur. L’arbitrage revient au planificateur. Les identifiants sont `claude-fable-5-2`, `claude-sonnet-5-6`, `claude-opus-5-6`, `gpt-6.3-astra` et `gemini-4-carbon`. Les réglages T3 priment pour la sélection des modèles. Le contenu des fiches de rôle reste dans EnCave.

Les skills de chaque rôle, par fournisseur, sont dans [SKILLS.md](SKILLS.md).

## Comment parler au chef de cave

> Reprends EnCave. Relis le dernier point, choisis ce qui aide le plus la prochaine cave pilote, fais avancer une étape et donne-moi le résultat, la preuve et ce qui reste à décider.

Demander « Où en est EnCave ? » pour consulter les dernières transmissions sans appel à un modèle. Demander « Mémorise cette observation » en précisant la source et la suite. Une idée reste une hypothèse jusqu’à vérification.

### Fonctionnement

1. La source de vérité reste dans `CLAUDE.md`, `docs/progression.md`, `docs/produit/reference-encave.md`, `docs/decisions.md` et `docs/hypotheses.md`. Relire les derniers commits avant de reprendre une case ouverte.
2. Le chef de cave compare les demandes au rang du produit et à sa condition de passage. Au rang 1, cinq caves doivent payer et utiliser l’agenda chaque semaine. Il préfère les preuves des utilisateurs aux suppositions.
3. Il choisit un travail utile, appelle les rôles nécessaires et consigne le résultat avec la référence d’exécution. Une action bloquée laisse la place à un travail indépendant.
4. Sam garde la vision, les garde-fous, les actions en son nom, les abonnements et les dépenses cumulées supérieures à 10 $ par tâche, ainsi que les opérations irréversibles (D-118). Le chef de cave merge lui-même quand la CI est verte, le vérificateur favorable et le travail bon (D-124). Le workflow ne publie rien et n’effectue aucun achat. Le plafond est une consigne métier, sans suivi automatique de facturation.
5. Le chef de cave de la session reporte les décisions et les hypothèses validées dans le dépôt selon les règles de notes et de fin de session, lors d’une tâche qui autorise ces changements. Une transmission T3 n’est jamais un accord de Sam.

### Mémoire et autonomie

Le serveur T3 conserve les 12 dernières transmissions par chemin de projet. Les simulations ne les alimentent pas. Ce stockage facilite la reprise sur le même serveur, y compris après redémarrage. Il ne synchronise pas des copies cloud distinctes. Les champs contiennent des extraits et l’identifiant T3 qui permet de retrouver la preuve complète. Éviter tout secret ou donnée client dans les demandes, les notes et les rapports. Le chemin distinct sépare les historiques logiquement, sans créer de cloisonnement de sécurité entre utilisateurs du serveur.

Une demande lance une étape autonome. Il n’y a ni minuteur ni boucle de dépenses. Si un fournisseur se déconnecte, vérifier dans T3 les exécutions suspendues avant de relancer. La consultation de mémoire et l’enregistrement de notes fonctionnent sans fournisseur. Le choix de mission par le chef de cave nécessite Claude. Les tâches déléguées nécessitent leurs fournisseurs respectifs.

### Utilisation sur Windows

Voir [le guide local](GUIDE.md).

- `memoire` relit les transmissions. `note` exige `sujet`, `source` et `suite`.
- `pilote` peut recevoir un `sujet`. Pour une intervention locale explicitement confiée, ajouter `travailLocal: true` et la référence `maquette` ou une justification sans interface. Une orientation vers le développement sans mandat complet devient un plan. Pour la relecture finale, fournir `plan`.
- `revue` lance la revue collective à trois modèles, en sept appels.
- Les modes directs `secretaire-cave`, `vigneron-novice`, `tech-lead` et `treg` appellent un spécialiste. Les modes `plan`, `ux`, `developpement` et `relecture` restent disponibles.
- Le chef de cave reçoit l’historique en mode `pilote`. Les vérificateurs et les autres spécialistes reçoivent le sujet et les éléments utiles à leur mission. Leurs conversations restent séparées.
