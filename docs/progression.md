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
**2.12.2026 — Niveau 4 revu après l'étude de marché de Sam** ([[etude-marche-2026-12]]) : cible de départ chiffrée (D-027), MVP « fiches et newsletters FR/DE validées d'un pouce » (D-028), roadmap à portes chiffrées sans entretien de découverte (D-029). Le niveau 4 ne dépend plus d'un contact (plan dans [[niveau-4]]). Les entretiens sont en pause.
**2.12.2026, recadrage de Sam (D-030) :** aucun audit envoyé. Le niveau 4 est le premier agent (fiches FR/DE de 10 caves réelles, sans contact) ; juste après, le niveau 5 construit le produit.
**2.12.2026 — Maquette du produit (D-032) :** le parcours du vigneron est maquetté et cliquable sur téléphone ([maquette](https://claude.ai/artifact/6YrP5NLWiiQAJbmTbW1o1S), source `docs/maquettes/parcours-vigneron.html`). C'est la spec visuelle du niveau 5. Version 3 : écran « mise en place » ajouté ; le produit se branche sur les outils existants de la cave (mails, boutique, Excel, WordPress, Wix, Shopify) et ne fournit que ce qui manque (H-15, D-033).
**2.12.2026 — Écosystème d'abord (D-034, choix de Sam) :** avant le produit, on décrit l'écosystème d'une cave. Version 0 : [[ecosysteme]] (`docs/ecosysteme.md`). Le niveau 5 s'ouvre quand Sam la juge assez mûre.
**2.12.2026, soir — Nouvelle référence produit (D-036, Sam) :** EnCave est le gestionnaire de réservations des caves valaisannes ([[produit/reference-encave]]). Elle remplace les positionnements précédents (D-027, D-028, D-032 à D-034). Les maquettes de la livraison 1 (E1 à E4) sont validées : [15 écrans](https://claude.ai/artifact/91puA1a7L1DLqdgPutFfJi), source `docs/maquettes/livraison-1.html`. Garde-fou 5 précisé et enfants acceptés aux dégustations (D-037).

## Prochaines actions
**Sam (étapes précises dans la conversation de cadrage)**
- [x] Créer le Claude Project « EnCave » dans Claude Code, y ajouter le repo `Samoulou/EnCave`, coller les instructions de `docs/instructions-projet.md`. (fait : les threads tournent)
- [ ] Linear : 3e constat le 30.11 (thread du niveau 3) : le connecteur donne des outils (étiquettes, modèles, vues) mais aucun outil de tickets (lister, créer, modifier). Piste : sur claude.ai, Réglages > Connecteurs > Linear, vérifier que les outils de tickets sont activés, ou déconnecter puis reconnecter Linear. Pas urgent : le suivi vit dans ce fichier.

**Agents (dans le Project)**
- [ ] **Livraison 1 (E1 à E4) :** traduire les critères d'acceptation en tests, puis développer avec le studio (méthode de la référence, section 12). Lancer tôt la demande de compte WhatsApp professionnel (section 10).
- [ ] **Niveau 4, étape 1 :** choisir 10 caves de la cible (site avec fiches de vins, sans allemand) depuis `caves/registre.csv` ; avis via l'agent `treg` (environ 0,02 $).
- [ ] **Niveau 4, étape 2 :** créer le repo produit (D-018), puis l'agent fiches FR/DE avec le studio, lancé sur les 10 caves.
- [ ] **Niveau 5 :** le produit (D-028, D-030), construit d'après la maquette (D-032) : vocal ou photo, fiches, newsletter, validation d'un pouce, publication.
- [x] Maquette cliquable du parcours vigneron (D-032), 2.12.2026.
- [ ] **Écosystème (D-034) :** compléter `docs/ecosysteme.md` avec le relevé du niveau 4, puis avec les réponses de Sam.
- [ ] **Niveau 4, étape 1, en plus :** pour chacune des 10 caves, noter l'outil du site (WordPress, Wix, boutique…) et la présence d'un formulaire d'inscription ou d'un outil de newsletter (H-15, D-033).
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
- [x] Installer les skills tiers de construction dans le repo (grill-me, grilling, apple-design, humanizer, 7 skills marketing), relus et sourcés (2.12.2026, D-031, [[skills-tiers/README]]).

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Relire la carte de l'écosystème** (`docs/ecosysteme.md`) et dire ce qui manque : logiciels de cave que tu connais, rôle des associations, comment les fidèles commandent. Elle conditionne l'ouverture du niveau 5 (D-034).
- **Relire la maquette** sur ton téléphone ([lien](https://claude.ai/artifact/6YrP5NLWiiQAJbmTbW1o1S)) : le parcours te semble-t-il juste pour un vigneron ? Pas bloquant.
- **Vérifier ton contrat de travail** (autorisation d'activité accessoire) avant de facturer quoi que ce soit. Pas urgent avant le niveau 7, mais c'est le seul point qui peut tout bloquer, donc le plus tôt est le mieux.
- **Plus tard, niveau 4 :** relire les fiches FR/DE des 10 caves (sans contacter personne).
- **Plus tard, niveau 6 :** inviter 5 caves à essayer le produit (action en ton nom).
- **Plus tard, niveau 7 :** ouvrir un compte Stripe pour l'offre fondatrice (action en ton nom).
- ~~**Quelles caves contacter en premier pour un entretien ?**~~ En pause depuis D-029 : plus besoin de trancher. Pour mémoire : C'est une action en ton nom, donc ta décision. Proposition, dans l'ordre : Jean Maret, Taramarcaz, Cave des Ponts (passer à ses caves ouvertes le 12 ou le 19 décembre), La Cigale en janvier. Brouillons prêts à copier, rien n'a été envoyé : `docs/entretiens/premieres-caves.md`. Avant le premier rendez-vous, lis le guide : `docs/entretiens/guide.md` (5 minutes).
- **Solde Treg : 10,39 $ le 2.12.2026** (lu avec l'outil `balance` de Treg ; il était de 0,68 $ le 30.11). Suffit largement pour le niveau 4 : environ 0,02 $ pour 10 caves, estimé sur 0,002 $ par appel `google.serp.maps` (`docs/depenses.md`).

## La roadmap (sans dates)
| Niveau | Ce que tu construis | Ce que tu apprends | Terminé quand… |
|---|---|---|---|
| 1. Le socle ✓ | Repo, CLAUDE.md, registres, 3 skills | Gérer le contexte et la mémoire | Tu reprends n'importe quelle session sans rien réexpliquer |
| 2. Le studio de dev ✓ | Planner, builder, évaluateur, hooks TDD | Encadrer des agents de code, hooks, sous-agents, évaluation | Une fonctionnalité va de la spec à la prod sans que tu codes |
| 3. L'intelligence terroir ✓ | La base des caves du Valais, segmentée | Multi-agents, connecteurs MCP, coûts | Tu as la carte des caves et de leurs besoins |
| **4. Le premier agent** ← ici | Agent qui rédige les fiches de vins FR/DE depuis le site d'une cave, sur 10 caves de la cible, sans les contacter | Agent sur données publiques, studio sur un repo produit, mesure de qualité | 10 caves ont leurs fiches, relues par Sam sans correction de fond |
| 5. Le produit | Le MVP (D-028) : vocal ou photo sur WhatsApp ou Telegram → fiches FR/DE, newsletter mensuelle, validation d'un pouce, publication | Agent SDK, canal de messagerie, validation humaine, nLPD | Sam, en vigneron depuis son téléphone, fait passer une fiche et une newsletter de bout en bout |
| 6. L'usage | Le produit, gratuit 1 mois pour 5 caves invitées par Sam. Viser les Caves ouvertes du printemps 2027 | Agent SDK, validation humaine, canal WhatsApp ou Telegram | **3 caves sur 5 valident 4 contenus ou plus** (H-11) |
| 7. Le paiement | Offre fondatrice prépayée (Stripe, -50 % la 1re année), vente | Vendre, facturer, nLPD | **5 précommandes** (H-09), puis **80 % restent après 3 mois** (H-12) |
| 8. La croissance | Valais, puis VD, GE, NE ; brasseries ; ateliers ; routines et monitoring | Exploiter des agents en production | 10 à 20k CHF par mois (environ 53 caves à 190 CHF) |

> Roadmap revue le 2.12.2026 (D-029, puis D-030 : pas d'audit, le produit juste après le niveau 4) après l'étude de marché de Sam. Un niveau ne s'ouvre que si la porte du précédent est franchie. Les niveaux 4 et 5 se font sans contacter de cave ; le niveau 6 commence par les invitations de Sam ; le niveau 7 demande de vendre. L'ancienne version (4. premier agent, 5. croissance, 6. autonomie) est dans l'historique git.

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 02.12.2026 — Refonte : base minimale et pile design (thread « Repartir de zéro : outils, agents et docs »)
- Sam repense le projet et veut repartir de zéro dans la doc. Proposition faite (connecteurs, skills, agents, docs), en attente de sa vision : rien supprimé.
- Pile design de Sam installée (D-035) : `impeccable` (sans ses scripts), `animation-performance`, 8 skills `gsap-*` ; Playwright sans MCP ; Subframe et uiscanner écartés.
- Appris : les threads du Project ne chargent pas `.mcp.json`, seulement les connecteurs du compte Claude.

### 02.12.2026 — Maquette du parcours vigneron (thread « Maquetter le produit côté vigneron »)
- Maquette cliquable pour téléphone publiée : vocal ou photo, fiche FR/DE, pouce, correction, refus, publication, newsletter de décembre, envoi programmé. Cave fictive à Chamoson (D-032).
- Premiers usages des skills tiers : `apple-design` (barre translucide, retour au toucher, bulles qui naissent de leur côté, 3 s pour annuler, réglages d'accessibilité) et `humanizer` sur les textes.
- Testée de bout en bout dans un navigateur à 390 px : aucune erreur, pas de défilement horizontal.
- Questions de Sam : la cible n'a ni CRM ni newsletter, d'où l'écran de mise en place, H-15, puis D-033 (on se branche sur l'existant). Puis D-034 (choix de Sam) : l'écosystème d'abord, v0 dans `docs/ecosysteme.md`.

### 02.12.2026 — Skills tiers installés (thread « Installer les skills de construction »)
- 11 skills tiers copiés dans `.claude/skills/` : `grill-me`, `grilling`, `apple-design`, `humanizer`, et 7 skills marketing (`product-marketing`, `copywriting`, `copy-editing`, `emails`, `content-strategy`, `pricing`, `launch`). Sources, commits et licences : `docs/skills-tiers/` (D-031).
- Tout relu avant commit : uniquement du texte, aucun script ni appel réseau. Écartés : evals, fichiers pour d'autres outils, CLI de marketingskills, 43 skills marketing hors sujet.
- Appris : les commandes `npx skills` et `/plugin` installent en local ; pour les threads cloud, seule la copie dans le repo compte.

### 02.12.2026 — Étude de marché intégrée (thread « Intégrer l'étude de marché à la roadmap »)
- Étude de marché de Sam enregistrée : [[etude-marche-2026-12]] (Treg, sans entretien).
- Décisions : cible de départ chiffrée (D-027), MVP fiches et newsletters FR/DE (D-028), roadmap à portes chiffrées (D-029) ; D-026 remplacée, D-009 précisée.
- Hypothèses : H-06 renforcée (allemand) ; H-09 à H-14 ajoutées (prix, intérêt, usage, rétention, manque n°1, brasseries) ; H-01 à H-04 rattachées aux nouvelles preuves.
- Niveau 4 replanifié : 100 mini-audits prêts à envoyer, sans contact ; entretiens en pause.
- Recadrage de Sam dans la foulée (D-030) : aucun audit envoyé, le niveau 4 devient l'agent fiches FR/DE sur 10 caves, le niveau 5 construit le produit ; H-10 abandonnée.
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

- 30.11.2026 — Niveau 2 : studio de dev livré (planificateur, codeur, vérificateur, hooks « tests d'abord » lancés par `scripts/studio.py`), specs 001 et 002 mergées (D-020 à D-023).
- 30.11.2026 — Fin du niveau 1 : fiche Gilliard (cave étalon), `/fiche-cave`, `/decision`, `/fin-de-session` testés, test de fin réussi.
- 30.11.2026 — Cadrage hors Claude Code : projet repris de zéro, vision, garde-fous et roadmap (D-001 à D-015), recherche marché, socle poussé sur GitHub.
