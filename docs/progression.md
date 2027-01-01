---
type: progression
rang_actuel: 1
livraison_actuelle: L4
maj: 2027-01-01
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
- **Démo :** la cave fictive « Trois Murets », sur le dev, remise à zéro depuis Mon compte. En production, la démo privée de Sam.
- **Construire :** principes dans `docs/PRODUCT.md`, `docs/DESIGN.md` et `docs/SECURITY.md` ; ce qui tourne dans [[infrastructure]].

## Prochaines actions

**Agents**
- [x] **Séparer encave.ch et le dev** (D-166, D-167) : fait avec Sam le 27.12.2026. La pause des merges est levée. Mettre en production : [[technique/separation-prod-dev]], « Ensuite ».
- [ ] **Avant la première cave pilote** : ce qui reste de [[pilote]]. Les six corrections de la table ronde sont faites ; restent celles du pack (file « pack premières caves »). Pour le reste, la surveillance, la restauration d'essai et le relevé de départ attendent Sam ou la cave.
- [ ] **Correctifs du test de Sam (28.12.2026)** : lots 1 et 2 faits (D-179, D-180), un second test court pour Sam. Lot 3, maquette d'abord : « prévenir les clients d'une fermeture » est fait (maquette validée par Sam le 29.12.2026, D-194). « Parler d'événements plutôt que d'heures » : « Nouvelle réservation » est codée d'après la maquette validée par Sam (D-197), et l'offre dit ses rendez-vous en une phrase ; l'agenda nomme déjà l'événement sur chaque carte. « EnCave sur son site » a son entrée dans le menu (« Sur ton site »). Reste l'aide qui répond à tout, à rouvrir par Sam ([[produit/prochains-sujets]], « Écarté »).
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
- [ ] **Avec la cave pilote** : la page du jour un samedi, le code du module sur son vrai site, les étapes Google et Outlook (H-24), la dictée d'une offre, les trois fichiers de « Mes données » ouverts dans son Excel (D-163, D-169).

**Sam**
- [ ] **Appeler les caves pilotes** dans l'ordre validé (D-148) : Ardévaz, la Cave du Portail, Pierre-Elie Carron. Première question : combien de demandes par mois, et avec quel outil. Demander aussi quelle boîte e-mail elles ouvrent (D-178). Et les trois questions sur les bouteilles, à la fin de [l'essai à la main](https://claude.ai/artifact/CWCfruRpoTMNPdVmskqkFT) (D-187).
- [ ] **Montrer à chaque vigneron ce que les assistants IA disent de sa cave** (D-165), assis avec lui, sans rien lui envoyer : [la page](https://claude.ai/artifact/BazoFWTZDTSav3RUvc1JaN), un onglet par cave. Noter ce qu'il veut corriger.
- [ ] **Essayer encave.ch après la mise en production du 28.12.2026** : se connecter à la démo privée, ouvrir la page de la cave comme un visiteur, réserver « Dégustation des cépages autochtones » le mercredi 6 janvier à 15 h, puis la retrouver dans Réservations. Avant le 5 janvier, la démo affiche sans doute « Fêtes de fin d'année » : c'est normal, elle date d'avant la correction (PR 227). L'essai du retour en arrière se fait avec un agent ([[produit/prochains-sujets]], ligne 7).
- [ ] **Alerte si le site tombe** (gratuit, 10 min) : ouvrir le compte, étapes dans [[technique/alerte-panne]]. La correction de `/api/etat` est sur encave.ch depuis le 29.12.2026 : rien ne bloque plus.
- [ ] **Confirmer Vercel Pro** : Vercel affichait l'équipe en Pro le 27.12.2026. Dans « Billing », vérifier que ce n'est pas un essai.
- [x] **Tester le pack v1 sur le dev** : fait le 28.12.2026, 42 étapes réussies sur 59. [Plan de correctif](https://claude.ai/artifact/MxDrGHWGx4gAf2fNsCr2TE) accepté, un second test court suivra. Reste [le parcours d'une personne novice](https://claude.ai/artifact/8Kxm8q4GXQPmZ5RHrSWcNC).
- [ ] **Photo d'une page de carnet inventée** (pari 2 de [[produit/prochains-sujets]]) : dix réservations fictives écrites à la main, jamais un vrai carnet, envoyées dans le fil.
- [ ] **Application Meta d'EnCave pour WhatsApp** (D-113, gratuit) : étapes et variables dans [[infrastructure]].
- [ ] **Accès à l'API Google Business Profile** (D-114, gratuit, environ 20 min) : [[acces-api-google-business]], puis écrire « demande Google envoyée ».
- [ ] **Textes légaux en ligne depuis le 25.12.2026 (D-159), trois points à confirmer :** la localité (« 1926 Fully », déduite), le numéro IDE si tu en as un, et une relecture par un juriste avant de signer avec la première cave. À lui demander aussi : EnCave peut-il ne garder aucun paiement d'une cave partie (D-164) ?
- [ ] **GitHub, depuis un ordinateur** : « Automatically delete head branches » et protection de `main` (étapes dans [[infrastructure]]).
- [ ] **Instructions du Project** : recoller le texte de `docs/instructions-projet.md`. La version en place cite encore l'ancien repo et `/fin-de-session`.

## À trancher par Sam
> Uniquement : vision et garde-fous, dépenses de plus de 10 $, actions externes en son nom (D-012).
- **En premier : appeler les trois caves** (D-190), la Cave du Portail d'abord (recommandé). [Trame de l'appel et du rendez-vous](https://claude.ai/artifact/K5E1S6EhmuaucuAT1v4Vto).
- **Le dépôt GitHub est public** (constaté le 27.12.2026) : code, stratégie et fiches des caves sont lisibles par tous, et tout compte GitHub peut télécharger les sauvegardes chiffrées de la base. Recommandation : le passer en privé avant la première cave, juste après Vercel Pro (le plan gratuit ne déploie pas un dépôt privé d'organisation).
- **Pilote** ([[pilote]]) : le délai de réponse le samedi, les critères de réussite, l'accord de pilote (les délais proposés sont ceux de D-159).
- **Page d'accueil, offre et prix (29.12.2026, D-185, D-186, D-192) :** la nouvelle page est validée et codée (D-193) ; il reste à fixer le prix après trois vraies conversations de cave (D-190 ; piste : une formule avec l'agent à 99 CHF, [analyse](https://claude.ai/artifact/Xduhi2C3bfbXJEBhRSTcn8)) ; confirmer le retrait du garde-fou 6 et la région (Valais et Suisse romande, ou toute la Suisse). La page est sur encave.ch depuis le 29.12.2026, à la demande de Sam. Avant de donner l'adresse à une cave : les e-mails en réel, sinon elle s'inscrit sans recevoir son code.
- **La suite EnCave (29.12.2026) :** chez quelle cave faire la première visite, avant le 31 janvier (trois photos de vraies pages, une cuve difficile à vendre) ? [L'analyse détaillée](https://claude.ai/artifact/RaSurWGja4VY8PgYnH5Nvt), après [la vision](https://claude.ai/artifact/KPk8evCxhEj6FHHiprk4Zq). Essais sur des exemples inventés : 106 informations sur 106, 0 fausse écriture sur 40 phrases, exemple officiel d'inventaire juste. Valvin (Valais) suit déjà les cuves : on ne refait pas un logiciel de cave, on relie la cuve aux visiteurs. Rien à coder avant la visite. Un oui renverse « pas de registre de cave » (référence) et touche le garde-fou 6.
- **Formule Domaine à 390 CHF (rapport du 24.12) :** jugée trop chère et pas livrable. Elle a quitté la page d'accueil (D-185) mais reste dans `/llms.txt`, « pas encore disponible » ; la garder dans l'offre ou la retirer ?
- **L'application de la cave en allemand :** la référence la promet ; D-150 la prépare quand deux caves du Haut-Valais s'engagent par écrit. À relire.
- **Avant la première vraie cave** ([[bascule-reel]]) : e-mails en réel, Vercel Pro et Neon payant (dépenses).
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
- Premiers pas : deux onglets ouverts avant la toute première offre en créent deux (lu dans le code, PR #172).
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
- Une CI verte ne suffit pas : le vérificateur à contexte vierge a bloqué dix PR sur douze le 24.12 pour des défauts que les tests ne voyaient pas.
- Le vérificateur attend la CI avant son verdict ; rejouer sur un Postgres jetable trouve ce que la lecture seule manque.
- Deux PR vertes séparément peuvent casser ensemble : fusionner `main` dans la branche et relancer la CI avant de merger la seconde.
- Un contrôle écrit sur une hypothèse se vérifie au premier lancement réel : le faire tôt.
- Tests Playwright : arrondir les mesures au centième, attendre un signal propre à la page d'arrivée. Ne jamais mesurer pendant que la page défile.
- Après un build, tuer l'ancien `next-server` : il peut servir un CSS disparu.
- Un prix d'API peut cacher une remise, un modèle un raisonnement obligatoire : lire sa fiche complète.
- Vérifier avant d'affirmer une limite. Une règle écrite n'est pas un contrôle.
- Le registre des décisions se compare à son historique avant une clôture importante (D-122).

## Journal des sessions
> Garder les 5 dernières sessions. Les plus anciennes sont résumées en une ligne.

### 1.1.2027 — Un remboursement ne part plus deux fois
- Renvoyé après une coupure, ou fait par deux collègues, le même remboursement partait deux fois. La fiche le refuse maintenant et montre les montants à jour ; le montant et le motif restent à l'écran (D-202).
- Une demande dont la première réservation est annulée montre celle qui tient, et avertit avant d'en noter une autre.
- Sur la fiche, la ligne « Payé en ligne, … remboursés » ne dépasse plus au téléphone.
- Pas vérifié : un vrai remboursement Stripe, un vrai téléphone.

### 1.1.2027 — « Cave » ou « carnotzet », plus jamais « caveau »
- Application, page d'accueil, messages aux visiteurs, démo et film de `/demo` corrigés (D-201). Un test refuse le retour du mot. La démo du dev se corrige seule au déploiement, celle de production à la prochaine mise en production.
- Pas vérifié : la traduction et l'assistant avec la vraie IA, leurs consignes ont changé d'une phrase.

### 1.1.2027 — Connexion expirée, et deux collègues sur la même demande
- Une connexion expirée pendant qu'on écrit ne fait plus perdre le texte : l'écran propose de se reconnecter à côté, puis d'envoyer encore (D-200).
- Une demande déjà inscrite par un collègue montre sa réservation avant d'en noter une deuxième.
- Pas vérifié : un vrai téléphone, où le retour à l'onglet d'avant se fait à la main.

### 1.1.2027 — Premier passage du « Registre des caves »
- Trois fiches passent en vérification manuelle à l'inscription (D-125) : Domaine Tsallin (son adresse affiche une boutique sans rapport), Clos de Tsampéhro (l'annuaire donne une adresse réenregistrée en mai 2026, la vraie est clos-tsampehro.com), Cave des Deux Crêtes (son adresse mène à Maison Bercoula, qui écrit avoir repris ses vignes : https://maisonbercoula.ch/maison-bercoula/index.html).
- Le contrôle ne savait pas lire les adresses hors `.ch` : rdap.org refusait la requête. Corrigé.
- « Enregistré » ne suffit pas : les trois domaines l'étaient. Ouvrir aussi chaque site et regarder son titre et sa redirection.

### 31.12.2026 — Une demande de groupe s'inscrit jusqu'au bout
- Inscrire la réservation d'une demande règle la demande : avant, elle restait « À chiffrer » et pouvait être inscrite deux fois. Une demande déjà répondue s'inscrit encore, son nom et son contact remplis (D-199).
- « Ajouter des visiteurs sans réservation » dit « 14 personnes pour 12 places » avant l'ajout.
- Le message collé, le prix d'un devis, les coordonnées, la note et les premiers pas gardent la saisie quand le réseau coupe.
- Cinq points du 3.12 retirés de [[tests-metier/points-ouverts]] : deux corrigés ici, trois déjà réglés. Pas vérifié : un message collé avec la vraie IA, un vrai téléphone.

### Avant
> Une ligne par période ; le détail est dans [[decisions]].

- 31.12.2026 — Le réseau coupe, la saisie reste : offre, fermetures, disponibilités, « Prévenir », annulation, réglages (D-198). Un prix changé entre la réponse et « Inscrire » se voit avant. Pas vérifié : une vraie coupure sur un vrai téléphone.
- 31.12.2026 — Premier passage du « Casseur d'app » : aucune réservation perdue ni en double. Trois défauts corrigés : prix ou lieu vidé sur une offre en ligne, prix changé pendant la saisie, offres incompatibles ouvertes dans deux onglets.
- 30.12.2026 — « Sur ton site » a son entrée dans le menu, demandée par Sam le 28.12 ; après « Modifier », l'écran redit la visite et si un message part ; une photo changée sur une offre ouverte ailleurs n'efface plus la saisie. Pas vérifié : l'envoi d'une vraie photo.
- 30.12.2026 — La cave lit ses horaires en une phrase au lieu de « 5 créneaux par semaine ». Supposé, pas observé : qu'un vigneron la relise.
- 30.12.2026 — Une option choisie garde son identifiant quand la cave enregistre l'offre ; une option disparue se dit à la saisie ; `/valider` signale un e-mail de validation raté (PR 249).
- 30.12.2026 — « Nouvelle réservation » part de l'événement, puis d'une de ses dates ; « Modifier » prend la même liste (D-197). Pas vérifié : un vrai téléphone, un lecteur d'écran.
- 29.12.2026 — Agent `responsable-reseaux` (D-196) : @encaveapp publie chaque jour, calendrier dans les fichiers du projet, `reseaux/`. Règle de Sam : pas de vidéo sans lien avec le vin et EnCave.
- 29.12.2026 — « Nouvelle réservation » redessinée autour de l'événement, validée par Sam le soir même. Leçon : avant de cadrer un retour de Sam, relire ses mots entiers dans les réponses de sa page de test.
- 29.12.2026 — Une cave validée reçoit un e-mail et ses messages retenus partent ; un paiement interrompu se reprend s'il reste de la place (D-195). Pas essayé : une vraie page Stripe.
- 29.12.2026 — L'accueil refait autour de l'agent (D-185, D-192, D-193) et mis en production à 17 h 33 (PR 243) ; la v2 devient la vente après la visite (D-187, D-188) ; la suite a sa roadmap et son backlog ([[produit/suite-agents]], D-191). Avis d'agents IA : appeler trois caves d'abord (D-190, [avis](https://claude.ai/artifact/Qwf5Mn7BrEE5T7KX18QuN2)), retirer Domaine à 390 CHF et deux phrases trop fortes, « e-mail et WhatsApp au même endroit » et « Mon bureau tourne sans moi ». Trois constats avant la première cave : e-mails en réel, savoir si la dictée d'offre est dans Essentiel, et le code ne distingue pas encore les formules. Offre étoffée : [le document](https://claude.ai/artifact/7wCsfurJEtqGtYEFuHTMHr).
- 29.12.2026 — L'écran avertit de deux visites de la même offre qui se chevauchent, sans rien bloquer ; un paiement en ligne abandonné ne fait plus croire à un doublon.
- 29.12.2026 — Sept personas à appeler pour un avis (D-189, [[recherche/personas]]), dont trois agents inspirés d'entrepreneurs, d'après leurs vidéos et publications seulement.
- 29.12.2026 — Prévenir les visiteurs d'une fermeture, maquette validée par Sam puis codée (D-194). Pas vérifié : une vraie boîte e-mail, l'allemand et l'anglais par un natif.
- 29.12.2026 — Premier ménage du code : quatre tests instables réglés, code mort retiré sans changement visible, pages à 71 et 116 ms de médiane pour 300 ms de budget (PR 236, 237).
- 28.12.2026 — Une demande sans réponse se rappelle avant la visite, jamais après (D-184).
- 28.12.2026 — L'alerte de panne ne bloque plus les réservations quand la base est figée ; un paiement abandonné est rangé dans « Annulées » et n'est plus compté ; la règle des formulaires envoyés deux fois est notée (D-183).
- 28.12.2026 — Le dev est en production : encave.ch a reçu les PR 210 à 227 (PR 229), une migration, sauvegarde restaurée à l'identique. **Pas fait :** la connexion et une réservation dans la démo privée (Sam), le retour en arrière essayé une fois (avec son accord). Leçon : un navigateur automatique y reçoit un contrôle anti-robot (403) ; regarder avec le navigateur de Sam, ou `curl` en lisant le contenu, car une cave introuvable répond 200.
- 28.12.2026 — La vitrine revue avec Sam : hero court, cartes alignées, film en « French touch » (D-182). « Ouvrir ma cave » mène à un code qu'une vraie cave ne reçoit pas tant que les e-mails sont en test ([[bascule-reel]], étape 7).
- 28.12.2026 — La v2 est définie : « EnCave dans la poche », six blocs, chacun avec son signal de départ ([[produit/v2]], D-181). Sam : « Oui, mais rien avant la première cave ». La fiche Google et les portails forment la v3.
- 28.12.2026 — La démo reste ouverte pendant les fêtes (PR 227). La remettre à zéro **le jour même** de chaque essai : ses visites « du jour » ne suivent pas le calendrier.
- 28.12.2026 — Les correctifs du test de Sam : 17 étapes sur 59, en deux lots (D-179, D-180). Leçon : une étape de test nomme l'offre, le jour, l'heure et l'endroit où toucher.
- 28.12.2026 — E-mails des caves : relier Gmail demande un contrôle annuel, on commencera par le transfert vers une adresse EnCave (D-178, [[recherche/lire-les-emails-2026-12-28]]). E6.1 attend une cave.
- 28.12.2026 — Quatre finitions pour la cave et le visiteur : une réponse à une demande ne se perd plus, pas d'adresse en `.example` dans l'équipe d'une vraie cave, conditions et confidentialité dans la langue du visiteur.
- 27.12.2026 — Pack des premières caves : liste à cocher pour la mise en production ([[technique/bascule-reel]] ; `EMAILS_MODE`, commun au dev et à la production, est à séparer avant le passage en réel), alerte de panne prête, compte gratuit à ouvrir par Sam (D-177), vraie IA essayée et corrigée (D-175), confidentialité du visiteur (D-172), numéros par cave (D-173).
- 27.12.2026 — File « projet » finie : maquette de l'alerte sur le téléphone validée par Sam (D-170), offres à télécharger (D-169), « Mes jours d'ouverture » (D-171) et trois finitions venues des testeurs.
- 27.12.2026 — Le logo d'EnCave, choisi par Sam, est partout (D-168). Reste : les registres des marques avant d'imprimer.
- 27.12.2026 — encave.ch et le dev séparés avec Sam (D-167, PR 206 et 207) : base, photos, clés et sauvegarde à part, Trois Murets hors d'encave.ch.
- 27.12.2026 — Sam a validé le pack des premières caves (D-166, [[produit/mvp]]), avec deux files de codeurs. Il suit [Roadmap EnCave : v1 et v2](https://claude.ai/artifact/D46mfqZDHntEyEGGpUEEg9), que chaque nouveauté mergée met à jour (D-176, [[technique/page-roadmap]]).
- 27.12.2026 — Ce que trois assistants IA disent des caves pilotes : aucune n'est proposée (D-165, [[recherche/releve-assistants-ia-2026-12-27]]). Une page par cave est prête à montrer, assis avec le vigneron ; rien ne part.
- 27.12.2026 — `pnpm cave:fermer` exporte une cave puis l'efface (D-164), pas encore essayée sur Neon.
- 27.12.2026 — Réglages, messages et réponses enregistrés dans deux écrans ne s'écrasent plus (PR 201).
- 26.12.2026 — Dans « Mon compte », le propriétaire télécharge ses réservations et ses visiteurs (D-163).
- 26.12.2026 — L'application est sur `encave.ch`, codes QR et avis Stripe compris ; chaque langue de la page d'une cave a son adresse pour Google (D-162), Search Console validée le 27.12. À faire ensuite : des pages de contenu (« logiciel de réservation pour cave »).
- 26.12.2026 — Module essayé sur WordPress 7.2 : bouton, calendrier et réservation marchent. Pas essayé : Wix et WordPress.com.
- 26.12.2026 — Trois finitions du premier mois : fermeture qui nomme les réservations à prévenir, contact déjà connu signalé, alerte du soir sans fausse alarme (PR 195).
- 26.12.2026 — La page `/valider` publie une cave en attente d'un bouton (D-161).
- 26.12.2026 — L'e-mail du bilan du mois part le 1er (E4.8, D-160). **Avant les e-mails en réel :** le lire dans de vraies boîtes Gmail, Outlook et Apple Mail.
- 26.12.2026 — `pnpm cave:bilan <slug> <AAAA-MM>` sort les chiffres du mois et les critères du pilote ([[technique/infrastructure]]).
- 26.12.2026 — Premier passage de la routine « Docs à jour » : documentation remise en accord avec le code et le registre.
- 25.12.2026 — Pilote, MVP et Suisse : corrections pour le pilote (D-141, D-151), conditions (D-127, D-130), trois caves choisies par Sam (D-148), MVP (D-146, D-147), cap suisse (D-149, D-150), prix TVA comprise (D-153), souvenir de dégustation (D-154).
- 25.12.2026 — Une semaine jouée comme une vraie cave (D-156), restes dans [[tests-metier/points-ouverts]] ; conditions et confidentialité définitives (D-159). **Ne pas remettre en ligne une version d'avant la PR 173 :** elle lit une colonne retirée (migration 0026).
- 25.12.2026 — La suite du MVP codée en un soir ([[produit/plans/mvp-suite]]) : carnet recopié sans écrire aux clients, démo muette, pastille « Nouvelle », geste commercial jamais réclamé (D-157), maquette du bilan validée (D-158).
- 25.12.2026 — L'assistant de la cave discute, cherche dans EnCave et prépare des fiches à valider (D-143). À suivre : les vraies questions d'une cave pilote, la durée des réponses.
- 25.12.2026 — Organisation : fin de T3 Code (D-132), skills et agents revus (D-133 à D-135, D-140), neuf routines (D-136, D-142, D-155), `docs/` rangé (D-137), relectures de PR (D-138), étage 3D en direct (D-131, D-139), `directeur-produit` (D-144). **À juger :** la relecture automatique après 10 PR, les routines d'avancement après une semaine, le `directeur-produit` et la vidéo du jour après deux semaines. À Sam : relire les trois documents de principes, surtout « Ce qui ne nous inquiète pas » dans `SECURITY.md`.
- 23 et 24.12.2026 — Chef de cave permanent (D-118), audit à trois modèles et 14 PR de correction (#126 à #139).
- 16 au 18.12.2026 — Roadmap sur 5 ans et vision 2031 (D-110, D-111), page de la cave enrichie et lisible par les IA (D-112, D-116), WhatsApp direct dormant (D-113), plan de la fiche Google (D-114).
- 4 au 6.12.2026 — Stripe et Brevo en test (D-082, D-083), refonte du back-office (D-084 à D-091), prix et vitrine (D-092 à D-097), inscription en libre-service (D-099, D-102), agendas iCal (D-100), film de démo (D-103), retours de Sam et audit du code (D-106 à D-109).
- 2 et 3.12.2026 — Référence produit (D-036), pile technique et socle (D-040 à D-046), E1 à E8 en code (D-049 à D-080).
- 30.11 au 2.12.2026 — Reprise de zéro : stratégie, registre des caves, premières maquettes (D-001 à D-035).
