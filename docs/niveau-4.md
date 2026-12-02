---
type: plan
niveau: 4
maj: 2026-12-02
---

# Niveau 4 — Le premier agent pour une cave : le plan

> **Plan revu le 2.12.2026 (D-029).** L'étude de marché de Sam ([[etude-marche-2026-12]]) remplace les entretiens de découverte par des preuves en ligne. Le plan ci-dessous, sous « Le nouveau plan », fait foi. L'ancien plan (entretiens, puis essai à la main) est gardé plus bas pour mémoire : le guide d'entretien resservira pour la vente (niveau 7).

## Le nouveau plan (2.12.2026)
> Terminé quand : **100 mini-audits prêts à envoyer**, chacun avec une fiche de la cave traduite en allemand, et un échantillon de 10 relu par Sam sans correction de fond.
> Aucune cave n'est contactée à ce niveau. L'envoi, c'est le niveau 5, au nom de Sam.

| # | Étape | Qui | Terminée quand |
|---|---|---|---|
| 1 | **Liste des 100 caves de la cible** (D-027) : depuis `caves/registre.csv`, les caves avec site, puis nombre d'avis Google (5 à 100) via Treg, newsletter et allemand relevés sur le site | Agents (`treg` pour les avis, environ 0,2 $) | 100 caves dans un fichier de cibles, chaque critère sourcé |
| 2 | **Le mini-audit** : modèle d'une page (ce que le site fait bien, ce qui manque : newsletter, allemand, réservation), écrit pour un vigneron | Agents | Modèle validé sur 3 caves |
| 3 | **Le premier agent** : depuis le site d'une cave, il produit le mini-audit et traduit une fiche de vin en allemand dans le ton de la cave. Construit avec le studio, dans le repo produit (D-018) | Studio de dev | L'agent tourne sur les 100 caves |
| 4 | **Relecture** de 10 audits tirés au hasard | Sam | 10 audits acceptés sans correction de fond |

Ensuite : niveau 5 (Sam envoie, seuil de 10 réponses), niveau 6 (démonstrateur complet pour 5 caves, viser les Caves ouvertes du printemps 2027). Voir la roadmap dans [[progression]].

---

## L'ancien plan (30.11.2026, remplacé par D-029)

> Terminé quand : **une vraie cave l'utilise chaque semaine** (`docs/progression.md`).
> Principe : rien n'est codé avant qu'une cave ait dit oui et qu'on ait fait le travail à la main (H-03, garde-fou 3).

## Les 4 étapes
| # | Étape | Qui | Terminée quand | Prêt ? |
|---|---|---|---|---|
| 1 | **Entretiens** avec 4 caves, avec le [[guide]] | Sam (prise de contact et entretien), agents (préparation, comptes-rendus) | 4 comptes-rendus dans `docs/entretiens/`, H-01 et H-02 mises à jour | Oui : guide, modèle de compte-rendu, proposition et brouillons ([[premieres-caves]]) |
| 2 | **Essai à la main, deux semaines**, avec une cave d'accord, sur la tâche qu'elle a classée en premier | La cave envoie des vocaux ; un thread prépare le travail ; Sam relit et renvoie ; la cave valide | 2 semaines tenues, mesures ci-dessous relevées | Protocole ci-dessous ; le contenu dépend de la tâche choisie |
| 3 | **Bureau du vigneron v0** : un agent pour cette seule tâche, avec validation humaine à chaque sortie | Studio de dev, dans un repo produit séparé (D-018) | L'agent fait ce que Sam faisait à la main pendant l'essai, au moins aussi bien | Non : attend la tâche choisie |
| 4 | **Usage chaque semaine** pendant un mois | La cave | 4 semaines d'affilée avec au moins une tâche validée | Non |

## Étape 2 : l'essai à la main (protocole)
1. **Canal :** celui que la cave utilise déjà (WhatsApp, SMS ou mail), noté pendant l'entretien. On n'installe rien chez elle (garde-fou 5).
2. **Aller :** la cave envoie une note vocale ou un message (« réponds au groupe de samedi », « facture pour Dupont, 2 cartons de Petite Arvine »).
3. **Travail :** Sam colle le message dans un thread du Project ; le thread prépare le résultat (mail, facture, post, réponse) à partir de la fiche de la cave et de ce qu'elle a déjà envoyé.
4. **Retour :** Sam renvoie le résultat à la cave, qui répond « ok » ou corrige. Ce qui part à un client part depuis la cave, jamais depuis EnCave, et toujours après son ok.
5. **Journal :** chaque demande est une ligne dans `docs/entretiens/essai-<cave>.md` (date, demande, temps pour rendre, accepté tel quel ou corrigé, et quoi).

**Mesures (H-03 et H-04) :**
- nombre de demandes par semaine (est-ce qu'elle s'en sert ?) ;
- part acceptée sans correction (qualité) ;
- délai entre la demande et le retour ;
- temps gagné, estimé par la cave à la fin (« combien d'heures ça vous a évité ? ») ;
- à la fin : « Vous continueriez ? À quel prix ? »

**Données :** on ne garde dans le repo que le journal (sans nom de client final, sans téléphone ni email). Les contenus avec des données de clients restent dans les messages de la cave.

## Ce qui attend Sam
- Choisir les caves à contacter et envoyer les messages ([[premieres-caves]]).
- Faire les entretiens et envoyer ses notes au Project.
