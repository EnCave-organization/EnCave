---
type: progression
niveau_actuel: 4
maj: 2026-12-02
---

# Progression

> Lu en début de chaque session. Mis à jour par `/fin-de-session`.

## Où on en est
**Niveau 1 — Le socle : terminé le 30.11.2026** (test de fin réussi).
**Niveau 2 — Le studio de dev : terminé le 30.11.2026** (test de fin réussi : la spec 001 est allée de la demande à `main` sans que Sam code, puis la spec 002 a refait le chemin). Mode d'emploi : `docs/studio.md`, skill `/studio`.
**Niveau 3 — L'intelligence terroir : terminé le 30.11.2026** (carte v1). Les 343 caves de l'annuaire Swiss Wine Valais sont dans `caves/registre.csv` ; la carte segmentée et les 37 premières cibles sont dans [[carte-caves]] (`docs/carte-caves.md`) ; 4 caves prioritaires ont leur fiche. Les besoins restent des hypothèses tant qu'aucun entretien n'est fait.
**Niveau 4 — Le premier agent : préparé le 30.11.2026, replanifié le 2.12.2026 (voir ci-dessous), en cours côté agents.** Plan en 4 étapes dans [[niveau-4]] (`docs/niveau-4.md`) : entretiens, essai à la main de deux semaines, agent v0, usage chaque semaine. Guide d'entretien, proposition de 4 caves et brouillons de contact prêts dans `docs/entretiens/`. ~~Prochaine étape : Sam choisit et contacte les caves.~~ En pause (D-029).
**2.12.2026 — Niveau 4 revu après l'étude de marché de Sam** ([[etude-marche-2026-12]]) : cible de départ chiffrée (D-027), MVP « fiches et newsletters FR/DE validées d'un pouce » (D-028), roadmap à portes chiffrées sans entretien de découverte (D-029). Le niveau 4 ne dépend plus d'un contact : il construit 100 mini-audits prêts à envoyer (nouveau plan dans [[niveau-4]]). Les entretiens sont en pause.

## Prochaines actions
**Sam (étapes précises dans la conversation de cadrage)**
- [x] Créer le Claude Project « EnCave » dans Claude Code, y ajouter le repo `Samoulou/EnCave`, coller les instructions de `docs/instructions-projet.md`. (fait : les threads tournent)
- [ ] Linear : 3e constat le 30.11 (thread du niveau 3) : le connecteur donne des outils (étiquettes, modèles, vues) mais aucun outil de tickets (lister, créer, modifier). Piste : sur claude.ai, Réglages > Connecteurs > Linear, vérifier que les outils de tickets sont activés, ou déconnecter puis reconnecter Linear. Pas urgent : le suivi vit dans ce fichier.

**Agents (dans le Project)**
- [ ] **Niveau 4, étape 1 :** liste des 100 caves de la cible (site, 5 à 100 avis Google, ni newsletter ni allemand), depuis `caves/registre.csv` ; avis via l'agent `treg` (environ 0,2 $).
- [ ] **Niveau 4, étape 2 :** modèle de mini-audit d'une page, essayé sur 3 caves.
- [ ] **Niveau 4, étape 3 :** premier agent (audit + fiche traduite en allemand) avec le studio, dans le repo produit (D-018) : créer le repo est la première action.
- [x] Premier thread : tester `/fiche-cave` sur la Cave Gilliard (Sion), ouvrir la PR, merger. → [[maison-gilliard-sion]]
- [x] Tester `/decision` (D-017) et `/fin-de-session` dans un thread.
- [x] **Test de fin de niveau :** agent à contexte vierge → « Où on en est ? » → réponse juste sans rien réexpliquer (30.11.2026).
- [x] **Niveau 2 :** studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord ») livré, avec deux vrais cas : index des caves généré (spec 001, PR #4) et journal des dépenses contrôlé en CI (spec 002).
- [x] **Niveau 3 :** recensement des 343 caves (spec 003, PR #6), carte segmentée (spec 004, PR #7), fiches de 4 premières cibles (Fully, Riddes).
- [x] **Niveau 4, préparer les entretiens :** guide d'une page (`docs/entretiens/guide.md`), modèle de compte-rendu, skill `/compte-rendu-entretien`, plan du niveau (`docs/niveau-4.md`), proposition de 4 caves et brouillons (`docs/entretiens/premieres-caves.md`) (30.11.2026, D-026).
- [ ] ~~**Niveau 4, après chaque entretien :**~~ en pause (D-029) ; si un entretien a quand même lieu : `/compte-rendu-entretien` avec les notes de Sam ; après le premier, ajuster le guide si une question tombe à plat.
- [x] Ficher 4 autres premières cibles du Bas-Valais, caves de réserve pour les entretiens : Abbet-vins (Martigny), Beltrami & Fils (Vionnaz), Cave du Vieux Chêne (Charrat), Domaine Passaquay (Monthey) (30.11.2026).
- [ ] Compléter ces 4 fiches : avis Google de 3 d'entre elles (appels Treg refusés par le contrôle d'autorisations du thread), sites abbet-vins.com et cavebeltrami.ch injoignables depuis le cloud. Puis les caves de Fully de taille inconnue (H-08).
- [ ] Recensement : relancer `python3 scripts/recensement.py --pages <cache>` deux fois par an ; l'annuaire peut être en retard (la Cave des Ponts a un site que l'annuaire ne montre pas, et 6,5 ha au lieu de 3).
- [ ] Plus tard (D-018) : sortir le studio dans un plugin Claude Code, réutilisable sur le repo produit.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Vérifier ton contrat de travail** (autorisation d'activité accessoire) avant de facturer quoi que ce soit. Pas urgent avant le niveau 7, mais c'est le seul point qui peut tout bloquer, donc le plus tôt est le mieux.
- **Plus tard, niveau 5 :** envoyer les 100 mini-audits (action en ton nom). Je te préparerai le message, l'expéditeur et la liste ; rien ne part sans ton ok.
- **Plus tard, niveau 7 :** ouvrir un compte Stripe pour l'offre fondatrice (action en ton nom).
- ~~**Quelles caves contacter en premier pour un entretien ?**~~ En pause depuis D-029 : plus besoin de trancher. Pour mémoire : C'est une action en ton nom, donc ta décision. Proposition, dans l'ordre : Jean Maret, Taramarcaz, Cave des Ponts (passer à ses caves ouvertes le 12 ou le 19 décembre), La Cigale en janvier. Brouillons prêts à copier, rien n'a été envoyé : `docs/entretiens/premieres-caves.md`. Avant le premier rendez-vous, lis le guide : `docs/entretiens/guide.md` (5 minutes).
- **Solde Treg : 10,39 $ le 2.12.2026** (lu avec l'outil `balance` de Treg ; il était de 0,68 $ le 30.11). Suffit largement pour les 100 audits : environ 0,2 $, estimé sur 0,002 $ par appel `google.serp.maps` (`docs/depenses.md`).

## La roadmap (sans dates)
| Niveau | Ce que tu construis | Ce que tu apprends | Terminé quand… |
|---|---|---|---|
| 1. Le socle ✓ | Repo, CLAUDE.md, registres, 3 skills | Gérer le contexte et la mémoire | Tu reprends n'importe quelle session sans rien réexpliquer |
| 2. Le studio de dev ✓ | Planner, builder, évaluateur, hooks TDD | Encadrer des agents de code, hooks, sous-agents, évaluation | Une fonctionnalité va de la spec à la prod sans que tu codes |
| 3. L'intelligence terroir ✓ | La base des caves du Valais, segmentée | Multi-agents, connecteurs MCP, coûts | Tu as la carte des caves et de leurs besoins |
| **4. Le premier agent** ← ici | Mini-audit d'un site + fiche traduite en allemand, sur 100 caves de la cible, sans les contacter | Agent sur données publiques, studio sur un repo produit, mesure de qualité | 100 audits prêts, 10 relus par Sam sans correction de fond |
| 5. L'intérêt | Envoi des 100 mini-audits (par Sam) | Prospection sortante, mesure | **10 réponses ou plus** (H-10) |
| 6. L'usage | Démonstrateur complet : vocal ou photo → fiches FR/DE, newsletter mensuelle, validation d'un pouce. 5 caves, 1 mois gratuit. Viser les Caves ouvertes du printemps 2027 | Agent SDK, validation humaine, canal WhatsApp ou Telegram | **3 caves sur 5 valident 4 contenus ou plus** (H-11) |
| 7. Le paiement | Offre fondatrice prépayée (Stripe, -50 % la 1re année), vente | Vendre, facturer, nLPD | **5 précommandes** (H-09), puis **80 % restent après 3 mois** (H-12) |
| 8. La croissance | Valais, puis VD, GE, NE ; brasseries ; ateliers ; routines et monitoring | Exploiter des agents en production | 10 à 20k CHF par mois (environ 53 caves à 190 CHF) |

> Roadmap revue le 2.12.2026 (D-029) après l'étude de marché de Sam. Un niveau ne s'ouvre que si la porte du précédent est franchie. Les niveaux 4 à 6 se font sans entretien ; le niveau 7 demande de vendre. L'ancienne version (4. premier agent, 5. croissance, 6. autonomie) est dans l'historique git.

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 02.12.2026 — Étude de marché intégrée (thread « Intégrer l'étude de marché à la roadmap »)
- Étude de marché de Sam enregistrée : [[etude-marche-2026-12]] (Treg, sans entretien).
- Décisions : cible de départ chiffrée (D-027), MVP fiches et newsletters FR/DE (D-028), roadmap à portes chiffrées (D-029) ; D-026 remplacée, D-009 précisée.
- Hypothèses : H-06 renforcée (allemand) ; H-09 à H-14 ajoutées (prix, intérêt, usage, rétention, manque n°1, brasseries) ; H-01 à H-04 rattachées aux nouvelles preuves.
- Niveau 4 replanifié : 100 mini-audits prêts à envoyer, sans contact ; entretiens en pause.
- Appris : le tableau détaillé de la roadmap manquait dans le texte transmis, roadmap reconstruite depuis les portes de l'étude. Coût Treg de l'étude (lancée par Sam) non chiffré dans `docs/depenses.md`.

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

- 30.11.2026 — Cadrage hors Claude Code : projet repris de zéro, vision, garde-fous et roadmap (D-001 à D-015), recherche marché, socle poussé sur GitHub.
