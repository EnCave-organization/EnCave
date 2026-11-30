---
name: compte-rendu-entretien
description: Transforme les notes ou la transcription d'un entretien avec une cave en compte-rendu, met à jour la fiche de la cave et les hypothèses H-01 à H-04. À utiliser quand Sam envoie des notes d'entretien, dit « compte-rendu d'entretien avec… » ou lance /compte-rendu-entretien.
---

# Compte-rendu d'entretien

Entrée : les notes de Sam (texte, photo de notes, transcription de vocal) et le nom de la cave.

## Étapes
1. **Retrouve la fiche** de la cave dans `caves/`. Si elle n'existe pas, crée-la d'abord avec `/fiche-cave`.
2. **Copie le modèle** `docs/entretiens/modele-compte-rendu.md` en `docs/entretiens/AAAA-MM-JJ-<nom-du-fichier-de-la-fiche>.md` et remplis-le **uniquement avec ce que les notes disent**. Ce qui manque : `inconnu`. Garde les mots exacts de la cave entre guillemets.
3. **Verdict par hypothèse** (confirme, infirme, nuance) pour cette cave, avec la phrase des notes qui le justifie. Pas de verdict sans phrase.
4. **Mets à jour la fiche** : `statut: entretien-fait` (ou `pilote` si la cave a dit oui à l'essai), `dernier_contact`, et 2 à 4 puces dans « Notes de Sam ». Remplace les « besoins probables » contredits par l'entretien, en gardant la trace (« infirmé en entretien le … »). Puis `python3 scripts/caves.py`.
5. **Mets à jour `docs/hypotheses.md`** : pour H-01 à H-04, la colonne « Comment on la teste » donne le décompte (« 2 entretiens : 2 confirment ») ; statut `en test` dès le premier entretien, `confirmée` ou `infirmée` seulement après au moins 3 entretiens qui vont dans le même sens.
6. **Si la cave accepte l'essai de deux semaines**, crée `docs/entretiens/essai-<cave>.md` avec le journal décrit dans `docs/niveau-4.md` (étape 2), et ajoute la prochaine action dans `docs/progression.md`.
7. **Résume à Sam en 3 lignes** : ce qui l'occupe le plus, ce qu'elle donnerait en premier, sa réponse à l'essai.

## Règles
- Jamais de téléphone, d'email ni de nom de client final dans le repo. Le nom de la personne rencontrée seulement s'il est déjà public sur le site de la cave.
- Rien d'inventé : un entretien mal noté vaut mieux qu'un entretien embelli.
- Aucun message à la cave : les suites (remerciement, proposition) sont des brouillons pour Sam (D-012).
