---
type: plan
epic: section 9
maj: 2026-12-27
statut: fait
---

# Plan : fermer le compte d'une cave

> Seconde moitié du sujet 7 de [[produit/prochains-sujets]], après [[produit/plans/export-donnees]]. Une commande du chef de cave, aucun écran.

**But :** `pnpm cave:fermer <slug> <dossier hors du dépôt> [--confirmer]` exporte la cave puis l'efface, sans rien laisser de personnel et sans toucher la cave voisine. Sans `--confirmer`, elle liste seulement.

## Choix

| Sujet | Choix | Raison |
|---|---|---|
| Ligne `caves` | Gardée, vidée : `id` et `creeeLe` restent, nom « Cave fermée », slug `fermee-<id>`, tout le reste remis à sa valeur de départ | Presque toutes les tables pointent sur elle en `on delete restrict`, dont le journal ; `caves` n'a aucune règle de suppression |
| État | Nouvelle valeur `fermee` de `caves.validation` | La colonne est un texte sans contrainte (migration 0022). Le code teste `=== "validee"` : page publique, module, envois, bilan et WhatsApp se ferment seuls |
| Slug et fiche du registre | Libérés | Le slug contient le nom. La cave qui revient retrouve son adresse et sa fiche ; son identité repasse par la validation (D-125). Fermée alors qu'elle était suspendue ou refusée : la fiche du registre visée reste au journal, et la prochaine inscription attend une validation |
| Tâche du soir | `pourChaqueCave` saute les caves fermées | Rien à changer pour le bilan (`validee`). `/valider` ne montre pas les caves fermées, mais relit leurs refus passés |
| Journal | Lignes gardées (objet, action, date), `auteur` vidé, `details` remis à `{}`, sauf la fiche visée par un refus ou une suspension encore en vigueur | `auteur` porte « Nom <e-mail> », `details` des e-mails, des numéros et du texte libre |
| Trace de la fermeture | Une ligne `cave_fermee` : lignes effacées par table, version et date des conditions acceptées | La preuve de l'effacement et du contrat, sans nom |
| Comptabilité | Rien ne reste en base. Les paiements partent dans l'export et restent chez Stripe, sur le compte de la cave | EnCave n'encaisse rien et ne prend pas de commission : ce sont les pièces de la cave. À faire relire par le juriste |
| Argent en route | Refus tant qu'un remboursement est `en_attente` ou qu'une page de paiement Stripe peut encore encaisser (31 minutes après le délai de 15), même si la réservation est annulée | La tâche du soir le règle seule. Après la fermeture, plus personne ne rembourse |
| Visites à venir, messages pas encore partis (en file, ou en échec avec des essais restants), remboursements échoués | Listés, pas bloquants | La cave continue avec son carnet. Annuler écrirait aux visiteurs |
| Équipe | Membres et retraits supprimés. Sessions et codes supprimés pour les adresses qui n'ont aucune autre cave | Une personne de deux caves garde sa session pour l'autre. Refait après la validation, si ses deux caves ferment en même temps |
| Photos (Vercel Blob) | Supprimées par préfixe `caves/<id>/`, après la validation en base | L'identifiant reste : une relance finit le travail |
| Stripe, WhatsApp, agendas, Brevo | Liste affichée, à faire à la main | Agir chez un tiers revient à Sam ; le compte Stripe appartient à la cave |
| Cave de démonstration | Refusée | Fictive, elle a sa propre remise à zéro |
| Accord d'un visiteur effacé | Supprimé par `cave:effacer-visiteur` | La preuve justifie un envoi ; il n'y a plus personne à qui écrire |

## Déroulé avec `--confirmer`
Une seule transaction, en lecture répétable. Tout passe ou rien.
1. Verrou `for update` sur les offres, puis sur la ligne de la cave (ordre de D-126) : aucune réservation ne s'ajoute pendant la fermeture.
2. Refus : démonstration, argent en route, photos sans stockage configuré.
3. Lecture de l'export (celle de `exporterCave`) et écriture des fichiers JSON.
4. Suppressions sous `encave_app`, chacune avec `where cave_id`.
5. Hors du rôle applicatif, toujours filtré sur la cave : accords, retraits, journal, sessions, codes.
6. Contrôle avant de valider : toute table qui porte `cave_id`, lue dans `information_schema`, compte 0 ligne pour cette cave, sauf `caves` et `journal`. Sinon tout s'annule et le message nomme la table.
7. Après la validation : photos, un second comptage, ligne `caves` comprise (une écriture en cours échappe à l'instantané), puis la liste « à faire à la main ».

Une cave déjà fermée se relance avec `fermee-<id>` : même chemin.

## Ce que montre la liste
Nom, identifiant, lignes par table, équipe (dont membres d'une autre cave), visites à venir (dont payées en ligne), messages en file, ce qui bloque, dernier téléchargement de ses fichiers par la cave et réservations changées depuis, Stripe, WhatsApp, agendas reliés, flux d'agenda, photos. Aucun nom de visiteur.

## Fichiers
- `src/db/fermeture.ts` : `fermerCave`, `TABLES_EFFACEES`. La ligne vidée est typée sur toutes les colonnes de `caves` : une colonne ajoutée casse `pnpm typecheck` tant qu'elle n'y est pas.
- `src/db/fermer-cave.ts` : la commande. `package.json` : `cave:fermer`.
- `src/db/donnees-cave.ts` : lecture et écriture de l'export sorties de `exporterCave` ; `effacerVisiteur` supprime les accords.
- `src/db/schema.ts` : `fermee`. `src/db/soir.ts` : saute les caves fermées.
- `src/connecteurs/vercel-blob/stockage.ts` : supprimer un dossier.
- `src/db/migrations/0029_fermeture.sql` : une règle de suppression sur `retraits_equipe`. Elle ajoute, rien d'autre.
- `scripts/terrain-essai.sh` : `fermer`, comme `valider`.

## Tests
**La liste**
1. Sans `--confirmer` : comptes par table, visites à venir, équipe, hors base ; la base ne change pas, aucun fichier, rien au journal.
1 bis. Un message en échec compte parmi les messages en file tant qu'il lui reste des essais.
2. Cave inconnue, dossier dans un dépôt Git ou non vide : refus avant toute lecture.
3. Cave de démonstration : refus même avec `--confirmer`.
4. Un remboursement `en_attente` : refus, rien d'effacé, aucun fichier. Pareil pour une réservation `a_payer` encore tenue. Une `a_payer` expirée et un remboursement échoué ne bloquent pas.
   - 4 bis. Réservation annulée ou déjà payée, page Stripe ouverte depuis 45 minutes : refus. Depuis 47 minutes : permis.
5. Le 31.12 à 23:30 UTC, la visite du 31.12 n'est plus « à venir », celle du 01.01 l'est.
6. Aucun téléchargement : « jamais ». Un téléchargement puis une réservation : « 1 depuis ».
7. Des photos et pas de stockage : refus avant tout.

**La fermeture, caves A et B**

8. Toute table qui porte `cave_id` est dans `TABLES_EFFACEES`, ou c'est `caves` ou `journal`.
9. Toute table qui porte `cave_id`, sauf `caves`, a une règle qui permet de supprimer (`pg_policies`).
10. Avant, la cave A a au moins une ligne dans chaque table publique, sauf `registre_caves`, `modeles_offre` et `limites_acces`.
11. Après, 0 ligne de A partout, sauf `caves` et `journal`.
12. Après, aucun nom, e-mail, téléphone, compte Stripe, numéro WhatsApp, adresse d'agenda, slug ni texte libre de A dans aucune table publique, hors registre public.
13. La ligne `caves` : `id` et `creeeLe` gardés, slug `fermee-<id>`, « Cave fermée », `fermee`, fiche du registre libérée.
14. Journal : autant de lignes qu'avant, plus une. Auteur et détails vides partout, sauf `cave_fermee`, qui porte les comptes (et le cas 27 bis).
15. Export : un fichier par table ; autant de lignes exportées qu'effacées ; aucun secret, rien de B.
16. La cave B est identique avant et après, toutes tables comprises.
17. Claire, d'A seulement : session et codes supprimés. Paul, d'A et de B : session gardée, elle n'ouvre que B. Un ancien retiré d'A : session supprimée.
18. L'ancien slug ne trouve plus rien : cave, page publique, flux d'agenda. Ni le compte Stripe, ni le numéro WhatsApp.
19. Une nouvelle cave prend la même fiche et le même slug ; elle ne voit rien d'A.
20. La tâche du soir saute la cave fermée et n'y écrit rien.
21. Le stockage est appelé une fois, avec `caves/<id>/`, après la validation.
22. La fermeture tourne aussi avec un compte Postgres propriétaire des tables, sans droit de passer outre la sécurité des lignes, comme en production : les tests 8 à 21 y passent aussi.

**Ce qui casse**

23. Une panne dans la transaction : rien n'est effacé, le stockage n'est pas appelé.
24. Une table `oubliee` avec une ligne de A : refus, le message la nomme, rien n'est effacé.
25. Une réservation modifiée pendant la fermeture : refus « relance », rien n'est effacé. La relance réussit et l'export porte la modification.
26. Une réservation créée pendant la fermeture attend, puis échoue. Zéro après.
26 septies. Deux caves de la même personne fermées en même temps : ses sessions et ses codes partent.
   - 26 bis à quater. Une demande ou des réglages écrits pendant la fermeture : signalés ou effacés par la relance.
   - 26 quinquies. L'export échoue au milieu : rien d'effacé, seuls ses propres fichiers partent.
   - 26 sexies. Deux fermetures vers le même dossier : la seconde échoue, l'export de la première reste entier.
27. Relance avec l'ancien slug : « Cave inconnue ». Avec `fermee-<id>` : rien à effacer, B intacte. Une demande arrivée après coup est effacée.
   - 27 bis et ter. Suspendue ou refusée, puis fermée : la même fiche ne se republie pas seule. Suspendue puis validée : rien ne reste.
28. Le stockage en panne : la base est fermée, le résultat dit qu'il reste des photos, code de sortie 1. La relance les supprime.
29. Deux lancements en même temps : l'un réussit, l'autre réussit ou demande de relancer. État final : celui du test 11.

**Visiteur effacé**

30. Sans `--confirmer` : « accords : 1 », rien ne change. Avec : ses accords disparaissent, ceux d'un autre visiteur et de la cave B restent.

## Hors périmètre
Bouton « Supprimer ma cave », fichier CSV des offres, téléchargement des photos, appel à Stripe ou à Meta, message aux visiteurs, purge du journal des caves fermées, retrait de la cave de démonstration, effacement dans Brevo.

## Ce que les tests ne prouvent pas
Rien n'a tourné sur Neon ni sur le vrai Vercel Blob. Avant la première vraie fermeture : essayer la commande sur une branche Neon, avec la restauration d'essai, jamais avec le jeton des photos de production : les identifiants sont les mêmes, les vraies photos partiraient.
