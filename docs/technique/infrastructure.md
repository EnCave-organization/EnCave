---
type: infrastructure
maj: 2027-01-02
---

# Infrastructure en place

> Ce qui tourne vraiment, où le trouver, et qui l'a réglé. Le **pourquoi** est dans [[architecture]] et [[decisions]].
> Aucune clé ni mot de passe ici : ils vivent dans Vercel (variables « sensitive ») ou dans les secrets GitHub.

> **Deux environnements depuis le 27.12.2026 (D-167)** : encave.ch (branche `production`, base neuve) et dev.encave.ch (branche `main`, base d'avant). Tableau, variables et mise en production : [[separation-prod-dev]].

## Application en ligne

| Quoi | Valeur |
|---|---|
| Adresse de production | https://encave.ch depuis le 26.12.2026 (D-116) ; `www.encave.ch` y redirige (308). https://encave-ashen.vercel.app montre la même chose : c'est l'adresse gratuite du projet, à laisser |
| Adresse du dev | https://dev.encave.ch depuis le 27.12.2026, fermée par la connexion Vercel. CNAME `dev` chez Infomaniak |
| Projet Vercel | `encave` (`prj_3UyGhJa9b1EVUttxmsC6sISSilty`), créé par Sam le 2.12.2026 |
| Équipe Vercel | « sam's projects » (`team_AObpHrMzEQz1IvXv4vN6Dkak`, slug `sams-projects-47a8db3e`), plan Pro affiché par l'API (27.12.2026 et 2.1.2027) ; que ce ne soit pas un essai, à confirmer par Sam |
| Région des fonctions | Francfort (`fra1`), fixée dans `vercel.json` |
| Version de Node chez Vercel | 26.x (réglage par défaut du projet, lu par le connecteur Vercel le 2.12.2026) ; la CI tourne en Node 22 |
| Protection | Les adresses `*.vercel.app` autres que la production demandent une connexion Vercel (réglage par défaut) |

**Déploiements (D-044, D-045)** : un merge sur `main` déploie le dev, un merge sur `production` déploie encave.ch (D-167). Sur `main`, un merge qui ne touche que `docs/`, `caves/`, `.claude/`, `.github/`, `factory/` ou des `.md` est annulé (« Ignored Build Step »). Vérifié le 2.12.2026 : le merge de la PR #31 (doc seule) a été annulé, aucune branche de fil n'a déclenché de déploiement.

**Accès de Claude** : le connecteur Vercel du compte Claude voit le projet depuis que Sam l'a reconnecté le 2.12.2026. Il ne peut pas créer de projet (refus « forbidden »), mais il lit les déploiements, les journaux et les variables (sans leurs valeurs), et peut lancer un aperçu à la demande.

## Photos des offres (Vercel Blob)

Deux stockages depuis le 27.12.2026 : `encave-photos-production` (production seulement) et `encave-photos` (dev), même région, même accès.

Store `encave-photos` créé par l'agent le 3.12.2026 avec le connecteur Vercel (D-052) :

| Réglage | Choix |
|---|---|
| Région | Francfort (`fra1`) |
| Accès | public : les photos des offres sont faites pour être vues par les visiteurs |
| Projet relié | `encave`, en preview et développement |
| Variable | `BLOB_READ_WRITE_TOKEN`, posée par Vercel |
| Coût | en Pro, pris sur le crédit mensuel du plan, puis facturé à l'usage ; en Hobby, plafonné et coupé au-delà, sans facture (https://vercel.com/docs/vercel-blob/usage-and-pricing) |

Les fichiers sont rangés par cave et par offre (`caves/<cave>/offres/<offre>/photo-….jpg`). Le navigateur réduit chaque photo à 1 600 px avant l'envoi.

## Base de données (Neon)

Deux bases depuis le 27.12.2026, toutes deux en PostgreSQL 18.7, à Francfort, plan gratuit : `encave-production` (production seulement) et `neon-encave` (dev). Chacune porte son étiquette (`select nom from environnement;`).

Installée par Sam le 2.12.2026 depuis Vercel (onglet Storage, intégration Neon), avec les réglages conseillés par l'agent (D-046) :

| Réglage | Choix |
|---|---|
| Région | Francfort, Allemagne (`aws-eu-central-1`) |
| Plan | Gratuit : 1 Go par projet, 100 heures de calcul par projet (source : écran d'installation de Neon dans Vercel, 2.12.2026 ; https://neon.com/pricing) |
| « Managed Better Auth » de Neon | **désactivé** : la connexion est faite maison (D-075) |
| Realtime | désactivé |
| Environnements reliés | `encave-production` : Production. `neon-encave` : Preview |
| Copie de la base par déploiement | désactivée des deux côtés |
| Préfixe des variables | `DATABASE` |

Variables créées dans Vercel (valeurs cachées, type « sensitive ») :
- `DATABASE_URL` : connexion avec pool, à utiliser par l'application.
- `DATABASE_URL_UNPOOLED` : connexion directe, pour les migrations Drizzle.
- et leurs variantes (`DATABASE_PGHOST`, `DATABASE_POSTGRES_URL`, `DATABASE_NEON_PROJECT_ID`…), inutiles pour nous.

**Tables et migrations (D-049)** : schéma dans `src/db/schema.ts`, migrations dans `src/db/migrations/`, appliquées à chaque build Vercel (`pnpm build`). L'application passe par le rôle `encave_app`, créé par la migration `0001_cloisonnement.sql`, qui ne contourne jamais le cloisonnement entre caves.

**Cave de démonstration** : le seed `src/db/seed.ts` crée la « Cave des Trois Murets » (fictive) si la variable `ENCAVE_DEMO` vaut `oui` (dev seulement). En production, il crée la démo privée de Sam ([[separation-prod-dev]]). Il ne touche jamais une cave existante.

**Connexion (D-075)** : le back-office `/cave/<slug>` demande une connexion par code e-mail sur `/connexion`. La cave de démonstration affiche son code à l'écran ; comptes : `claire@trois-murets.example` (propriétaire), `pierre@trois-murets.example` (bureau), `lea@trois-murets.example` (accueil). Elle n'existe plus en production depuis le 27.12.2026, puisqu'elle affiche son code à l'écran. Une vraie cave s'inscrit elle-même sur `/inscription` (D-147) ; `pnpm cave:creer` (voir `src/db/creer-cave.ts`) reste le secours ; ses codes partent par Brevo seulement quand les envois sont ouverts (D-064).

**Vérification des inscriptions** — `ENCAVE_EMAIL_ALERTES` donne la boîte interne d’EnCave (posée le 25.12.2026). Après une inscription réelle, Brevo y envoie le nom, l’identifiant, l’adresse confirmée et la décision de publication selon le domaine du site au registre. Les règles de `EMAILS_MODE` s’appliquent (essai sans envoi, test redirigé). Si l’envoi échoue ou si la configuration manque, consulte les journaux du serveur. Un échec de l’alerte ne change pas la décision.

D-125 publie immédiatement la cave si le domaine enregistrable de l’adresse confirmée correspond au site du registre, si le nom correspond à la fiche, que le code a été envoyé en mode réel et que le domaine est propre à cette fiche, hors messageries, sites tiers et exceptions de D-125. Les confirmations, rappels et remerciements des visites déjà commencées sont clos à la validation. Sinon, la cave prépare ses offres en privé. Sam les valide sur `/valider`, ouverte à la seule adresse `ENCAVE_EMAIL_ALERTES` (D-161). En commande : liste les fiches réservées avec `pnpm cave:attente` et vérifie l’identité auprès de la cave. Sur `/valider`, les messages retenus partent aussitôt et la cave reçoit un e-mail qui lui dit qu’elle est ouverte. En commande, rien ne part tout de suite : les messages attendent le prochain envoi ou la tâche du soir, et c’est à toi de prévenir la cave. Sous 24 h, lance `pnpm cave:valider <slug>` pour publier ou `pnpm cave:valider <slug> --refuser` pour libérer la fiche et garder la cave privée. Pour retirer une cave publiée à tort, lance `pnpm cave:valider <slug> --suspendre`, puis `pnpm cave:valider <slug> --refuser` si l’inscription est frauduleuse. Pour la republier après vérification, lance `pnpm cave:valider <slug>`. Les démos restent publiques et les nouvelles démos ne réservent aucune fiche.

La première cave s'inscrit elle-même (D-147). En secours, `pnpm cave:creer` publie directement et rattache la fiche par identifiant ou nom unique. Si les deux diffèrent ou en cas d’ambiguïté, ajoute `--registre <slug-du-registre>`.

**Inscription en libre-service (D-099)** : `/inscription` et `/connexion` montrent le même écran « Entrer ». Le code part pour toute adresse valide, connue ou non (limites : 5 codes par heure et par adresse, 20 par heure et par IP) ; une adresse sans cave continue vers « Ouvrir ma cave » (`/inscription/cave`). Le registre `caves/registre.csv` est importé dans `registre_caves` à chaque build (`pnpm registre:importer` à la main). **Chemin d'essai :** avec `ENCAVE_DEMO=oui`, une adresse inconnue en `.example` voit son code à l'écran et sa cave créée est une cave de démonstration (parcours e2e). `ENCAVE_DEMO` n'est posé que sur le dev depuis le 27.12.2026 (D-167) : ce chemin est coupé sur encave.ch, où une adresse en `.example` est refusée comme non valable, sans envoi. Une même adresse peut posséder 3 caves au plus, une même IP en ouvre 10 par jour (valeurs dans `src/domaine/inscription/choix.ts` et `src/domaine/connexion/choix.ts`).

**Paiement (D-079, D-083)** : Stripe Connect, compte d'EnCave `acct_1TSCeARwdfZlEjcG`, Connect actif en test (4.12.2026). Variables Vercel posées par Sam : `STRIPE_SECRET_KEY` (sensible, dev seulement jusqu'au passage en réel) et `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Seules les démos utilisent la simulation ou Stripe en test. Une vraie cave encaisse en ligne uniquement avec `PAIEMENTS_MODE=reel`, une clé live et un compte Stripe relié et prêt. Sinon les visiteurs paient sur place. L'adresse des avis de Stripe (`/api/paiement/stripe`, événements `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `account.updated`, comptes connectés) est créée au build de production par `src/connecteurs/paiement/installer.ts`. Pas de secret de signature : chaque avis est relu chez Stripe. Une cave relie son compte dans Réglages, Paiement (propriétaire). Au passage en réel, chaque cave relie à nouveau son compte : les comptes de test n'existent pas en réel.

## Export et effacement (référence, sections 9 et 12)

**Dans l'application :** le propriétaire télécharge ses offres, ses réservations et ses visiteurs depuis « Mon compte », trois fichiers CSV pour Excel. Les visiteurs effacés n'y sont plus. Chaque téléchargement laisse une ligne au journal (qui, quel fichier, combien de lignes). Règles : `src/domaine/export/regles.ts`.

**En commande**, pour le reste : le chef de cave les lance avec `DATABASE_URL_UNPOOLED` (ou `DATABASE_URL`) dans l'environnement.

- `pnpm cave:exporter <slug> <dossier>` : un fichier JSON par table de la cave, dans un dossier vide hors de tout dépôt Git. Sans jeton ni secret de prestataire. Les photos restent des adresses Vercel Blob.
- `pnpm cave:effacer-visiteur <slug> <e-mail ou téléphone> [--inclure=<id,id>] [--confirmer]` : sans `--confirmer`, liste seulement, dont les visites à venir (leur lien d'annulation ne marchera plus) et les fiches probablement liées (même nom, même téléphone ou e-mail proche). Ces fiches ne sont effacées que si leur identifiant est donné à `--inclure`. Avec `--confirmer`, anonymise le visiteur, ses réservations, messages, demandes et motifs de remboursement, et supprime ses accords pour recevoir des nouvelles ; numéros, dates, montants et références restent ; l'action est au journal.
- `pnpm cave:fermer <slug> <dossier> [--confirmer]` : ferme le compte d'une cave (D-164). Sans `--confirmer`, liste seulement. Voir plus bas.
- **L'effacement ne touche pas** : les copies de sauvegarde (30 jours), Stripe, Brevo, la boîte e-mail et le WhatsApp de la cave, ses agendas reliés, le texte libre des blocages et fermetures.

**Fermer le compte d'une cave (D-164).** Seulement avec sa demande écrite et l'accord écrit de Sam, pour chaque cave. Rien ne se récupère ensuite, sauf depuis une sauvegarde de moins de 30 jours.
1. Sur la base de production seulement, poser aussi `BLOB_READ_WRITE_TOKEN` : sans lui, les photos ne sont ni vérifiées ni supprimées, et une cave qui en a est refusée.
2. Lancer sans `--confirmer` et lire la liste : ce qui bloque (un remboursement en attente, une page de paiement encore ouverte), les visites à venir, et si la cave a téléchargé ses réservations ou ses visiteurs depuis « Mon compte » (ses offres seules ne comptent pas). Sinon, l'inviter à le faire, et à récupérer ses photos : l'export n'en garde que l'adresse.
3. Relancer avec `--confirmer`. Les fichiers JSON vont dans le dossier donné, puis tout est effacé. Il reste une ligne « Cave fermée » et un journal sans nom.
4. Faire à la main ce que la commande affiche : Stripe, WhatsApp, agendas, historique de Brevo.
5. Noter la fermeture dans [[sauvegarde]], « Fermetures des 30 derniers jours ».
6. Le lendemain, relancer une fois `pnpm cave:fermer fermee-<id> <autre dossier> --confirmer` : un message ou un réglage enregistré pendant la fermeture part aussi. Sans `--confirmer`, la liste ne montre pas un réglage réécrit.

Pour s'entraîner : `scripts/terrain-essai.sh fermer <slug> <dossier> [--confirmer]`. **Avant la première vraie fermeture**, l'essayer sur une branche Neon : elle n'a tourné que sur une base locale. **Jamais le `BLOB_READ_WRITE_TOKEN` de production sur une copie de la base :** les identifiants sont les mêmes, les vraies photos partiraient. Prendre un stockage d'essai, ou une cave factice sans photo créée sur la branche, sans jeton.

## Bilan d'une cave (D-152)

`pnpm cave:bilan <slug> <AAAA-MM>` : les chiffres du mois et les critères du pilote, en texte à coller dans un message. Mêmes variables que l'export. Lecture seule, aucun nom de visiteur, rien n'est envoyé. « Pas compté » veut dire que la base ne le sait pas ; 0 veut dire zéro. Règles : `src/domaine/bilan/regles.ts`.

## GitHub

| Quoi | État |
|---|---|
| Repo | `EnCave-organization/EnCave`, **public** (constaté par l'API le 2.1.2027), bientôt privé (D-206). Garder Vercel en Pro : son plan gratuit ne déploie pas un dépôt privé d'organisation |
| CI | `.github/workflows/ci.yml` : types, lint, tests, parcours Playwright, sur chaque PR et chaque merge sur `production`. Un merge sur `main` saute les parcours, une PR de doc seule ne passe que les tests de la factory (D-206) |
| Relecture Claude | `.github/workflows/relecture-claude.yml`, actif (secret `CLAUDE_CODE_OAUTH_TOKEN`, D-039, D-138) |
| Sauvegarde de la base | `.github/workflows/sauvegarde.yml` : chaque nuit et à la demande, copie chiffrée, essai de restauration, artefact gardé 30 jours. Secrets `SAUVEGARDE_DATABASE_URL` et `SAUVEGARDE_PHRASE` posés par Sam le 25.12.2026, première copie réussie le même jour. Depuis le 27.12.2026, elle copie `encave-production` (exécution 52145742034, 1 cave et 11 réservations restaurées à l'identique, [[sauvegarde]]) |
| Suppression des branches après merge | active (vu par l'API le 2.1.2027) |
| Protection de `main` | règle « main » active depuis le 25.12.2026 (vu par l'API le 2.1.2027) : CI « Types, lint et tests » obligatoire, pas de force-push, pas de suppression. Elle disparaît au passage du dépôt en privé, sur l'offre gratuite (D-206). `production` n'a pas de règle |

Les fils de Claude ne peuvent pas changer les réglages du repo : c'est Sam qui les fait.

## Comptes et réglages au nom de Sam

> État des variables Vercel lu le 2.1.2027.

| Quoi | Pour quoi | Où et état |
|---|---|---|
| Clé OpenRouter `encave` | Traduction et rédaction des offres (E1.7), dictée (E1.8), assistant (E6) | **Posée** depuis le 2.12.2026 : Vercel, `OPENROUTER_API_KEY` (production et preview) |
| Domaine `encave.ch` | Adresse de l'application et e-mails | Chez Infomaniak (registraire et DNS). Le DNS pointe sur Vercel : `@` en A `76.76.21.21`, `www` en CNAME `cname.vercel-dns.com` ; MX Infomaniak et TXT Brevo à garder. **Relié au projet `encave` le 26.12.2026** (retiré par Sam de l'ancien `encave-app`). `VERCEL_PROJECT_PRODUCTION_URL` vaut `encave.ch` : liens des e-mails, codes QR, avis Stripe et métadonnées suivent seuls |
| Compte Brevo (gratuit, 300 e-mails par jour) | E-mails aux visiteurs et alertes à la cave (E4, D-064) | Ouvert par Sam le 4.12.2026. Vercel : `BREVO_API_KEY`, une clé en production et une autre (`encave-dev`) en preview (sensitive, droits e-mails transactionnels seulement), `EMAILS_MODE=test`, `EMAILS_ADRESSES_TEST` (adresse de Sam : tout e-mail y est redirigé, D-082). `EMAILS_EXPEDITEUR=samuel@encave.ch` (vérifié chez Brevo par Sam le 5.12.2026, premier e-mail livré). Signature DKIM d'`encave.ch` : enregistrement présent dans le DNS (vu le 25.12.2026). `EMAILS_MODE=reel` seulement sur décision de Sam |
| Application Meta d'EnCave, « fournisseur technique » WhatsApp (D-113) | Relier le WhatsApp Business de chaque cave, recevoir et envoyer ses messages | **À faire.** Vercel : `WHATSAPP_APP_ID`, `WHATSAPP_APP_SECRET` (sensitive), `WHATSAPP_CONFIG_ID` (configuration de l'inscription intégrée), `WHATSAPP_JETON_VERIFICATION` (au hasard), `WHATSAPP_CLE` (32 octets en base64 : `openssl rand -base64 32`, ne plus la changer ensuite), `WHATSAPP_MODE=test` et `WHATSAPP_NUMEROS_TEST` (numéro de Sam). Webhook chez Meta : `https://encave.ch/api/whatsapp`, champs `messages` et `smb_message_echoes`. Sans ces variables, la carte WhatsApp dit « Bientôt » et le webhook répond 404. `WHATSAPP_MODE=reel` seulement sur décision de Sam |
| Secret des messages entrants (E6.1) | Porte `/api/demandes/entrant` pour la boîte e-mail et WhatsApp reliées (D-076) | Pas posé. Vercel : `ENCAVE_SECRET_ENTRANT` (au hasard, 32 caractères ou plus). Sans lui, la porte reste fermée (401) |
| Adresse des alertes | Bilan du soir en cas d’échec ou de remboursement en attente | **Posée** le 25.12.2026 : `ENCAVE_EMAIL_ALERTES` dans Vercel (production, et dev depuis le 28.12.2026). Sans adresse, aucun bilan par e-mail. Les modes essai et test suivent les règles des autres e-mails |
| Suivi des erreurs (Sentry) | Être prévenu quand un écran plante ([[suivi-erreurs]]) | Accepté par Sam le 2.1.2027 (D-209). **Pas posé**, attend l'ouverture du compte. Vercel, production et preview : `NEXT_PUBLIC_SENTRY_DSN` (région européenne exigée, sinon le build s'arrête), `SENTRY_ORG`, `SENTRY_PROJECT` et `SENTRY_AUTH_TOKEN` (sensitive). Sans la première, rien ne part ; sans le jeton, les erreurs arrivent sans la ligne de code |
| Contact d'aide pour les caves | « Un souci ? » dans « Plus » et en bas du menu, page `/cave/<slug>/aide` | Vercel : `ENCAVE_AIDE_TELEPHONE` (posé le 25.12.2026, production) et `ENCAVE_AIDE_WHATSAPP` (un numéro seul, espaces permis), `ENCAVE_AIDE_DELAI` (la fin de la phrase « On te répond … », par exemple « le jour même, samedi compris »), `NEXT_PUBLIC_CONTACT_EMAIL` (sert aussi de contact sur la vitrine). Aucune n'est obligatoire : ce qui manque ou est mal écrit ne s'affiche pas, et sans aucun contact le lien et la page disparaissent. Une cave de démonstration, ouverte à tous, ne montre que l'e-mail |
| Secret de la tâche du soir | Rappels, résumé du soir, reprise des envois (Vercel Cron, `vercel.json`) | **Posé** le 25.12.2026 : Vercel, `CRON_SECRET` (production). Premier passage le soir même, sans erreur. Sans lui, la tâche refuse de tourner |
| Clé du formulaire en ligne (facultative) | Signer le jeton du module de réservation (E5.8, D-072) | Pas posée. Vercel : `ENCAVE_SECRET_FORMULAIRE` (au hasard, 32 caractères ou plus). Sans elle, la clé est dérivée de `DATABASE_URL` : rien à faire pour démarrer |

**Premiers pas (D-099, D-102)** : `ENCAVE_DEMO=oui` ouvre aussi le chemin d'essai de l'inscription (adresses `.example`, code à l'écran, cave de démonstration). Sur le dev seulement, jamais en production (D-167). Les modèles d'offre sont dans la table `modeles_offre` (migration 0016).
