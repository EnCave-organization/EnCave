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
- **Prochaine étape :** choisir la pile technique, traduire les critères d'acceptation de E1 à E4 en tests, puis développer (méthode de la référence, section 12).
- **Repo nettoyé le 2.12.2026 (D-038) :** il ne garde que le produit. L'outillage Python des niveaux 2 et 3 (scripts, tests, hooks, CI) est retiré ; il reste dans l'historique git.

Avant la référence produit, du 30.11 au 2.12.2026 : socle du projet, studio de dev, carte des 343 caves, puis plusieurs positionnements (bureau du vigneron, fiches et newsletters) abandonnés au profit des réservations. Le détail est dans le journal plus bas et dans [[decisions]].

## Prochaines actions
**Agents**
- [ ] **Pile technique** du produit : trancher et noter au registre (proposition de la référence, section 12 : application web pensée pour le téléphone, hébergée sur Vercel ; base de données gérée en Europe, cloisonnée par cave). Créer la CI avec le premier code.
- [ ] **Livraison 1 :** `planificateur` sur E1 à E4 (exemples vérifiables tirés des critères d'acceptation), puis `codeur` et `verificateur`, epic par epic.
- [ ] **Vérifier tôt** (référence, section 10) : conditions et délai d'un compte WhatsApp professionnel, vérification de sécurité Google pour lire Gmail, prestataire de paiement avec Twint. Recherche seulement : aucune demande ne part au nom de Sam.

**Sam**
- [ ] **Réveiller la relecture Claude sur GitHub** (D-039) : ajouter le secret `CLAUDE_CODE_OAUTH_TOKEN`, 5 minutes, 0 $. Étapes : `docs/relecture-pr.md`.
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

### 02.12.2026 — Maquette du parcours vigneron (remplacée par D-036)
- Maquette « fiches et newsletters » au téléphone, puis D-033 et D-034 ; positionnement abandonné le soir même.

### 02.12.2026 — Skills tiers et étude de marché
- 11 skills tiers installés (D-031), dont 8 retirés depuis (D-038).
- Première étude de marché de Sam (D-027 à D-030), remplacée par la référence produit.

### 30.11.2026 — Niveaux 3 et 4 : carte des caves et entretiens préparés
- Recensement des 343 caves de l'annuaire Swiss Wine Valais (`caves/registre.csv`), carte segmentée, 8 fiches de caves. Guide d'entretien, retiré depuis (D-038).

- 30.11.2026 — Niveau 2 : studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord »), specs 001 et 002 (D-020 à D-023).
- 30.11.2026 — Niveau 1 : fiche Gilliard (cave étalon), `/fiche-cave`, `/decision`, `/fin-de-session` testés.
- 30.11.2026 — Cadrage : projet repris de zéro, vision, garde-fous (D-001 à D-015), socle sur GitHub.
