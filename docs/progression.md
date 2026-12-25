---
type: progression
rang_actuel: 1
livraison_actuelle: L4
maj: 2026-12-25
---

# Progression

> Lu en début de chaque thread. Mis à jour en fin de thread (`.claude/rules/chef-de-cave.md`).
> Ce fichier reste court : ce qui est vrai aujourd'hui, ce qui reste à faire. Le détail d'un travail fini est dans sa décision ([[decisions]]) ou son plan (`docs/produit/plans/`).

## Où on en est
**EnCave est le gestionnaire de réservations des caves valaisannes** ([[produit/reference-encave]], D-036). **Le rang 1 (E1 à E8) est en ligne :** https://encave-ashen.vercel.app. Restent l'alerte sur le téléphone (à dessiner) et le bilan du mois (maquette à valider par Sam), puis à les coder (E4.7, E4.8, D-145). Aucune vraie cave ne l'utilise encore : la suite, c'est la cave pilote.

| Quoi | État | Détail |
|---|---|---|
| E1 Offres, E2 Agenda, E3 Réservations, E4 Messages | En ligne, sauf l'alerte sur le téléphone et le bilan du mois (E4.7 à maquetter, E4.8 maquetté, à valider par Sam) et les alertes WhatsApp. Agenda Google et Outlook reliés par iCal | D-049 à D-064, D-100 |
| E5 Page et module de réservation `/r/<cave>` | En ligne, trois langues, page de la cave enrichie, lisible par les assistants IA | D-072, D-112, D-116 |
| E6 Assistant | L'assistant de la cave discute, se souvient et cherche dans EnCave (D-143). Messages de visiteurs : en ligne en collant un message. WhatsApp direct codé, **dormant** jusqu'à l'application Meta. Gmail et Outlook pas reliés | D-076, D-113, D-143 |
| E7 Jour J | En ligne | D-078 |
| E8 Paiement | Stripe en **mode test** ; TWINT attend la validation de Stripe par cave | D-079, D-083 |
| Inscription et connexion | En libre-service, publication selon le domaine de l'e-mail | D-075, D-099, D-125 |
| Vitrine et démo filmée | En ligne à `/` et `/demo` | D-096, D-103 |
| E9 Fiche Google | Plan écrit, attend l'accès Google | D-114 |

- **Rien ne part vers un vrai visiteur** et aucun argent réel ne circule : le passage en réel est décrit dans [[bascule-reel]] et appartient à Sam.
- **IA de l'application** en Europe, sans conservation (D-129). Sauvegarde chiffrée chaque nuit ([[sauvegarde]]).
- **Démo :** la cave fictive « Trois Murets », remise à zéro depuis Mon compte.
- **Construire :** principes dans `docs/PRODUCT.md`, `docs/DESIGN.md` et `docs/SECURITY.md` ; ce qui tourne dans [[infrastructure]].

## Prochaines actions

**Agents**
- [ ] **Avant la première cave pilote** : les points 1 à 10 de [[pilote]], et les ajouts de D-146 listés au même endroit. Les corrections de l'application (1 à 6) sont faites ; la surveillance, la restauration d'essai et le relevé de départ attendent Sam ou la cave.
- [ ] **La file des codeurs** (D-152) : une seule liste ordonnée, en tête de [[produit/prochains-sujets]], avec la routine qui prend chaque ligne. Plans et tests dans [[produit/plans/mvp-suite]]. La semaine d'une vraie cave est jouée ; ses restes sont dans [[tests-metier/points-ouverts]].
- [ ] **Libre pour « Reste à faire » :** PR G, `pnpm cave:bilan`.
- [ ] **Domaines du registre (D-125)** : contrôle mensuel fait par la routine « Registre des caves » (D-136). À lancer aussi à la main avant chaque import : `pnpm registre:domaines --reseau`.
- [ ] **Inscriptions retenues (D-125)** : sous 24 h, `pnpm cave:attente`, vérifier l'identité auprès de la cave, puis `pnpm cave:valider <slug>` ou `pnpm cave:valider <slug> --refuser`.
- [ ] **Réglages, Messages ouvert dans deux onglets** : les coordonnées, les alertes et les modèles s'enregistrent sans vérifier qu'ils ont changé entre-temps (lu dans le code, pas rejoué). Corrigé pour la page de la cave et les mentions légales : même remède, `FormulaireReglage` et une empreinte dans `src/domaine/caves/empreinte.ts`.
- [ ] **Essai réel de l'IA en production** après D-129, **avant la première cave** (D-147) : un appel pour chaque usage, puis la qualité comparée à Haiku 5.5.
- [ ] **Film de la page `/demo`** : il promet plus que le produit (confirmation reçue, « l'assistant répond » à un e-mail). À refaire avec Sam. `scripts/demo-video/capturer.mjs` ne passe plus la connexion (bouton et cases du code renommés) : reprendre celle de `scripts/video-du-jour/telephone.mjs`.
- [ ] **Alertes à la cave par WhatsApp** (E4.4, D-065) : pas codées, après l'application Meta.
- [ ] **Paiement en ligne d'une offre que la cave valide elle-même** (reste d'E8, D-079) : quand une cave le demande.
- [ ] **Assistant de la cave (D-143)** : modifier et annuler une réservation, fermer des jours, par une fiche à valider ; aujourd'hui il donne le lien.
- [ ] **Assistant** : relier Gmail et Outlook (E6.1) ; mesurer la lecture sur 100 vraies demandes (H-21).
- [ ] **Suite de la refonte (D-091)** : jours d'ouverture par défaut d'une nouvelle offre ; vignette 96 px et nom de cave 26 px (spec 3.22).
- [ ] **Restes des campagnes de test** : [[tests-metier/points-ouverts]].
- [ ] **Avec la cave pilote** : la page du jour un samedi, le code du module sur son vrai site, les étapes Google et Outlook (H-24), la dictée d'une offre.
- [ ] **Retirer `ENCAVE_DEMO`** de Vercel (production) quand la première vraie cave arrive.
- [ ] **Vérifier tôt** (référence, section 10) : la vérification de sécurité Google pour lire Gmail. Recherche seulement.

**Sam**
- [ ] **Valider la maquette du bilan du mois** (E4.8) : [la voir](https://claude.ai/artifact/3jFbTYwMG5MUSbGRLdjLh6). Trois questions : le grand chiffre est « réservations arrivées sans appel », aucun e-mail ne part quand il y a moins de 3 réservations en ligne et moins de 3 visites, et l'expéditeur est « EnCave », pas la cave.
- [ ] **Appeler les caves pilotes** dans l'ordre validé (D-148) : Ardévaz, la Cave du Portail, Pierre-Elie Carron. Première question : combien de demandes par mois, et avec quel outil.
- [ ] **Faire le parcours de test** ([lien](https://claude.ai/artifact/DdNLVQyu6LHbAhhwnc5imD)) avant la mise en service de la première cave, puis écrire « j'ai fini le test » dans le fil.
- [ ] **Photo d'une page de carnet inventée** (pari 2 de [[produit/prochains-sujets]]) : dix réservations fictives écrites à la main, jamais un vrai carnet, envoyées dans le fil.
- [ ] **Domaine `encave.ch`** (D-116), **avant la première cave** : son lien et son code QR porteront cette adresse. Dans Vercel, retirer `encave.ch` et `www.encave.ch` du projet `encave-app`, puis les ajouter au projet `encave`.
- [ ] **Application Meta d'EnCave pour WhatsApp** (D-113, gratuit) : étapes et variables dans [[infrastructure]].
- [ ] **Accès à l'API Google Business Profile** (D-114, gratuit, environ 20 min) : [[acces-api-google-business]], puis écrire « demande Google envoyée ».
- [ ] **Textes légaux en ligne depuis le 25.12.2026 (D-159), trois points à confirmer :** la localité (« 1926 Fully », déduite), le numéro IDE si tu en as un, et une relecture par un juriste avant de signer avec la première cave.
- [ ] **GitHub, depuis un ordinateur** : « Automatically delete head branches » et protection de `main` (étapes dans [[infrastructure]]).
- [ ] **Instructions du Project** : recoller le texte de `docs/instructions-projet.md`. La version en place cite encore l'ancien repo et `/fin-de-session`.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Pilote** ([[pilote]]) : le délai de réponse le samedi, les critères de réussite, l'accord de pilote (les délais proposés sont ceux de D-159).
- **Prix et vitrine (rapports du 24.12) :** Domaine à 390 CHF jugé trop cher et pas livrable ; titre « Vos dégustations se remplissent » non prouvé ; aucun moyen de te joindre autre qu'un lien e-mail ; feuille de route placée avant les prix.
- **L'application de la cave en allemand :** la référence la promet ; D-150 la prépare quand deux caves du Haut-Valais s'engagent par écrit. À relire.
- **Avant la première vraie cave** ([[bascule-reel]]) : e-mails en réel, Vercel Pro et Neon payant (dépenses).
- **Langue d'un visiteur connu :** quand la cave en choisit une autre à la saisie, laquelle prime ?
- **Visiteur sans e-mail :** texte à copier dans WhatsApp (gratuit) ou SMS (payant). Sam, 3.12.2026 : « on laisse comme ça pour l'instant ».
- **Guichet commun pour les assistants IA (D-112) :** il touche « pas de portail EnCave ». Recommandation : pas avant 5 caves en service.
- **Roadmap et vision :** 5 questions dans [[produit/roadmap-5-ans]] (section 8 ; Vaud est tranché en partie, D-149), 5 dans [[produit/vision-ia-2031]] (section 9).
- **Questions ouvertes de la référence (section 13) :** elles se tranchent avec la cave pilote.
- **Ton contrat de travail :** vérifier l'autorisation d'activité accessoire avant de signer l'accord de pilote.
- **Prochains sujets (`directeur-produit`, D-144) :** montrer aux vignerons ce que les IA disent de leur cave ? Question dans [[produit/prochains-sujets]].

## La roadmap (sans dates)
> **Vue sur 5 ans** (16.12.2026, agent `tech-lead`, D-110) : [[produit/roadmap-5-ans]], chiffres visés par année, idées de Sam rangées, pari du carnet de cave à la voix. Proposition à relire par Sam.
> **Vision IA du vin en 2031** (16.12.2026, agent `tech-lead`, D-111) : [[produit/vision-ia-2031]], le monde du vin quand chaque client a un assistant IA, sept changements de paradigme, 19 idées, 4 paris à essayer en un week-end chacun. Proposition à relire par Sam.
> **Niveau suisse** (25.12.2026, D-149) : [[produit/jalons-suisse]], sept jalons du Valais aux six régions, Vaud en deuxième, environ cent caves. L'horizon est décidé par Sam, les jalons sont proposés par l'agent. Ce qu'il faut préparer, et sur quel signal : [[produit/preparer-la-suisse]] (D-150).

Détail des epics dans la référence, section 5. On ne passe au rang suivant que si la porte est franchie.

| Rang | Objectif | Epics | Porte pour passer au suivant |
|---|---|---|---|
| **1** ← ici | Gestionnaire de réservations | E1 à E8 | 5 caves paient et utilisent l'agenda chaque semaine (validation commerciale ; les caves fondatrices gratuites valident le produit, D-121) |
| 2 | Diffusion vers les portails | E9 à E11 | Une cave publie sur 3 canaux sans ressaisie ; 15 caves payantes |
| 3 | Faire revenir les visiteurs | E12 à E15 | Les caves envoient au moins une campagne par trimestre |
| 4 | Relier à la vente de vin | E16 à E18 | Des ventes attribuées à une relance EnCave |
| 5 | Bureau complet | À définir avec les caves clientes | — |

Rang 1 en quatre livraisons : **L1** E1 à E4 · **L2** E5 module pour le site · **L3** E6 assistant e-mail et WhatsApp, E7 jour J · **L4** E8 paiement en ligne. Les quatre sont en code, sauf l'alerte WhatsApp (E4.4), Gmail et Outlook (E6.1), le paiement en ligne d'une offre que la cave valide elle-même (E8), E4.7 et E4.8 (D-145) ; la porte reste à franchir.

## Mémoire de pilotage
> Reprise du carnet du chef de cave le 25.12.2026 (D-132). On retire ce qui est réglé.

**Préférences de Sam**
- Un seul interlocuteur, en langage naturel ; pas de relecture de chaque PR (D-118, D-124).
- Changer de modèle plutôt qu'attendre un quota, à condition de le lui dire. Jamais de modèle remplacé en silence.
- Pas de changement des réglages globaux de Windows ; une correction locale d'abord.
- Lire Vercel par le connecteur seulement : `vercel env ls` sans session a ouvert une demande d'accès chez lui.
- Son critère pour le produit : beau, bien fait, utile, rapide et sécurisé.
- Ses goûts et ses retours, avec ses mots : `.claude/rules/oeil-de-sam.md`.

**À reprendre** (par la routine « Reste à faire », ou quand Sam le demande, D-142)
- « Sans interruption » à ajouter après « à vie » : vitrine et `reference-encave.md:554` (D-130).
- Documents d'avant D-129 : `roadmap-5-ans.md:114` et `:141`, `reference-encave.md:528`, `assistant.ts:2`.
- Décision à noter : règle de renvoi d'un formulaire (précise D-126).
- Banc d'essai de l'IA (`pnpm ia:banc`) jamais lancé : attend une clé OpenRouter plafonnée de Sam. Ses contrôles de fidélité sont des indices, pas des preuves. Voix et lecture d'un message de visiteur pas encore essayées en réel depuis D-129.
- Restauration de la sauvegarde à la main, premier passage de nuit de la sauvegarde, et premier passage de la tâche du soir (17:00 UTC, `CRON_SECRET` posé par Sam le 25.12.2026) à constater.
- Avant un entretien : revérifier la démo, dont le parcours Demandes en allemand.

**Dette technique**
- Réservations à 1280 px : le lien « Rechercher » (`src/app/cave/[slug]/reservations/page.tsx:88`) reste affiché sous le titre, juste au-dessus du champ de recherche. À réserver au téléphone.
- `src/db/reservations.test.ts:330` (recherche par numéro « 1032 ») a échoué 3 fois sur 3 en local le 25.12.2026, vert en CI ; cause non établie. Pour la routine « Ménage du code ».
- `tests/e2e/module.spec.ts:69` instable : marge du test trop courte, ou attente au plus juste dans `src/app/r/[slug]/actions.ts`. Proposé : 50 ms de marge dans l'attente, 10 s pour l'assertion.
- `tests/e2e/reservations.spec.ts:93` (glisser une réservation au téléphone) a échoué une fois en CI le 25.12.2026 sur la PR #161, texte seul, puis est passé sur le même commit ; cause non établie. Pour la routine « Ménage du code ».
- `tests/e2e/connexion.spec.ts:89` a échoué une fois en CI le 25.12.2026 sur la PR #169, texte seul : le code de connexion a été refusé (`erreur=faux`). Cause non établie ; à regarder d'abord, deux tests qui connectent la même personne en même temps. Pour la routine « Ménage du code ».
- `src/db/connexion.test.ts` : une fois en local le 25.12.2026, tous les tests verts mais Vitest en échec, une connexion coupée par la suppression de la base d'essai (57P01, `src/db/base-de-test.ts`, `fermer`). Pour la routine « Ménage du code ».
- `amorce.test.ts` découpe ses chemins sur « / » et échouerait sous Windows (non relancé).
- L'alerte du soir compte tous les échecs depuis toujours (#130).
- Refus d'une inscription saisie à la main non rattaché à une fiche, requêtes en boucle dans `src/db/inscription.ts:64` (#127) ; `Retry-After` sans plafond dans `registre:domaines`, 36 domaines non vérifiés.
- Agenda du jour sur ordinateur : « Réserver » et « Bloquer » empilés. Module du site au téléphone : choix « bouton ou calendrier » sur deux lignes.
- Fermeture d'un compte de cave à prévoir. Premiers pas : deux onglets ouverts avant la toute première offre en créent deux (lu dans le code, PR #172). Fiche d'offre dépassée par un autre onglet : ajouter ou retirer une photo efface ce qui est tapé, sans écraser la base (relecture de la PR #172) ; remède : donner la version aux gestes photo. Réponse à une demande ouverte sur deux écrans : l'ancien brouillon peut encore partir après qu'un collègue a écrit la sienne (relecture de la PR #176) ; même remède.
- Aucun test que `cle_soumission` est nulle après effacement (#135).
- Numéros de réservation communs à toutes les caves (`src/db/schema.ts:453`) : deux caves voient le volume de l'autre dans les trous. Avant la deuxième cave, dans la file des codeurs (D-152) : ne pas prendre ici.
- Une fois `ENCAVE_DEMO` retiré, le code d'une adresse en `.example` inconnue partirait chez Brevo et rebondirait.
- Table `caves` lisible en entier par le rôle applicatif (aucune fuite active, audit du 24.12) : n'y mettre aucun secret.
- Avis Stripe relus sans secret : le champ `account` reste à éprouver par un essai (audit du 24.12).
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

### 25.12.2026 — Une semaine jouée comme une vraie cave
- La `secretaire-cave` et le `vigneron-novice` ont chacun ouvert une cave ordinaire et joué une semaine. Un seul écart bloquait la première cave : le mot écrit pour refuser une demande n'arrivait pas à un client allemand. Corrigé, avec sept autres points sur les messages (D-156).
- Deuxième lot : le client lit les informations pratiques (parking, accès) et le numéro de la cave jusqu'au soir de la visite, la cave donne son téléphone dès le premier pas, une cave en attente ne lit plus que ses offres sont ouvertes, et retirer une fermeture demande une confirmation.
- Ancienne copie du lien secret de l'agenda retirée de la base, avec l'accord de Sam (migration 0026). Ne pas remettre en ligne une version d'avant la PR 173 : elle lit la colonne disparue.
- Le reste est trié dans [[tests-metier/points-ouverts]]. Rapports et captures : fichiers du projet, dossier `pilote/semaine/`.
- Sam a donné son identité et un numéro d'aide : conditions et confidentialité définitives (D-159), numéro affiché dans « Un souci ? ».

### 25.12.2026 — Les corrections du pilote
- Table ronde, puis les corrections de l'application (PR 162, 168 et celle des messages non partis) : langue ajoutée, heure libre, coupure de réseau, e-mail incomplet, messages non partis dans « À faire », « Un souci ? », lien secret de l'agenda dans sa table (D-151).
- Les deux testeurs ont rejoué leur semaine : rien de cassé. Gênes gardées pour plus tard : le nom ou l'e-mail d'un client connu est gardé sans le dire, aller directement à un mois, « Prochaine visite » à toucher, une marque sur une nouvelle réservation du site, « 1 libres ».

### 25.12.2026 — Un terrain d'essai comme une vraie cave
- Une cave ordinaire se joue maintenant sur la machine : inscription, code lu dans un dossier, vérification, réservation en allemand, rappel et résumé du soir, sans qu'un e-mail parte. Rien n'a changé dans l'application.

### 25.12.2026 — Préparer les étapes suisses
- Demande de Sam : donner la roadmap suisse au tech lead et à « l'analyste » (le `directeur-produit`) pour préparer la suite à 1, 3 et 5 ans. Rendu dans [[produit/preparer-la-suisse]] (D-150). Vaud passe avant l'application en allemand.
- Trouvé en route : une dégustation payante semble demander une autorisation de la commune en Valais. Ajouté à [[pilote]].
- Sam a répondu : les prix des abonnements comprennent la TVA (D-153).

### 25.12.2026 — L'assistant discute
- Demande de Sam : « il faut vraiment un assistant qui discute, parle, questionne ». Fait (D-143) : l'IA mène la conversation avec des outils de recherche, prépare des fiches, et la cave valide. Essayé avec la vraie IA sur un aperçu Vercel.
- À suivre : les vraies questions d'une cave pilote ; la durée des réponses.

### Avant
- 25.12.2026 — Une réservation prise sur le site porte la pastille « Nouvelle » dans la liste, l'agenda et « Aujourd'hui », jusqu'à ce que la cave l'ouvre ou la confirme. Après un remboursement, « Modifier » dit « Solde à vérifier » au lieu de réclamer la somme. Le champ « Acompte (%) » se voit enfin à la création d'une offre.
- 25.12.2026 — Routine « Avancer la roadmap » : e-mail du bilan du mois maquetté (E4.8), à valider par Sam ; le calcul (PR G) est précisé. L'export des données attend cette PR G.
- 25.12.2026 — Une cave qui ne peut pas encaisser en ligne ne voit plus « Paiements », ni « Encaisser en ligne », ni les paiements en ligne sur une nouvelle offre. La promesse d’alertes WhatsApp « Bientôt » est retirée jusqu’à ce qu’elle marche. Et la démo ne promet plus au visiteur un e-mail qui ne part pas.
- 25.12.2026 — La démo n'écrit plus jamais à un tiers, même quand les e-mails et WhatsApp passeront en réel : ses messages vont à l'adresse de test, ou sont simulés. Un test signale un nouvel envoi qui oublierait cette règle. Et la cave ne reçoit plus de résumé du soir quand demain est vide.
- 25.12.2026 — La cave recopie son carnet sans écrire aux clients : une case dans « Nouvelle réservation », qui reste cochée d'une ligne à l'autre et s'oublie après 30 minutes.
- 25.12.2026 — Routine « Reste à faire » : la page de la cave et les mentions légales ouvertes dans deux onglets ne s'écrasent plus ; un remboursement par geste commercial n'est plus réclamé au visiteur (D-157).
- 25.12.2026 — Un brouillon allemand ou anglais de l'assistant se lit aussi en français, sans appel à l'IA : c'est le même message composé deux fois.
- 25.12.2026 — Le journal compte dès le premier jour ce que fait l'assistant : brouillons envoyés tels quels, corrigés ou refaits à la main, questions posées, réservations inscrites. Des oui et des non, jamais un texte. Un brouillon de plusieurs lignes garde maintenant sa lecture en français une fois validé.
- 25.12.2026 — Pages légales liées sur la vitrine et lisibles au téléphone ; la même offre ouverte dans deux onglets ne s'écrase plus ; une traduction refusée par l'IA le dit.
- 25.12.2026 — MVP cadré ([[produit/mvp]], D-146, D-147) et jalons suisses choisis par Sam : la Suisse entière, Vaud en deuxième, environ cent caves (D-149, [[produit/jalons-suisse]]). Le souvenir de dégustation peut être envoyé au visiteur (D-154).
- 25.12.2026 — Agent `directeur-produit` et sa première liste (D-144), à juger après deux semaines. Sam accepte les alertes sur le téléphone et le bilan du mois (D-145).
- 25.12.2026 — Vidéo du jour, demandée par Sam : chaque soir vers 23 h, routine et recette `scripts/video-du-jour/` (D-155). À suivre : son premier passage ; à juger après deux semaines.
- 25.12.2026 — Skill `verify` : lancer l'application et essayer de la casser avant un merge qui la change (D-140).
- 25.12.2026 — La file des codeurs : demande de Sam, avis du `directeur-produit` et du `tech-lead`, sept PR planifiées, recoupées avec le pilote et la Suisse (D-152). Trouvé en route : en réel, la démo aurait envoyé de vrais e-mails.
- 25.12.2026 — Deux routines d'avancement, deux fois par jour chacune (D-142) ; à juger après une semaine : ce qu'elles ont fini, et leur part de l'abonnement.
- 25.12.2026 — Table ronde demandée par Sam sur ce qui manque pour le pilote : six corrections, quatre points autour, quatre réponses de Sam ([[pilote]], D-141). Sam a validé trois caves dans l'ordre (D-148).
- 25.12.2026 — L'étage 3D montre le travail des agents en direct (D-139) : [Les bureaux d'EnCave](https://claude.ai/artifact/Av8GnHo4M4wYysS3rQooq9), page privée, sans journée rejouée à la demande de Sam (« juste la version live »). claude.ai limite les lectures de la page : elle n'ouvre plus que deux fichiers, quel que soit le nombre de threads. Sam avait vu l'erreur sur son téléphone ; la correction n'y est pas encore confirmée.
- 25.12.2026 — Claude et Codex relisent chaque PR en entier (D-138) ; utilité et usage de l'abonnement à juger après 10 PR.
- 25.12.2026 — `docs/` rangé, trois documents de principes : `PRODUCT.md`, `DESIGN.md`, `SECURITY.md` (D-137). À Sam : les relire, surtout « Ce qui ne nous inquiète pas » dans `SECURITY.md`.
- 25.12.2026 — Six routines à heure fixe (D-136) ; premier passage de chacune à constater.
- 25.12.2026 — Revue des huit agents : un modèle fixe chacun, œil de Sam, terrain d'essai local (D-135). Reste une première campagne des deux testeurs sur ce terrain.
- 25.12.2026 — Ménage des skills : 14 supprimés, `humanizer` en français (D-133), plugin `ponytail` retiré (D-134).
- 25.12.2026 — Fin de T3 Code : Sam revient dans le Project, Codex ne fait plus que relire les PR (D-132).
- 25.12.2026 — L'étage 3D de la factory, module autonome `factory/` (D-131). Le direct reste à faire, si Sam valide le rendu.
- 25.12.2026 — Sam confirme D-125 (D-128) et fixe le pilote : trois mois gratuits au moins, puis moitié prix à vie (D-127, D-130).
- 24.12.2026 — Audit à trois modèles et 14 PR de correction avant la cave pilote (#126 à #139) ; navigation mesurée à 233 ms en production.
- 23.12.2026 — Factory T3 et chef de cave permanent (D-117 à D-124) ; T3 abandonné le 25.12 (D-132).
- 18.12.2026 — App prête pour les entretiens : mentions et conditions de chaque cave, options traduites, démo au présent (D-115).
- 18.12.2026 — Page de la cave enrichie (D-116) et caves lisibles par les assistants IA (D-112).
- 18.12.2026 — Fiche Google : plan E9 et guide de la demande d'accès (D-114, H-43).
- 18.12.2026 — WhatsApp relié directement, dormant sans l'application Meta (D-113, H-42).
- 18.12.2026 — Guide d'approche des caves de Chamoson, retiré du repo depuis (D-137).
- 16.12.2026 — Agent `tech-lead`, roadmap sur 5 ans (D-110) et vision IA du vin en 2031 (D-111).
- 06.12.2026 — Audit du code : refactor et 16 bugs rares corrigés (D-109, PR #114).
- 05.12.2026 — Deux tours de retours de Sam corrigés (D-106, D-108), saisie de l'assistant refaite.
- 05.12.2026 — Plugin ponytail activé (D-107), retiré depuis (D-134).
- 05.12.2026 — Film de démo et page `/demo` (D-103, D-104).
- 05.12.2026 — Agendas Google et Outlook par iCal, dans les deux sens (D-100, H-24).
- 05.12.2026 — Inscription des caves en libre-service (D-099, D-102, PR #107).
- 05.12.2026 — Stratégie réseaux sociaux (D-098, D-105), mise en pause par Sam, documents retirés depuis (D-137).
- 04.12.2026 — Formules et prix décidés par Sam (D-092 à D-094) ; landing codée (D-095 à D-097).
- 04.12.2026 — Refonte UX du back-office (D-087 à D-091), avec le seul skill `high-end-visual-design` (D-084 à D-086).
- 04.12.2026 — Stripe branché en test, paiement et remboursement essayés en production (D-083).
- 04.12.2026 — Parcours de test de Sam et remise à zéro de la démo (D-081) ; Brevo branché (D-082).
- 03.12.2026 — E6 Assistant (D-076), E7 Jour J (D-078), E8 Paiement (D-079), puis correctifs des campagnes (D-080).
- 03.12.2026 — Connexion des caves par code e-mail (D-075, D-077).
- 03.12.2026 — E5 Module pour le site (D-072 à D-074).
- 03.12.2026 — Agents testeurs `secretaire-cave` (D-067) et `vigneron-novice` (D-069), écarts corrigés (D-070, D-071).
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
- 30.11.2026 — Niveau 1 : fiche Gilliard (cave étalon), `/fiche-cave`, `/decision`, `/fin-de-session` (retiré depuis, D-133) testés.
- 30.11.2026 — Cadrage : projet repris de zéro, vision, garde-fous (D-001 à D-015), socle sur GitHub.
