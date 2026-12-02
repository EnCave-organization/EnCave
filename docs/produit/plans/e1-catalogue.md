---
type: plan
epic: E1
maj: 2026-12-02
---

# Plan E1 — Catalogue d'offres

> Préparé par le `planificateur` le 2.12.2026, ajusté par le chef de cave. Source : [[produit/reference-encave]], section 6, et la maquette `docs/maquettes/app/e-offres.js`.

**But :** la cave décrit ses offres une fois, en base, cloisonnées par cave.

**Règle de Sam (2.12.2026) : aucune valeur codée en dur.** Une valeur vient soit de la base (la cave, ses réglages par défaut pour une nouvelle offre, son adresse), soit d'une règle métier écrite et documentée dans `src/domaine/`. Les données d'exemple passent par le seed (`src/db/seed.ts`), jamais par le code des écrans.

## Étapes et PR

| PR | Contenu |
|---|---|
| A | Tables (`caves`, `offres`, `offre_textes`, `offre_options`, `journal`), cloisonnement par cave (RLS forcée, rôle `encave_app`), règles métier `src/domaine/offres/`, accès aux données `src/db/offres.ts`, migrations au build, seed de la cave de démonstration |
| B | Écrans : liste des offres (À régler, Réservables, Archivées), fiche (créer, modifier, publier), dupliquer, archiver, remettre en service |
| C | E1.7 : l'IA propose l'allemand et l'anglais (OpenRouter), la cave relit |
| D | E1.8 dictée et E1.6 photos (stockage Vercel Blob) |

## Exemples vérifiables

Niveau : **D** règle pure, **B** base (Vitest sur Postgres réel), **P** parcours (Playwright à 390 px).

### Règles de gestion
| Exemple | Résultat attendu | Niveau |
|---|---|---|
| Publiée, 1 créneau à venir | réservable | D |
| Publiée, 0 créneau | non réservable, « publiée, sans créneau », dans « À régler » | D |
| Brouillon ou archivée | non réservable | D |
| Archiver une offre | `archivee_le` renseignée, la ligne existe toujours | B |
| Remettre en service | retrouve son statut d'avant | B |
| Saisie « 25,50 » ou « 25.5 » | 2550 centimes | D |
| Prix négatif ou texte | refusé, message en français | D |
| Publier avec FR, DE et EN relus | publiée | D |
| Publier avec DE proposé par l'IA, non relu | refusé : une langue reste à relire | D |
| « Publier sans cette langue » | publiée, DE retiré des langues publiées | D/B |
| Texte IA non relu | jamais montré au visiteur (`textesPublics`) | D |
| Modifier le français après relecture de DE | DE repasse « à relire » | D |

### Fonctionnalités
| Exemple | Résultat attendu | Niveau |
|---|---|---|
| E1.1 Créer (titre FR seul) | brouillon, dans « À régler » | B/P |
| E1.1 Dupliquer | brouillon « … (copie) », mêmes prix, options, textes | D/B |
| E1.2 Type hors des cinq | refusé | D/B |
| E1.3 Par personne ou forfait sans prix | publication refusée | D |
| E1.3 Gratuit ou sur devis | prix vide accepté (remis à vide) | D |
| E1.3 Tarif enfant 0 | « enfant gratuit », distinct de « pas de tarif enfant » | D |
| E1.4 min 6, max 4 ; min 0 | refusé | D |
| E1.4 Durée variable | durée vide acceptée | D |
| E1.4 Aucune langue parlée, ou langue inconnue | refusé | D |
| E1.5 Option sans nom ou à 0 CHF | refusée | D |
| E1.6 Nouvelle offre | lieu pré-rempli depuis l'adresse de la cave | B |
| E1.9 Nouvelle offre | confirmation, délai, annulation, durée, personnes repris des réglages de la cave | B |
| E1.10 Annulation gratuite 24 h, visite le 20.12 à 18:00 | gratuite le 19.12 à 17:59, plus à 18:01 | D |

### Cloisonnement entre caves (B)
| Exemple | Résultat attendu |
|---|---|
| Contexte A : lister | aucune offre de B |
| Contexte A : lire, modifier, archiver, dupliquer une offre de B | rien, « introuvable », B intacte |
| Contexte A : insérer avec `cave_id` de B | refusé |
| Aucune cave déclarée | 0 ligne (échoue fermé) |
| Toute table avec `cave_id` | RLS activée et forcée |
| `/cave/inconnue/offres`, offre de B sous l'adresse de A | 404 (P) |

## Hors périmètre
- Authentification et rôles (Better Auth) : fil à part. En attendant, le back-office vit sous `/cave/<slug>/` sans connexion, avec des données de démonstration seulement.
- Créneaux (E2), réservations (E3), paiement (E8), page visiteur (E5).
- « Plus tard » de l'epic : codes promo, tarifs saisonniers, forfaits en plusieurs étapes.

## Risque principal
Un accès à la base qui oublie de déclarer la cave, ou qui passe par un rôle qui contourne la RLS. Parade : un seul point d'entrée `avecCave()`, qui bascule sur le rôle `encave_app` (sans contournement), et les tests de cloisonnement.
