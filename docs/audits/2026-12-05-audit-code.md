---
type: audit
date: 2026-12-05
methode: ponytail-audit et ponytail-debt (plugin ponytail v5.3.3, D-107)
---

# Audit du code, 5.12.2026

Tout le code a été relu : `src/db`, `src/connecteurs`, `src/domaine`, `src/lib`, `src/composants`, `src/app`, `scripts`. Une seule zone a été laissée de côté : l'assistant (`src/app/cave/[slug]/assistant/`), qu'un autre thread refait en ce moment.

**Charge supposée :** quelques caves pilotes, quelques dizaines de réservations par jour chacune, sur Vercel (plusieurs serveurs peuvent traiter deux demandes au même instant).

## En bref

- **Le cloisonnement entre caves est solide.** Aucune faille trouvée : une cave ne peut ni lire ni écrire les données d'une autre, même en changeant l'adresse ou un identifiant. Chaque action vérifie le rôle de la personne connectée.
- **Le cœur métier est bien testé** : 922 tests unitaires et 118 parcours au téléphone, tous verts avant le refactor.
- **Dette « shortcut » (ponytail-debt) :** aucun raccourci marqué, aucun `TODO`. Registre vide.
- **Ce qui reste à corriger :** des cas rares mais réels autour de l'argent et des envois en double (liste ci-dessous). Ils changent le comportement de l'application, donc ils ne sont pas dans cette PR, qui ne fait que simplifier.

## Fait dans cette PR (aucun changement visible)

| | Quoi | Lignes |
|---|---|---|
| 1 | 11 fonctions jamais appelées retirées, avec leurs tests (`estReservable`, `textesPublics`, `annulationGratuite`, `offreDuCreneau`, `pasSuivant`, `differenceJours`, `compterATraiter`, `lireAccords`, `paiementsDe`, `listerReservations`, `limiteAtteinte`) | −80 |
| 2 | Une seule vérification d'e-mail au lieu de deux (`emailValide`) | −6 |
| 3 | `majuscule` écrite une fois au lieu de six | −5 |
| 4 | Le format « 5 déc., 14:30 » défini une fois (`FORMAT_INSTANT`) au lieu de trois | −2 |
| 5 | La durée côté visiteur reprend `libelleDuree` | −6 |
| 6 | `estUuid` une fois au lieu de cinq ; `parJeton` et `estJeton` une fois au lieu de deux | −15 |
| 7 | Le contrôle « revenir vers un écran de la même cave » une fois au lieu de trois (la copie des créneaux était la plus faible : elle refuse maintenant aussi `..` et `\`) | −9 |
| 8 | Les petits relais `cave()` qui ne faisaient que passer l'appel, réduits à une ligne | −12 |
| 9 | La tâche du soir compare son secret en temps constant, comme la porte des demandes (`src/app/api/secret.ts`) | 0 |
| 10 | Le compteur des Demandes était lu deux fois à chaque page (menu et barre d'onglets) : une seule lecture | 0 |
| 11 | La liste des langues à relire n'est plus écrite deux fois dans `verifierPublication` | −4 |

**Mesure de navigation (390 px, local, `scripts/mesurer-navigation.mjs`, 3 séries chacun) :** médianes de 125 à 131 ms avant, de 116 à 134 ms après. Pas de différence mesurable, budget de 300 ms tenu.

**Tests après le refactor :** 916 tests unitaires (6 retirés avec le code mort) et 119 parcours au téléphone, tous verts.

## Corrigés le 6.12.2026, sur la même branche (demande de Sam)

Les 16 points ci-dessous sont corrigés, chacun avec un test qui échoue si le bug revient (`Audit du 5.12.2026` dans les noms de tests, et `tests/e2e/audit.spec.ts`). Pour les courses entre deux requêtes (n° 3 paiements tardifs, 7, 9), le test ne reproduit pas la course à coup sûr : la correction tient par construction (verrou ou requête unique).

- Tests : 990 unitaires et 128 parcours au téléphone, tous verts. Vérificateur : OK pour merge.
- Campagne de la secrétaire de cave sur la branche lancée en local : 16 sur 16 corrigés ou couverts par les tests, aucune régression ([[tests-metier/2026-12-06-campagne-audit]]). Deux retours corrigés dans la foulée : le second toucher sur « Inscrire » montre la réservation sans erreur, et la liste des réservations affiche le trop-perçu.
- Le n° 6 ajoute une colonne `paiements.cible` (migration `0018_cible_remboursement`).

## Les 16 constats

Classés du plus grave au moins grave. Chacun a un cas concret.

### Argent et places

1. **Un paiement Stripe tardif peut être remboursé deux fois dans les comptes** (`src/db/paiements.ts`, `confirmerPaiementStripe`). Stripe prévient deux fois (webhook et retour du visiteur). Si la réservation avait été annulée entre-temps, chaque appel ajoute un encaissement et un remboursement. Le relevé du mois affiche alors de l'argent gardé qui a été rendu. Correction : 4 lignes, plus un test.
2. **La tâche du soir peut annuler une réservation qui vient d'être payée** (`libererPaiementsExpires`). Elle n'exige pas que la réservation soit encore « à payer » au moment d'écrire. Et la page Stripe reste ouverte 31 minutes alors que les places ne sont tenues que 15 minutes. Correction : une condition dans la requête, plus une marge de temps.
3. **Deux réservations peuvent prendre les mêmes places** quand deux offres sont incompatibles (même salle) ou quand deux visiteurs paient en retard au même instant. Le verrou porte sur une seule offre. Correction : verrouiller la cave (1 à 2 lignes, déjà fait ailleurs dans `agendas.ts`).
4. **Un trop-perçu disparaît après un remboursement partiel** (`src/domaine/paiement/regles.ts`, `etatEncaissement`). Un groupe paie 150, le total tombe à 100, la cave rend 20 : l'écran dit « payé » alors que 30 CHF sont encore dus au visiteur.
5. **La liste des réservations dit « Payé » pendant qu'un remboursement est en route**, alors que la fiche dit le contraire. La même règle est écrite deux fois, une en SQL et une en TypeScript.
6. **Un remboursement peut viser le mauvais paiement Stripe** quand une réservation a été payée deux fois. Correction : retenir le paiement visé au moment où l'on crée la ligne de remboursement.

### Envois en double

7. **La même réponse de l'assistant peut partir deux fois** (`expedierReponses`) si deux e-mails arrivent ensemble. Correction : la même requête unique que `envoyerPourCave`.
8. **Deux touchers sur « Inscrire » créent deux réservations** depuis une demande (`inscrireDepuisDemande`) : trois transactions au lieu d'une.
9. **Les rappels du soir peuvent partir deux fois** si Vercel lance la tâche deux fois. Correction : une ligne de verrou.

### Écrans

10. **Une adresse piégée fait planter des pages**, dont la page de réservation publique et la connexion : `?erreur=__proto__` affiche une page d'erreur. Correction : un petit outil de lecture des messages, utilisé aux 16 endroits concernés.
11. **Le logo de la cave peut encore faire planter Safari** avec une grande photo d'iPhone : le bug déjà corrigé pour les photos d'offre, mais pas pour le logo. Correction : réutiliser `reduire-photo.ts`.
12. **La page Équipe affiche n'importe quel texte de l'adresse comme message d'erreur** (`?erreur=…`), ce qui permet une fausse alerte EnCave. Les autres écrans passent par des clés.
13. **Un même numéro crée deux visiteurs** : « +41 (0)27 746 12 34 » et « 027 746 12 34 » ne sont pas reconnus comme le même. La langue retenue du visiteur se perd.
14. **Un jour pris dans Outlook est proposé à la saisie, puis refusé.** La règle « ce créneau est-il encore libre ? » est écrite de cinq façons qui ne s'accordent pas.
15. **Les émojis se cassent dans les fichiers d'agenda** (« Famille Dupont 🍷 » devient « �� » dans Google ou Outlook) : la coupe des longues lignes tombe au milieu d'un caractère.

### Tests qui manquent

16. **Aucun test ne vérifie que chaque action serveur contrôle l'accès.** Aujourd'hui toutes le font. Un test qui lit chaque fichier `"use server"` et vérifie l'appel à `exigerAccesAction` empêcherait un oubli dans un futur epic.

## Plus tard (simplifications sans urgence)

- `src/app/cave/[slug]/offres/fiche.tsx` (700 lignes, 14 états) mélange la création pas à pas et la modification ; `agenda/page.tsx` construit trois vues dans une seule fonction. À couper par rôle quand on y retouche.
- Deux convertisseurs d'heure suisse dans `calendrier/heure.ts`, qui ne réagissent pas pareil au changement d'heure du printemps.
- La règle d'annulation gratuite est écrite trois fois (lien du visiteur, remboursement).
- Six petites fonctions qui écrivent au journal, presque identiques.
- Chaque calcul de créneaux lit tout l'historique des réservations de la cave : sans effet aujourd'hui, à borner quand une cave aura une saison derrière elle.
- Petits écarts de texte : « 2 n'a pas pu être lu » (pluriel), séparateur des milliers absent sur les montants ronds (« 1250 CHF »).

**Non vérifié :** l'assistant (exclu), l'animation de la landing, le CSS, la qualité de l'allemand et de l'anglais des messages.
