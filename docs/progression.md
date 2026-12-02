---
type: progression
rang_actuel: 1
livraison_actuelle: L1
maj: 2026-12-02
---

# Progression

> Lu en début de chaque thread. Mis à jour par `/fin-de-session`.

## Où on en est
**EnCave est le gestionnaire de réservations des caves valaisannes** (D-036). Tout le produit est dans [[produit/reference-encave]] (`docs/produit/reference-encave.md`).

- **Rang 1, livraison 1 (E1 à E4 : catalogue, calendrier, réservations, notifications).** Les maquettes sont validées par Sam : [15 écrans](https://claude.ai/artifact/91puA1a7L1DLqdgPutFfJi), source `docs/maquettes/livraison-1.html` (D-036, D-037).
- **Design system de l'application posé le 2.12.2026 (D-043) :** `docs/design-system/project/`, résumé dans `DESIGN.md`, [version navigable](https://claude.ai/artifact/DVfWDPRcAvvgucNhSVcs54). Écran de référence : O1 « Catalogue d'offres » en [haute fidélité](https://claude.ai/artifact/Ahi8APeEnDqP6cjx4kqQpN). Les 14 autres écrans restent en moyenne fidélité. La landing page sera dessinée à part, plus créative, plus tard.
- **Maquette cliquable de tout le rang 1 (E1 à E8) le 2.12.2026 (D-048) :** [l'application complète](https://claude.ai/artifact/AXNkftJ8rN4wihHeTCLNcX), côté cave et côté visiteur, données fictives. Source : `docs/maquettes/app/`. Sam ne l'a pas encore relue.
- **Pile technique tranchée (D-040) :** une application Next.js sur Vercel, Postgres Neon à Francfort cloisonné par cave. Détail et coûts : [[architecture]] (`docs/architecture.md`).
- **Socle du code posé le 2.12.2026 (D-045) :** Next.js 16 à la racine, une page « EnCave », tests (Vitest, Playwright), CI GitHub Actions, `vercel.json`. En ligne sur https://encave-ashen.vercel.app (projet Vercel `encave`, créé par Sam le 2.12.2026). Base Neon branchée à Francfort, sans table (D-046). Tout ce qui tourne : [[infrastructure]] (`docs/infrastructure.md`).
- **Prochaine étape :** traduire les critères d'acceptation de E1 à E4 en tests, puis développer (méthode de la référence, section 12).
- **Repo nettoyé le 2.12.2026 (D-038) :** il ne garde que le produit. L'outillage Python des niveaux 2 et 3 (scripts, tests, hooks, CI) est retiré ; il reste dans l'historique git.

Avant la référence produit, du 30.11 au 2.12.2026 : socle du projet, studio de dev, carte des 343 caves, puis plusieurs positionnements (bureau du vigneron, fiches et newsletters) abandonnés au profit des réservations. Le détail est dans le journal plus bas et dans [[decisions]].

## Prochaines actions
**Agents**
- [x] **Pile technique** du produit : tranchée le 2.12.2026 (D-040, `docs/architecture.md`).
- [x] **Socle du code** (2.12.2026, D-045) : projet Next.js, CI GitHub Actions, `vercel.json`. Neon viendra avec la première table (E1) (plan gratuit tant qu'aucune vraie cave ne l'utilise ; passage à Vercel Pro, 20 $ par mois, au lancement de la cave pilote, accepté par Sam, D-041).
- [ ] **Livraison 1 :** `planificateur` sur E1 à E4 (exemples vérifiables tirés des critères d'acceptation), puis `codeur` et `verificateur`, epic par epic.
- [ ] **Vérifier tôt** (référence, section 10) : conditions et délai d'un compte WhatsApp professionnel, vérification de sécurité Google pour lire Gmail, prestataire de paiement avec Twint. Recherche seulement : aucune demande ne part au nom de Sam.

**Sam**
- [x] **Base Neon** installée le 2.12.2026 (D-046).
- [ ] **GitHub, depuis un ordinateur** : cocher « Automatically delete head branches » et protéger `main` avec la CI obligatoire (étapes dans `docs/infrastructure.md`).
- [ ] **Clé OpenRouter** `encave` avec limite de dépense, à coller dans Vercel (`OPENROUTER_API_KEY`). Utile pour E1.7.
- [ ] **Domaine `encave.ch`** : à Sam (confirmé le 2.12.2026), à brancher plus tard sur Vercel et Brevo.
- [x] **Projet Vercel `encave` créé** le 2.12.2026, relié au repo : https://encave-ashen.vercel.app. Connecteur Vercel de Claude reconnecté par Sam : il voit le projet.
- [x] **Repo transféré** dans l'organisation `EnCave-organization` le 2.12.2026 (D-047) : app Claude installée, Vercel relié.
- [x] **Relecture Claude sur GitHub réveillée** (D-039) : secret `CLAUDE_CODE_OAUTH_TOKEN` ajouté par Sam le 2.12.2026.
- [ ] Linear : facultatif. Le suivi vit dans ce fichier.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Cave pilote :** Gilliard avec Julien, une petite cave, ou les deux (référence, question ouverte 1). Contacter une cave est une action en ton nom.
- **Questions ouvertes de la référence (section 13) :** séjours, paiement par offre, prix, portails. Elles se tranchent avec la cave pilote.
- **Ouvrir les comptes externes** quand on y arrivera (WhatsApp professionnel, Google, prestataire de paiement) : actions en ton nom, et parfois des dépenses.
- **Vérifier ton contrat de travail** (autorisation d'activité accessoire) avant de facturer quoi que ce soit.
- **Solde Treg : 10,39 $ le 2.12.2026** (lu avec l'outil `balance` de Treg). Journal : `docs/depenses.md`.

## La roadmap (sans dates)
Détail des epics dans la référence, section 5. On ne passe au rang suivant que si la porte est franchie.

| Rang | Objectif | Epics | Porte pour passer au suivant |
|---|---|---|---|
| **1** ← ici | Gestionnaire de réservations | E1 à E8 | 5 caves paient et utilisent l'agenda chaque semaine |
| 2 | Diffusion vers les portails | E9 à E11 | Une cave publie sur 3 canaux sans ressaisie ; 15 caves payantes |
| 3 | Faire revenir les visiteurs | E12 à E15 | Les caves envoient au moins une campagne par trimestre |
| 4 | Relier à la vente de vin | E16 à E18 | Des ventes attribuées à une relance EnCave |
| 5 | Bureau complet | À définir avec les caves clientes | — |

Rang 1 en quatre livraisons : **L1** E1 à E4 (← ici) · L2 E5 module pour le site · L3 E6 assistant e-mail et WhatsApp, E7 jour J · L4 E8 paiement en ligne.

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 02.12.2026 — Maquette complète de l'application (thread « Construire la maquette complète de l'application »)
- Maquette cliquable de E1 à E8 en haute fidélité (D-048) : 9 écrans côté cave, 4 côté visiteur, une page « Tous les écrans » qui relie chaque fonctionnalité de la référence à son écran.
- Une seule application pour l'ordinateur et le téléphone ; clair et sombre ; français, allemand et anglais côté visiteur.
- Testée par script : 65 écrans et environ 730 clics sans erreur, à 1280 et 390 px.

### 02.12.2026 — Bascule vers le repo de l'organisation (thread « Basculer vers le repo de l'organisation »)
- Repo transféré par Sam vers `EnCave-organization/EnCave` (D-047). Ancien nom remplacé dans CLAUDE.md, les règles et la doc.
- PR #32 (infrastructure, D-046) mergée. Vercel reçoit les merges du nouveau repo ; CI et relecture Claude vérifiées sur cette PR.

### 02.12.2026 — Socle du code (thread « Poser la structure du code »)
- Application Next.js 16 à la racine, une seule page « EnCave » au centre, aux couleurs et polices du design system, clair et sombre (D-045).
- Tests Vitest et Playwright (390 px), CI GitHub Actions, `vercel.json` (Francfort, `main` seulement, rien pour la doc).
- Le connecteur Vercel renvoie « forbidden » pour créer un projet : Sam l'a créé depuis le tableau de bord. En ligne : https://encave-ashen.vercel.app.
- Sam a reconnecté le connecteur Vercel (Claude voit le projet) et installé la base Neon à Francfort (D-046). Infos pratiques regroupées dans `docs/infrastructure.md`.

### 02.12.2026 — Architecture de l'application (thread « Définir l'architecture de l'application »)
- Pile tranchée (D-040) : une seule application Next.js pour le vigneron (PWA), le bureau et le visiteur ; Vercel et Neon à Francfort ; cloisonnement par cave avec la sécurité au niveau des lignes de Postgres ; Better Auth (code par e-mail) ; Brevo pour les e-mails ; Claude et Mistral Voxtral pour l'IA. Puis, au choix de Sam, toute l'IA de l'application passe par OpenRouter, sur ses crédits (D-042).
- Coût : ~1 $ par mois en développement, ~25 $ au lancement d'une cave pilote (dont Vercel Pro, à trancher par Sam).
- Pile front transmise au fil des maquettes pour le design system (Tailwind v4, shadcn/ui).

### 02.12.2026 — Relecture des PR par Claude (thread « Faire relire les PR par Claude sur GitHub »)
- Le verdict du `verificateur` est désormais posté sur chaque PR avant merge (`.claude/rules/git.md`).
- Workflow `relecture-claude.yml` ajouté, endormi jusqu'au secret de Sam ; guide `docs/relecture-pr.md` (D-039).

### 02.12.2026 — Repo nettoyé pour le produit (thread « Repartir de zéro : outils, agents et docs »)
- Pile design de Sam installée (D-035) : `impeccable` sans ses scripts, `animation-performance`, 8 skills `gsap-*` ; Playwright sans MCP ; Subframe et uiscanner écartés.
- Nettoyage demandé par Sam (D-038) : scripts, tests, hooks, CI, specs, studio, niveau 4, entretiens, ancienne maquette et 10 skills retirés. Agents réécrits pour le produit, agent `ux-ui` ajouté.
- Docs alignés sur la référence : progression par rangs, hypothèses H-16 à H-21 (anciennes fermées), écosystème v1, étude de marché réduite aux chiffres utiles, statuts des décisions D-004 à D-031 mis à jour.
- Appris : les threads du Project ne chargent pas `.mcp.json`, seulement les connecteurs du compte Claude.

### 02.12.2026 — Référence produit et maquettes de la livraison 1 (PR #19 et #20)
- Sam écrit la référence produit : EnCave devient le gestionnaire de réservations des caves (D-036), d'après le scan de 224 sites et le retour de Julien (Gilliard).
- 15 écrans de la livraison 1 maquettés et validés ; garde-fou 5 précisé et enfants acceptés aux dégustations (D-037).

- 02.12.2026 — Maquette du parcours vigneron « fiches et newsletters » (D-033, D-034), abandonnée le soir même (D-036).
- 02.12.2026 — Skills tiers (D-031, 8 retirés depuis par D-038) et première étude de marché de Sam (D-027 à D-030, remplacée par la référence produit).
- 30.11.2026 — Niveaux 3 et 4 : 343 caves recensées (`caves/registre.csv`), carte segmentée, 8 fiches de caves ; guide d'entretien retiré depuis (D-038).
- 30.11.2026 — Niveau 2 : studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord »), specs 001 et 002 (D-020 à D-023).
- 30.11.2026 — Niveau 1 : fiche Gilliard (cave étalon), `/fiche-cave`, `/decision`, `/fin-de-session` testés.
- 30.11.2026 — Cadrage : projet repris de zéro, vision, garde-fous (D-001 à D-015), socle sur GitHub.
