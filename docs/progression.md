---
type: progression
niveau_actuel: 4
maj: 2026-11-30
---

# Progression

> Lu en début de chaque session. Mis à jour par `/fin-de-session`.

## Où on en est
**Niveau 1 — Le socle : terminé le 30.11.2026** (test de fin réussi).
**Niveau 2 — Le studio de dev : terminé le 30.11.2026** (test de fin réussi : la spec 001 est allée de la demande à `main` sans que Sam code, puis la spec 002 a refait le chemin). Mode d'emploi : `docs/studio.md`, skill `/studio`.
**Niveau 3 — L'intelligence terroir : terminé le 30.11.2026** (carte v1). Les 343 caves de l'annuaire Swiss Wine Valais sont dans `caves/registre.csv` ; la carte segmentée et les 37 premières cibles sont dans [[carte-caves]] (`docs/carte-caves.md`) ; 4 caves prioritaires ont leur fiche. Les besoins restent des hypothèses tant qu'aucun entretien n'est fait.
**Niveau 4 — Le premier agent pour une cave : préparé le 30.11.2026, en attente de Sam.** Plan en 4 étapes dans [[niveau-4]] (`docs/niveau-4.md`) : entretiens, essai à la main de deux semaines, agent v0, usage chaque semaine. Guide d'entretien, proposition de 4 caves et brouillons de contact prêts dans `docs/entretiens/`. Prochaine étape : Sam choisit et contacte les caves.

## Prochaines actions
**Sam (étapes précises dans la conversation de cadrage)**
- [x] Créer le Claude Project « EnCave » dans Claude Code, y ajouter le repo `Samoulou/EnCave`, coller les instructions de `docs/instructions-projet.md`. (fait : les threads tournent)
- [ ] Linear : 3e constat le 30.11 (thread du niveau 3) : le connecteur donne des outils (étiquettes, modèles, vues) mais aucun outil de tickets (lister, créer, modifier). Piste : sur claude.ai, Réglages > Connecteurs > Linear, vérifier que les outils de tickets sont activés, ou déconnecter puis reconnecter Linear. Pas urgent : le suivi vit dans ce fichier.

**Agents (dans le Project)**
- [x] Premier thread : tester `/fiche-cave` sur la Cave Gilliard (Sion), ouvrir la PR, merger. → [[maison-gilliard-sion]]
- [x] Tester `/decision` (D-017) et `/fin-de-session` dans un thread.
- [x] **Test de fin de niveau :** agent à contexte vierge → « Où on en est ? » → réponse juste sans rien réexpliquer (30.11.2026).
- [x] **Niveau 2 :** studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord ») livré, avec deux vrais cas : index des caves généré (spec 001, PR #4) et journal des dépenses contrôlé en CI (spec 002).
- [x] **Niveau 3 :** recensement des 343 caves (spec 003, PR #6), carte segmentée (spec 004, PR #7), fiches de 4 premières cibles (Fully, Riddes).
- [x] **Niveau 4, préparer les entretiens :** guide d'une page (`docs/entretiens/guide.md`), modèle de compte-rendu, skill `/compte-rendu-entretien`, plan du niveau (`docs/niveau-4.md`), proposition de 4 caves et brouillons (`docs/entretiens/premieres-caves.md`) (30.11.2026, D-026).
- [ ] **Niveau 4, après chaque entretien :** `/compte-rendu-entretien` avec les notes de Sam ; après le premier, ajuster le guide si une question tombe à plat.
- [x] Ficher 4 autres premières cibles du Bas-Valais, caves de réserve pour les entretiens : Abbet-vins (Martigny), Beltrami & Fils (Vionnaz), Cave du Vieux Chêne (Charrat), Domaine Passaquay (Monthey) (30.11.2026).
- [ ] Compléter ces 4 fiches : avis Google de 3 d'entre elles (appels Treg refusés par le contrôle d'autorisations du thread), sites abbet-vins.com et cavebeltrami.ch injoignables depuis le cloud. Puis les caves de Fully de taille inconnue (H-08).
- [ ] Recensement : relancer `python3 scripts/recensement.py --pages <cache>` deux fois par an ; l'annuaire peut être en retard (la Cave des Ponts a un site que l'annuaire ne montre pas, et 6,5 ha au lieu de 3).
- [ ] Plus tard (D-018) : sortir le studio dans un plugin Claude Code, réutilisable sur le repo produit.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Quelles caves contacter en premier pour un entretien ?** C'est une action en ton nom, donc ta décision. Proposition, dans l'ordre : Jean Maret, Taramarcaz, Cave des Ponts (passer à ses caves ouvertes le 12 ou le 19 décembre), La Cigale en janvier. Brouillons prêts à copier, rien n'a été envoyé : `docs/entretiens/premieres-caves.md`. Avant le premier rendez-vous, lis le guide : `docs/entretiens/guide.md` (5 minutes).
- **Solde Treg : 0,68 $** (environ 300 notes Google). Rien à faire avant le prochain gros lot ; un rechargement est une dépense, donc ta décision.

## La roadmap (sans dates)
| Niveau | Ce que tu construis | Ce que tu apprends | Terminé quand… |
|---|---|---|---|
| 1. Le socle ✓ | Repo, CLAUDE.md, registres, 3 skills | Gérer le contexte et la mémoire | Tu reprends n'importe quelle session sans rien réexpliquer |
| 2. Le studio de dev ✓ | Planner, builder, évaluateur, hooks TDD | Encadrer des agents de code, hooks, sous-agents, évaluation | Une fonctionnalité va de la spec à la prod sans que tu codes |
| 3. L'intelligence terroir ✓ | La base des caves du Valais, segmentée | Multi-agents, connecteurs MCP, coûts | Tu as la carte des caves et de leurs besoins |
| **4. Le premier agent pour une cave** ← ici | « Bureau du vigneron » v0, 1 tâche, 1 cave | Agent SDK, validation humaine, mesure de qualité | Une vraie cave l'utilise chaque semaine |
| 5. La croissance | Contenu, ateliers, prospection | Agents business, voix de marque | Premiers revenus |
| 6. L'autonomie | Routines, monitoring, 10 caves et plus | Exploiter des agents en production | 10 à 20k CHF par mois |

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 30.11.2026 — Niveau 4, préparer les entretiens (thread « Lancer le niveau 4 : guide d'entretien », nuit en autonomie)
- Plan du niveau 4 en 4 étapes (`docs/niveau-4.md`) : entretiens, essai à la main de deux semaines, agent v0, usage chaque semaine (D-026).
- Guide d'entretien d'une page (`docs/entretiens/guide.md`) : temps au bureau (H-01), 7 cartes à classer deux fois (H-02), démonstration et proposition d'essai en fin d'entretien (H-03), premier signal de prix (H-04).
- Modèle de compte-rendu et skill `/compte-rendu-entretien` : les notes de Sam deviennent compte-rendu, fiche et hypothèses à jour.
- Proposition de 4 caves avec brouillons de contact, rien envoyé (`docs/entretiens/premieres-caves.md`).
- 4 fiches de réserve (Abbet-vins, Beltrami & Fils, Vieux Chêne, Passaquay), recherchées en parallèle par 4 sous-agents. Treg : 0,002 $ ; 3 appels refusés par le contrôle d'autorisations du thread, donc 3 notes Google `inconnu`.
- Appris : le Domaine Passaquay a 1,5 ha (site) contre 4 ha dans l'annuaire, 2e cas d'annuaire en retard (H-08).
- Bloque : tout le reste du niveau 4 attend que Sam contacte une cave.

### 30.11.2026 — Niveau 3, la carte des caves (thread « Lancer le niveau 3 : carte des caves », nuit en autonomie)
- Source trouvée : l'annuaire de Swiss Wine Valais (343 caves, gratuit). vinici.ch est inaccessible depuis le cloud.
- Studio, spec 003 : `scripts/recensement.py` produit `caves/registre.csv` (sans téléphone ni email), PR #6. Le vérificateur a demandé de tolérer plus d'erreurs réseau : corrigé en 2e passe (D-024).
- Studio, spec 004 : `scripts/carte.py` produit `docs/carte-caves.md` (région, taille, 4 signaux), contrôlée en CI, PR #7. Le codeur s'est arrêté au lieu de contourner une règle (la carte ne pouvait pas vivre dans `caves/`) : bon signe pour les hooks (D-025).
- Appris : la surface n'est publiée que par 20 % des caves (H-08) ; 93 % font déjà de l'œnotourisme ; 41 % n'accueillent pas en allemand ; l'annuaire peut être en retard sur la réalité.
- 4 fiches (Taramarcaz, Jean Maret, La Cigale à Fully, Cave des Ponts à Riddes) avec note Google via Treg : 0,008 $.
- Bloque : Linear, les outils de tickets manquent toujours dans les threads (3e constat).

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
