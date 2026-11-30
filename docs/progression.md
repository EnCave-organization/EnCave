---
type: progression
niveau_actuel: 3
maj: 2026-11-30
---

# Progression

> Lu en début de chaque session. Mis à jour par `/fin-de-session`.

## Où on en est
**Niveau 1 — Le socle : terminé le 30.11.2026** (test de fin réussi).
**Niveau 2 — Le studio de dev : terminé le 30.11.2026** (test de fin réussi : la spec 001 est allée de la demande à `main` sans que Sam code, puis la spec 002 a refait le chemin). Mode d'emploi : `docs/studio.md`, skill `/studio`.
**Niveau 3 — L'intelligence terroir**, à démarrer.

## Prochaines actions
**Sam (étapes précises dans la conversation de cadrage)**
- [x] Créer le Claude Project « EnCave » dans Claude Code, y ajouter le repo `Samoulou/EnCave`, coller les instructions de `docs/instructions-projet.md`. (fait : les threads tournent)
- [ ] Linear : le connecteur est branché, mais les outils de tickets (lister, créer) manquaient encore dans le thread du niveau 2 (30.11, 2e constat). Rien à faire pour Sam tant qu'un thread n'a pas confirmé la cause.

**Agents (dans le Project)**
- [x] Premier thread : tester `/fiche-cave` sur la Cave Gilliard (Sion), ouvrir la PR, merger. → [[maison-gilliard-sion]]
- [x] Tester `/decision` (D-017) et `/fin-de-session` dans un thread.
- [x] **Test de fin de niveau :** agent à contexte vierge → « Où on en est ? » → réponse juste sans rien réexpliquer (30.11.2026).
- [x] **Niveau 2 :** studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord ») livré, avec deux vrais cas : index des caves généré (spec 001, PR #4) et journal des dépenses contrôlé en CI (spec 002).
- [ ] **Niveau 3 :** cadrer « l'intelligence terroir » : liste des caves du Valais (sources : Caves Ouvertes, Swiss Wine Valais, vinici.ch), segmentation, puis `/fiche-cave` en série avec l'agent `treg` (≈ 0,003 $ par cave) ; `caves/caves.csv` est la base de la carte.
- [ ] Plus tard (D-018) : sortir le studio dans un plugin Claude Code, réutilisable sur le repo produit.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- (rien pour l'instant)

## La roadmap (sans dates)
| Niveau | Ce que tu construis | Ce que tu apprends | Terminé quand… |
|---|---|---|---|
| 1. Le socle ✓ | Repo, CLAUDE.md, registres, 3 skills | Gérer le contexte et la mémoire | Tu reprends n'importe quelle session sans rien réexpliquer |
| **2. Le studio de dev** ← ici | Planner, builder, évaluateur, hooks TDD | Encadrer des agents de code, hooks, sous-agents, évaluation | Une fonctionnalité va de la spec à la prod sans que tu codes |
| 3. L'intelligence terroir | La base des caves du Valais, segmentée | Multi-agents, connecteurs MCP, coûts | Tu as la carte des caves et de leurs besoins |
| 4. Le premier agent pour une cave | « Bureau du vigneron » v0, 1 tâche, 1 cave | Agent SDK, validation humaine, mesure de qualité | Une vraie cave l'utilise chaque semaine |
| 5. La croissance | Contenu, ateliers, prospection | Agents business, voix de marque | Premiers revenus |
| 6. L'autonomie | Routines, monitoring, 10 caves et plus | Exploiter des agents en production | 10 à 20k CHF par mois |

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 30.11.2026 — Niveau 2, le studio de dev (thread « Lancer le niveau 2 : studio de dev », nuit en autonomie)
- Studio livré : agents `planificateur`, `codeur`, `verificateur` (`.claude/agents/`), hooks « tests d'abord » testés (`.claude/hooks/`), skill `/studio`, mode d'emploi `docs/studio.md` (D-020).
- Appris : dans les threads cloud, les hooks de `.claude/settings.json` ne se chargent pas. Le codeur est donc lancé par `scripts/studio.py` avec les hooks passés explicitement ; essai réel : le hook refuse un script sans test (D-021). Filet en CI : chaque script doit avoir son test.
- Cas 1 (spec 001) : l'index `caves/README.md` se génère depuis les fiches, export `caves/caves.csv` pour le niveau 3 (D-022). Le vérificateur a bloqué une fois (décisions manquantes), corrigé, PR #4 mergée.
- Cas 2 (spec 002) : journal `docs/depenses.md` et contrôle en CI du seuil de 10 $ par tâche ; agent `treg` qui chiffre, plafonne et note chaque appel (D-023).
- Repère : solde Treg prépayé de 0,69 $ le 30.11.2026, soit environ 200 fiches caves à 0,003 $.

### 30.11.2026 — Fin du niveau 1 (thread « Terminer le niveau 1 : Cave Gilliard »)
- Fiche [[maison-gilliard-sion]] : grande structure (64 à 75 ha, webshop, œnotourisme packagé), hors cible prioritaire, gardée comme cave étalon.
- `/fiche-cave`, `/decision` (D-017) et `/fin-de-session` testés en conditions réelles.
- Test de fin de niveau : un agent sans contexte, à qui on demande seulement « Où on en est ? », lit `progression.md` et donne une réponse juste (fait, reste à faire, rien à trancher, niveau suivant). Niveau 1 validé.
- Appris : la recherche web gratuite ne trouve pas les avis Google ; il faudra une source dédiée (Treg) pour les fiches suivantes.
- Bloque : les outils de tickets Linear n'étaient pas disponibles dans ce thread.

### 30.11.2026 — Cadrage (dans Claude, hors Claude Code)
- Projet repris de zéro, vision et garde-fous posés, roadmap par niveaux adoptée (D-001 à D-015).
- Recherche marché : crise du vin suisse, rôle des Caves Ouvertes, concurrence, demande Google, tarifs IA en Suisse romande.
- Socle du niveau 1 généré et poussé sur GitHub (`Samoulou/EnCave`). Travail 100 % cloud depuis le téléphone, dans le Claude Project « EnCave » (D-015).
