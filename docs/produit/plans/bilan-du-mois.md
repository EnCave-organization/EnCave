---
type: plan
maj: 2026-12-26
---

# Plan E4.8 : l'e-mail du bilan du mois

> Écrit par le `planificateur` le 26.12.2026. Maquette validée par Sam (D-158) : `docs/maquettes/bilan-du-mois/`. Une seule PR.
> **But :** le soir du 1er, chaque cave validée reçoit d'EnCave le bilan du mois écoulé, rendu comme la maquette, une seule fois, et peut l'arrêter dans Réglages, Messages.

## Tranché
- **Déclenchement :** la tâche du soir existante. Mois visé : celui d'avant `dateLocale(maintenant)`, en heure suisse. Rattrapage les 2 et 3 du mois ; au-delà, rien ne part.
- **Jamais deux fois :** une ligne `messages_cave` de type `bilan`, `jour` = premier jour du mois visé, `onConflictDoNothing` sur la contrainte `messages_cave_resume_jour`.
- **Seul le mois précédent est visé,** jamais plus ancien. Une cave ouverte ce mois-ci n'a pas de bilan (`refusMois`).
- **Mois presque vide :** aucune ligne créée.
- **Chiffres figés** à la préparation, dans `details` (des nombres, aucun nom). Une reprise envoie les mêmes.
- **Expéditeur :** « EnCave », adresse `EMAILS_EXPEDITEUR`, pas de « répondre à ». **Destinataire :** `caves.email`, comme les alertes.
- **Arrêt :** colonne `caves.bilan_du_mois boolean not null default true`, une case « Bilan du mois, le 1er » dans le groupe « Ce que la cave reçoit par e-mail ». Pas dans le tableau `alertes` : son défaut utiliserait la nouvelle valeur d'enum dans la même transaction, ce que Postgres refuse.
- **Lien pour arrêter :** dans le pied, « Réglages, Messages » mène à `/cave/<slug>/reglages/messages`, derrière la connexion. Seul écart avec la maquette.
- **Bloc assistant :** affiché si `cave.assistantActif`, sinon absent sans le dire.
- **Cave pas validée :** aucun bilan. **Démonstration :** préparé, puis `configPourCave` l'envoie à l'adresse de test ou le simule.
- **E-mail refusé :** repris par la tâche du soir, 3 tentatives, puis compté dans l'alerte à Sam. Rien dans « À faire ».

## Étapes
1. **Rendu pur**, `src/domaine/bilan/courriel.ts` : `chiffresCourriel(bilan, { assistant })` (« pas compté » vaut caché), `composerBilan(chiffres)` rend le modèle ou `null` (le `composer` de la maquette, seuil 3), `rendreBilan(modele, { caveNom, lien, lienReglages })` rend un `MessageRendu` : tableaux, styles en ligne, aucune image. Couleurs `COULEURS_COURRIEL` et leurs équivalents sombres, vérifiés contre `src/styles/tokens.css`. Durée « 2 h 10 », en jours au-delà de 48 h. Titre « Bilan de juin 2027 », « Bilan d'août 2027 », ou « Ton premier bilan, du 17 au 31 août 2027 ».
2. **Migration additive 0028 :** `ALTER TYPE type_alerte ADD VALUE 'bilan'` et la colonne. `TYPES_ALERTE` ne bouge pas ; `TYPES_MESSAGE_CAVE = [...TYPES_ALERTE, "bilan"]` alimente le `pgEnum`.
3. **Préparer :** `preparerBilan(cave, maintenant, b)` dans `src/db/bilan.ts`. Sort si le jour dépasse 3, si la cave n'est pas validée, si `bilanDuMois` est faux, si `refusMois` refuse, si la ligne existe déjà ; ces sorties passent avant tout calcul. Appelée dans `soirPourToutes` entre `preparerSoir` et `envoyerPourCave`, dans son propre `try/catch` : une erreur compte un échec et n'empêche pas les rappels.
4. **Envoyer :** `rendreCave` rend les lignes `bilan` depuis `details` et les sort de sa requête de réservations par `jour`. Un nom d'expéditeur facultatif dans `Pret`. Bouton vers `/cave/<slug>/reservations`.
5. **Réglage :** la case, l'action, `enregistrerReglagesMessages` avec `bilanDuMois?: boolean` (absent : inchangé).
6. **Docs :** référence (E4.8 en place), `prochains-sujets.md` (ligne retirée), README de la maquette.

## Tests
**Rendu**
1. Bon mois de la maquette : sujet « Juin : 14 réservations arrivées sans appel », aperçu, lignes 8, 5, 9 (« Dont 6 sans rien changer »), « 2 h 10 », 84.
2. Même mois, assistant coupé : le mot « assistant » n'apparaît ni dans le HTML ni dans le texte.
3. Premier mois, ouverte le 17 août : titre daté, aucun chiffre sous 3.
4. Petit mois (2 en ligne, 5 prises, 4 visites, 13 personnes) : grand chiffre 4, sujet « Novembre : 4 visites, 13 personnes attendues ».
5. 2 en ligne et 2 visites : `null`.
6. Délai sur 2 réponses : pas de ligne. « Pas compté » : ligne absente, jamais 0.
7. Avril, août, octobre : « Bilan d'avril 2027 ».
8. Nom de cave `<b>&` : échappé. Ni `<img`, ni `var(` ; contient `prefers-color-scheme:dark`.
9. Version texte du bon mois : celle de la maquette, avec les deux adresses.

**Base**
10. 1er juillet 17:00 UTC, 3 réservations du site en juin : une ligne `bilan`, `jour` 2027-06-01.
11. Relancée le même soir puis le 2 : une ligne, un envoi.
12. Absente le 1er, lancée le 2 : part. Lancée le 4 : rien.
13. 31 mars 22:30 UTC (1er avril suisse) : bilan de mars.
14. Cave ouverte ce mois-ci : rien.
15. Mois sous le seuil : aucune ligne, compteurs inchangés.
16. `bilanDuMois` faux, ou cave `en_attente` : aucune ligne.
17. Démonstration en réel : adresse de test et sujet préfixé ; sans adresse de test : simulé.
18. `de.nom` vaut « EnCave », pas de réponse à ; une alerte du même lot garde le nom de la cave.
19. Brevo refuse : échec, repris le lendemain avec les mêmes chiffres, arrêté à 3 tentatives, compté dans l'alerte à Sam.
20. `preparerBilan` lève une erreur : les rappels partent, un échec est compté.
21. Deux caves : chacune ne compte que ses réservations.
22. Réglage décoché, recoché, champ absent : faux, vrai, inchangé.
23. `envois-caves.test.ts` passe sans modification.
24. e2e 390 px : la case est visible, cochée par défaut, et tient après rechargement.

## Fini quand
Tests, lint, types et e2e verts ; les chiffres de l'e-mail égalent ceux de `pnpm cave:bilan` pour le même mois ; captures claires et sombres regardées.

## Hors périmètre
Tableau de bord, colonne `formule`, désabonnement à un clic, bilan par WhatsApp, aperçu dans l'application, renvoi à la main, bilan dans « À faire », e-mails en réel.

## Accepté sans le corriger
Un formulaire de réglages resté ouvert réenregistre l'ancienne case, comme les autres champs. Trois soirs sans tâche : pas de bilan ce mois-là.

## Risque principal
Le rendu dans de vraies boîtes : Outlook avec les tableaux, Gmail en sombre. Ni la maquette ni les tests ne le prouvent. À regarder dans la boîte de test avant le passage en réel.
