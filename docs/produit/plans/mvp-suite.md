---
type: plan
maj: 2026-12-26
---

# Plan : la suite du MVP, sept PR (D-152)

> **État au 26.12.2026 : A à F sont en ligne** (PR GitHub 176, 185, 171, 182, 186 et 188). **La PR G est codée le 26.12.2026.** Le texte de chaque PR est gardé tel qu'écrit avant de coder.

> Écrit par le `planificateur` le 25.12.2026, relu par le chef de cave. Sujets : [[produit/prochains-sujets]], mesures de [[pilote]], E4.8 de la référence.
> **But :** mesurer dès le premier jour, ne jamais écrire à un tiers depuis la démo, jouer une semaine de cave ordinaire, recopier un carnet sans écrire aux clients, et sortir le bilan d'une commande.
> Chaque PR se merge seule, et celle qui change une règle met la référence à jour (B : E4.5 ; D : E4.1 ; F : E4.7). Aucun nouvel écran. Une seule migration (PR F). Les corrections de [[produit/plans/corrections-pilote]] sont prises ailleurs : ici, « correction 6 » veut dire la PR 6 de ce plan-là. `reservations/saisie.tsx` et `src/db/reservations.ts` ont été lus dans la version de la PR GitHub 168.

| Vague | PR | Quoi | Taille | Part quand | En parallèle avec | Routine, si aucun thread ne l'a prise |
|---|---|---|---|---|---|---|
| 1 | A | Mesures au journal | petit | PR GitHub 168 mergée | C | « Reste à faire » |
| 1 | C | Terrain « cave ordinaire » | moyen | tout de suite | tout | « Avancer la roadmap » |
| 2 | D | Carnet sans confirmation | moyen | après A | – | « Avancer la roadmap » |
| 2 | B | La démo n'envoie jamais en réel, pas de résumé vide | moyen | après A, D et la correction 6 | – | « Reste à faire » |
| 2 | E | Rien de mort dans le menu | petit | après B et la correction 7 | G | « Avancer la roadmap » |
| 3 | G | `pnpm cave:bilan` | moyen | après A et D | E, F | « Reste à faire » |
| 3 | F | « Nouvelle » (migration) | moyen | après D, B, la correction 6 et la correction 8 déployée | G | « Avancer la roadmap » |

**Fichiers en commun :** `src/db/reservations.ts` (A, D, F, dans cet ordre) ; `src/db/demandes.ts` (A puis B) ; `src/db/notifications.ts` (correction 6 puis B) ; `src/db/jour.ts` et `aujourdhui/` (correction 6 puis F) ; `reservations/[id]/page.tsx` (B puis F) ; `reservations/actions.ts` (D, B, F) ; `reglages/messages/page.tsx` (B puis E) ; `docs/tests-metier/terrain.md` (C puis B).

## PR A : mesures au journal
**Règle, sans migration ni écran.** Ce qui n'est pas compté le premier jour ne se rattrape pas (H-21). Le journal garde des oui ou non, jamais un texte.
1. `validerReponse` ajoute à `reponse_validee` : `origine` (`main` si une ligne `reponse_ecrite` existe pour la demande, sinon `assistant`) et `modifiee` (texte validé différent de `d.reponse`, lu avant l'écriture). Pas de colonne pour le brouillon : la comparaison se fait au moment de valider.
2. `recue` gagne `source` (`collee` ou `recue`) et `brouillon` (l'assistant a préparé un texte). `source` est une option obligatoire de `recevoirDemande` : le compilateur montre les appelants.
3. Une ligne par question à l'assistant de la cave : objet `cave`, action `assistant_question`, détails `{ voix }`. Rien si la limite de l'heure refuse. Le compteur actuel s'efface après 48 heures (`src/db/limites.ts`).
4. `NouvelleReservation.marque?: "assistant"`, recopiée dans les détails de la ligne de création : `creee`, ou `demande_creee` pour une offre sur devis. Le nom `origine` est déjà pris par `en-ligne.ts`.
- `src/db/demandes.ts`, `demandes/actions.ts`, `api/demandes/entrant/route.ts`, `src/db/whatsapp-entrant.ts`, `src/db/seed.ts`, `assistant/actions.ts`, `src/db/reservations.ts` (`creerDans`).
- **Tests, base :** brouillon validé tel quel : `assistant`, `modifiee: false` ; un mot changé : `true` ; réponse écrite à la main : `main` ; écrite, traduite puis validée : `main` ; créneau rempli, réponse réécrite, revalidée : deux lignes, la dernière en `main` ; classée, rouverte, validée : une ligne ; envoi automatique : `recue` avec `auto` et `brouillon`, aucune `reponse_validee` ; message collé : `collee` ; porte d'entrée et WhatsApp : `recue` ; question écrite et question dictée : une ligne chacune, sans texte ; limite atteinte : aucune ; réservation inscrite par l'assistant : `marque: assistant` ; saisie au bureau : pas de marque ; cave B ne voit rien.
- **Piège :** un navigateur envoie les retours à la ligne d'un `textarea` en `\r\n`. Les ramener à `\n` des deux côtés avant de comparer, sinon tout brouillon de plusieurs lignes compte « modifié ». Un test poste le brouillon avec `\r\n` et attend `modifiee: false`. La même comparaison décide de garder `reponseFr` : le test dit si elle était déjà fausse.
- **Fini quand :** les tests passent et l'export d'une cave ne contient aucun texte nouveau.

## PR B : la démo n'envoie jamais en réel
**Le défaut, vérifié dans le code.** Une fois `EMAILS_MODE=reel`, n'importe qui entre dans la cave fictive (son code s'affiche, même sans `ENCAVE_DEMO`), écrit un texte libre et l'envoie à un tiers depuis `encave.ch`. **À merger avant les e-mails en réel.** Aujourd'hui rien ne part : le mode test redirige tout.

**Règle.** Une cave `demonstration` n'atteint jamais une vraie boîte. En mode réel, ses e-mails partent vers la première adresse de `EMAILS_ADRESSES_TEST` si elle existe, sinon ils sont simulés. WhatsApp : pareil avec `WHATSAPP_NUMEROS_TEST`. Les modes essai et test ne changent pas. La règle lit `cave.demonstration`, jamais `ENCAVE_DEMO`.
- `src/domaine/notifications/regles.ts` : `configPourCave(config, demonstration)`, pure (réel devient `test` avec une adresse de test, `essai` sans). `src/domaine/whatsapp/regles.ts` : la même pour WhatsApp.
- Appliquée, même quand un test fournit la config : `envoyerPourCave`, `expedierReponses` (e-mail et WhatsApp), `peutPrevenir` (qui reçoit la cave), `saisie-donnees.ts` (`envoiEmail`), et les pages qui disent l'état d'un envoi : `reservations/[id]/page.tsx`, `messages/[message]/page.tsx`, `demandes/boite.tsx`, `reglages/messages/page.tsx`.
- Inchangés : code de connexion (celui d'une démo s'affiche, il n'est pas envoyé), alerte d'inscription (déjà coupée pour une démo), bilan du soir à EnCave.
- `src/db/seed.ts` : `anna.mueller@example.ch` (deux endroits) et `secretariat@morand.example.ch` passent en `@example.com`. `example.ch` n'est pas un domaine réservé.
- **Résumé du soir** (`preparerSoir`) : pas d'e-mail si demain n'a ni réservation confirmée ni demande. Trente e-mails vides en janvier apprendraient à la cave à ne plus les ouvrir. La requête des rappels est élargie aux demandes : pas de requête en plus. Ajouter la règle à E4.5 dans la référence.
- `docs/technique/bascule-reel.md`, étape 7 : retirer `EMAILS_ADRESSES_TEST` (les messages de la démo sont simulés ; la garder laisserait un inconnu remplir la boîte de Sam et user le quota Brevo commun aux vraies caves, relevé en relecture). Étape 9 : retirer `ENCAVE_DEMO` empêche de recréer la démo et d'ouvrir une cave d'essai, mais la cave fictive reste en ligne et son code reste affiché. `docs/tests-metier/terrain.md` : même correction.
- **Tests, unité :** démo en réel sans adresse de test : simulé ; avec : redirigé, sujet « [Test · pour …] », sans « répondre à » ; cave ordinaire en réel : envoyé ; démo en essai et en test : inchangé.
- **Tests, base** (réel, envoyeur espion, sans adresse de test) : confirmation d'une démo, alerte après changement de l'e-mail de la cave, réponse à une demande collée, réponse WhatsApp avec numéro relié, rappel et merci du soir : zéro appel ; une cave ordinaire dans la même tâche du soir : envoyée ; la fiche de la démo dit que rien n'est parti ; code d'une adresse de démo : `envoyerCode` jamais appelé.
- **Tests, résumé :** demain vide : rien ; une confirmée : un ; une demande seule : un ; tâche relancée après une réservation tardive : un seul ; annulées seules : rien ; alerte `resume` décochée : rien.
- **Garde :** un test lit `src/app` et `src/db` et échoue si `configEnvoi(process.env)` y est appelé pour une cave sans passer par `configPourCave`. Les exceptions sans cave (code de connexion, alerte d'inscription, bilan du soir) y sont nommées.
- **Piège :** `redirigerEnTest` ne redirige qu'en mode `test` : passer la config rendue par `configPourCave`, pas celle de l'environnement.
- **Fini quand :** en réel, aucun geste dans une cave fictive n'appelle Brevo ou Meta vers un tiers, et les deux documents sont justes.

## PR C : terrain d'essai « cave ordinaire »
**Rien ne change dans `src/`.** `scripts/terrain-essai.sh ordinaire` lance l'application sans `ENCAVE_DEMO`, avec `EMAILS_MODE=reel`, `BREVO_API_KEY` factice, `EMAILS_EXPEDITEUR` et `ENCAVE_EMAIL_ALERTES` en `@example.com`, `ENCAVE_ADRESSE=http://localhost:3100` et un `CRON_SECRET` de terrain.
- `scripts/terrain/courriels.mjs`, chargé par `NODE_OPTIONS=--import` au démarrage seulement, remplace `fetch`. Un appel à `api.brevo.com` est écrit en JSON dans `/tmp/encave-terrain/courriels/` (date, destinataire, sujet, texte) et reçoit un 201 avec un `messageId`. Tout autre appel hors de la machine est refusé.
- **Contrôle au démarrage :** le script demande un code pour une adresse de sonde et attend son fichier. Absent : il arrête tout.
- **Repli :** si Next ne respecte pas ce remplacement, on ne touche pas à `src/`. Le mode `ordinaire` refuse de démarrer et la PR s'arrête là, avec le constat. Rien ne peut partir : la clé est fausse et aucune autre n'est transmise.
- Sous-commandes traitées **avant** l'effacement du début du script : `valider <slug>` (lance `pnpm cave:valider` sur la base du terrain) et `soir` (appelle la tâche du soir avec le secret).
- **Chemin automatique :** le script insère dans `registre_caves` de la base jetable une fiche « Cave des Essais », Fully, site `https://example.org`. S'inscrire avec ce nom et une adresse `@example.org` publie tout de suite. Une autre adresse reste en attente, puis `valider`.
- `docs/tests-metier/terrain.md` : les deux modes, où lire le code (dossier des courriels), les deux chemins d'inscription, « ne relie pas d'agenda », la limite de codes par heure et par adresse.
- **Tests :** unité sur `courriels.mjs` (Brevo : fichier écrit et 201 ; `openrouter.ai` : refusé ; `localhost` : passe). À la main, noté dans la PR : les deux modes démarrent, `/connexion` n'affiche aucun code en mode ordinaire, l'inscription `@example.org` est publiée, une autre attend, `soir` écrit un rappel, le mode par défaut est inchangé.
- **Pièges :** `domaineCorrespond` refuse `.example`, d'où `example.org` ; jamais de fiche fictive dans `caves/registre.csv`, que le build importe ; `NODE_OPTIONS` vaut aussi pour `pnpm`, donc lancer `next start` directement ; les agendas et Stripe passent par `node:http` et ne sont pas filtrés.
- **Limite :** le temps ne s'avance pas. Le rappel de la veille se joue avec une visite demain, le merci du lendemain non. L'allemand se tape à la main, sans IA.
- **Fini quand :** un testeur ouvre une cave ordinaire, lit son code dans le dossier et y trouve la confirmation d'un visiteur en allemand, sans aucune clé.

## PR D : recopier son carnet sans écrire aux clients
**Règle, sans migration.** Dans « Nouvelle réservation », une case « Ne pas envoyer de confirmation », avec l'aide « Pour recopier ton carnet : le client est déjà au courant. » Décochée au départ, visible à chaque création (avec ou sans e-mail), absente en modification.
1. Cochée : `marque: "reprise"` (champ créé par la PR A). `creerDans` ne prépare pas la confirmation et note la marque à la création (`creee` ou `demande_creee`).
2. Le reste ne change pas. Le rappel de la veille part, avec le lien personnel et le fichier d'agenda. Une modification ou une annulation ultérieure prévient le visiteur. Le motif « Doublon ou erreur de saisie » n'écrit à personne.
3. La fiche le dit dans l'historique : « Réservation recopiée du carnet : confirmation non envoyée. »
4. Après un enregistrement coché, la saisie suivante garde la case cochée et le dit : « Toujours coché : tu recopies ton carnet. » Mémoire du navigateur, par membre, oubliée après 30 minutes sans saisie cochée. Le bouton dit « Enregistrer sans confirmation ». Ajouté après l'essai de la `secretaire-cave` : pendant la recopie, la case passe en haut ; si un appel a interrompu le carnet, une phrase propose de la recocher. Après 30 minutes hors de l'écran, même une case touchée à la main est oubliée, et l'écran le dit. La demande d'un visiteur ouvre toujours une saisie neuve.
- `reservations/saisie.tsx`, `reservations/actions.ts`, `src/db/reservations.ts`, `src/domaine/reservations/regles.ts` (`libelleHistorique`).
- **Tests, base :** cochée avec e-mail : aucun message, marque au journal ; décochée : confirmation préparée ; vingt saisies cochées : zéro message ; visiteur connu avec e-mail en fiche : rien ; téléphone seul : marque posée ; rappel d'une reprise : préparé avec son lien, comme pour toute réservation ; reprise déplacée : message de modification ; annulée « empêchement » : message ; annulée « erreur de saisie » : rien ; même `cleSoumission` envoyée deux fois, cochée puis décochée : une réservation, aucun message ; `reserverEnLigne` et `inscrireDepuisDemande` ne posent jamais la marque ; rien dans « Confirmation non partie » ; cave B intacte.
- **Tests, écran et e2e 390 px :** la case poste `reprise=oui` ; elle reste cochée à la saisie suivante avec sa phrase ; décochée, elle l'est aussi à la suivante ; 31 minutes plus tard : décochée ; absente en modification ; la fiche montre la ligne d'historique ; le brouillon de reconnexion garde la case.
- **Piège :** une offre sur devis n'envoie déjà rien à la création ; le prix envoyé plus tard part comme d'habitude.
- Mesurer « Nouvelle réservation » avant et après. `secretaire-cave` rejoue vingt lignes, chronomètre en main.
- **Fini quand :** vingt réservations recopiées ne préparent aucune confirmation et la secrétaire y arrive sans aide.

## PR E : une cave ne voit que ce qui marche chez elle
**Règle, sans requête en plus.** `paiementVisible(cave)` est vrai si la cave peut encaisser en ligne (`enLigneDisponible`), peut relier Stripe (`peutRelierStripe`) ou a déjà un compte relié (`paiementCompte`).
- Faux : pas d'entrée « Paiements » (menu, « Plus »), pas de lien « Voir les paiements » dans l'assistant, pas de ligne « Encaisser en ligne » dans « Pour aller plus loin ». Une nouvelle offre ne propose que « sans paiement » et « sur place », les deux qui marchent ; une offre déjà réglée sur acompte ou complet garde son choix et son bandeau.
- Partout, démo comprise : la ligne WhatsApp de la liste et la phrase sur Meta de Réglages, Messages sont retirées. Elles reviendront avec E4.4.
- Restent : Réglages, Paiement et ses mentions légales ; la page `/paiements` si on tape son adresse.
- `sections.ts` et le menu qui le lit, `plus/page.tsx`, `src/domaine/inscription/premiers-pas.ts`, `offres/fiche.tsx`, `reglages/messages/page.tsx`, `assistant/outils.ts`.
- **Tests :** cave ordinaire hors réel : aucune entrée, liste sans paiement ni WhatsApp et total recalculé, fiche d'offre avec un seul mode ; offre existante en acompte : inchangée, bandeau présent ; démo : paiements comme avant ; cave avec compte relié : entrée présente ; rôle accueil : inchangé ; e2e 390 px : chaque entrée de « Plus » et de la liste ouvre un écran qui marche.
- **Fini quand :** sur le terrain ordinaire, aucune entrée du menu ni de « Pour aller plus loin » ne mène à un écran vide ou à une fonction qui ne peut pas marcher. Les mentions « Bientôt » à l'intérieur de Demandes et de Réglages, Assistant ne sont pas dans cette PR.

## PR F : « Nouvelle »
**Règle.** Une réservation venue du site (`canal = site`), confirmée ou demandée, porte la pastille « Nouvelle » tant qu'aucune personne de la cave n'a ouvert sa fiche. Colonne `reservations.vue_le`, écrite une seule fois. Elle mesure aussi si l'e-mail d'alerte suffit (H-53).
- **Migration** (seule du lot) : colonne vide par défaut, puis `vue_le = creee_le` pour les lignes existantes. Rien d'ancien ne devient « nouvelle », et le bilan reconnaît ces lignes (les deux dates égales) pour les sortir de sa mesure. Ajouter une colonne ne casse pas l'ancien code pendant le build. **Piège :** la table est cloisonnée de force ; un simple `UPDATE` peut ne toucher aucune ligne en production, sans erreur, alors que les tests migrent en superutilisateur. Reprendre le modèle de `0023_reservation_sure.sql` (rôle `encave_app`, une boucle par cave avec `set_config`), et tester avec un rôle sans `BYPASSRLS`.
- **Écriture :** jamais pendant le rendu. La fiche d'une réservation non vue contient un petit composant navigateur qui appelle l'action `marquerVue` à l'affichage réel. L'action vérifie l'accès, écrit `where vue_le is null`, puis rafraîchit les listes.
- **Affichage :** `ec-pill ec-pill--draft` (contour : l'or reste pour ce qu'il y a à faire), mot « Nouvelle », à côté de l'état, dans la liste, l'agenda et « Aujourd'hui ». Une colonne de plus dans les lectures existantes, aucune requête en plus.
- `src/db/schema.ts`, migration, `src/db/reservations.ts`, `src/db/jour.ts`, `reservations/page.tsx`, `reservations/[id]/page.tsx`, `reservations/actions.ts`, `agenda/page.tsx`, `aujourdhui/`, et `src/db/bilan.ts` si la PR G est mergée.
- **Tests :** réservation du site : pastille aux trois endroits ; saisie par la cave : jamais ; fiche ouverte : date écrite, pastille partie ; deux personnes ouvrent en même temps : la première date reste ; rôle accueil : compte ; rendu sans navigateur (ce que fait un préchargement) : `vue_le` reste vide ; lien de l'e-mail d'alerte sans session : rien d'écrit ; lien personnel du visiteur : rien ; annulée ou à payer : pas de pastille ; lignes d'avant la migration : pas de pastille ; action appelée pour une autre cave : refusée.
- **Piège :** Next précharge les liens. Toute écriture dans le rendu compterait une ouverture que personne n'a faite.
- **Confirmer une demande depuis la liste**, sans ouvrir la fiche, retire aussi la pastille : la cave l'a vue (décidé en codant).
- Mesurer la liste, l'agenda et « Aujourd'hui » avant et après. Relecture `ux-ui` sur captures à 390 et 1280 px.
- **Fini quand :** la pastille part à la première vraie ouverture, et seulement là.

## PR G : `pnpm cave:bilan <slug> <mois>`
**Règle.** Une lecture, des règles pures, un tableau dans le terminal. Aucun e-mail, aucun écran, aucun nom de visiteur. Un chiffre qu'on ne peut pas compter s'écrit « pas compté », jamais 0.
- `src/domaine/bilan/regles.ts` (chaque chiffre est un nombre ou « pas compté »), `src/db/bilan.ts` (une transaction `avecCave`), `src/db/bilan-cave.ts` (sur le modèle de `exporter-cave.ts`), `package.json`. Mois au format `AAAA-MM`, bornes en heure suisse.
- **Chiffres du mois :**
  1. visites et personnes attendues (date dans le mois, hors annulées et à payer), et absents ;
  2. réservations prises dans le mois, hors `reprise` (lue sur `creee` et `demande_creee`), par canal, et part venue du site ;
  3. parmi celles du site : prises de 18 h à 7 h 59 ou un dimanche, et en allemand ou en anglais ;
  4. demandes, collées ou reçues ;
  5. brouillons de l'assistant : envoyés tels quels, corrigés, remplacés par une réponse à la main, partis en automatique ;
  6. délai médian entre réception et réponse, pour les demandes `recue` seulement : l'heure d'un message collé est celle du collage ;
  7. questions à l'assistant et réservations qu'il a inscrites ;
  8. réservations du site ouvertes le jour même, et jamais ouvertes (quand la PR F est mergée).
- **Précisé en dessinant la maquette du bilan** (`docs/maquettes/bilan-du-mois/`, validée par Sam le 25.12.2026, D-158) :
  - point 1 : les visites excluent aussi les demandes pas encore acceptées ; les absents se comptent en réservations, comprises dans les visites ;
  - points 2 et 3 : ne compter que les réservations qui tiennent au moment du calcul. Sont exclues les demandes pas acceptées, les `a_payer` et toutes les annulées, dont les paiements abandonnés (`liberer` les passe en `annulee_visiteur`). Une absence compte. Test : une réservation du site de chaque statut, seules `confirmee`, `venue` et `absente` comptent ;
  - point 6 : donner aussi le nombre de réponses mesurées ; une réponse compte dans le mois où elle part ;
  - ajouter le jour d'ouverture de la cave, pour dater un premier mois incomplet.
- **Décidé en codant (26.12.2026) :**
  - points 5 et 6 : seule une réponse partie compte. Ni un envoi échoué ou encore en file, ni une réponse retirée, ni une réponse automatique bloquée. Une réponse WhatsApp validée par la cave compte même si WhatsApp n'est pas relié, car la cave la copie ; elle sort du compte si le visiteur est effacé ensuite. L'heure et le mois sont ceux de la validation (`reponduLe`), la seule date gardée : l'envoi suit dans la minute, sauf pour une cave en attente de vérification. Une réponse donnée depuis le WhatsApp de la cave compte comme écrite à la main. Une réponse à la main sans brouillon n'en remplace aucun : elle ne compte que dans le délai ;
  - point 7 : les réservations inscrites par l'assistant comptent même annulées ensuite ;
  - point 8 : les demandes du site pas encore acceptées comptent aussi, car la cave doit les ouvrir ;
  - les points 4 (collées ou reçues), 5, 7 et 8 ne se mesurent que depuis le 25.12.2026 : « pas compté » pour un mois fini avant, une ligne d'avertissement pour décembre 2026 ;
  - les semaines vont du lundi au dimanche, celle en cours comprise. Un mois à venir ou d'avant l'ouverture est refusé.
- **Critères de [[pilote]], depuis l'ouverture :** semaines avec au moins un geste d'une personne de la cave, sur les semaines écoulées ; réservations hors reprise (seuil de 30) ; lignes recopiées. « 8 sur 10 par EnCave », réservation perdue, double réservation, oui écrit, facture : « pas compté ».
- **Tests :** cave fictive recomptée à la main, chiffre par chiffre ; mois sans rien : 0 pour ce qui se mesure, « pas compté » pour le reste ; demande validée avant la PR A : sortie du calcul des brouillons, pas rangée dans « tels quels » ; demande collée : hors du délai ; réservation prise le 31 à 23 h 30 : bon mois ; nuit du 28.3.2027 : ni trou ni doublon ; reprise exclue du point 2 et comptée à part ; demande validée deux fois : une seule, la dernière ; cave B absente du résultat ; slug inconnu ou mois mal formé : usage, code de sortie 1.
- **Fini quand :** chaque chiffre se retrouve à la main sur la cave fictive, et la sortie se colle telle quelle dans un message à Sam.

## Hors périmètre
E-mail et maquette du bilan, alerte sur le téléphone et application installable, carnet en photo, import de fichier, colonne qui garde le brouillon, retrait de la cave fictive en production, fermeture de la page `/paiements`, code envoyé à une adresse en `.example` en réel (il rebondirait), agendas, IA et Stripe sur le terrain, statistiques E18.
**Maquette :** aucune. La case et la pastille reprennent des composants d'écrans validés par Sam ; leurs captures vont dans la PR.

## Ce que la contradiction a changé
- **A :** une réponse écrite à la main aurait compté comme « brouillon non modifié » : d'où `origine`.
- **B :** la règle tient à `cave.demonstration`, parce que retirer `ENCAVE_DEMO` laisse la démo ouverte. Un test de garde cherche les appels oubliés.
- **C :** les sous-commandes passent avant l'effacement du script ; la fiche fictive vit dans la base jetable.
- **D :** la case s'affiche même sans e-mail, sinon une ligne du carnet avec un téléphone seul compterait comme un appel du mois. Elle s'oublie après 30 minutes, pour qu'un vrai appel du lendemain reçoive sa confirmation.
- **F :** l'ouverture s'écrit depuis le navigateur, pas pendant le rendu.
- **G :** « pas compté » et 0 sont deux résultats différents.

## Risque principal
Un message part à tort, ou manque sans le dire : c'est le critère d'arrêt du pilote. Deux endroits le portent : un chemin d'envoi oublié dans la PR B, et la case de la PR D restée cochée pour un vrai appel. Le test de garde, l'oubli après 30 minutes et le nom du bouton sont là pour ça.
**Pas prouvé :** rien n'a été exécuté. Deux points se vérifient au premier lancement : le remplacement de `fetch` sous Next 16 (C) et les retours à la ligne (A).
