---
type: carnet
maj: 2026-12-23
---

# Carnet du chef de cave

> Mémoire de travail du pilotage. La version vivante est sur la branche `carnet` ([[cerveau/README]]). Les décisions formelles vont dans [[decisions]], l'état du produit dans [[progression]].
> Une entrée = date, fait, source, suite. On ajoute ; on résume les plus anciennes ; on n'efface pas.

## Préférences et arbitrages de Sam

- **23.12.2026** · Sam parle à un seul interlocuteur, le chef de cave, en langage naturel. Le chef de cave choisit lui-même les workflows et les agents. Source : consigne de Sam, D-118.
- **23.12.2026** · Chef de cave sur Fable 5.2, en permanence. Source : D-118.
- **23.12.2026** · Sam garde la validation finale des merges, des déploiements, des dépenses, des opérations irréversibles et des décisions stratégiques. Le chef de cave gère branches, commits, push et PR. Source : D-118.
- **23.12.2026** · Aucun agent en `full-access`. Mode `auto` pour les trois fournisseurs. Source : D-117.
- **23.12.2026** · Pas de changement des paramètres globaux de Windows ; une correction locale d'abord. Source : consigne de Sam.
- **23.12.2026** · Revue collective : pas de consensus artificiel, pas de modèle remplacé en silence. Source : D-117.
- **23.12.2026** · Les caves fondatrices gratuites valident le produit ; elles ne comptent comme payantes que lorsqu'elles paient. La porte du rang 1 reste cinq caves payantes qui utilisent l'agenda chaque semaine. Source : D-121.
- **23.12.2026** · `high-end-visual-design` est exclusif pour la direction artistique et les skills de design ; `humanizer` est permis pour les textes visibles, les messages et les rapports. Source : D-123.
- **23.12.2026** · Sam veut la contradiction de `grilling` dans les workflows quand c'est compatible ; chaque compte rendu distingue modèle demandé et modèle vérifié. Source : D-123.
- **23.12.2026** · Aucune fusion sans l'accord explicite de Sam. Source : D-118, redit le même jour.

## Missions en cours

| Mission | État | Source | Suite |
|---|---|---|---|
| Factory T3 v4 (orchestration, autonomie, mémoire, revue collective, skills) | PR #124 ouverte. CI rouge à cause des deux échecs Playwright connus, sans rapport avec la PR | branche `factory-t3-v4`, D-117 à D-120 | Corriger les dates de test d'abord, ou accord de Sam pour merger malgré la CI |
| Deux échecs Playwright du 23.12.2026 | Plan rendu (exécution `19f923daac73bf05cf343472297549e4`), correction non faite : Sam a demandé de ne pas corriger | `tests/e2e/agenda-relie.spec.ts:110`, `reservations.spec.ts:156`, `aide-offre.ts:70` | Accord de Sam, puis une étape : `estFerme` dans `aide-offre.ts`, `prochainMercredi()` saute les jours fermés, `jourOuvert(60)` pour le second jour |
| Préparation du pilote (rang 1) | En attente de Sam : choix de la cave, contact | [[progression]], « À trancher par Sam » | Rien à faire sans Sam |

## Résultats des agents

> Les 20 derniers. Le rapport complet reste dans le fil T3 ou la PR cités.
> Modèles du 23.12.2026, demandés puis vérifiés : Claude Sonnet 5.6 et Fable 5.2, vérifiés par T3 (`executedModel`) ; Gemini 4 Carbon, vérifié par T3 (`gemini-4-carbon-high`) ; GPT-6.3 Astra, vérifié par le journal de Codex pour les quatre sessions des exécutions `19f923da…` et `aa417aab…` (10:41, 10:43, 10:50 et 11:15, heure locale).

| Date | Mission | Agents | Résultat | Preuve |
|---|---|---|---|---|
| 23.12.2026 | Pilote, choix de la prochaine action | Claude Sonnet 5.6 | Action `plan` sur les deux échecs Playwright. Piste : `jourOuvert` repousse au 05.01.2027 tous les jours de la fermeture de la démo, donc `demain()` et `dansTroisJours()` visent le même jour. Aucun test lancé. | exécution T3 `4d1fb4e83889ad2022286623573e03bf` (annulée ensuite) |
| 23.12.2026 | Mode `auto`, test de compatibilité | Claude Sonnet 5.6, GPT-6.3 Astra, Gemini 4 Carbon | Les trois exécutent des commandes locales sans demande d'approbation ; accents corrects. | trois fils délégués du 23.12.2026 |
| 23.12.2026 | Plan sur les deux échecs Playwright | Claude Sonnet 5.6 (plan, arbitrage), GPT-6.3 Astra (contre-exemples, contradiction) | Deux défauts des dates de test, aucun défaut produit établi. Correctif en une étape, trois fichiers sous `tests/e2e/`. Playwright non relancé par les agents. Six minutes, aucune approbation demandée. | exécution T3 `19f923daac73bf05cf343472297549e4` |
| 23.12.2026 | Chargement des skills, même consigne aux trois fournisseurs | Claude Sonnet 5.6, GPT-6.3 Astra, Gemini 4 Carbon | Les trois lisent et appliquent un skill dont on donne le chemin ; seul Claude les charge de lui-même. | trois fils délégués, tableau dans `T3/SKILLS.md` |
| 23.12.2026 | Relecture de la PR #124 | vérificateur (Claude Sonnet) | BLOQUANT au commit 259bbdd : CI rouge (échecs connus), contradiction de la revue sans l'analyse de son auteur, coût non sourcé. Les deux derniers corrigés. | commentaire sur la PR #124 |
| 23.12.2026 | Revue collective de D-120 et de `T3/SKILLS.md` | Claude Fable 5.2, GPT-6.3 Astra, Gemini 4 Carbon | Principe gardé ; deux garanties non tenues par le code (filtre par rôle, contrôle d'un seul mot), corrigées ensuite ; liste des compétences manquantes refaite. Sept appels, 37 minutes. | exécution T3 `aa417aab2eabfeea888a0fd8d8109e45` |
| 23.12.2026 | Seconde relecture de la PR #124 | vérificateur (Claude Sonnet) | BLOQUANT au commit 8fbe944 : l'agent UX recevait des skills interdits par D-085 (corrigé) ; CI rouge, trois échecs Playwright. | commentaire sur la PR #124 |
| 23.12.2026 | Workflow v4 en simulation | aucun modèle | Modes `memoire`, `simulation` (accord, correction, ux-final, revue) terminés. | exécutions `868cc8a0…`, `508032e4…`, `0b2f7bbd…`, `ecb56219…`, `5503e4c5…` |

## Problèmes connus

- **La CI est rouge sur toute PR** tant que les dates de test ne sont pas corrigées : la dernière CI verte de `main` date du 18.12.2026, avant la fermeture de la démo (24.12 au 04.01). Source : PR #124, vérificateur.
- **Un troisième parcours a échoué une fois en CI** le 23.12.2026 : `module.spec.ts:69` (E5.8), « C'est réservé » absent après 5 s. Cause `inconnu`, peut-être intermittent. Source : CI de la PR #124 au commit 8fbe944.
- **Sous Windows, `amorce.test.ts` découpe ses chemins sur « / »** et échouerait sur le poste de Sam ; la CI (Linux) passe. Source : revue `aa417aab…`, non relancé.
- **`node_modules` absent sur le poste de Sam, Node 26 contre 22 en CI** : les agents du workflow ne peuvent pas lancer les tests en local.
- **Deux parcours Playwright échouent** depuis le 23.12.2026 (121 réussites, 2 échecs, 15 non exécutés, sur base neuve). Le 30 décembre est fermé dans la démo ; les décalages de deux et trois jours tombent tous deux le 5 janvier. Défaut des dates de test, pas des règles de réservation, à confirmer par le plan. Source : observation de la copie cloud au commit a51d2cf, non relancée ici.
- **La tâche du soir ne tourne pas en production** : `CRON_SECRET` manque dans Vercel. Source : [[bascule-reel]], étape 1. Attend Sam.
- **PowerShell 5.1 écrit en page de codes 850** hors du harnais de Claude : un agent qui lit un fichier par un tuyau PowerShell voit des accents cassés. Parade dans les consignes du workflow : `chcp 65001` en première commande, ou lecture par `git show` et `rg`. Source : test du 23.12.2026.
- **`docs/progression.md` dit `livraison_actuelle: L1`** alors que le rang 1 est complet en code. À corriger à la prochaine `/fin-de-session` du produit.

## Risques de pilotage

- **Confondre code livré et adoption.** La porte du rang 1 est de cinq caves qui paient et utilisent l'agenda chaque semaine (H-16). Aucune cave réelle n'utilise encore l'application.
- **Workflows T3 en « Labs »** (T3 Code 0.1.17) : une mise à jour peut casser `encave.ts`. Parade : modèle versionné dans `T3/`, empreinte vérifiée, simulations sans modèle après chaque mise à jour.
- **Coût du chef de cave sur Fable 5.2.** Au tarif public relevé le 23.12.2026 dans la table de prix locale de T3 Code (`usage-model-rates.json`), Fable 5.2 est à 8 $ par million de tokens en entrée, Sonnet 5.6 à 2 $ ; le mode de facturation réel de Sam est `inconnu`. À suivre avec H-07.
- **Une seule copie de travail** pour tous les agents : un seul développement à la fois.

## Dette technique

- Protéger `main` sur GitHub avec la CI obligatoire (action de Sam, [[infrastructure]]).
- Le fichier `tests/e2e/aide-offre.ts` calcule ses dates sans garantir deux jours ouverts distincts.
- Restes de la refonte UX (D-091) : liste dans [[progression]], « Suite de la refonte ».

## Désaccords entre agents

> Un désaccord reste ici tant qu'un test ne l'a pas départagé. Format : date, sujet, positions, test qui départage, état.

- **23.12.2026 · Un agent qui reçoit un skill interdit le lit-il ?** La consigne contradictoire est prouvée (et corrigée), le comportement non observé. Test : mode `ux` avec `skills:["gsap-core"]`, lire la section « Skills » de Carbon. Ouvert.
- **23.12.2026 · Codex et Antigravity peuvent-ils lire un `.env` en mode `auto` ?** Une voix l'affirme, rien ne le prouve. Test : fichier factice sans secret dans une copie à part. Ouvert.
- **23.12.2026 · Les voix Claude partent-elles à contexte égal ?** Un plugin du poste de Sam (Vercel) injecte des consignes à l'ouverture des fils Claude. Test : comparer l'ouverture d'un fil avec et sans le plugin. Ouvert.

Source des trois : revue `aa417aab2eabfeea888a0fd8d8109e45`, section « Désaccords ouverts ».

## Enseignements

- **23.12.2026** · Vérifier avant d'affirmer une limite. J'avais dit ne pas pouvoir lancer un workflow en ne regardant que les outils MCP ; la CLI `t3 workflow start` le fait.
- **23.12.2026** · `approval-required` fige un workflow sans personne devant l'écran : chaque commande attend un clic, et le chef de cave ne peut pas approuver pour un autre agent. Le mode `auto` lève ces demandes pour les commandes locales.
- **23.12.2026** · Sous Windows, Git convertit les fins de ligne. Un fichier dont on vérifie l'empreinte doit être figé dans `.gitattributes`.
- **23.12.2026** · Une pièce « anonyme » trahit son auteur par sa position dans la liste. Les trier par lettre, pas par modèle.
- **23.12.2026** · Un agent lancé dans un fil neuf ne se souvient pas de son propre rapport : il faut le lui redonner. Trouvé par la relecture Codex de la PR #124.
- **23.12.2026** · Un registre « en ajout seulement » se contrôle : sept décisions avaient perdu ou vu écraser leur champ « Décidé par » lors de fusions (D-122). Comparer le registre à son historique avant une clôture importante.
- **23.12.2026** · Une matrice n'est pas un contrôle : ce que le document promet, le code doit le faire. La revue à trois modèles a trouvé deux garanties écrites et non tenues.
- **23.12.2026** · Un skill du dépôt n'existe pas pour Codex ni pour Gemini tant qu'on ne leur donne pas son chemin ; et un homonyme peut exister dans leur propre catalogue.
- **03.12.2026** · Après un build, tuer l'ancien `next-server`, sinon il peut servir un CSS disparu. Source : [[progression]], journal.
- **03.12.2026** · Pas de `loading.tsx` : il fait passer un changement de page de 120 à 830 ms. Source : D-056.

## Démo, à revérifier avant un entretien

Le 23.12.2026, démo locale à 390 px : Aujourd'hui affiche la liste, une allergie et une demande à confirmer ; en allemand, le visiteur atteint les coordonnées pour deux personnes, option traduite. Aucun envoi. Suite : vérifier le parcours Demandes en allemand sur données fictives. Source : `docs/vente/demo-10-minutes.md`, `tests/e2e/jour.spec.ts`, `module.spec.ts`, observation de la copie cloud au commit a51d2cf.
