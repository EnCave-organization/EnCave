---
type: progression
rang_actuel: 1
livraison_actuelle: L4
maj: 2026-12-25
---

# Progression

> Lu en début de chaque thread. Mis à jour en fin de thread (`.claude/rules/chef-de-cave.md`).

## Où on en est
**EnCave est le gestionnaire de réservations des caves valaisannes** (D-036). Tout le produit est dans [[produit/reference-encave]] (`docs/produit/reference-encave.md`).
- **Inscription des caves en libre-service codée le 5.12.2026 (D-099, D-102, PR #107) :** `/inscription` et `/connexion` (même écran, code à 6 cases), « Ouvrir ma cave » (registre de 343 caves, saisie à la main), quatre premiers pas `/premiers-pas/<cave>/…` (ta cave, première offre dictée ou par modèle, horaires, lien + code QR + copier/partager), puis Aujourd'hui avec la carte « Ta cave est ouverte aux réservations » et la liste « Pour aller plus loin ». La landing mène à `/inscription`. Mesure de l'hypothèse H-25 : `lien_copie_le`. Pages conditions et confidentialité **provisoires**.

- **Rang 1, livraison 1 (E1 à E4 : catalogue, calendrier, réservations, notifications).** Les maquettes sont validées par Sam : [15 écrans](https://claude.ai/artifact/91puA1a7L1DLqdgPutFfJi), source `docs/maquettes/livraison-1.html` (D-036, D-037).
- **Design system de l'application posé le 2.12.2026 (D-043) :** `docs/design-system/project/`, résumé dans `DESIGN.md`, [version navigable](https://claude.ai/artifact/DVfWDPRcAvvgucNhSVcs54). Écran de référence : O1 « Catalogue d'offres » en [haute fidélité](https://claude.ai/artifact/Ahi8APeEnDqP6cjx4kqQpN). Les 14 autres écrans restent en moyenne fidélité. La landing page est dessinée à part : maquette animée du 4.12.2026 (D-095, `docs/maquettes/landing/`, [aperçu](https://claude.ai/artifact/8y2fi4rVS2BRrP3Rs1q4ze)), à valider par Sam. **Landing codée à « / » le 4.12.2026 (D-096, PR #98) :** page statique fidèle à la maquette, prix dans `src/lib/offre-commerciale.ts`, animations GSAP chargées après la page. **Corrigée le 4.12.2026 après relecture par trois personas (D-097) :** assistant visible plus vite, prix fondateur par défaut, offre dite d'une seule façon, démo alignée sur le seed, métadonnées, `robots.txt` et `sitemap.xml`. `NEXT_PUBLIC_CONTACT_EMAIL` posée par Sam le 5.12.2026 (« Parler à Sam » et « Ouvrir ma cave » écrivent à une adresse `@encave.ch`). En attente : `/inscription` pour « Ouvrir ma cave », photo de la démo (Unsplash, auteur à relever), mentions légales et confidentialité. Photo du hero : vignes au-dessus d'un village du Valais, prise par Sam (5.12.2026), aussi utilisée pour l'aperçu de partage (`og-fully.jpg`).
- **Maquette cliquable de tout le rang 1 (E1 à E8) le 2.12.2026 (D-048) :** [l'application complète](https://claude.ai/artifact/AXNkftJ8rN4wihHeTCLNcX), côté cave et côté visiteur, données fictives. Source : `docs/maquettes/app/`. Sam ne l'a pas encore relue.
- **Téléphone repris et loader ajouté le 3.12.2026 (D-055) :** chaque écran de la maquette revu à 390 px ; le loader « EnCave qui s'écrit » est un composant du design system (`components/Loader/`), à brancher dans le code sur le lien touché (D-056), pas dans un `loading.tsx`.
- **Pile technique tranchée (D-040) :** une application Next.js sur Vercel, Postgres Neon à Francfort cloisonné par cave. Détail et coûts : [[architecture]] (`docs/architecture.md`).
- **Socle du code posé le 2.12.2026 (D-045) :** Next.js 16 à la racine, une page « EnCave », tests (Vitest, Playwright), CI GitHub Actions, `vercel.json`. En ligne sur https://encave-ashen.vercel.app (projet Vercel `encave`, créé par Sam le 2.12.2026). Base Neon branchée à Francfort, sans table (D-046). Tout ce qui tourne : [[infrastructure]] (`docs/infrastructure.md`).
- **E1 « Catalogue d'offres » en code depuis le 2.12.2026 (D-049 à D-051) :** tables et cloisonnement par cave, liste et fiche d'une offre (créer, modifier, publier, dupliquer, archiver), traduction allemand et anglais proposée par l'IA et relue par la cave. Démo en ligne avec une cave fictive : https://encave-ashen.vercel.app/cave/trois-murets/offres. Reste pour E1 : dictée (E1.8) et photos (E1.6). Plan : `docs/produit/plans/e1-catalogue.md`.
- **Modèles IA revus le 3.12.2026 (D-059) :** traduction et remplissage d'une offre dictée passent de Claude Sonnet 5.5 à Claude Haiku 5.5 (environ 20 fois moins cher), choix de Sam. Transcription inchangée (Voxtral Mini Transcribe 3). Chaque modèle se change par une variable dans Vercel, sans code. **Depuis le 25.12.2026 (D-129) :** adresse européenne d'OpenRouter, Mistral 5 Flash à l'essai à la place de Haiku 5.5, Voxtral Mini Transcribe 3.1.
- **E2 « Calendrier et disponibilités » en code depuis le 3.12.2026 (D-060, PR #47) :** chaque offre a ses créneaux réguliers, ses dates ou le mode « sur demande » ; fermetures de la cave ; offres incompatibles ; onglet Agenda (jour, semaine, mois) où l'on bloque un créneau d'un toucher. Les créneaux se calculent à la volée, en heure suisse. Outlook et Google Agenda (E2.6) reportés après E3 (D-061). Plan : `docs/produit/plans/e2-calendrier.md`.
- **E3 « Réservations » en code depuis le 3.12.2026 (D-063) :** saisie par la cave en moins de 30 s, places prises dans l'agenda, statuts, fiche de la réservation et du visiteur, modifier, annuler avec un motif, demandes de groupe à chiffrer, liste avec recherche et filtres, glisser une réservation vers un autre créneau. Les messages au visiteur sont préparés mais **rien ne part** avant E4 et ton accord. Plan : `docs/produit/plans/e3-reservations.md`.
- **E4 « Notifications » en code depuis le 3.12.2026 (D-064) :** confirmation, modification, annulation, prix et rappel de la veille au visiteur, dans sa langue, avec fichier d'agenda et lien personnel (annuler, changer d'heure, accepter un prix) ; alertes et résumé du soir pour la cave ; modèles réécrits par la cave (Réglages, Messages). **Garde-fou :** l'application est en mode essai, rien ne part ; chaque message est visible dans la fiche de la réservation. Plan : `docs/produit/plans/e4-notifications.md`.
- **E5 « Module pour le site » en code depuis le 3.12.2026 (D-072), livraison 2 :** le visiteur réserve seul en quatre étapes, en français, allemand ou anglais, sur une page EnCave `/r/<cave>` (lien, Instagram, code QR) ou sur le site de la cave par une ligne à coller (bouton ou calendrier). Confirmée, demande ou devis selon l'offre ; protection contre les robots sans captcha ; case d'accord pour les nouvelles ; couleur et logo de la cave dans Réglages, Module du site. Mode essai : rien ne part. Démo : https://encave-ashen.vercel.app/r/trois-murets. Plan : `docs/produit/plans/e5-module.md`.
- **Connexion des caves depuis le 3.12.2026 (D-075) :** le back-office demande un code reçu par e-mail (`/connexion`), sans mot de passe ; rôles propriétaire, bureau, accueil ; Réglages, Équipe pour ajouter une personne. La cave de démonstration affiche son code à l'écran (`claire@`, `pierre@`, `lea@trois-murets.example`). Une vraie cave s'ouvre par `pnpm cave:creer`.
- **E6 « Assistant e-mail et WhatsApp » en code depuis le 3.12.2026 (D-076), livraison 3 :** onglet Demandes (boîte unique, compteur), l'IA lit le message et EnCave rédige la réponse dans la langue du visiteur avec les créneaux libres, le prix et le lien de réservation ; la cave valide, corrige ou écrit en français (traduit avant l'envoi) ; la réservation s'inscrit quand le visiteur confirme. Assistant du vigneron (écrit ou micro) : qui vient, combien de places, inscrire, bloquer. Mode automatique et coupure dans Réglages, Assistant. En attendant Gmail et WhatsApp (comptes au nom de Sam), on colle le message reçu. Mode essai : rien ne part.
- **E7 « Jour J et suivi » en code depuis le 3.12.2026 (D-078), livraison 3 :** page « Aujourd'hui » (première page) : à faire, liste du jour par créneau, Arrivé ou Absent d'un geste, note après la visite, visiteurs sans réservation ; merci du lendemain dans la langue du visiteur, avec le lien d'avis Google une fois par an (lien collé par la cave). Mode essai : rien ne part.
- **E8 « Paiement en ligne » en code depuis le 3.12.2026 (D-079), livraison 4 :** par offre, sans paiement, sur place, acompte ou paiement complet ; le visiteur paie par TWINT ou carte à la réservation, places tenues 15 minutes ; remboursement automatique à l'annulation et manuel depuis la fiche ; onglet Paiements avec le relevé du mois et l'export pour la comptabilité. Stripe Connect retenu. **Stripe branché en mode test le 4.12.2026 (D-083, PR #76, #77)** : la cave relie son compte dans Réglages, Paiement (inscription hébergée chez Stripe), le visiteur paie sur la page Stripe en CHF (TWINT une fois validé pour la cave, et carte), les remboursements partent chez Stripe. Clé de test : aucun argent réel. Les caves non reliées restent simulées.
- **Refonte UX du back-office le 4.12.2026 (D-087 à D-091, PR #88 à #92) :** finition commune (panneau, double bordure, pilules), nouvelle offre en 6 étapes avec ses créneaux, retour à l'écran de départ après chaque action avec « Voir », demandes en deux colonnes sur ordinateur, page visiteur plus moderne (barre d'étapes, cartes d'offre), puis les frictions trouvées par la secrétaire et le vigneron. [Avant et après, 20 écrans](https://claude.ai/artifact/Y9Jhe9eE7ptYZFjsAbF6PF).
- **« Voir une démo » le 5.12.2026 (D-103) :** page `/demo`, reliée depuis la landing, avec un film d'une minute fait avec HyperFrames à partir des vrais écrans de la cave fictive (site de la cave, visiteur qui réserve, alerte, assistant qui répond en allemand, jour J). Deux formats (ordinateur, téléphone et Instagram) dans `public/demo/`. Se refait en deux commandes : `scripts/demo-video/README.md`. Voix off en français, musique de fond (« Bossa Antigua », Kevin MacLeod, CC BY 4.0, crédit sous le film) et bruitages ajoutés le 5.12.2026 (D-104). Plus tard, avec l'accord de Sam : une version par cave, avec son propre site.
- **E2.6 « Outlook et Google Agenda » en code depuis le 5.12.2026 (D-100) :** Réglages, Agenda relié. La cave colle l'adresse iCal secrète de son agenda Google ou Outlook ; un rendez-vous y rend le créneau indisponible dans EnCave en moins de 5 minutes (relu à la demande, sans compte au nom de Sam), affiché « Occupé dans Outlook » dans l'Agenda. Dans l'autre sens, un flux privé des réservations s'ajoute à Google ou Outlook (qui le relisent toutes les quelques heures). Plan : `docs/produit/plans/e2-6-agendas.md`.
- **Audit du code le 5.12.2026 (D-109) :** cloisonnement entre caves solide ; refactor sans changement visible (−172 lignes dans `src`, tests compris ; doublons fusionnés). 16 bugs rares corrigés le 6.12.2026 sur la même branche, chacun avec son test (PR #114), campagne de la secrétaire sur la branche : aucune régression ; mergée et déployée sur demande de Sam le 6.12.2026 ([[audits/2026-12-05-audit-code]]). Question pour Sam (retour de la campagne) : quand la cave choisit une autre langue pour un visiteur connu, la langue connue prime-t-elle ?
- **Caves lisibles par les assistants IA le 18.12.2026 (D-112, pari 1 de la vision IA) :** la page `/r/<cave>` porte les offres en schema.org, `/r/<cave>/llms.txt` les donne en texte (fr, de, en, jours libres en direct), `/llms.txt` décrit EnCave sans lister les caves. Chaque réservation en ligne venue de ChatGPT, Perplexity, Claude, Gemini, Copilot ou Le Chat le note au journal (H-34). À Sam : le guichet commun et la réservation directe par les agents.
- **Page de la cave enrichie le 18.12.2026 (D-116) :** sous ses offres, `/r/<cave>` montre photos, histoire (fr, de, en, l'IA propose les traductions), cépages, comment venir (gare, parking, car), langues de l'accueil et liens vers son site et ses réseaux ; tout passe aussi dans le JSON-LD et le `llms.txt`. La cave l'écrit dans Réglages, Page de la cave. Adresse canonique, cave fictive hors de Google. **Domaine `encave.ch` :** le DNS pointe déjà sur Vercel ; reste à déplacer le domaine de l'ancien projet `encave-app` vers `encave` (Sam, dans Vercel).
- **WhatsApp relié directement le 18.12.2026 (D-113) :** la cave relie son propre WhatsApp Business (coexistence Meta) dans Réglages, Assistant, sans changer de numéro ni d'application. Les messages des visiteurs, vocaux compris, arrivent dans Demandes ; la réponse validée part de son numéro dans les 24 heures ; ce qu'elle répond depuis son téléphone range la demande. Garde-fou `WHATSAPP_MODE` (essai par défaut). En attente : l'application Meta d'EnCave, au nom de Sam.
- **Fiche Google des caves (E9) préparée le 18.12.2026 (D-114) :** automatisable par l'API Google Business Profile (gratuite) : lien « Réserver » vers la page EnCave, horaires et fermetures, description, photos, relus par la cave avant publication. Plan : [[produit/plans/e9-fiche-google]]. Attend l'accès Google, à demander par Sam ([[acces-api-google-business]]) ; l'étape 0 (tout préparé, la cave colle) attend sa maquette.
- **Prochaine étape :** le rang 1 est complet en code, E2.6 compris. Reste : une vraie cave pilote (et vérifier avec elle les étapes Google et Outlook, H-24).
- **Repo nettoyé le 2.12.2026 (D-038) :** il ne garde que le produit. L'outillage Python des niveaux 2 et 3 (scripts, tests, hooks, CI) est retiré ; il reste dans l'historique git.

Avant la référence produit, du 30.11 au 2.12.2026 : socle du projet, studio de dev, carte des 343 caves, puis plusieurs positionnements (bureau du vigneron, fiches et newsletters) abandonnés au profit des réservations. Le détail est dans le journal plus bas et dans [[decisions]].

## Prochaines actions
- [ ] **Domaines du registre (D-125)** — Contrôle mensuel fait par la routine « Registre des caves » (D-136). À lancer aussi à la main avant chaque import : `pnpm registre:domaines --reseau`.
- [ ] **Inscriptions (D-125)** — `ENCAVE_EMAIL_ALERTES` posé par Sam le 25.12.2026. Sous 24 h, consulter `pnpm cave:attente`, vérifier l’identité auprès de la cave, puis publier avec `pnpm cave:valider <slug>` ou libérer la fiche avec `pnpm cave:valider <slug> --refuser`. D-125 confirmée par Sam le 25.12.2026 (D-128).

**Agents**
- [x] **Deux échecs Playwright du 23.12.2026** : dates de test corrigées le 24.12.2026 (#125). `main` est vert.
- [x] **Argent, avant la première cave avec paiement en ligne** : solde masqué, prix au déplacement, offre passée sur devis et remboursement prérempli corrigés le 25.12.2026 (#147).
- [x] **Double réservation par le retour du navigateur** : corrigée le 25.12.2026 (#148).
- [ ] **Formulaires peut-être périmés ailleurs** (même défaut que « Modifier » une réservation, corrigé en #139) : offres, réglages de paiement, présentation de la cave. Rien n'a été reproduit ; à contrôler.
- [ ] **Remarques non bloquantes des relectures** : liste dans « Mémoire de pilotage », dette technique, plus bas.
- [ ] **Film de la page `/demo`** : il promet plus que le produit (confirmation reçue, « l'assistant répond » à un e-mail). À refaire avec Sam.
- [x] **Pile technique** du produit : tranchée le 2.12.2026 (D-040, `docs/architecture.md`).
- [x] **Socle du code** (2.12.2026, D-045) : projet Next.js, CI GitHub Actions, `vercel.json`. Neon viendra avec la première table (E1) (plan gratuit tant qu'aucune vraie cave ne l'utilise ; passage à Vercel Pro, 20 $ par mois, au lancement de la cave pilote, accepté par Sam, D-041).
- [ ] **Livraison 1 :** `planificateur` sur E1 à E4 (exemples vérifiables tirés des critères d'acceptation), puis `codeur` et `verificateur`, epic par epic.
  - [x] E1 étapes A, B, C : données, écrans, traduction par l'IA (PR #35, #36, #37).
  - [x] E1 étape D : photos des offres (E1.6, Vercel Blob, D-052).
  - [x] E1 étape E : dictée d'une offre par message vocal (E1.8, D-053). E1 est complet ; à essayer en vrai avec une cave.
  - [x] E2 Calendrier (PR #47, D-060). E2.6 Outlook et Google fait le 5.12.2026 (D-100).
  - [x] E3 Réservations (D-063).
  - [x] E4 Notifications (D-064). En mode essai : aucun e-mail ne part tant que Sam n'a pas ouvert Brevo et dit oui.
- [x] **E5 Module pour le site** (D-072), écarts des campagnes corrigés (D-073). Reste : options et adresse de la cave pas traduites, code à coller à essayer sur un vrai WordPress.
- [x] **Connexion avant toute vraie cave** (D-075) : code par e-mail, rôles, équipe. Les codes d'une vraie cave ne partent qu'une fois Brevo ouvert. Écarts des campagnes corrigés (D-077).
- [x] **E7 Jour J** (D-078). Reste : essayer la page du jour avec une vraie cave un samedi.
- [x] **E8 Paiement** (D-079), Stripe en test (D-083). Cave de démonstration reliée et paiement carte + remboursement testés en production le 4.12.2026. Reste : TWINT (validation Stripe pour la cave : mentions et conditions sur sa page depuis le 18.12.2026, D-114), le paiement d'une offre validée par la cave. Tests de la route des avis et de l'installation faits le 18.12.2026 (D-114). Passage en réel : [[bascule-reel]].
- [x] **E6 Assistant** (D-076). Reste : relier Gmail et Outlook (E6.1) ; mesurer la lecture sur 100 vraies demandes (H-21).
- [x] **WhatsApp relié directement (18.12.2026, D-113)** : la cave relie son WhatsApp Business dans Réglages, Assistant et garde son application ; messages et vocaux des visiteurs dans Demandes ; réponse validée envoyée de son numéro (mode essai : rien ne part). **Dormant tant que Sam n'a pas ouvert l'application Meta d'EnCave** (étapes dans la PR, variables dans [[infrastructure]]). Ensuite : alertes à la cave par WhatsApp (E4.4, D-065), et H-42 avec la cave pilote.
- [x] **Écarts de la campagne métier E1 à E4 corrigés** (3.12.2026, D-070) : heure qui ne saute plus, fermeture qui montre ses réservations, « Publier » qui dit pourquoi, recherche sans accents, nombre de personnes au clavier, langue du visiteur reprise, lieu traduit, « Bloquer 10:00 » nommé, onglets à 390 px, « 7 jours » côté visiteur, motif « Doublon ou erreur de saisie » sans message (D-068), signature sans doublon, compteur de recherche, dernière visite sans les annulées. Seconde campagne de la secrétaire (`docs/tests-metier/2026-12-03-campagne-2-correctifs.md`) : 9 points sur 10 tenus, les 6 restes corrigés à leur tour.
- [ ] **Retirer `ENCAVE_DEMO`** de Vercel (production) quand la première vraie cave arrive : la cave fictive ne doit plus être recréée.
- [ ] **Vérifier tôt** (référence, section 10) : conditions et délai d'un compte WhatsApp professionnel, vérification de sécurité Google pour lire Gmail, prestataire de paiement avec Twint. Recherche seulement : aucune demande ne part au nom de Sam.

- [ ] **Suite de la refonte (retours des testeurs, D-091) :** faits le 18.12.2026 (D-115) : confirmer ou refuser depuis la liste et Aujourd'hui, options traduites côté visiteur (l'adresse postale reste telle quelle, le lieu était déjà traduit), filtre par date visible au téléphone. Restent : jours d'ouverture par défaut d'une nouvelle offre ; prévenir avant de publier sans allemand ; « Lire en français » sous une réponse rédigée en allemand ; vignette 96 px et nom de cave 26 px (spec 3.22).

**Sam**
- [x] **Sauvegarde de la base** : secrets posés par Sam le 25.12.2026, première copie réussie le même jour, lancée à la main (exécution 51776303571 : « Restauré à l'identique : 31 tables, 29 politiques, 5 caves, 18 réservations ») ; le passage de nuit est programmé, le premier reste à constater. Le workflow et la CI sont passés en PostgreSQL 18, la version de la base (PR #145). Reste : une restauration à la main par le chef de cave sur une branche Neon d'essai ([[sauvegarde]]).
- [ ] **Mentions légales et confidentialité de la landing** (LCD, nLPD) : Sam y reviendra plus tard (5.12.2026). Aucun skill dédié ; l'agent rédige des textes types quand Sam donne le nom de l'éditeur (raison individuelle ou société), l'adresse à publier, l'e-mail de contact et le numéro IDE s'il existe. À relier à la vérification du contrat de travail (activité accessoire).
- [x] **Base Neon** installée le 2.12.2026 (D-046).
- [ ] **GitHub, depuis un ordinateur** : cocher « Automatically delete head branches » et protéger `main` avec la CI obligatoire (étapes dans `docs/infrastructure.md`).
- [x] **Clé OpenRouter** dans Vercel (`OPENROUTER_API_KEY`, production et preview) : sert à la traduction des offres (E1.7).
- [ ] **Domaine `encave.ch`** (D-116) : le DNS Infomaniak est déjà bon. Dans Vercel, retirer `encave.ch` et `www.encave.ch` du projet `encave-app`, puis les ajouter au projet `encave` (étapes dans la PR de D-116).
- [x] **Projet Vercel `encave` créé** le 2.12.2026, relié au repo : https://encave-ashen.vercel.app. Connecteur Vercel de Claude reconnecté par Sam : il voit le projet.
- [x] **Repo transféré** dans l'organisation `EnCave-organization` le 2.12.2026 (D-047) : app Claude installée, Vercel relié.
- [x] **Relecture Claude sur GitHub réveillée** (D-039) : secret `CLAUDE_CODE_OAUTH_TOKEN` ajouté par Sam le 2.12.2026.
- [ ] **Brevo : signature DKIM d'`encave.ch`** (D-082). Les e-mails partent depuis `samuel@encave.ch` (livrés, tous vers toi en mode test). Pour moins d'indésirables : Brevo, Domaines, `encave.ch`, « Authentifier », puis ajouter les lignes DKIM dans le DNS. Le passage aux vrais visiteurs reste ta décision.
- [ ] **Faire le parcours de test** ([lien](https://claude.ai/artifact/DdNLVQyu6LHbAhhwnc5imD)) avant de choisir la cave pilote, puis écrire « j'ai fini le test » dans le fil.
- [ ] **Ouvrir l'application Meta d'EnCave pour WhatsApp** (D-113) : portefeuille Meta Business au nom d'EnCave, vérification de l'entreprise, application « WhatsApp », statut de fournisseur technique, puis les variables `WHATSAPP_*` dans Vercel (liste dans `docs/infrastructure.md`). Gratuit chez Meta. Tant que ce n'est pas fait, la carte WhatsApp dit « Bientôt ».
- [ ] **Demander à Google l'accès à l'API Business Profile** (D-114, gratuit, ≈ 20 min) : étapes dans [[acces-api-google-business]]. Le plus court : te faire ajouter gestionnaire de la fiche d'une cave amie qui a un site. Puis écrire « demande Google envoyée » dans le fil.
- [ ] Linear : facultatif. Le suivi vit dans ce fichier.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Pilote (D-127) : tranché le 25.12.2026 (D-130).** Les trois mois partent de la mise en service, Sam prolonge au cas par cas, le rabais à vie est perdu après une interruption.
- **Prix et vitrine (rapports business du 24.12)** : Domaine à 390 CHF jugé trop cher et pas livrable ; titre de la vitrine « Vos dégustations se remplissent » non prouvé ; aucun moyen de te joindre autre qu'un lien e-mail ; feuille de route placée avant les prix.
- **IA et messages des visiteurs** : **tranché le 25.12.2026 (D-129)** : tous les appels passent par l'adresse européenne d'OpenRouter, Mistral 5 Flash à l'essai. Reste à faire par l'agent : un appel réel en production pour chaque usage, puis la comparaison de qualité avec Haiku 5.5.
- **Réglages avant la première vraie cave** (étapes dans `docs/bascule-reel.md` et `docs/sauvegarde.md`) : e-mails en réel avec DKIM, textes légaux, Vercel Pro et Neon payant (dépenses). Plus tard, pas nécessaires pour le pilote selon le guide de bascule : le domaine `encave.ch` et la protection de `main` (étapes dans `docs/infrastructure.md`).
- **Cave pilote :** Gilliard avec Julien, une petite cave, ou les deux (référence, question ouverte 1). Contacter une cave est une action en ton nom.
  - **Chamoson (18.12.2026) :** Sam a des contacts qui peuvent le présenter. Guide d'approche (message au contact, entretien de 45 min, futur imaginé avec la cave) : [[vente/approche-chamoson]]. Cibles : Sélection Comby, La Tornale et Petite Vertu, les caves sur Eventbrite ou Weezevent, puis Cybèle ou Claire Remondeulaz. Pilote gratuit trois mois au moins, puis moitié prix à vie (D-127).
- **Visibilité IA (D-112) :** le guichet commun pour les assistants (annuaire de toutes les caves EnCave, serveur MCP public) touche « pas de portail EnCave ». Recommandation : pas avant 5 caves en service.
- **Questions ouvertes de la référence (section 13) :** séjours, paiement par offre, prix, portails. Elles se tranchent avec la cave pilote.
- **Ouvrir les comptes externes** quand on y arrivera (WhatsApp professionnel, Google, prestataire de paiement) : actions en ton nom, et parfois des dépenses.
- **Vérifier ton contrat de travail** (autorisation d'activité accessoire) avant de facturer quoi que ce soit.
- **Client sans e-mail (campagnes du 3.12.2026) :** comment il reçoit sa confirmation, texte à copier dans le WhatsApp de la cave (gratuit) ou SMS envoyé par EnCave (payant chaque mois). Sam a dit le 3.12.2026 « on laisse comme ça pour l'instant ».
- **Réseaux sociaux (D-098, [[reseaux-sociaux]]) :** validée le 5.12.2026 : ton LinkedIn en ton nom, la marque sur Instagram `@encave` + Facebook copié. À faire par toi : réserver les noms `@encave` (Instagram, Facebook, YouTube). Rien n'est publié sans toi.
- **Mentions légales (inscription, D-099) :** remplace les pages provisoires `/conditions` et `/confidentialite` (texte « en préparation ») par les vraies mentions légales, conditions et politique de confidentialité, puis change `CONDITIONS_VERSION` dans `src/lib/conditions.ts` : les caves inscrites les accepteront de nouveau.
- **Solde Treg : 10,39 $ le 2.12.2026** (lu avec l'outil `balance` de Treg). Journal : `docs/depenses.md`.

## La roadmap (sans dates)
> **Vue sur 5 ans** (16.12.2026, agent `tech-lead`, D-110) : [[produit/roadmap-5-ans]], chiffres visés par année, idées de Sam rangées, pari du carnet de cave à la voix. Proposition à relire par Sam.
> **Vision IA du vin en 2031** (16.12.2026, agent `tech-lead`, D-111) : [[produit/vision-ia-2031]], le monde du vin quand chaque client a un assistant IA, sept changements de paradigme, 19 idées, 4 paris à essayer en un week-end chacun. Proposition à relire par Sam.

Détail des epics dans la référence, section 5. On ne passe au rang suivant que si la porte est franchie.

| Rang | Objectif | Epics | Porte pour passer au suivant |
|---|---|---|---|
| **1** ← ici | Gestionnaire de réservations | E1 à E8 | 5 caves paient et utilisent l'agenda chaque semaine (validation commerciale ; les caves fondatrices gratuites valident le produit, D-121) |
| 2 | Diffusion vers les portails | E9 à E11 | Une cave publie sur 3 canaux sans ressaisie ; 15 caves payantes |
| 3 | Faire revenir les visiteurs | E12 à E15 | Les caves envoient au moins une campagne par trimestre |
| 4 | Relier à la vente de vin | E16 à E18 | Des ventes attribuées à une relance EnCave |
| 5 | Bureau complet | À définir avec les caves clientes | — |

Rang 1 en quatre livraisons : **L1** E1 à E4 · **L2** E5 module pour le site · **L3** E6 assistant e-mail et WhatsApp, E7 jour J · **L4** E8 paiement en ligne. Les quatre sont en code ; la porte reste à franchir.

## Mémoire de pilotage
> Reprise du carnet du chef de cave le 25.12.2026 (D-132). On retire ce qui est réglé.

**Préférences de Sam**
- Un seul interlocuteur, en langage naturel ; pas de relecture de chaque PR (D-118, D-124).
- Changer de modèle plutôt qu'attendre un quota, à condition de le lui dire. Jamais de modèle remplacé en silence.
- Pas de changement des réglages globaux de Windows ; une correction locale d'abord.
- Lire Vercel par le connecteur seulement : `vercel env ls` sans session a ouvert une demande d'accès chez lui.
- Son critère pour le produit : beau, bien fait, utile, rapide et sécurisé.
- Ses goûts et ses retours, avec ses mots : `.claude/rules/oeil-de-sam.md`.

**À reprendre, quand Sam le demande**
- Solde affiché au visiteur après un geste commercial (`src/app/v/[slug]/[jeton]/page.tsx:51`, `src/domaine/notifications/regles.ts:233`).
- « Sans interruption » à ajouter après « à vie » : vitrine, `reference-encave.md:554`, supports de vente parlés (D-130).
- Documents d'avant D-129 : `roadmap-5-ans.md:114` et `:141`, `reference-encave.md:528`, `assistant.ts:2` ; `maj` de `docs/sauvegarde.md`.
- Décisions à noter : règle de renvoi d'un formulaire (précise D-126), « solde à vérifier » (précise D-080).
- Banc d'essai de l'IA (`pnpm ia:banc`) jamais lancé : attend une clé OpenRouter plafonnée de Sam. Ses contrôles de fidélité sont des indices, pas des preuves. Voix et lecture d'un message de visiteur pas encore essayées en réel depuis D-129.
- Restauration de la sauvegarde à la main, premier passage de nuit de la sauvegarde, et premier passage de la tâche du soir (17:00 UTC, `CRON_SECRET` posé par Sam le 25.12.2026) à constater.
- Quatre passages « à trancher » de `docs/vente/accord-pilote.md` : à Sam.
- Avant un entretien : revérifier la démo, dont le parcours Demandes en allemand (`docs/vente/demo-10-minutes.md`).

**Dette technique**
- Réservations à 1280 px : le lien « Rechercher » (`src/app/cave/[slug]/reservations/page.tsx:88`) reste affiché sous le titre, juste au-dessus du champ de recherche. À réserver au téléphone.
- `src/db/reservations.test.ts:330` (recherche par numéro « 1032 ») a échoué 3 fois sur 3 en local le 25.12.2026, vert en CI ; cause non établie. Pour la routine « Ménage du code ».
- `tests/e2e/module.spec.ts:69` instable : marge du test trop courte, ou attente au plus juste dans `src/app/r/[slug]/actions.ts`. Proposé : 50 ms de marge dans l'attente, 10 s pour l'assertion.
- `amorce.test.ts` découpe ses chemins sur « / » et échouerait sous Windows (non relancé).
- L'alerte du soir compte tous les échecs depuis toujours (#130).
- Borne des options écrite à deux endroits : `src/db/en-ligne.ts` doit appeler `quantiteOption` (#136).
- Refus d'une inscription saisie à la main non rattaché à une fiche, requêtes en boucle dans `src/db/inscription.ts:64` (#127) ; `Retry-After` sans plafond dans `registre:domaines`, 36 domaines non vérifiés.
- Agenda du jour sur ordinateur : « Réserver » et « Bloquer » empilés. Module du site au téléphone : choix « bouton ou calendrier » sur deux lignes.
- Pages légales non liées dans le pied de page de la vitrine ; fermeture d'un compte de cave à prévoir.
- Aucun test que `cle_soumission` est nulle après effacement (#135).
- Table `caves` lisible en entier par le rôle applicatif (aucune fuite active, audit du 24.12).
- Avis Stripe relus sans secret : le champ `account` reste à éprouver par un essai (audit du 24.12).
- Défilement des pages légales à 390 px : à vérifier par un essai (audit du 24.12).
- Variable d'aperçu `ENCAVE_ADRESSE` périmée dans Vercel.

**Risque**
- Code livré n'est pas adoption : la porte du rang 1 est cinq caves qui paient et utilisent l'agenda chaque semaine (H-16). Aucune cave réelle ne l'utilise encore.

**Leçons**
- Une CI verte ne suffit pas : le vérificateur à contexte vierge a bloqué dix PR sur douze le 24.12 pour des défauts que les tests ne voyaient pas.
- Le vérificateur attend la CI avant son verdict ; rejouer sur un Postgres jetable trouve ce que la lecture seule manque.
- Deux PR vertes séparément peuvent casser ensemble : fusionner `main` dans la branche et relancer la CI avant de merger la seconde.
- Un contrôle écrit sur une hypothèse se vérifie au premier lancement réel : le faire tôt.
- Tests Playwright : arrondir les mesures au centième, attendre un signal propre à la page d'arrivée.
- Un prix d'API peut cacher une remise, un modèle un raisonnement obligatoire : lire sa fiche complète.
- Vérifier avant d'affirmer une limite. Une règle écrite n'est pas un contrôle.
- Le registre des décisions se compare à son historique avant une clôture importante (D-122).

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 25.12.2026 — Skill `verify`
- Demande de Sam, d'après un conseil de Boris Cherny (Claude Code) : donner à Claude un moyen de vérifier son travail. `/verify` lance le terrain d'essai, joue le parcours, essaie de casser et regarde les captures. Obligatoire pour le codeur et le vérificateur quand l'application change (D-138).
- Premier essai : la correction des doubles réservations (#148) tient. Le terrain d'essai créait une base sans UTF-8, où « Müller » était introuvable : corrigé dans `scripts/terrain-essai.sh`.

### 25.12.2026 — Six routines
- Demande de Sam, d'après l'usage de Boris Cherny : garde du soir, casseur d'app, docs à jour, ménage du code, registre des caves, point du lundi (D-136). Consignes : `.claude/routines.md`. La tâche du soir laisse maintenant une trace au journal. À constater : le premier passage de chaque routine.

### 25.12.2026 — Revue des huit agents
- Demande de Sam : garder les 8 agents, un modèle fixe pour chacun, travail à la demande seulement, et un chef de cave qui regarde chaque résultat comme lui. Fait (D-135) : fiches à jour, règle `.claude/rules/oeil-de-sam.md`, terrain d'essai local (`scripts/terrain-essai.sh`, `docs/tests-metier/terrain.md`), équipe de la factory à jour.
- Reste : une première campagne des deux testeurs sur le terrain local, à la prochaine demande.

### 25.12.2026 — Ménage des skills
- Revue des 24 skills avec Sam : 14 supprimés (réseaux sociaux, design hors `ux-ui`, GSAP inutilisé, `fin-de-session`), 10 gardés. `humanizer` gère le français (`francais.md`). La clôture d'un thread est une liste courte dans `.claude/rules/chef-de-cave.md` (D-133).
- Suite : revue des huit agents. Plugin `ponytail` retiré, sa règle est dans la fiche du codeur (D-134). À regarder : le journal ci-dessous dépasse de loin ses 5 entrées.

### 25.12.2026 — Fin de T3 Code, retour dans le Project
- Demande de Sam : quitter T3 Code, faire le ménage sans toucher au code de l'app. Fait (D-132) : `T3/`, `docs/cerveau/` et la branche `carnet` retirés, règles allégées, l'utile du carnet repris ci-dessus. Codex ne sert plus qu'à relire les PR.
- Suite : revue des huit agents de `.claude/agents/` avec Sam, dans son propre thread ; puis l'équipe affichée par `factory/page/projet.json` à mettre à jour.

### 25.12.2026 — L'étage 3D de la factory
- Module autonome `factory/` (D-131) : un étage de bureaux en 3D où l'on rejoue le travail réel des agents, tiré de GitHub, et une mission type en exemple. Mode d'emploi et extraction : `factory/README.md`.
- Suite, si Sam valide le rendu : le direct (les threads publient leurs activités, page hébergée avec accès protégé).

### 25.12.2026 — Sam confirme D-125 et fixe le pilote

- Sam a confirmé D-125 (D-128).
- Pilote : gratuit trois mois au moins, puis moitié prix à vie pour la cave qui continue (D-127). Documents de `docs/vente/` mis à jour ; point de départ, prolongation et perte du rabais confirmés par Sam (D-130).

### 24.12.2026 — Audit à trois modèles et corrections pour la première cave pilote
- Audit complet demandé par Sam (exécution T3 `b7d8a4f3c207a6db953b402d1ec0c18d`, Fable 5.2, gpt-6.3-astra, gemini-4-carbon, contradictions croisées) : pas prête telle quelle pour une vraie cave, écart court. Sam a délégué la journée (« tu peux prendre la main aujourd'hui »).
- Quatorze PR fusionnées et déployées (#126 à #139), après la Factory T3 v4 (#124) et les dates de test (#125) : e-mails en trois langues, visiteur rapide et pages d'erreur, tâche du soir honnête, corrections au téléphone, vitrine qui ne promet que ce qui marche, pas de faux paiement pour une vraie cave et inscription publiée selon le domaine (D-125), sauvegarde nocturne chiffrée avec export et effacement, annulation figée et double envoi (D-126), écrans (Aujourd'hui, réglages, visiteur, agenda), puis les corrections du contrôle final.
- Contrôle final par `secretaire-cave` et `vigneron-novice` sur la production, dans un vrai navigateur : quatre défauts bloquants trouvés et corrigés (#138, #139) : « Modifier » qui perdait une personne, date qui sautait au changement d'offre, « sera prévenu » alors que rien ne part, réponse prête pour une date passée.
- Rapports business : prix et modèle, vente et e-mails, promotion (deux avis) ; dix documents de vente dans `docs/vente/`. Revue UX par gpt-6.3-astra (Gemini en quota).
- Appris : une CI verte ne suffit pas, le vérificateur à contexte vierge a bloqué presque chaque PR au moins une fois pour un défaut que les tests ne voyaient pas ; deux PR vertes séparément peuvent casser ensemble.
- Mesuré sur la production : navigation au téléphone entre 219 et 233 ms au fil de la journée, 233 ms après la dernière fusion (budget 300 ms).
- Ouvert : quatre remarques sur l'argent et la double réservation par le retour du navigateur (prochaines actions) ; la sauvegarde réelle n'avait jamais tourné (fait le 25.12.2026).

### 23.12.2026 — Factory T3 v4 et chef de cave permanent
- Demande de Sam : un chef de cave autonome et permanent, qui lance lui-même les workflows T3. Fait (D-117 à D-119) : `T3/` dans le dépôt, workflow `encave` v4 (mode `auto` pour Claude, Codex et Gemini, jamais `full-access` ; mode `revue` à trois modèles), lancement par la CLI `t3 workflow start`, deuxième cerveau dans `docs/cerveau/` avec un carnet sur la branche `carnet`. Aucune fonctionnalité du produit n'a changé.
- Skills (D-120) : `T3/SKILLS.md` dit quel rôle lit quel skill sur quel fournisseur ; le chef de cave les transmet, chaque rapport les trace. Testé sur les trois fournisseurs.
- Arbitrages de Sam : validation fonctionnelle et commerciale distinguées (D-121) ; registre des décisions réparé depuis Git (D-122) ; `humanizer` permis à l'agent UX, `grilling` en workflow sans interlocuteur, modèle demandé et modèle vérifié (D-123).
- Appris : le pilote du matin s'était figé sur des demandes d'approbation ; PowerShell 5.1 casse les accents hors du harnais (parade : `chcp 65001`).
- Changé par Sam : d'abord il valide les merges (D-118), puis, le même jour, il les rend au chef de cave quand la CI est verte et le travail bon (D-124).
- Deux parcours Playwright échouaient à cause des dates de test autour de la fermeture de la démo : corrigés dans la PR #125 (trois fichiers de test, aucun code du produit).

### 18.12.2026 — Finaliser l'app pour les entretiens
- Demande de Sam : finaliser l'app à montrer aux caves de Chamoson. Fait (D-115) : page de mentions légales et conditions de chaque cave en trois langues (exigence de TWINT), saisie dans Réglages, Paiement ; options traduites pour le visiteur ; confirmer ou refuser une demande d'un geste depuis la liste et Aujourd'hui ; filtre par date qui était caché au téléphone ; démo qui suit le jour de la remise à zéro ; tests des avis Stripe. Rien n'est basculé en réel.
- Docs : [[vente/demo-10-minutes]] (la démo guidée sur téléphone) et [[bascule-reel]] (qui fait quoi pour passer en réel).
- À trancher par Sam : ajouter `CRON_SECRET` ; confirmer la gratuité du pilote ; le jour venu, « on passe les e-mails en réel » et « on retire la démo ».

### 18.12.2026 — Fiche Google des caves
- Demande de Sam : « doper » les caves partenaires et automatiser la fiche Google. Fait (D-114, H-43) : plan E9 (API Business Profile, lien « Réserver », horaires, description, photos, relecture par la cave, garde-fou `GOOGLE_FICHE_MODE`, étape 0 sans API) et guide de la demande d'accès pour Sam. Pas de code : l'étape 0 attend sa maquette, la suite l'accès Google.

### 18.12.2026 — WhatsApp relié directement
- Demande de Sam : intégrer WhatsApp directement dans l'app. Fait (D-113, H-42) : la cave relie son WhatsApp Business en coexistence (elle garde son application), webhook `/api/whatsapp` signé, messages et vocaux dans Demandes, réponse depuis son numéro derrière `WHATSAPP_MODE`, réponses faites depuis le téléphone rangées, jeton chiffré. Essai local : un message signé de bout en bout, compté une seule fois. Attend l'application Meta d'EnCave (Sam).

### 18.12.2026 — Approcher les caves de Chamoson
- Demande de Sam : quoi dire à ses contacts de Chamoson, comment préparer l'entretien avec une cave, et imaginer son futur avec elle. Fait : `docs/vente/approche-chamoson.md` (message au contact, préparation, entretien de 45 min, quatre paris de la vision racontés à la cave, idée « Chamoson village pilote »). Aucun contact pris par l'agent.

### 16.12.2026 — Vision IA du vin en 2031
- Demande de Sam : les usages IA les plus innovants, où va l'IA d'ici 5 ans, et les changements de paradigme (exemple : Skydive d'OpenAI, l'ordinateur dirigé à la voix). Fait par l'agent `tech-lead` sur Fable, à la demande de Sam : `docs/produit/vision-ia-2031.md` (D-111), hypothèses H-33 à H-41.
- À trancher par Sam : les 5 questions de la section 9 (guichet pour les agents, goût des visiteurs, voix du vigneron, rythme des essais, partenaires de recherche).

### 16.12.2026 — Roadmap sur 5 ans
- Demande de Sam : un agent entrepreneur-ingénieur, type tech lead d'un labo d'IA, pour la roadmap sur 5 ans. Fait : agent `tech-lead` (`.claude/agents/tech-lead.md`) et `docs/produit/roadmap-5-ans.md` (D-110), hypothèses H-26 à H-32.
- À trancher par Sam : les 5 questions de la section 8 de la roadmap (carnet de cave à la voix, site à 1 500 CHF, Vaud, temps disponible, missions IA hors vin).

### 05.12.2026 — Zone de saisie de l'assistant refaite
- **Fait :** à la demande de Sam (« tout est collé, le bouton Envoyer est bizarre, on ne comprend pas le bouton parler »), l'îlot du bas de `/assistant` est refait avec `high-end-visual-design` et `impeccable layout` : « Essaie par exemple » au-dessus des exemples, champ large dans une carte à double bord, bouton « Parler » écrit en toutes lettres (« J'ai fini » pendant l'écoute), « Envoyer » écrit, grisé tant que le champ est vide. L'îlot reste en bas de l'écran, au-dessus de la barre du téléphone. Seule l'interface change, pas la logique de l'assistant.
- **À trancher par Sam :** rien.

### 05.12.2026 — Plugin ponytail
- Fait : code du plugin relu (hooks locaux, aucun appel réseau par défaut, gratuit), activé pour tout le repo dans `.claude/settings.json`, figé sur v5.3.3 (D-107).
- À trancher par Sam : rien. S'il trouve les réponses trop sèches : `/ponytail lite` ou `/ponytail off`.

### 05.12.2026 — Correctifs du retest de Sam
- Fait : 10 points du retest (calendrier maison, 7 jours en pastilles, assistant, notes, page des visiteurs refaite avec `high-end-visual-design` et `humanizer`) (D-108).
- Reste à Sam : refaire le retest ; ajouter `CRON_SECRET` dans Vercel.
### 05.12.2026 — Correctifs du 2e tour de test de Sam
- Fait : 31 retours lus (dont 9 bloquants), quatre lots corrigés : inscription et offres, agenda et réservations, page des visiteurs et paiement, demandes, assistant et navigation (D-106).
- Trouvé : la tâche du soir (résumé, rappels, places des paiements expirés) ne tourne pas, `CRON_SECRET` manque chez Vercel.
- Reste à Sam : ajouter `CRON_SECRET` dans Vercel, puis refaire les étapes revues ; 4.2 (copie d'offre) et 5.7 (glisser) pas reproduits.
### 05.12.2026 — Démo vidéo pour l'onboarding des caves
- Idée de Sam : une page « Voir une démo » avec un film HyperFrames. Proposé puis choisi par Sam : vidéo générique d'abord (D-103).
- Fait : captures réelles (Playwright, base locale neuve, rien ne part), film de 60 s en 16:9 et 9:16, page `/demo`, liens depuis la landing, sitemap.
- Reste à Sam : regarder le film, dire ce qui change (textes, rythme, voix allemande ou musique).
### 05.12.2026 — E2.6 Outlook et Google Agenda
- Demande de Sam : « connexion à Google et Outlook, faut faire ça ». Fait par abonnement iCal, dans les deux sens (D-100), sans compte Google ni Microsoft au nom de Sam.
- Entrée : adresse iCal secrète collée dans Réglages, Agenda relié, relue quand elle a plus de 5 minutes (pages visiteur et création de réservation) ; créneau `externe` refusé au visiteur, forçable par la cave ; récurrences, journées entières et fuseaux Outlook gérés par `ical.js`. Sortie : flux privé des réservations, bouton « Ajouter à Google Agenda ».
- Tests : Vitest 700, e2e 92 (dont 12 nouveaux à 390 px). Perf : aucune page au-dessus de 300 ms en local. Captures : `/mnt/project-files/agendas/`.
- À vérifier avec une vraie cave : libellés des menus Google et Outlook, délai de publication (H-24).

### 05.12.2026 — Stratégie réseaux sociaux
- Suite : Instagram `@encaveapp` relié à Treg (compte Entreprise, 22 abonnés). Sam ne veut pas encore montrer l'app (D-105) : vitrine du Valais (vin, fête, terroir, ski), 3 reels, 1 photo, 1 carrousel et environ 5 stories par semaine, calendrier dans `docs/reseaux/hiver-2026-27.md`. Lot de démo (bio, 3 carrousels) en réserve. Semaine 1 montée avec les photos de Sam (2 reels avec et sans musique, 1 photo, 1 carrousel, `docs/reseaux/2026-s50.md`), puis **tout mis en pause par Sam** le 5.12.2026 : rien publié.
- Demande de Sam : creuser les réseaux sociaux dans un fil dédié. Proposition écrite dans `docs/reseaux-sociaux.md` (D-098, H-23) : réseaux tournés vers les caves, Instagram et Facebook pour la marque, LinkedIn de Sam pour la vision IA, l'agent rédige et Sam publie, 0 CHF. Ouverture proposée quand la cave pilote est choisie. Sam a choisi : lui sur LinkedIn, la marque sur Instagram. Puis il veut tout automatiser (Instagram, TikTok, montage) : 7 skills installés (D-101), publication par Treg sur ses comptes reliés, photos depuis un album « EnCave » de son Google Photos.

### 04.12.2026 — Prix et formules
- Landing et inscription mises en pause par Sam pour parler business d'abord.
- Sam a choisi les formules (D-092) : forfait par cave sans commission, Essentiel 90 CHF (E1 à E5, E7), Cave 190 CHF (+ assistant E6, paiement E8), Domaine 390 CHF au rang 2. Référence (section 13) et H-16 mises à jour.
- Sam : les 5 premières caves ont -50 % à vie (D-093). Landing : prix affichés et une ligne « petite cave, on a quelque chose pour vous » ; pas de Stripe Climate (D-094).

### 04.12.2026 — Refonte UX du back-office
- Demande de Sam : prendre ses commentaires du parcours de test et refaire l'app avec l'agent `ux-ui` (skill `high-end-visual-design`), un back-office efficace. Cinq PR mergées (#88 à #92, D-087 à D-091), chacune relue par le `verificateur`.
- Fait : finition commune, nouvelle offre en 6 étapes, retour à l'écran de départ, demandes en deux colonnes, page visiteur, puis les corrections du passage de la secrétaire et du vigneron sur l'app refaite. Tests : Vitest 394, e2e 63.
- Comparaison avant/après de 20 écrans : https://claude.ai/artifact/Y9Jhe9eE7ptYZFjsAbF6PF. Reste listé dans « Suite de la refonte ».

### 04.12.2026 — Écran des offres en version back-office avec le skill
- Sam juge l'essai « très bien pour une landing page » et demande si l'agent UX sait l'adapter au back-office. Oui : `docs/maquettes/essai-high-end/o1-backoffice.html` garde la finition du skill (crème, cornalin, double bord, boutons pilule) avec la densité de l'original (1 744 px de page à 390 px contre 1 721), barre latérale à 1280 px, contrastes calculés ≥ 4,5:1, cibles ≥ 44 px, couleurs toutes en tokens. À valider par Sam, puis à tester avec une cave de 20 offres.

### 04.12.2026 — Agent UX sur `high-end-visual-design` seul, premier essai
- Sam : ce skill est le seul de l'agent `ux-ui` (D-085), pour l'application aussi. Le repo garde ses règles dures au-dessus (tokens, performance, 44 px, rien de payant).
- Essai : O1 « Catalogue d'offres » refait par l'agent (`docs/maquettes/essai-high-end/`, https://claude.ai/artifact/SAhMhDu1FHNe1NMAtq3zNF). Plus beau, moins dense (cartes hautes au téléphone). Avis de l'agent : ce style pour les écrans visiteur et la landing, une version plus serrée pour les listes du bureau. À trancher par Sam.

### 04.12.2026 — Skill `high-end-visual-design` installé
- Demandé par Sam pour la pile UX/UI. Copié depuis Leonxlnx/taste-skill-classics après relecture (texte seul, aucun script), sans lancer `npx skills add` (D-084).
- Réservé à la landing page, sur demande : il contredit le design system de l'application (polices, icônes lucide bannies, grands espaces, animations partout). Un encadré en tête fait passer les règles du repo avant les siennes.

### 04.12.2026 — Stripe et TWINT branchés en test
- Sam a ouvert Stripe (compte EnCave `acct_1TSCeARwdfZlEjcG`, Connect actif en test) et posé les clés de test dans Vercel. E8 parle à Stripe Connect en test (PR #76, D-083) : paiements directs, compte de la cave créé par l'API (frais à la cave, pertes chez Stripe, tableau de bord complet), inscription hébergée, Checkout CHF avec TWINT et carte, avis de Stripe relus chez Stripe, remboursements hors transaction avec clé d'idempotence.
- En production : l'adresse des avis a été créée chez Stripe au déploiement ; la création du compte de la cave de démonstration marche après le correctif « transfers » (PR #77). L'inscription chez Stripe demande un captcha : l'agent s'arrête là, Sam la termine.
- Bouton « Recommencer avec un autre compte Stripe » (PR #80) quand le login Stripe est bloqué. Sam a fini l'inscription avec sa propre adresse : la cave de démonstration est « Reliée ».
- Test en production : réservation de 130 CHF payée par carte de test sur Stripe Checkout, retour « C'est réservé », puis 30 CHF remboursés depuis la fiche ; Sam a vu le paiement et le remboursement dans Stripe. TWINT n'est pas encore proposé (Stripe le valide cave par cave).
- À trancher plus tard : Checkout propose au visiteur étranger sa devise (conversion Stripe), et annonce que la cave reverse 1 % de l'achat pour le CO₂ (Stripe Climate, se coupe dans Stripe). Stripe Climate écarté par Sam le 4.12.2026 (D-094).

### 04.12.2026 — Parcours de test de Sam
- Demande de Sam : « avant de choisir des caves pilotes je veux tout tester ». Parcours pas à pas au téléphone, 9 parties et 42 étapes, avec un bouton « Ça marche / Écart / Bloqué » et une note par étape : [Parcours de test EnCave](https://claude.ai/artifact/DdNLVQyu6LHbAhhwnc5imD). Ses réponses se lisent avec l'outil `ArtifactData` (collection `retours`, un document par étape, `avis` pour l'avis général).
- Démo nettoyée : bouton « Remettre la démo à zéro » dans Mon compte, propriétaire de la cave fictive seulement (PR #73, D-081), utilisé en production.
- Vérifié en production : 58 parcours Playwright sur 59 passent contre l'app en ligne (le 59e simule une IA en panne), photos, lecture d'un message par l'IA (6 s) et traduction à la main. Corrigé : l'assistant ne comprenait pas son propre exemple « Ajoute 6 personnes samedi 15h » (offre déduite du créneau quand une seule offre a cette heure). Pas vérifié : la dictée (pas de voix dans le conteneur), laissée à Sam.

### 03.12.2026 — IA de l'assistant en production
- Vérifié en production après D-080 : la lecture d'un message marche (10 s). L'intention du vigneron tombait sur un refus 429 d'OpenRouter (Haiku 5.5 saturé chez le seul fournisseur sans conservation des données). L'appel réessaie désormais deux fois, dans son délai. Un test empêche le retour des schémas en tableau de types.

### 03.12.2026 — Correctifs des campagnes E6 à E8
- Campagnes de la secrétaire et du vigneron sur E6, E7 et E8, en production. Point grave : l'IA ne lisait aucun message en production. Le schéma a été corrigé et la raison d'un refus va au journal de Vercel, à vérifier après le déploiement. Écarts d'argent et d'interface corrigés (D-080). 359 tests unitaires, 58 parcours téléphone.

### 03.12.2026 — E8 Paiement
- Suite de « enchaîne jusqu'à finir E8 ». E8 en code (D-079) : mode de paiement par offre, page de paiement du visiteur (simulation TWINT ou carte), places tenues 15 minutes, reçu dans la confirmation, remboursements automatiques et manuels, relevé du mois et export CSV, onglet Paiements (migration 0013). 356 tests unitaires, 58 parcours téléphone.
- Perf : onglet Paiements 105 à 149 ms en local, fiche d'une réservation 106 à 174 ms ; liste des offres, médiane 131 ms.

### 03.12.2026 — E7 Jour J
- Suite de « enchaîne jusqu'à finir E8 ». E7 en code (D-078) : page « Aujourd'hui » en tête du menu et première page après la connexion, arrivée et absence, note après la visite, visiteurs sans réservation, merci du lendemain et invitation à l'avis Google (migration 0012). 342 tests unitaires, 4 nouveaux parcours téléphone.
- Perf : page du jour 103 à 168 ms en local, 0,8 s à froid en réseau lent simulé ; liste des offres, médiane 123 ms.

### 03.12.2026 — E6 Assistant, correctifs connexion
- Suite de « enchaîne jusqu'à finir E8 ». E6 en code (D-076) : tables `demandes` et `demandes_ignorees` (migration 0011, RLS forcée), règles de décision et réponse composée par EnCave, boîte Demandes, assistant du vigneron, Réglages Assistant, page « Plus » au téléphone. 333 tests unitaires, 51 parcours téléphone.
- Campagnes connexion (secrétaire, vigneron) : 8 écarts corrigés (D-077), dont l'historique qui nomme la personne et le retour à la page demandée après le code.
- Perf : liste des offres, médiane 139 ms en local (154 ms avant). Le compteur des demandes est rendu à part, il ne retarde pas la page.

### 03.12.2026 — Connexion des caves
- Demande de Sam : « enchaîne jusqu'à finir E8 ». Premier morceau : la connexion, avant toute vraie cave (D-075). Code de six chiffres par e-mail, session de 60 jours, rôles de la référence (section 9) appliqués au menu, aux boutons et à chaque action ; Réglages, Équipe ; page Mon compte (toucher le nom de la cave) ; journal qui note la personne connectée. Fait maison plutôt que Better Auth (pas de secret, deux tables).
- Perf : liste des offres, médiane 154 ms en local avec la lecture de session (156 ms avant), une seule requête de plus par page.

### 03.12.2026 — E5 Module pour le site
- Demande de Sam : « on peut commencer le E5 ». E5.1 à E5.8 en code (D-072) : page hébergée `/r/<cave>` en quatre étapes, code à coller (bouton ou calendrier), langue de la page ou du navigateur, couleur et logo de la cave, QR code, accord nouvelles, protection sans captcha. Migration 0008. 280 tests et 7 nouveaux parcours téléphone.
- Mention d'âge : 18 ans, choix de Sam, réglage de la cave en base (D-074).
- Perf : liste des offres, médiane 156 ms en local ; étapes du module entre 87 et 114 ms.
- Campagnes secrétaire et vigneron sur E5 en ligne (rapports dans `docs/tests-metier/`), écarts corrigés (D-073) : saisie gardée, calendrier intégré qui suit, offres non traduites en français, accord et alerte visibles, QR à télécharger, Wix par un lien.

### 03.12.2026 — Restes de la seconde campagne de la secrétaire
- Demande de Sam : « on fix tout ». Les 6 restes de la campagne 2 corrigés : lieux allemand et anglais remplis sur les offres de démo déjà en ligne (étape du seed rejouable, sans toucher un lieu écrit par la cave) ; fiche d'offre qui dit « Lieu pas encore traduit » ; lieu traduit gardé même sans titre ; toast juste après « Annuler sans prévenir », retiré de l'adresse pour ne pas revenir au rechargement ; saisie qui dit « Langue de ce visiteur » et prévient quand l'offre n'est pas relue dans cette langue ; onglets de la fiche dont le bord droit s'efface à 390 px.
- Une langue relue sans titre ne compte plus comme prête (publication, titre du message) (D-071).
- Campagne 3 de la secrétaire (`docs/tests-metier/2026-12-03-campagne-3-verification.md`) : les 6 points tiennent. Corrigés ensuite, trois petites choses : la fiche montre tout de suite l'état définitif d'un message (« Mode essai », « Pas d'adresse e-mail ») au lieu de « Prêt à partir » ; le bandeau de publication dit « Pas de texte en anglais » pour une langue vide ; l'écran d'annulation dit « Choisis un motif » avant le choix.

### 03.12.2026 — Correctifs de la campagne métier
- Demande de Sam : « on fix tout ». Tous les écarts de code du rapport de la secrétaire corrigés en une PR (D-070). Les trous de la référence (facture d'entreprise, visiteur sans e-mail) restent ouverts.
- Nouveau : le lieu de rendez-vous se traduit (migration 0007) ; une offre déjà traduite garde le lieu français tant que la cave ne l'a pas complété ou reproposé à l'IA.
- Perf : liste des offres, médiane 116 ms en local (budget 300 ms).

### 03.12.2026 — Agent « vigneron novice »
- Demande de Sam : un second agent testeur, un vigneron novice qui veut des choses simples, rapides et des vues claires au téléphone. Créé : `.claude/agents/vigneron-novice.md` (D-069). Campagne E1 à E4 sur l'app en ligne, au téléphone (390 px tactile, réseau lent), 18 parcours, aucun envoi réel. Rapport : `docs/tests-metier/2026-12-03-campagne-vigneron-e1-e4.md`. Les correctifs de la PR #57 sont arrivés pendant la campagne : contre-vérifiés, ils tiennent. Restent surtout : un client à la porte qu'on ne peut pas noter, rien à copier pour un client sans e-mail, glisser une réservation à refaire à la main, le nom d'un client reconnu écarté sans le dire, des mots trop techniques.

### 03.12.2026 — Agent « secrétaire de cave » et première campagne métier
- Demande de Sam : un agent spécialiste de l'administratif d'une cave pour pousser l'app côté métier. Créé : `.claude/agents/secretaire-cave.md` (PR #54, D-067).
- Campagne E1 à E4 sur l'app en ligne, 33 scénarios, aucun envoi réel (mode essai contrôlé). Rapport : `docs/tests-metier/2026-12-03-campagne-e1-e4.md`. 3 écarts graves (heure qui saute, fermeture qui cache des réservations, « Publier » muet), 8 trous dans la référence.
- Données de test « TEST secrétaire » annulées ou archivées ; la réservation N° 1010 reste « Venue » (non annulable).

- 03.12.2026 — Paiement des réservations : sur place jusqu'en L4, puis Stripe Connect par cave pressenti, sans commission (D-066), à valider par Sam.
- 03.12.2026 — E4 Notifications : E4.1 à E4.6 en code hors WhatsApp, mode essai par défaut, envoi juste après l'action, tâche du soir par Vercel Cron (D-064).
- 03.12.2026 — E3 Réservations : saisie, places, statuts, fiches, annuler, demandes à chiffrer, recherche, glisser (D-063).
- 03.12.2026 — Agenda : agrandir un jour du mois, glisser pour fermer des jours, glisser un événement dans la semaine (D-062).
- 03.12.2026 — E2 Calendrier et disponibilités (PR #47, D-060) ; Outlook et Google reportés après E3 (D-061). Perf : le calcul de toutes les offres sur 180 jours pèse sur la liste (247 ms avec une quinzaine d'offres), à surveiller. Appris : après un build, tuer l'ancien `next-server`, sinon il peut servir un CSS disparu.
- 03.12.2026 — Téléphone et loader : maquette revue à 390 px, loader « EnCave qui s'écrit » au design system (D-055, D-056).
- 02.12.2026 — E1 « Catalogue d'offres » en code (PR #35 à #37) : tables cloisonnées, écrans, traduction par l'IA relue par la cave (D-049 à D-051).
- 02.12.2026 — Maquette cliquable de E1 à E8 (D-048), testée à 1280 et 390 px.
- 02.12.2026 — Repo transféré vers `EnCave-organization/EnCave` (D-047), PR #32 mergée.
- 02.12.2026 — Socle du code : Next.js 16, Vitest, Playwright, CI, `vercel.json`, projet Vercel créé par Sam, base Neon à Francfort (D-045, D-046).
- 02.12.2026 — Architecture : pile tranchée (D-040), toute l'IA via OpenRouter (D-042).

- 02.12.2026 — Relecture des PR : verdict du `verificateur` posté sur chaque PR, relecture Claude sur GitHub (D-039).
- 02.12.2026 — Repo nettoyé pour le produit (D-038) : pile design installée (D-035), outillage des niveaux 2 et 3 retiré, docs alignés sur la référence.
- 02.12.2026 — Référence produit de Sam : EnCave devient le gestionnaire de réservations (D-036) ; 15 écrans de la livraison 1 validés (D-037).
- 02.12.2026 — Maquette du parcours vigneron « fiches et newsletters » (D-033, D-034), abandonnée le soir même (D-036).
- 02.12.2026 — Skills tiers (D-031, 8 retirés depuis par D-038) et première étude de marché de Sam (D-027 à D-030, remplacée par la référence produit).
- 30.11.2026 — Niveaux 3 et 4 : 343 caves recensées (`caves/registre.csv`), carte segmentée, 8 fiches de caves ; guide d'entretien retiré depuis (D-038).
- 30.11.2026 — Niveau 2 : studio de dev (planificateur, codeur, vérificateur, hooks « tests d'abord »), specs 001 et 002 (D-020 à D-023).
- 30.11.2026 — Niveau 1 : fiche Gilliard (cave étalon), `/fiche-cave`, `/decision`, `/fin-de-session` testés.
- 30.11.2026 — Cadrage : projet repris de zéro, vision, garde-fous (D-001 à D-015), socle sur GitHub.
