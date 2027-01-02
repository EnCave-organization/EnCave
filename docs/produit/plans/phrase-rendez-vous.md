---
type: plan
epic: E1, E2
statut: fait
maj: 2026-12-30
---

# L'offre dit ses rendez-vous en une phrase

**But :** à la place d'un compte (« 6 créneaux par semaine »), la cave lit ses jours et ses heures, pour qu'une grille mal cochée se voie. Sujet choisi par le `directeur-produit` le 30.12.2026, d'après le retour de Sam du 28.12.2026. Aucun nouvel écran, champ, requête ni migration.

## La fonction
`src/domaine/calendrier/phrase-rendez-vous.ts`, pure, sans zod (le navigateur l'utilise) :
`phraseRendezVous({ mode, horaires, dates, capacite }, aujourdhui): string | null`. `null` : rien à dire, l'écran garde son message d'aide. Réutilise `heureParlee`, `quandParle`, `majuscule` (D-197) et `JOURS_SEMAINE`. Le mode commande : en mode dates, les horaires restés en base sont ignorés, et l'inverse. Sur demande : `null`.

**Créneaux réguliers**
1. Écarter doublons et valeurs invalides ; l'ordre d'entrée ne compte pas.
2. Les jours qui ont exactement les mêmes heures forment un groupe, rangés par leur premier jour. Une phrase par groupe.
3. Les jours : sept, « tous les jours » ; trois de suite ou plus, « du mardi au samedi » ; sinon « le vendredi et le samedi ». « Du lundi au mercredi et le vendredi ». Pas de boucle du dimanche au lundi.
4. Les heures : « à 10 h », « à 10 h et à 16 h », « à 10 h, à 14 h et à 16 h 30 ».
5. La capacité à la fin : « Jusqu'à 8 personnes à chaque fois. », « 1 personne à chaque fois. », rien si elle est vide.
6. Au-delà de cinq lignes à 390 px (constante du domaine, 230 caractères, mesurés ; à trois lignes, une seule heure mal cochée suffisait à la cacher) : « 14 rendez-vous par semaine, du mardi au dimanche. », puis la capacité. Les jours suivent la règle 3 : une plage ne couvre jamais un jour fermé.

**Dates :** même jour à deux heures, « Samedi 9 janvier à 15 h et à 18 h. » ; une seule date à une seule heure, « Jusqu'à 8 personnes. » Seulement celles qui ont une heure et ne sont pas passées. « Samedi 9 janvier à 18 h. » ; « 3 dates, la première samedi 9 janvier à 18 h. » Toutes passées : « La date est passée. » ou « Toutes les dates sont passées. », sans capacité.

## Où
- Étape 4 d'une offre (`creneaux-saisie.tsx`, deux `ec-well`), `phrase ??` messages actuels.
- Récapitulatif (`fiche.tsx`, `creneauxRecap`) : `capacite: null`, « Le déroulement » la dit déjà. Le préfixe « Créneaux réguliers · » reste.
- Premiers pas (`resume-creneaux.ts`) : la phrase, puis « Le premier rendez-vous finit à 11 h. » La durée n'y est plus : l'heure de fin la dit.
- Disponibilités : la phrase dans un `ec-well` sous la grille et sous la liste ; la consigne devient « Coche les heures de chaque jour. »
- Retirer `creneauxParSemaine` s'il ne sert plus.

## Tests
- **Fonction, réguliers :** groupes ; plage de trois jours ; deux jours de suite sans plage ; sept jours ; plage et jour isolé ; lundi, samedi, dimanche ; trois heures dont 09:05 ; un trou dans la grille se voit ; ordre et doublons ; valeurs invalides ; capacité 1, null, NaN, 0 ; forme courte ; forme courte sans le vendredi, qui ne dit jamais « du mardi au dimanche » ; rien à dire ; espaces insécables.
- **Fonction, dates :** une ; plusieurs en désordre ; passées ignorées ; toutes passées ; aujourd'hui et demain ; 1er janvier et changement d'année ; sans heure ; même jour à deux heures ; horaires restés en base.
- **Écrans :** `premiers-pas.test.ts`, `creneaux-saisie.test.tsx` (heure sans jour absente de la phrase, capacité vide), `offres.spec.ts`, `inscription.spec.ts`, `calendrier.spec.ts`. À 390 px, la phrase la plus longue tient en cinq lignes et rien ne déborde.

## Hors sujet
La grille, la liste des offres, l'agenda, la page du visiteur, renommer « créneau » ailleurs, l'allemand du back-office.
