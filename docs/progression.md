---
type: progression
rang_actuel: 1
livraison_actuelle: L4
maj: 2027-01-02
---

# Progression

> Lu en début de chaque thread. Mis à jour en fin de thread (`.claude/rules/chef-de-cave.md`).
> Ce fichier reste court : ce qui est vrai aujourd'hui, ce qui reste à faire. Le détail d'un travail fini est dans sa décision ([[decisions]]) ou son plan (`docs/produit/plans/`).

## Où on en est
**EnCave est le gestionnaire de réservations des caves valaisannes** ([[produit/reference-encave]], D-036). **Le rang 1 (E1 à E8) est en ligne :** https://encave.ch. Reste l'alerte sur le téléphone, dessinée et validée, à coder selon la première cave (E4.7, D-152, D-170, D-181). Aucune vraie cave ne l'utilise encore : la suite, c'est la cave pilote.

| Quoi | État | Détail |
|---|---|---|
| E1 Offres, E2 Agenda, E3 Réservations, E4 Messages | En ligne, sauf l'alerte sur le téléphone (E4.7, maquette validée, D-170) et les alertes WhatsApp. Le bilan du mois part le 1er, en mode test pour l'instant (D-160). Agenda Google et Outlook reliés par iCal | D-049 à D-064, D-100 |
| E5 Page et module de réservation `/r/<cave>` | En ligne, trois langues, page de la cave enrichie, lisible par les assistants IA | D-072, D-112, D-116 |
| E6 Assistant | L'assistant de la cave discute, se souvient et cherche dans EnCave (D-143). Messages de visiteurs : en ligne en collant un message. WhatsApp direct codé, **dormant** jusqu'à l'application Meta. Gmail et Outlook pas reliés | D-076, D-113, D-143 |
| E7 Jour J | En ligne | D-078 |
| E8 Paiement | Stripe en **mode test** ; TWINT attend la validation de Stripe par cave | D-079, D-083 |
| Inscription et connexion | En libre-service, publication selon le domaine de l'e-mail | D-075, D-099, D-125 |
| Vitrine et démo filmée | En ligne à `/` et `/demo` | D-096, D-103 |
| E9 Fiche Google | Plan écrit, attend l'accès Google | D-114 |

- **Rien ne part vers un vrai visiteur** et aucun argent réel ne circule : le passage en réel est décrit dans [[bascule-reel]] et appartient à Sam.
- **IA de l'application** en Europe, sans conservation (D-129). Sauvegarde chiffrée chaque nuit ([[sauvegarde]]).
- **Deux environnements (D-167) :** encave.ch, branche `production` ; dev.encave.ch, branche `main`, fermé par la connexion Vercel.
- **encave.ch s'arrête au 29.12.2026** (mise en production PR 243). Ce qui est mergé depuis vit sur le dev.
- **Démo :** la cave fictive « Trois Murets », sur le dev, remise à zéro depuis Mon compte. En production, la démo privée de Sam.
- **Construire :** principes dans `docs/PRODUCT.md`, `docs/DESIGN.md` et `docs/SECURITY.md` ; ce qui tourne dans [[infrastructure]].

## Prochaines actions

**Agents**
- [ ] **Avant la première cave pilote** : ce qui reste de [[pilote]]. Les six corrections de la table ronde sont faites ; restent celles du pack (file « pack premières caves »). Pour le reste, la surveillance, la restauration d'essai et le relevé de départ attendent Sam ou la cave.
- [ ] **Correctifs du test de Sam (28.12.2026)** : faits (D-179, D-180, D-194, D-197). Restent un second test court pour Sam, à préparer, et l'aide qui répond à tout, à rouvrir par lui ([[produit/prochains-sujets]], « Écarté »).
- [ ] **Les deux files des codeurs** (D-166), en tête de [[produit/prochains-sujets]] : « pack premières caves », prioritaire, et « projet », la suite. La suite est la v2 ([[produit/v2]], D-181) : rien à coder avant les retours de la première cave.
- [ ] **Avant qu'une cave parte (D-164)** : essayer `pnpm cave:fermer` sur une branche Neon, avec la restauration d'essai, jamais avec le jeton des photos de production ([[technique/infrastructure]]).
- [ ] **Domaines du registre (D-125)** : contrôle mensuel fait par la routine « Registre des caves » (D-136). À lancer aussi à la main avant chaque import : `pnpm registre:domaines --reseau`.
- [ ] **Inscriptions retenues (D-125)** : sous 24 h, vérifier l'identité auprès de la cave, puis « Valider la cave » sur `/valider` (D-161). En commande : `pnpm cave:attente`, `pnpm cave:valider <slug>` ou `pnpm cave:valider <slug> --refuser`.
- [ ] **IA, avec la première cave** : une vraie voix au téléphone, à la vigne. Les essais du 27.12.2026 sont faits avec des voix de synthèse (D-175). La comparaison avec Haiku 5.5 attend la clé du banc d'essai.
- [ ] **Film de la page `/demo`** : musique changée le 28.12.2026, Sam trouve le reste bien (D-182). Il montre des e-mails qui partent (vrai seulement après le passage en réel) et l'assistant qui lit un e-mail reçu (la liaison n'est pas ouverte : la cave colle le message). Au prochain changement d'écran, `scripts/demo-video/capturer.mjs` ne passe plus la connexion (bouton et cases du code renommés) : reprendre celle de `scripts/video-du-jour/telephone.mjs`.
- [ ] **Alertes à la cave par WhatsApp** (E4.4, D-065) : pas codées, après l'application Meta.
- [ ] **Paiement en ligne d'une offre que la cave valide elle-même** (reste d'E8, D-079) : quand une cave le demande.
- [ ] **Assistant de la cave (D-143)** : modifier et annuler une réservation, fermer des jours, par une fiche à valider ; aujourd'hui il donne le lien. Après la v2, avec les retours de la première cave (D-181, D-188).
- [ ] **Assistant** : recevoir les e-mails des caves par transfert (E6.1, D-178), quand une cave le demande ; mesurer la lecture sur 100 vraies demandes (H-21).
- [ ] **Suite de la refonte (D-091)** : vignette 96 px et nom de cave 26 px (spec 3.22).
- [ ] **Restes des campagnes de test** : [[tests-metier/points-ouverts]].
- [ ] **Jamais essayé en vrai** : un vrai téléphone (réseau coupé, connexion expirée, photo envoyée), un vrai remboursement ou paiement interrompu chez Stripe, le message de fermeture dans une vraie boîte, l'e-mail du bilan du mois dans Gmail, Outlook et Apple Mail, le module sur Wix et WordPress.com, `pnpm cave:fermer` sur Neon, l'allemand et l'anglais relus par un natif, les consignes de l'IA changées par D-201, un message collé relu par la vraie IA depuis le 31.12.2026, « Nouvelle réservation » avec un lecteur d'écran.
- [ ] **Avec la cave pilote** : la page du jour un samedi, le code du module sur son vrai site, les étapes Google et Outlook (H-24), la dictée d'une offre, les trois fichiers de « Mes données » ouverts dans son Excel (D-163, D-169).

**Sam**
- [ ] **Appeler les caves pilotes** dans l'ordre validé (D-148) : Ardévaz, la Cave du Portail, Pierre-Elie Carron. Première question : combien de demandes par mois, et avec quel outil. Demander aussi quelle boîte e-mail elles ouvrent (D-178). Et les trois questions sur les bouteilles, à la fin de [l'essai à la main](https://claude.ai/artifact/CWCfruRpoTMNPdVmskqkFT) (D-187), puis celles sur ses clients actuels, dans [la trame](https://claude.ai/artifact/K5E1S6EhmuaucuAT1v4Vto) (D-208).
- [ ] **Montrer à chaque vigneron ce que les assistants IA disent de sa cave** (D-165), assis avec lui, sans rien lui envoyer : [la page](https://claude.ai/artifact/BazoFWTZDTSav3RUvc1JaN), un onglet par cave. Noter ce qu'il veut corriger.
- [ ] **Essayer encave.ch après la mise en production du 28.12.2026** : se connecter à la démo privée, ouvrir la page de la cave comme un visiteur, réserver « Dégustation des cépages autochtones » le mercredi 6 janvier à 15 h, puis la retrouver dans Réservations. Avant le 5 janvier, la démo affiche sans doute « Fêtes de fin d'année » : c'est normal, elle date d'avant la correction (PR 227). L'essai du retour en arrière se fait avec un agent ([[produit/prochains-sujets]], ligne 7).
- [ ] **Ouvrir le compte Sentry** (gratuit, 10 min, D-209) : étapes dans [[technique/suivi-erreurs]], région « European Union » obligatoire. Puis coller l'adresse « DSN » dans le fil ; l'agent règle le reste et essaie une vraie panne sur le dev.
- [ ] **Alerte si le site tombe** (gratuit, 10 min) : ouvrir le compte, étapes dans [[technique/alerte-panne]]. La correction de `/api/etat` est sur encave.ch depuis le 29.12.2026 : rien ne bloque plus.
- [ ] **Faire faire le [parcours d'une personne novice](https://claude.ai/artifact/8Kxm8q4GXQPmZ5RHrSWcNC)** sur le dev, puis dire dans le fil jusqu'à quelle mission elle est allée.
- [ ] **Deux plafonds de dépense (5 min)** : chez Vercel, « Settings », « Billing », « Spend Management », un budget d'équipe de 50 $ avec « Pause production deployments » (à ce montant, encave.ch et les pages des caves s'arrêtent, et ne repartent que quand tu relances le projet avec « Resume Project » ; Vercel prévient par e-mail à 50 et 75 %) ; chez OpenRouter, une limite de 20 $ par mois sur la clé d'EnCave, et la recharge automatique éteinte.
- [ ] **Passer le dépôt en privé (D-206)** : d'abord créer le dépôt public `encave-medias`, puis attendre qu'un agent ait déplacé les médias d'Instagram et réussi un envoi. Les clics arrivent dans le fil « Vérifier si EnCave est protégé ».
- [ ] **Confirmer Vercel Pro** : Vercel affiche l'équipe en Pro (vu le 27.12.2026 et le 2.1.2027). Dans « Billing », vérifier que ce n'est pas un essai.
- [ ] **Photo d'une page de carnet inventée** (pari 2 de [[produit/prochains-sujets]]) : dix réservations fictives écrites à la main, jamais un vrai carnet, envoyées dans le fil.
- [ ] **Application Meta d'EnCave pour WhatsApp** (D-113, gratuit) : étapes et variables dans [[infrastructure]].
- [ ] **Accès à l'API Google Business Profile** (D-114, gratuit, environ 20 min) : [[acces-api-google-business]], puis écrire « demande Google envoyée ».
- [ ] **Textes légaux en ligne depuis le 25.12.2026 (D-159), trois points à confirmer :** la localité (« 1926 Fully », déduite), le numéro IDE si tu en as un, et une relecture par un juriste avant de signer avec la première cave. À lui demander aussi : EnCave peut-il ne garder aucun paiement d'une cave partie (D-164) ? Toute la liste : [[produit/liste-juriste]].
- [ ] **Instructions du Project** : recoller le texte de `docs/instructions-projet.md`. La version en place cite encore l'ancien repo et `/fin-de-session`.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **Une commission sur les relances de clients (brief du 1.1.2027) ?** Recommandation : non, la relance est comprise dans l'abonnement ([analyse](https://claude.ai/artifact/83PQNgyKivUAFLPegCVxBi), D-208).
- **En premier : appeler les trois caves** (D-190), la Cave du Portail d'abord (recommandé). [Trame de l'appel et du rendez-vous](https://claude.ai/artifact/K5E1S6EhmuaucuAT1v4Vto).
- **Pilote** ([[pilote]]) : le délai de réponse le samedi, les critères de réussite, l'accord de pilote (les délais proposés sont ceux de D-159).
- **Page d'accueil, offre et prix (29.12.2026, D-185, D-186, D-192) :** la nouvelle page est validée et codée (D-193) ; il reste à fixer le prix après trois vraies conversations de cave (D-190 ; piste : une formule avec l'agent à 99 CHF, [analyse](https://claude.ai/artifact/Xduhi2C3bfbXJEBhRSTcn8)) ; confirmer le retrait du garde-fou 6 et la région (Valais et Suisse romande, ou toute la Suisse). La page est sur encave.ch depuis le 29.12.2026, à la demande de Sam. Avant de donner l'adresse à une cave : les e-mails en réel, sinon elle s'inscrit sans recevoir son code.
- **La suite EnCave (29.12.2026) :** chez quelle cave faire la première visite, avant le 31 janvier (trois photos de vraies pages, une cuve difficile à vendre) ? [L'analyse détaillée](https://claude.ai/artifact/RaSurWGja4VY8PgYnH5Nvt), après [la vision](https://claude.ai/artifact/KPk8evCxhEj6FHHiprk4Zq). Essais sur des exemples inventés : 106 informations sur 106, 0 fausse écriture sur 40 phrases, exemple officiel d'inventaire juste. Valvin (Valais) suit déjà les cuves : on ne refait pas un logiciel de cave, on relie la cuve aux visiteurs. Rien à coder avant la visite. Un oui renverse « pas de registre de cave » (référence) et touche le garde-fou 6.
- **Formule Domaine à 390 CHF (rapport du 24.12) :** jugée trop chère et pas livrable. Elle a quitté la page d'accueil (D-185) mais reste dans `/llms.txt`, « pas encore disponible » ; la garder dans l'offre ou la retirer ?
- **L'application de la cave en allemand :** la référence la promet ; D-150 la prépare quand deux caves du Haut-Valais s'engagent par écrit. À relire.
- **Avant la première vraie cave** ([[bascule-reel]]) : e-mails en réel (préparé le 2.1.2027 : l'agent fait les réglages Vercel dès le oui de Sam, la production seule, le dev reste en test), Vercel Pro et Neon payant (dépenses).
- **Langue d'un visiteur connu :** quand la cave en choisit une autre à la saisie, laquelle prime ?
- **Visiteur sans e-mail :** texte à copier dans WhatsApp (gratuit) ou SMS (payant). Sam, 3.12.2026 : « on laisse comme ça pour l'instant ».
- **Guichet commun pour les assistants IA (D-112) :** il touche « pas de portail EnCave ». Recommandation : pas avant 5 caves en service.
- **Roadmap et vision :** 5 questions dans [[produit/roadmap-5-ans]] (section 8 ; Vaud est tranché en partie, D-149), 5 dans [[produit/vision-ia-2031]] (section 9).
- **Questions ouvertes de la référence (section 13) :** elles se tranchent avec la cave pilote.
- **Ton contrat de travail :** vérifier l'autorisation d'activité accessoire avant de signer l'accord de pilote.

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

Rang 1 en quatre livraisons : **L1** E1 à E4 · **L2** E5 module pour le site · **L3** E6 assistant e-mail et WhatsApp, E7 jour J · **L4** E8 paiement en ligne. Les quatre sont en code, sauf l'alerte WhatsApp (E4.4), Gmail et Outlook (E6.1), le paiement en ligne d'une offre que la cave valide elle-même (E8), et l'alerte sur le téléphone (E4.7, D-145) ; la porte reste à franchir.

## Mémoire de pilotage
> Reprise du carnet du chef de cave le 25.12.2026 (D-132). On retire ce qui est réglé.

**Préférences de Sam**
- Un seul interlocuteur, en langage naturel ; pas de relecture de chaque PR (D-118, D-124).
- Changer de modèle plutôt qu'attendre un quota, à condition de le lui dire. Jamais de modèle remplacé en silence.
- Pas de changement des réglages globaux de Windows ; une correction locale d'abord.
- Lire Vercel par le connecteur seulement : `vercel env ls` sans session a ouvert une demande d'accès chez lui.
- Son critère pour le produit : beau, bien fait, utile, rapide et sécurisé.
- La mise en production vient de lui : un thread s'arrête au dev et ne la propose pas (D-174).
- Ses goûts et ses retours, avec ses mots : `.claude/rules/oeil-de-sam.md`.

**À reprendre** (par la routine « Reste à faire », ou quand Sam le demande, D-142)
- Banc d'essai de l'IA (`pnpm ia:banc`) jamais lancé : attend une clé OpenRouter plafonnée de Sam. Ses contrôles de fidélité sont des indices, pas des preuves. Voix et lecture d'un message de visiteur essayées en réel le 27.12.2026 (D-175).
- Sauvegarde : premier passage de nuit complet constaté le 26.12.2026 (copie, essai de restauration et conservation, lancé à 8 h 14). Reste la restauration d'essai à la main.
- Étage en direct (D-139) : la correction de l'erreur que Sam avait vue sur son téléphone reste à confirmer. L'adresse de la page est dans `factory/README.md`.
- Avant un entretien : revérifier la démo, dont le parcours Demandes en allemand.

**Dette technique**
- Instagram : la séparation entre l'agent qui lit le web et le chef de cave qui publie tient par consigne, pas par les outils (PR 247). À durcir si le compte grandit : un petit script qui envoie seulement un média et une légende inchangés depuis l'accord.
- Deux fermetures qui se chevauchent : une même réservation est à prévenir sous chacune, la cave peut donc écrire deux fois au même visiteur. Accepté (D-194), à revoir si une cave le signale.
- Une fermeture ne se modifie pas : la retirer puis la recréer oublie qui était prévenu, y compris au téléphone. La confirmation le dit. Pouvoir changer les dates d'une fermeture réglerait ce cas.
- Une fois « prévenir d'une fermeture » utilisé, ne pas revenir à un déploiement plus ancien : l'ancien code ne connaît pas ce message et bloquerait les envois de la cave.
- Refus d'une inscription saisie à la main non rattaché à une fiche, requêtes en boucle dans `src/db/inscription.ts:64` (#127) ; `Retry-After` sans plafond dans `registre:domaines`.
- Agenda du jour sur ordinateur : « Réserver » et « Bloquer » empilés. Module du site au téléphone : choix « bouton ou calendrier » sur deux lignes.
- Une photo d'offre déjà retirée dans un autre onglet donne une erreur si on la retire ou la choisit encore : un geste photo ne change pas la version de l'offre. Rare (relecture de la PR 251).
- Session perdue sur une page restée ouverte : « Télécharger » (Mon compte, Paiements) échoue ou enregistre la page de connexion, sans rien dire à l'écran. Aucune donnée ne sort (relecture de la PR 198).
- Liste des offres : le calcul de toutes les offres sur 180 jours pèse (247 ms avec une quinzaine d'offres, mesuré le 3.12.2026). À surveiller.
- Aucun test que `cle_soumission` est nulle après effacement (#135).
- Table `caves` lisible en entier par le rôle applicatif (aucune fuite active, audit du 24.12) : n'y mettre aucun secret.
- Avis Stripe relus sans secret : le champ `account` reste à éprouver par un essai (audit du 24.12).
- Stripe (test) envoie ses avis à deux adresses depuis le passage sur `encave.ch` : l'ancienne, en `encave-ashen.vercel.app`, reste active. Chaque avis peut arriver deux fois ; à supprimer dans Stripe avant le passage en réel.

**Risque**
- Code livré n'est pas adoption : la porte du rang 1 est cinq caves qui paient et utilisent l'agenda chaque semaine (H-16). Aucune cave réelle ne l'utilise encore.

**Leçons**
- Avant de cadrer un retour de Sam, relire ses mots entiers dans les réponses de sa page de test. Une étape de test nomme l'offre, le jour, l'heure et l'endroit où toucher.
- encave.ch oppose un contrôle anti-robot (403) à un navigateur automatique : regarder avec le navigateur de Sam, ou `curl` en lisant le contenu, car une cave introuvable répond 200.
- Remettre la démo à zéro **le jour même** de chaque essai : ses visites « du jour » ne suivent pas le calendrier.
- Un domaine « enregistré » peut avoir été racheté : ouvrir aussi le site (D-125).
- Une CI verte ne suffit pas : le vérificateur à contexte vierge a bloqué dix PR sur douze le 24.12 pour des défauts que les tests ne voyaient pas.
- Le vérificateur attend la CI avant son verdict ; rejouer sur un Postgres jetable trouve ce que la lecture seule manque.
- Deux PR vertes séparément peuvent casser ensemble : fusionner `main` dans la branche et relancer la CI avant de merger la seconde.
- Un contrôle écrit sur une hypothèse se vérifie au premier lancement réel : le faire tôt.
- Tests Playwright : arrondir les mesures au centième, attendre un signal propre à la page d'arrivée. Ne jamais mesurer pendant que la page défile.
- Postgres jetable pour les parcours : le créer en UTF-8 (`initdb -E UTF8`), sinon la recherche ne trouve pas les accents et un parcours échoue à tort. Ne pas lancer `pnpm test` en même temps que les parcours.
- Après un build, tuer l'ancien `next-server` : il peut servir un CSS disparu.
- Un prix d'API peut cacher une remise, un modèle un raisonnement obligatoire : lire sa fiche complète.
- Vérifier avant d'affirmer une limite. Une règle écrite n'est pas un contrôle.
- Le registre des décisions se compare à son historique avant une clôture importante (D-122).

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 2.1.2027 — La première offre d'une cave se lit en entier avant d'être en ligne
- Une offre dictée montre tout ce que les visiteurs liront, et dit si le prix est par personne, pour le groupe, ou gratuit. Réseau coupé, connexion expirée ou deux onglets : la saisie reste, « Continuer » ne crée qu'une offre (D-210). La dictée elle-même se perd encore si le réseau coupe.

### 2.1.2027 — Les e-mails en réel sont prêts à basculer
- Sam veut le réel sur encave.ch seulement. Contrôlé : la production n'a que sa démo (1 cave), le domaine est signé chez Brevo, les réglages Vercel ont encore une seule valeur pour les deux. L'ordre exact est dans [[bascule-reel]], étape 7. `/llms.txt` perd seul sa phrase sur les adresses de test. Attend le oui de Sam.

### 2.1.2027 — Sentry accepté, prêt et éteint
- Une panne d'écran, chez la cave ou le visiteur, pourra prévenir Sam par e-mail, sans nom ni contact (D-209). Rien ne part avant l'ouverture du compte. PostHog attend cinq caves actives.

### 2.1.2027 — La v2 s'étend aux clients que la cave a déjà
- Brief de Sam : relancer les clients sans commande depuis 12 mois, avec un groupe témoin. Placé après la vente après la visite, essai à la main prêt, envoi après le oui du juriste (D-208, H-57). Liste du juriste réunie en une page. La commission attend le choix de Sam.

### 2.1.2027 — EnCave face aux factures surprises
- Contrôle demandé par Sam après une vidéo : base cloisonnée, aucun SMS, pages utilisables au clavier. Dictée, traductions et messages collés ont maintenant une limite par heure et par cave (D-205). Deux noms d'écran corrigés pour les lecteurs d'écran.

### Avant
> Une ligne par période ; le détail est dans [[decisions]].

- 2.1.2027 — Visiteurs de passage et équipe : réseau coupé ou connexion expirée, la saisie reste et rien ne compte deux fois (D-204).
- 2.1.2027 — Documentation comparée aux décisions D-160 à D-202, au code, à GitHub et à Vercel ; les règles D-198 à D-202 entrent dans la référence, les consignes Instagram de Sam dans la fiche de l'agent (D-203).
- 1.1.2027 — Un remboursement renvoyé, ou fait par deux collègues, est refusé, et une demande suit sa réservation qui tient (D-202).
- 1.1.2027 — « Cave » ou « carnotzet », plus jamais « caveau », dans l'application, les messages et les films (D-201) ; la démo de production se corrige à la prochaine mise en production.
- 1.1.2027 — Connexion expirée : le texte écrit ne se perd plus ; une demande déjà inscrite montre sa réservation (D-200). Premier « Registre des caves » : Domaine Tsallin, Clos de Tsampéhro et Cave des Deux Crêtes vérifiés à la main à l'inscription (D-125) ; le contrôle lit les adresses hors `.ch`.
- 30 et 31.12.2026 — « Nouvelle réservation » par événement (D-197) et horaires en une phrase, à vérifier avec la première cave ; « Sur ton site » dans le menu ; réseau coupé, la saisie reste (D-198) ; une demande inscrite est réglée (D-199) ; premier « Casseur d'app », trois défauts corrigés.
- 29.12.2026 — Nouvelle page d'accueil autour de l'agent, en production à 17 h 33 (D-185, D-192, D-193, PR 243) ; v2, la vente après la visite (D-187, D-188) ; la suite des agents de la cave en backlog (D-191) ; sept personas (D-189) et leur avis, appeler trois caves d'abord (D-190, [avis](https://claude.ai/artifact/Qwf5Mn7BrEE5T7KX18QuN2), [offre étoffée](https://claude.ai/artifact/7wCsfurJEtqGtYEFuHTMHr)) ; fermeture annoncée aux visiteurs (D-194) ; paiement interrompu repris (D-195) ; `responsable-reseaux` et @encaveapp chaque jour (D-196) ; premier ménage du code. Deux constats avant la première cave : savoir si la dictée d'offre est dans Essentiel, et le code ne distingue pas encore les formules.
- 28.12.2026 — Dev mis en production (PR 229). Correctifs du test de Sam (D-179, D-180), vitrine et film revus (D-182), v2 cadrée (D-181), e-mails des caves par transfert (D-178), formulaires envoyés deux fois (D-183), demandes rappelées avant la visite (D-184).
- 27.12.2026 — encave.ch et le dev séparés (D-167), pack des premières caves validé (D-166), logo (D-168 ; consulter les registres des marques avant d'imprimer), alerte sur le téléphone dessinée (D-170), vraie IA essayée (D-175), confidentialité et numéros par cave (D-172, D-173), alerte de panne prête (D-177), fermeture d'une cave (D-164), relevé des assistants IA (D-165), roadmap en ligne (D-176).
- 26.12.2026 — L'application sur `encave.ch`, une adresse par langue (D-162), Search Console validée le 27. À faire ensuite : des pages de contenu (« logiciel de réservation pour cave »). `/valider` (D-161), bilan du mois (D-160), export des données (D-163), module essayé sur WordPress 7.2.
- 25.12.2026 — Pilote, MVP et cap suisse (D-141, D-146 à D-154), une semaine jouée comme une vraie cave (D-156), textes légaux (D-159), assistant qui discute (D-143), routines, agents et skills revus (D-131 à D-140, D-142, D-144, D-155). **Ne pas remettre en ligne une version d'avant la PR 173 :** elle lit une colonne retirée (migration 0026). **À juger :** la relecture automatique après 10 PR, les routines d'avancement après une semaine, le `directeur-produit` et la vidéo du jour après deux semaines. À Sam : relire les trois documents de principes, surtout « Ce qui ne nous inquiète pas » dans `SECURITY.md`.
- 23 et 24.12.2026 — Chef de cave permanent (D-118), audit à trois modèles et 14 PR de correction (#126 à #139).
- 16 au 18.12.2026 — Roadmap sur 5 ans et vision 2031 (D-110, D-111), page de la cave enrichie et lisible par les IA (D-112, D-116), WhatsApp direct dormant (D-113), plan de la fiche Google (D-114).
- 4 au 6.12.2026 — Stripe et Brevo en test (D-082, D-083), refonte du back-office (D-084 à D-091), prix et vitrine (D-092 à D-097), inscription en libre-service (D-099, D-102), agendas iCal (D-100), film de démo (D-103), retours de Sam et audit du code (D-106 à D-109).
- 2 et 3.12.2026 — Référence produit (D-036), pile technique et socle (D-040 à D-046), E1 à E8 en code (D-049 à D-080).
- 30.11 au 2.12.2026 — Reprise de zéro : stratégie, registre des caves, premières maquettes (D-001 à D-035).
