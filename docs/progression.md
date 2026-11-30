---
type: progression
niveau_actuel: 2
maj: 2026-11-30
---

# Progression

> Lu en début de chaque session. Mis à jour par `/fin-de-session`.

## Où on en est
**Niveau 1 — Le socle : terminé le 30.11.2026** (test de fin réussi).
**Niveau 2 — Le studio de dev**, à démarrer.

## Prochaines actions
**Sam (étapes précises dans la conversation de cadrage)**
- [x] Créer le Claude Project « EnCave » dans Claude Code, y ajouter le repo `Samoulou/EnCave`, coller les instructions de `docs/instructions-projet.md`. (fait : les threads tournent)
- [ ] Linear : le connecteur est branché, mais les outils de tickets (lister, créer) n'étaient pas disponibles dans le thread du 30.11. À revérifier au prochain thread ; rien à faire pour Sam tant que ce n'est pas confirmé.

**Agents (dans le Project)**
- [x] Premier thread : tester `/fiche-cave` sur la Cave Gilliard (Sion), ouvrir la PR, merger. → [[maison-gilliard-sion]]
- [x] Tester `/decision` (D-017) et `/fin-de-session` dans un thread.
- [x] **Test de fin de niveau :** agent à contexte vierge → « Où on en est ? » → réponse juste sans rien réexpliquer (30.11.2026).
- [ ] **Niveau 2 :** cadrer le studio de dev (planner, builder, évaluateur, hooks TDD) sur un premier vrai cas utile à Sam ou à une cave.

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
