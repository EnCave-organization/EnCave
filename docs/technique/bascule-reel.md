---
type: infrastructure
maj: 2027-01-02
---

# Passer EnCave en réel pour la cave pilote

> Liste préparée le 18.12.2026. **E-mails et paiements restent en test** ; ce qui est déjà fait est marqué « Fait ». Chaque étape « Sam » est une action en ton nom ou une dépense : elle attend ton feu vert (D-012).
> **La liste à cocher avec Sam**, mise en production du pack v1 comprise : [Mise en production du pack v1](https://claude.ai/artifact/7B9eaZ8z8gjhgfnTiJg43n). Ce document garde le détail.
> Ordre conseillé : de haut en bas. Les étapes « Agent » se font dans un thread, après ton « go ».
> Détail de ce qui tourne aujourd'hui : [[infrastructure]].

## Avant même la cave pilote

**Domaines du registre (D-125)** — Avant chaque import et une fois par mois, lancer `pnpm registre:domaines --reseau`. Vérifier les domaines signalés par RDAP et les réponses incertaines, puis mettre à jour les exceptions avant l’import. Sans `--reseau`, la commande classe les fiches localement. Avec le réseau, elle attend au moins une seconde entre deux requêtes, respecte les délais de reprise et conserve les résultats concluants 24 h dans `encave-rdap-v1.json` dans le dossier temporaire du système. Relance la commande pour reprendre les domaines non vérifiés.

**Suspension (D-125)** — Pour retirer une cave publiée à tort, lance `pnpm cave:valider <slug> --suspendre`. Le bouton peut persister cinq minutes. Vérifie que la page de réservation et le texte des assistants sont inaccessibles, que le lien visiteur indique une indisponibilité et que la cave apparaît dans `pnpm cave:attente`. Si l’inscription est frauduleuse, lance ensuite `pnpm cave:valider <slug> --refuser`. Pour la republier après vérification, lance `pnpm cave:valider <slug>`.

**Inscriptions (D-125)** — Les alertes arrivent à l’adresse de `ENCAVE_EMAIL_ALERTES` (posée le 25.12.2026). Sous 24 h, ouvrir le lien de l’alerte (`/valider`, avec cette adresse), vérifier l’identité auprès de la cave, puis toucher « Valider la cave » (D-161). En commande : `pnpm cave:attente`, `pnpm cave:valider <slug>`, ou libérer la fiche avec `pnpm cave:valider <slug> --refuser`. Les inscriptions dont l’adresse confirmée correspond au domaine du site du registre sont publiées automatiquement, si le nom correspond à la fiche, que le code a été envoyé en mode réel et que le domaine est propre à cette fiche, hors messageries, sites tiers et exceptions de D-125. Les confirmations, rappels et remerciements des visites déjà commencées sont clos à la validation. Vérifier aussi la reprise des messages par la tâche du soir.

| # | Qui | Quoi | Pourquoi |
|---|---|---|---|
| 1 | Fait | `CRON_SECRET` et `ENCAVE_EMAIL_ALERTES` posés dans Vercel le 25.12.2026 | Le secret autorise la tâche du soir, qui a tourné le soir même sans erreur. L’adresse reçoit le bilan en cas d’incident |
| 2 | Sam | Rappel (D-127) : pilote gratuit trois mois au moins, puis moitié prix à vie si la cave continue | À dire tel quel à l'entretien et dans l'accord |

Les places d’un paiement abandonné cessent de compter après 15 minutes, même si la tâche ne tourne pas. Le soir, EnCave marque les réservations impayées comme annulées une fois le délai de la page de paiement écoulé.

## Préalable : la copie de la base (avant toute vraie cave)

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| S1 | Sam | Poser `SAUVEGARDE_DATABASE_URL` et `SAUVEGARDE_PHRASE` dans GitHub ([[sauvegarde]]) | **Fait le 25.12.2026** : exécution 51776303571 lancée à la main, verte. **Refait le 27.12.2026** pour la base neuve (D-167) : exécution 52145742034, 1 cave et 11 réservations restaurées à l'identique |
| S2 | Agent | Faire une restauration d'essai ([[sauvegarde]], « Restauration d'essai ») | Caves, réservations, rôle et politiques de cloisonnement retrouvés |

**Aucune vraie cave tant que S1 et S2 ne sont pas faits sur `encave-production`** (S1 est fait).

## Quand la cave pilote a dit oui

En mode test, le code de connexion d’une adresse absente de la liste arrive à la première adresse de test. En mode essai, aucun e-mail ne part.

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| 3 | Fait | Domaine `encave.ch` relié à Vercel et application redéployée le 26.12.2026 : l'application prend l'adresse principale du projet (`VERCEL_PROJECT_PRODUCTION_URL`). `ENCAVE_ADRESSE` ne sert que si elle ne suit pas | Le lien et le code QR de la cave portent `encave.ch` **avant** d'être imprimés ou collés sur son site |
| 4 | Sam | Passer Vercel en Pro (20 $ par mois, accepté le 2.12.2026, D-041) et Neon en payant (base qui ne s'endort plus) | Plus de seconde d'attente au premier affichage. Le contrat de Vercel sur les données ne couvre que les formules payantes : à faire **avant** les données d'une vraie cave, puis citer Vercel avec Neon dans `/confidentialite` et dans la page du visiteur, en trois langues (`src/domaine/module/confidentialite.ts`) (D-159) |
| 5 | Fait | Textes `/conditions` et `/confidentialite` définitifs, avec l'identité de l'éditeur (D-159, 25.12.2026) | Sam confirme la localité et l'IDE ; un juriste relit avant la première signature. Toute cave ouverte avant sous le texte provisoire accepte par e-mail |
| 6 | Sam | Contrôler dans Brevo que `encave.ch` est « authentifié » (l'enregistrement DKIM est dans le DNS, vu le 25.12.2026) | Les e-mails n'arrivent plus en indésirables |
| 7 | Sam | **Dire « on passe les e-mails en réel »** | **D'abord, séparer les variables :** `EMAILS_MODE` et `EMAILS_ADRESSES_TEST` ont une seule valeur pour la production et le dev (vu dans Vercel le 27.12.2026). Avec `reel` des deux côtés, le build du dev s'arrête ; sans `EMAILS_ADRESSES_TEST`, le dev n'envoie plus rien, codes de connexion compris. Le dev garde donc `test` et son adresse. Ensuite, l'agent ou toi mettez `EMAILS_MODE=reel` dans Vercel (production) et **retirez `EMAILS_ADRESSES_TEST`** de la production : les messages de ta démo privée sont alors simulés (choix par défaut). Si tu demandes de la garder, ils arrivent chez toi, et toute personne qui a l'adresse de la démo peut remplir ta boîte et user les 300 e-mails par jour de Brevo, communs aux vraies caves. La phrase sur les adresses de test part seule de la page d'accueil (D-193) et de `/llms.txt` au redéploiement ; celle de `/llms.txt` seulement une fois la PR du 2.1.2027 en production. Les réglages Vercel se font dans l'ordre de « Les e-mails en réel, pas à pas », sous ce tableau. Premier test dans une cave d'essai que tu ouvres pour cela sur encave.ch (`/inscription`, puis « Valider la cave ») et que l'agent ferme ensuite avec ton accord (`pnpm cave:fermer`, essayé d'abord sur une branche Neon), jamais dans la démo privée (elle n'écrit jamais en réel, `configPourCave`) : une réservation à ton nom, l'e-mail arrive chez toi en direct. Dès ce moment, plus de retour à un déploiement construit en `test` : il enverrait les messages des clients à l'adresse de test |
| 8 | Cave, Sam à côté | S'inscrire sur `/inscription` et publier sa première offre (D-147). **Après** les étapes au-dessus, et la liste d'avant la première cave de [[pilote]] | Le code arrive dans la boîte de la cave. Si elle reste en attente, Sam vérifie l'identité puis touche « Valider la cave » sur `/valider` (D-161). Le mode automatique de l'assistant reste coupé pendant le pilote |
| 8 bis | Cave | Dans Réglages, Paiement : remplir **Mentions légales et conditions** (nom légal, forme juridique, adresse complète) | La carte dit « Tout ce que TWINT demande est sur ta page » |
| 9 | Fait | Démo publique retirée d'encave.ch le 27.12.2026 (D-167) : elle vit sur dev.encave.ch | En production, seule reste la démo privée de Sam ([[technique/separation-prod-dev]]) |

### Les e-mails en réel, pas à pas (étape 7)

Réglages relus le 2.1.2027 : `EMAILS_MODE`, `EMAILS_ADRESSES_TEST` et `EMAILS_EXPEDITEUR` ont encore une seule valeur pour la production et le dev. L'agent peut tout faire par le connecteur Vercel, avec le oui de Sam. Dans Vercel : Settings, Environment Variables.

1. `EMAILS_MODE` existant : décocher Production. Il reste `test`, pour Preview seul.
2. Ajouter `EMAILS_MODE` = `reel`, pour Production seule.
3. `EMAILS_ADRESSES_TEST` : décocher Production.
4. `EMAILS_EXPEDITEUR` et `BREVO_API_KEY` ne bougent pas.
5. Lancer un nouveau déploiement de la branche `production` (pas « Redeploy » d'un ancien), hors de l'heure de la tâche du soir (17 h UTC : 18 h à 19 h en hiver, 19 h à 20 h en été).
6. Contrôler : la phrase « encore en test » a quitté encave.ch, un code de connexion arrive à une adresse hors liste, le dev construit toujours et reste en test.

**Ne déployer la production qu'une fois 2 fait.** Après 1 seul, `EMAILS_MODE` manque ; après 3 sans 2, le mode `test` n'a plus d'adresse. Dans les deux cas la production retombe en essai et plus aucun code de connexion ne part. Faire 1, 2 et 3 d'une traite, puis déployer.

## Si la cave veut encaisser en ligne (facultatif)

Une cave peut très bien commencer avec le paiement sur place : rien ne bloque une réservation faute de Stripe.

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| 10 | Sam | Activer le compte Stripe d'EnCave **en mode réel** (identité, compte bancaire d'EnCave) et Connect en réel | Le tableau de bord Stripe n'affiche plus « Test mode » |
| 11 | Sam | Mettre dans Vercel la clé réelle `sk_live_…` (`STRIPE_SECRET_KEY`) et la clé publique `pk_live_…`, puis `PAIEMENTS_MODE=reel` | Sans les deux, rien de réel : c'est voulu (garde-fou D-083) |
| 12 | Agent | Redéployer : l'adresse des avis Stripe se crée toute seule au build | Le journal du build dit « Stripe (reel) : adresse des avis créée » |
| 13 | Cave | Réglages, Paiement : **relier son compte Stripe** (les comptes de test n'existent pas en réel) | La carte dit « Relié » ; les cartes sont actives |
| 14 | Stripe | Valider TWINT pour la cave (quelques jours) d'après sa page de réservation : mentions, conditions, prix en CHF | La pastille TWINT passe à « Actif » toute seule |
| 15 | Agent + Sam | Premier vrai paiement : 1 CHF sur une offre de test, puis remboursé depuis la fiche | Le relevé de la cave montre l'encaissement et le remboursement |

Frais : TWINT 1,9 % + 0,30 CHF par paiement, pris par Stripe sur le compte de la cave (https://stripe.com/en-ch/pricing/local-payment-methods). EnCave ne prend aucune commission.

## Plus tard (pas nécessaire pour le pilote)

- Relier la boîte e-mail et le WhatsApp de la cave (E6.1) : fils dédiés.
- GitHub : `main` est protégée, CI obligatoire (vu le 2.1.2027) ; cette règle disparaît au passage du dépôt en privé (D-206). `production` n'a pas de règle ([[infrastructure]]).
