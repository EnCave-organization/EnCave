---
type: plan
epic: inscription (D-099)
maj: 2026-12-05
---

# Plan : inscription des caves en libre-service

> Préparé le 5.12.2026 par le `planificateur`. Sources : D-099 (`docs/decisions.md`), maquette validée par Sam `docs/maquettes/inscription/index.html` (+ README), analyse [[recherche/connexion-inscription]], connexion D-075 (`src/app/connexion/`, `src/db/connexion.ts`, `src/domaine/connexion/`), `src/db/creer-cave.ts` (`pnpm cave:creer`), `caves/registre.csv`, `.claude/rules/performance.md`, principes de la référence (section 4). Règle de Sam : aucune valeur codée en dur, tout vient de la base ou d'une règle métier écrite dans `choix.ts` / `regles.ts`.

**But :** une cave inconnue s'inscrit seule depuis la landing (e-mail, code, « Ouvrir ma cave »), fait ses quatre premiers pas et copie son lien de réservation en moins de 5 minutes, sans validation par Sam.

## À signaler à Sam (rien de bloquant)
- **Pages « conditions » et « confidentialité » provisoires** (remplacées le 25.12.2026, D-159) au texte honnête (« en préparation, tu les accepteras de nouveau avant qu'elles s'appliquent »). Sam les remplace avec les mentions légales (déjà dans « Sam » de `progression.md`).
- **Un champ « Adresse du caveau » s'ajoute au premier pas.** Le registre n'a que la commune ; sans adresse, le lieu de rendez-vous d'une offre serait « Fully ». Facultatif, prérempli avec la commune.
- **Aucun e-mail réel ne part vers un visiteur tant que Sam n'a pas dit oui (D-064, D-082).** Le code de connexion, lui, part déjà par Brevo : il partira aussi vers les adresses inconnues (voir Risques).

## Choix tranchés

### 1. Même écran, adresse inconnue (D-099, point 7)
- **Le code part pour toute adresse valide.** Aujourd'hui `demanderCode` rend `inconnu` sans écrire de code ni envoyer d'e-mail (`src/db/connexion.ts`).
- **Après un code juste**, `verifierCode` ouvre la session (table `sessions`, e-mail seulement). Si l'adresse n'a aucun accès, `verifierCodeAction` redirige vers `/inscription/cave` au lieu de `/connexion/caves`.
- **Avant le code, aucun écran ne distingue un client d'un inconnu.** Texte de l'écran code : « Un code de 6 chiffres vient de partir pour X. Il est valable 10 minutes. »
- **Piège :** `r.acces.every((a) => a.demonstration)` vaut `true` sur une liste vide. Sans garde, tout inconnu verrait son code à l'écran. Exiger `acces.length > 0`, avec un test.
- **Session sans cave.** `sessionDuJeton` ne change pas (jointure sur `membres`, `null` sans cave). Nouvelle fonction `emailDeSession(jeton)` qui lit seulement `sessions`, utilisée seulement par `/inscription/cave` ; `emailConnecte()` dans `src/app/acces.ts`, avec `cache` de React.
- **Test en essai.** Si `ENCAVE_DEMO === "oui"` et que l'adresse finit par `.example` (RFC 2606, jamais de boîte), le code s'affiche à l'écran comme pour la cave de démonstration, et la cave créée est `demonstration = true`. `ENCAVE_DEMO` est retiré en production à la première vraie cave, ce qui coupe ce chemin. À noter dans `docs/technique/infrastructure.md`.
- **Un écran, deux adresses.** Composant `EcranEntrer` (e-mail puis code) rendu par `/connexion` et `/inscription`. Champ caché `depuis` pour renvoyer les erreurs au bon endroit. Titre « Entre dans ta cave ». Pas de bouton Google/Microsoft (hors périmètre, pas de bouton mort).
- **Code à 6 cases** : composant client `SaisieCode`, avance seul, accepte le collage, `autocomplete="one-time-code"` sur la première case, champ caché `code`, envoi automatique au 6e chiffre, erreur sous les cases.
- **Session** : celle de D-075 (60 jours, cookie `encave_session`).

### 2. Anti-abus (valeurs dans `choix.ts`)
Codes déjà limités à 5 par heure et par adresse (`CODES_PAR_HEURE_MAX`). On ajoute :

| Règle | Valeur de départ | Où |
|---|---|---|
| Codes demandés par IP et par heure | `CODES_PAR_IP_HEURE_MAX` = 20 | `src/domaine/connexion/choix.ts` |
| Caves dont une même adresse est propriétaire | `CAVES_PAR_ADRESSE_MAX` = 3 | `src/domaine/inscription/choix.ts` |
| Caves ouvertes par IP et par jour | `CAVES_PAR_IP_JOUR_MAX` = 10 | idem |
| Une fiche du registre ne s'ouvre qu'une fois | index unique `caves.registre_slug` | base |

Mesure par IP : table `limites_acces` (type, empreinte HMAC de l'IP, jamais l'IP en clair, `le`), même principe que `tentatives_en_ligne` d'E5.8 (réutiliser son empreinte et sa clé), sans `cave_id`, purge des lignes hors fenêtre, droits retirés à `encave_app`. IP lue dans `x-forwarded-for` (Vercel).

### 3. Le registre : une table, importée au build
- Source unique `caves/registre.csv`. Table `registre_caves` : `slug` (clé), `nom`, `commune`, `site`, `langues` (tableau), `recherche` (nom + commune sans accents ni majuscules), `importe_le`. Sans RLS, lecture seule pour `encave_app`.
- Import `src/db/importer-registre.ts`, idempotent, lancé par `pnpm build` (avant l'installateur Stripe) et à la main (`pnpm registre:importer`). Langues « DE / EN / FR » → `["de","en","fr"]` (hors `LANGUES` ignorées). Analyseur CSV maison testé (`src/domaine/inscription/csv.ts`), sans dépendance.
- Recherche serveur `chercherDansRegistre(q)` : session requise, 2 à 60 caractères, mots sans accents tous présents dans `recherche`, tri nom qui commence par le premier mot puis alphabétique, 3 résultats au plus (`RESULTATS_RECHERCHE_MAX`). Une fiche déjà ouverte est grisée : « Déjà sur EnCave : demande au propriétaire de t'ajouter (Réglages, Équipe) ».
- Pré-remplissage nom, commune, site, langues, tous modifiables. Saisie à la main par le lien discret.

### 4. Création atomique (`src/db/inscription.ts`, `ouvrirCave`)
Une transaction (connexion propriétaire, comme `verifierCode`) : verrou consultatif sur l'e-mail ; contrôles des limites et de la fiche ; `set_config('app.cave_id', …)` ; insertion de la cave, du membre propriétaire (« Prénom Nom »), d'une ligne de journal `cave / ouverte` (origine, fiche, domaine de l'e-mail = domaine du site ?). Tout ou rien.

Valeurs : `langues` du registre, sinon `[LANGUE_DE_SAISIE]` ; autres réglages depuis `REGLAGES_DEPART_CAVE` ; `adresse` = commune ; `email` = propriétaire ; `site_web` normalisé ; `origine = 'inscription'` ; `demonstration` selon la règle `.example` + `ENCAVE_DEMO`. `creeeLe` = date d'ouverture (essai de 30 jours, D-093), aucun code de facturation.

Slug : `slugDepuisNom` (sans accents, retire « Cave / Domaine / Maison » et l'article ; « Cave des Trois Murets » → `trois-murets`), puis `-<commune>`, `-2`, `-3` ; repli `cave` ; 3 essais au plus sur collision. Vérifier qu'aucun segment fixe sous `/r/` et `/cave/` n'entre en conflit.

Conditions : `membres.conditions_acceptees_le`, `membres.conditions_version` (règle dans `src/lib/conditions.ts`, « provisoire-2026-12-05 » au départ, « 2026-12-25 » depuis D-159). Pages minces `/conditions` et `/confidentialite`, ouvertes dans un nouvel onglet.

### 5. Modèles d'offre
Table `modeles_offre` (`position`, `type`, `mode_disponibilite`, `titre`, `prix_centimes`, `duree_minutes`, `places`, `jours_proposes`, `heures_proposees`, `actif`), trois lignes insérées par la migration (5 vins 25 CHF, visite et dégustation 35 CHF, apéro au carnotzet sur demande 45 CHF). Lecture `src/db/modeles.ts`, sans RLS, lecture seule. Le modèle « sur demande » saute les horaires.

### 6. Les quatre premiers pas
Route hors de `/cave/[slug]` (sans barre latérale) : `/premiers-pas/[slug]/[pas]`, `pas` = `cave`, `offre`, `horaires`, `lien`. Propriétaire seulement (`exigerAcces`, `exigerAccesAction`), `noindex`, barre 1 à 4, rendu serveur.

| Pas | Ce qui s'écrit | Réutilisé |
|---|---|---|
| 1 Ta cave | `logo_url`, `langues`, `jours_ouverture`, `adresse` | envoi du logo de Réglages, Module du site (E5.5) |
| 2 Première offre | une offre publiée : titre, prix, durée, places | `dicterOffre` (E1.8), création/enregistrement, `publierOffre`, mode de disponibilité |
| 3 Horaires | horaires réguliers | `verifierHoraire`, nouvelle `remplacerHoraires` |
| 4 Lien | rien | `urlDuSite()`, QR du module (`qrcode` déjà là) |

- **Pas 2.** Dictée d'abord (`dicterPremiereOffre`, sans redirection vers la fiche, retour sur `.../offre?offre=<id>&dicte=1`) ; modèles qui remplissent les champs côté navigateur ; bornes dans `choix.ts` ; fonction pure `saisieDepuisPremiereOffre` qui passe par `schemaSaisieOffre` (`personnesMin = min(défaut, places)`, `lieu = adresse`) ; « places par créneau » = `personnes_max` (à confirmer) ; publication en français seulement (`sansLangues`), la traduction reste un geste de la cave ; au retour, la première offre existante est modifiée, pas dupliquée.
- **Pas 3.** Jours : `jours_ouverture`, sinon le modèle ; heures : horaires existants, sinon le modèle ; `remplacerHoraires` en une transaction (supprime puis insère, valide, journalise) ; résumé pur `resumeCreneaux` ; « Plus tard » permis.
- **Pas 4.** Lien en clair, QR, « Copier le lien », « Partager » (`navigator.share`, sinon copie) ; `noterLienCopie(slug)` pose `caves.lien_copie_le` une fois (mesure du premier résultat) ; « Aller à Aujourd'hui ».

### 7. Aujourd'hui, premier jour
Seulement pour `origine = 'inscription'` (démo et pilotes inchangées). Lecture `src/db/ouverture.ts`, une requête par table.
- Carte dorée selon `etatOuverture` (pur) : pas d'offre publiée → « Publie ta première offre » ; offre sans créneau à venir → « Ajoute tes horaires » ; réservable → « Ta cave est ouverte aux réservations » + « Copier mon lien » ; disparaît à la première réservation.
- Liste « Pour aller plus loin » cochée selon la base : première offre en ligne ; encaisser en ligne (`paiement_pret`) ; ajouter ton équipe (plus d'un membre) ; module sur ton site et relire tes messages (formulaire qui ajoute la clé à `caves.pas_ouverts` puis redirige) ; alertes WhatsApp « Bientôt », hors compteur ; traduire ta première offre si la cave a d'autres langues. Bouton « Masquer » (`caves.liste_masquee_le`) ; disparaît quand tout est fait.

### 8. Landing et style
- `lienOuvrirCave()` renvoie `/inscription` ; mettre à jour son test.
- Polices : celles de `next/font` du layout (aucun appel à Google à l'exécution).
- Style du back-office refondu (classes et variables existantes). Classes propres à ces écrans dans un CSS dédié sous `.inscription`, variables existantes seulement.
- Next.js 16 : lire `node_modules/next/dist/docs/` (AGENTS.md). Pas de `loading.tsx` (D-056).

## Migration `0015_inscription`
- Type `origine_cave` ('manuelle', 'inscription').
- `caves` : `origine` (défaut 'manuelle'), `registre_slug` (unique, clé étrangère), `site_web`, `jours_ouverture smallint[]` (1 à 7), `pas_ouverts text[]`, `liste_masquee_le`, `lien_copie_le`.
- `membres` : `conditions_acceptees_le`, `conditions_version`.
- Tables `registre_caves`, `modeles_offre` (lecture seule `encave_app`, 3 lignes), `limites_acces` (`REVOKE ALL FROM encave_app`).
- `src/db/schema.ts` à jour.

## Étapes (une PR, un commit par étape, tests d'abord)
1. Socle : migration, schéma, règles pures (`choix`, `regles`, `csv`) et tests.
2. Registre : import au build, recherche, tests base.
3. Entrer : code pour les inconnus, limites par IP, `emailDeSession`, `EcranEntrer`, `SaisieCode`, `/inscription`, test de non-fuite, mise à jour des e2e de connexion et de l'aide.
4. Ouvrir ma cave : page, recherche, saisie à la main, `ouvrirCave`, pages conditions et confidentialité.
5. Pas 1 et 2.
6. Pas 3 et 4.
7. Aujourd'hui et landing.
8. Parcours e2e complet, mesures de performance, doc (décision, progression, infrastructure, hypothèse « premier résultat en moins de 5 minutes »).

## Tests : exemples vérifiables
**D** = règle pure (Vitest), **B** = base (Vitest, vrai Postgres), **P** = Playwright à 390 px (adresses `.example` aléatoires, `ENCAVE_DEMO=oui` comme en CI).

### Entrer et code
| # | Exemple | Résultat attendu |
|---|---|---|
| B | `demanderCode` pour une adresse sans accès | `envoye`, une ligne dans `codes_connexion` |
| B | 6e demande du même e-mail en une heure | `trop_de_codes` |
| B | 21e demande depuis la même IP en une heure | refusé |
| B | code juste pour une adresse sans accès | session ouverte, `acces = []` |
| B | `sessionDuJeton` sur cette session | `null` |
| B | `emailDeSession` : session valide / expirée / jeton inconnu | l'adresse / `null` / `null` |
| D | `adresseDeTest("a@b.example")` / `("a@b.ch")` | vrai / faux |
| B | inconnu `x@exemple.ch` avec `ENCAVE_DEMO=oui` | pas de code à l'écran |
| B | inconnu `x@exemple.example` sans `ENCAVE_DEMO` | pas de code à l'écran |
| B | inconnu `x@exemple.example` avec `ENCAVE_DEMO=oui` | code à l'écran |
| B | adresse connue (cave réelle) et inconnue | même cookie d'attente, même texte |
| P | `/inscription`, adresse `.example` inconnue, code collé dans les 6 cases | « Ouvrir ma cave », sans toucher « Entrer » |
| P | mauvais code | message d'erreur, cases en rouge |
| P | `claire@trois-murets.example` par `/inscription` | Aujourd'hui de sa cave |
| P | `/connexion` | même écran, titre « Entre dans ta cave » |
| P | `/inscription/cave` sans session | renvoyé vers `/inscription` |
| P | 390 px | pas de défilement horizontal |

### Registre et création
| # | Exemple | Résultat attendu |
|---|---|---|
| D | ligne CSV avec `"a, b"` entre guillemets | un champ « a, b » |
| D | langues « DE / EN / FR » ; « FR » ; vide ; « IT / FR » | `[de,en,fr]` ; `[fr]` ; `[]` ; `[fr]` |
| B | import du CSV deux fois | 343 lignes, aucun doublon |
| B | recherche « mathier » | fiches Mathier, 3 au plus |
| B | recherche avec ou sans accents | mêmes résultats |
| B | recherche « a » | refusée |
| B | fiche déjà ouverte | rendue « déjà sur EnCave » |
| D | `slugDepuisNom` : « Cave des Trois Murets » ; « Domaine du Mont d'Or » ; « Cave de l'Étoile » ; « Cave » ; « ??? » | `trois-murets` ; `mont-d-or` ; `etoile` ; `cave` ; `cave` |
| D | candidats pour « Cave des Trois Murets » à Sion | `trois-murets`, `trois-murets-sion`, `trois-murets-sion-2`… |
| D | nom, commune, prénom vides, case non cochée | une erreur par champ |
| D | site `www.ta-cave.ch` / `https://x.ch` / `pas un site` | `https://www.ta-cave.ch` / inchangé / refusé |
| B | `ouvrirCave` standard | cave, propriétaire avec conditions, journal, `origine = inscription` |
| B | échec à l'insertion du membre | aucune cave écrite |
| B | slug pris (`trois-murets`) | `trois-murets-<commune>` |
| B | deux `ouvrirCave` simultanés, même adresse et nom | une seule cave |
| B | 4e cave de la même adresse ; 11e cave de la même IP dans la journée | refusées |
| B | fiche du registre déjà prise | refusée, rien d'écrit |
| B | langues d'une cave du registre / saisie à la main | celles du registre / `[fr]` |
| B | RLS : une cave créée invisible des autres | vrai |
| P | chercher « fully », choisir | champs remplis et modifiables |
| P | « Ma cave n'est pas dans la liste » | champs vides, focus sur le nom |
| P | sans cocher les conditions | « Coche la case pour ouvrir ta cave. », rien créé |
| P | envoi complet | Premiers pas 1 sur 4 |

### Premiers pas
| # | Exemple | Résultat attendu |
|---|---|---|
| B | pas 1 : langues, jours, adresse ; jour hors 1 à 7 | mis à jour ; refusé |
| B | logo valide / trop gros | posé / refusé, rien d'écrit |
| D | `saisieDepuisPremiereOffre` places 1 | `personnesMin = 1` |
| D | prix vide, titre vide | messages clairs |
| D | durée bornée | 15 à 480 |
| B | pas 2 depuis « 5 vins » | offre publiée, 2500 centimes, 8 places, français |
| B | retour au pas 2 | même offre modifiée |
| B | dictée simulée ; IA en échec | brouillon puis publiée ; rien d'écrit et message clair |
| D | `resumeCreneaux` 3 jours, 2 heures, 1 h, 8 places | « Du jeudi au samedi à 10 h et à 16 h. Jusqu'à 8 personnes à chaque fois. Le premier rendez-vous finit à 11 h. » |
| B | `remplacerHoraires` deux fois ; heure `25:00` | seuls les derniers ; refusé, rien d'écrit |
| B | offre « sur demande » | aucun horaire demandé |
| P | modèle 2, steppers, offre sans titre | champs remplis ; erreur dans le champ |
| P | pas 3 : jeudi à samedi + 16:00 ; « Plus tard » | résumé à jour ; on continue |
| P | pas 4 : « Copier le lien » | presse-papiers `https://…/r/<slug>`, « Lien copié », `lien_copie_le` posé |
| P | membre « accueil » sur `/premiers-pas/<slug>/offre` | refusé |

### Aujourd'hui
| # | Exemple | Résultat attendu |
|---|---|---|
| D | `etatOuverture` : 0 offre ; sans créneau ; avec créneau ; 1 réservation | publier ; horaires ; ouverte ; masquée |
| B | Stripe prêt, 2 membres ; `pas_ouverts` = module ; « Masquer » ; tout fait | cochés ; coché ; liste absente ; liste absente |
| B | cave de démonstration | aucune carte, aucune lecture en plus |
| P | fin du parcours | « Ta cave est ouverte aux réservations » + « Copier mon lien » |
| P | landing « Ouvrir ma cave » | `/inscription` |
| P | parcours complet (inconnu `.example`, cave à la main, modèle, horaires, lien) | moins de 5 minutes, aucune erreur de console, `/r/<slug>` montre l'offre réservable |

## Performance (D-057)
- Mesurer avant et après (`node scripts/mesurer-navigation.mjs`) : Aujourd'hui de la démo (inchangé) et changements d'étape (moins de 300 ms). Chiffres dans la PR.
- « Continuer » moins de 500 ms hors dictée ; dictée avec « L'IA écrit… », délai nommé, rien d'écrit en cas d'échec.
- Recherche du registre : une requête, moins de 500 ms.
- Aucune dépendance nouvelle ; logo réduit dans le navigateur ; appels lents hors transaction.

## Hors périmètre
Google et Microsoft (connexion OAuth, à part de E2.6 qui passe par iCal), passkeys ; facturation et essai de 30 jours (on stocke `creeeLe` et `origine`) ; alertes WhatsApp ; textes juridiques définitifs ; vérification d'identité d'une cave ; « Mes caves » et ouvrir une autre cave ; traduction automatique pendant les premiers pas ; mise à jour du registre depuis l'application.

## Risques
1. **Le code part vers n'importe quelle adresse** : spam de tiers, épuisement des 300 e-mails par jour de Brevo. Parades : limites par adresse et par IP ; si abus, plafond global quotidien pour les adresses inconnues.
2. **Squat d'une fiche du registre** : le journal note si le domaine de l'e-mail correspond au site ; transfert à la main. À revoir à la 5e cave.
3. **Tests e2e de connexion** à mettre à jour dans la même PR.
4. **Hypothèses à vérifier en lisant le code** : `personnes_max` = places par créneau, emplacement du dictaphone et de l'envoi du logo, helper d'empreinte d'E5.8.
