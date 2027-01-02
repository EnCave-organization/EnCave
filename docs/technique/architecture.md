---
type: architecture
decision: D-040
maj: 2026-12-26
---

# Architecture de l'application EnCave

> Décidée le 2.12.2026 par l'agent (D-040), à partir de [[produit/reference-encave]] (section 12).
> Ce document dit **avec quoi** on construit et **pourquoi**. Le **quoi** reste dans la référence produit.

## En une phrase

**Une seule application web Next.js, hébergée sur Vercel à Francfort, avec une base Postgres à Francfort cloisonnée par cave.** Elle sert les trois usages : le vigneron sur son téléphone, le bureau sur ordinateur, le visiteur en français, allemand et anglais.

Coût tant qu'aucune vraie cave ne l'utilise : **environ 1 $ par mois**. Coût au lancement de la cave pilote : **environ 25 $ par mois**, dont 20 $ pour Vercel Pro (accepté par Sam, D-041, voir plus bas).

## Le schéma

```
 Vigneron (téléphone)   Bureau (ordinateur)   Visiteur (fr/de/en)
   navigateur             navigateur            page de réservation
                                                ou module sur le site
        \                    |                    /
         \                   |                   /
          ┌──────────────────────────────────────┐
          │  Application Next.js (Vercel, fra1)  │
          │  écrans + actions serveur + API      │
          │  connecteurs (agenda, e-mail, IA…)   │
          └──────────────────────────────────────┘
             |            |              |
     Postgres Neon    Fichiers       Services externes
     (Francfort)      Vercel Blob    Brevo (e-mails), OpenRouter (IA :
     cloisonné        (Francfort)    Mistral, Claude…), Google/Outlook
     par cave                        Agenda, Stripe (test), WhatsApp
                                     (dormant), plus tard portails, boutiques
```

## Les briques et leur coût

| Brique | Choix | Coût en développement | Coût en production (pilote) |
|---|---|---|---|
| Application (écrans et serveur) | Next.js, React, TypeScript | 0 $ | 0 $ |
| Hébergement | Vercel, fonctions à Francfort (`fra1`) | 0 $ (Hobby) | **20 $ / mois (Pro)** |
| Base de données | Postgres chez Neon, région Francfort, via Drizzle ORM | 0 $ (gratuit : 1 Go, 100 h de calcul) | 0 à 5 $ / mois |
| Photos des offres | Vercel Blob, store à Francfort | 0 $ | moins de 1 $ / mois |
| Connexion des utilisateurs | Code par e-mail et sessions dans notre base (D-075) | 0 $ | 0 $ |
| E-mails | Brevo (entreprise française, données dans l'UE) | 0 $ (300 e-mails par jour) | 0 $ jusqu'à ~10 caves |
| IA (traductions, dictée, assistant) | OpenRouter (crédits de Sam), Mistral 5 Flash par défaut (D-129), appelé directement (`fetch`) | moins de 1 $ | 1 à 5 $ / mois (L1), pris sur les crédits |
| Dictée vocale (E1.8) | Mistral Voxtral, via OpenRouter | moins de 0,10 $ | moins de 1 $ / mois |
| Tâches planifiées | Vercel Cron | 0 $ | 0 $ |
| Code, CI, relecture | GitHub (Actions) | 0 $ tant que le repo est public | à l'usage une fois privé, estimé à 35 $ avant allègement (D-206) |
| Nom de domaine | `encave.ch` (à Sam, confirmé le 2.12.2026) | 0 $ | ~1 $ / mois |
| **Total** | | **~1 $ / mois** | **~25 $ / mois**, plus GitHub une fois privé |

À 20 caves, l'estimation monte à environ 50 à 70 $ par mois (Brevo payant, plus de calcul et d'IA), soit environ 45 à 60 CHF, pour 1 800 CHF de revenus au prix de test le plus bas (20 × 90 CHF). Ces montants sont des estimations de l'agent à partir des grilles publiques (sources en bas de page), à revoir avec les vrais volumes de la cave pilote.

## Pourquoi ces choix

### Une seule application pour tout le monde
Le vigneron, le bureau et le visiteur lisent et écrivent les mêmes données, surtout le même compteur de places (« une seule vérité pour les places », section 9 de la référence). Une seule application, c'est un seul déploiement, une seule base et un seul jeu de tests : le plus simple pour un projet mené seul (garde-fou 3).

- **Le vigneron** ouvre l'application dans le navigateur de son téléphone. L'installation sur l'écran d'accueil (PWA : une application web qui s'installe comme une application, sans App Store) viendra avec l'alerte sur le téléphone (E4.7, D-145) : le code n'a encore ni manifeste ni cache hors réseau. Pas de 99 $ par an chez Apple, pas de validation de store.
- **Le bureau** utilise la même application dans son navigateur, avec des écrans larges.
- **Le visiteur** réserve sur une page hébergée (`/r/<cave>`) ; le module collé sur le site de la cave ouvre cette même page dans une fenêtre.

### Next.js et Vercel
Next.js mêle écrans et serveur dans un même projet en TypeScript, et Vercel met le dev à jour à chaque merge sur `main`, et encave.ch à chaque merge sur `production` (D-167). Pas d'aperçu automatique par PR (D-044) : le plan gratuit limite à 100 déploiements par jour, aperçus compris. Un aperçu se lance à la demande quand Sam veut voir un écran. Vercel est déjà relié au compte Claude (connecteur), et la référence le proposait. Les fonctions tournent à Francfort (`fra1`), à côté de la base.

Écartés : une application mobile native (deux stores, deux codes, et le vigneron passera à WhatsApp en L3) ; un back-end séparé (deux déploiements pour rien à ce stade) ; Cloudflare (gratuit en usage commercial, mais plus de travail d'adaptation et pas de connecteur).

### Postgres chez Neon, cloisonné par cave
- **Postgres** parce que les réservations exigent des transactions sûres : deux visiteurs ne peuvent pas prendre la dernière place en même temps. Chaque réservation verrouille la ligne de son créneau le temps de compter les places (règle E2 « aucune double réservation, quel que soit le canal »).
- **Neon** parce que son offre gratuite autorise l'usage commercial, ne met pas la base en pause après une semaine (contrairement à Supabase gratuit), et peut créer une copie de la base pour un aperçu. Région Francfort (UE). Branché via l'intégration Vercel.
- **Drizzle** pour écrire les tables en TypeScript et générer les migrations, versionnées dans le repo.

**Multi-caves.** Une seule base, une colonne `cave_id` dans chaque table, et la sécurité au niveau des lignes de Postgres (RLS) : chaque requête déclare sa cave, et la base refuse de montrer les lignes d'une autre cave, même si le code se trompe. Des tests automatiques vérifient qu'une cave ne lit jamais les données d'une autre (section 12 de la référence). Écarté : une base par cave (lourd à migrer et à sauvegarder pour des centaines de caves).

### Connexion sans mot de passe
EnCave gère la connexion depuis D-075. Le vigneron reçoit un **code par e-mail**. Une session lui permet de rester connecté sur son téléphone. Chaque membre a un rôle dans sa cave (propriétaire, bureau ou accueil).

### E-mails au nom de la cave
Brevo, entreprise française avec données dans l'UE, gratuit jusqu'à 300 e-mails par jour. Les e-mails aux visiteurs partent de l’adresse définie par `EMAILS_EXPEDITEUR` avec le nom de la cave comme expéditeur et l'adresse de la cave en réponse : le visiteur voit « Cave des Trois Murets » et répond directement à la cave (règle E4). Plus tard, une cave pourra envoyer depuis son propre domaine. Brevo fait aussi les SMS (E4 plus tard) et les newsletters (E13, déjà citées dans la référence) : un seul fournisseur. Écarté : Resend (excellent outil, mais données de compte aux États-Unis et région UE réservée au plan payant).

Fiabilité : chaque message à envoyer est d'abord écrit dans la base (table « à envoyer »), dans la même transaction que la réservation, puis envoyé tout de suite. Si l'envoi échoue, une tâche planifiée le renvoie. La confirmation part donc en quelques secondes au premier envoi (critère E4 : moins d'une minute) et ne se perd jamais. Sur le plan gratuit, le renvoi d'un envoi raté peut attendre la tâche du jour ; en Pro, on la passe toutes les 5 minutes.

**Prévenir d'une fermeture (E2.4).** La table `fermetures_prevenus` garde une ligne par fermeture et par réservation : le moyen (e-mail ou téléphone), la date de visite annoncée et le message envoyé. Cette ligne unique empêche un double envoi, sans verrouiller la réservation. Une visite déplacée redevient « À prévenir ». Avant d'envoyer, l'application vérifie encore que la fermeture tient et que la date n'a pas changé. Code : `src/db/prevenir-fermeture.ts`, règles dans `src/domaine/calendrier/prevenir.ts`.

### Tâches planifiées
Chaque soir, Vercel Cron lance les rappels, les résumés et les remerciements. La tâche reprend aussi les envois interrompus et les remboursements en attente. En cas d’incident, elle adresse un bilan à EnCave.

### Agendas Outlook et Google (E2.6)
Depuis D-100, les agendas sont reliés par iCal. EnCave lit le flux de la cave pour tenir compte de ses indisponibilités. Dans l’autre sens, la cave peut s’abonner au flux privé de ses réservations EnCave dans Google Agenda ou Outlook. Le jeton de ce flux vit dans `flux_jetons`, cloisonnée. Son ancienne copie a quitté la table `caves` le 25.12.2026 (migration 0026) : une version d’avant la PR 173 lit cette colonne et tomberait, ne la remets pas en ligne.

### IA
- **Toute l'IA intégrée à l'application passe par OpenRouter** (choix de Sam, D-042) : une seule clé, ses crédits, et le choix du modèle à chaque usage. Appel direct à l'API d'OpenRouter (`fetch`, `src/connecteurs/openrouter/client.ts`), sans le SDK IA de Vercel : deux fonctions suffisent. Modèle par défaut : Mistral 5 Flash (`mistralai/mistral-5-flash`), à l'essai depuis le 25.12.2026 (D-129), pour traduire, remplir une offre dictée et lire les messages ; Claude Haiku 5.5 (`anthropic/claude-haiku-5.5`, D-059) reste le repli. Chaque modèle se change par une variable d'environnement, sans toucher au code : `OPENROUTER_MODELE_TRADUCTION`, `OPENROUTER_MODELE_DICTEE`, `OPENROUTER_MODELE_ASSISTANT` (lecture des messages), `OPENROUTER_MODELE_CONVERSATION` (assistant de la cave, D-143), `OPENROUTER_MODELE_TRANSCRIPTION`. Les agents qui écrivent le code (Claude Code) ne sont pas concernés : ils restent sur l'abonnement Claude de Sam.
- **En L1**, l'IA traduit et rédige les offres (E1.7) et remplit une offre dictée (E1.8) : aucune donnée de visiteur. On active quand même deux réglages d'OpenRouter sur chaque appel : aucune conservation des données (« zero data retention ») et refus des fournisseurs qui collectent les données.
- **En L3**, quand l'assistant lira les messages des visiteurs (données personnelles), il faudra que le traitement reste en Europe (nLPD). **Fait le 25.12.2026 (D-129) :** tous les appels passent par l'adresse européenne d'OpenRouter (`eu.openrouter.ai`), le compte de Sam étant en plan Business ; la demande est traitée dans l'UE, l'EEE, le Royaume-Uni ou la Suisse. OpenRouter reste une société américaine : l'adresse fixe le lieu du traitement, pas la nationalité du prestataire. Les messages ne servent jamais à entraîner des modèles.
- **Voix** : Claude ne transcrit pas l'audio. Mistral Voxtral Mini Transcribe 3.1 (`mistralai/voxtral-mini-transcribe-3-1`, entreprise française, sorti le 21.12.2026, D-129), via OpenRouter, au même prix que la version 3 : environ 0,00385 $ la minute à l'adresse européenne (0,0000641667 $ la seconde, relevé le 25.12.2026 ; 0,0035 $ à l'adresse mondiale).
- Les outils d'EnCave (disponibilités, créer une réservation…) seront exposés comme un serveur MCP : l'assistant s'en sert, et c'est une brique vendable (garde-fou 4).

### Paiement (D-066, D-079)
Stripe Connect, codé et en mode test (D-079, D-083) : un compte Stripe par cave, la cave est le commerçant et l'argent va directement sur son compte, EnCave ne le détient jamais (règle E8). TWINT et cartes. Frais pris par Stripe sur le compte de la cave, sans commission EnCave : cartes suisses 2,9 % + 0,30 CHF, TWINT 1,9 % + 0,30 CHF ([[bascule-reel]]). Payrexx est écarté : son offre plateforme commence à 199 CHF par mois. Une vraie cave se fait payer sur place tant que le mode réel n'est pas ouvert par Sam.

### Intégrations
Chaque service externe a son dossier `src/connecteurs/<service>/`. Quand il nous écrit, sa porte est sous `src/app/api/` (`/api/paiement/stripe`, `/api/whatsapp`). On peut ainsi en ajouter un sans toucher au reste.

| Intégration | Comment | État |
|---|---|---|
| WhatsApp (assistant du vigneron, alertes E4.4) | API WhatsApp Cloud de Meta, en direct (sans intermédiaire payant) ; conversations facturées par Meta | WhatsApp de la cave relié : codé, dormant jusqu'à l'application Meta de Sam (D-113). Alertes E4.4 : pas codées |
| Gmail et Outlook (lecture des demandes) | D'abord un transfert vers une adresse EnCave (D-178) ; API Gmail et Microsoft Graph plus tard | Pas codé (E6.1) ; en attendant, la cave colle le message reçu |
| Module pour WordPress, Wix, HTML | Script de quelques Ko, sans dépendance, qui ouvre la page hébergée (`public/module.js`) | En ligne (E5) |
| Portails (valais.ch, offices du tourisme, Caves ouvertes) | Flux iCal et fiche prête à envoyer, connexion directe là où elle existe | Rang 2 |
| GetYourGuide, Winalist | API partenaires, conditions à vérifier | Rang 2 |
| Shopify, WooCommerce, Wix Stores | API publiques et webhooks de commandes | Rang 4 |

Pour l'alerte à la cave (E4.4), l'e-mail est en ligne ; WhatsApp s'ajoute dès que le compte Meta d'EnCave est validé : l'alerte part du numéro d'EnCave vers le WhatsApp habituel de la cave, qui n'ouvre aucun compte professionnel pour ça (D-065). Le WhatsApp professionnel de la cave ne sert qu'à E6, si elle veut que l'assistant reçoive ses demandes de visiteurs.

## Données et nLPD

| Donnée | Où elle vit |
|---|---|
| Base (caves, offres, réservations, visiteurs, comptes) | Neon, Francfort (UE) |
| Photos des offres | Vercel Blob, Francfort |
| Calcul (application) | Vercel, Francfort |
| E-mails envoyés | Brevo, UE |
| Textes envoyés à l'IA en L1 | OpenRouter, adresse européenne (traitement dans l'UE, l'EEE, au Royaume-Uni ou en Suisse, D-129), sans conservation, aucune donnée de visiteur |
| Messages de visiteurs lus par l'IA (L3) | OpenRouter, adresse européenne (D-129), sans conservation |
| Rapports d'erreur, sans nom ni contact (D-209, éteint avant l'ouverture du compte) | Sentry, Francfort ; compte et réglages aux États-Unis |

Vercel, Neon, OpenRouter et Sentry sont des sociétés américaines : les données sont stockées dans l'UE, et leurs contrats de sous-traitance (clauses types, cadre Suisse–États-Unis) couvrent le reste. Un hébergement 100 % suisse (Infomaniak, Exoscale) reste possible plus tard si une cave l'exige : Postgres et Next.js se déplacent sans réécriture.

**Sauvegardes.** Neon garde un historique de restauration (durée non vérifiée). `.github/workflows/sauvegarde.yml` fait en plus chaque nuit une copie chiffrée de la base, la restaure à l'essai et la garde 30 jours en artefact GitHub ([[sauvegarde]]). Ses deux secrets sont posés depuis le 25.12.2026 et la première copie, lancée à la main ce jour-là, a été restaurée à l'essai ; premier passage de nuit complet le 26.12.2026, base neuve de production copiée depuis le 27.12.2026 (D-167). Écart avec le projet initial : l'artefact n'est pas un stockage à Francfort (chiffré avant envoi ; à revoir si une cave exige un hébergement UE). Les photos (Vercel Blob) ne sont pas copiées.

## Organisation du code

```
src/
  app/                 écrans (Next.js)
    (vitrine)/         la vitrine et la démo filmée
    cave/[slug]/       l'application de la cave, téléphone et ordinateur
    r/[slug]/          page de réservation publique
    v/[slug]/[jeton]/  lien personnel du visiteur
    flux/              agenda de la cave au format iCal
    connexion/, inscription/, premiers-pas/
    api/               tâche du soir, Stripe, WhatsApp, demandes reçues
  domaine/             règles métier pures, testées sans base
                       (places, créneaux, statuts, annulations)
  db/                  tables Drizzle, migrations, cloisonnement
  connecteurs/         un dossier par service externe
  composants/, lib/, styles/
public/module.js       le module à coller sur le site d'une cave
tests/e2e/             parcours Playwright ; les tests Vitest sont à côté du code
```

L’interface utilise Tailwind CSS v4 et les icônes de lucide-react. Zod valide les saisies et ical.js lit les fichiers d’agenda.

## Tests et qualité

- **Vitest** pour les règles métier et l'accès à la base (sur un vrai Postgres), **Playwright** pour les parcours à 390 px de large.
- Tests écrits avant le code (méthode de la référence, section 12), dont, dès E1 : le cloisonnement entre caves et l'absence de double réservation sous accès simultanés.
- **CI GitHub Actions** sur chaque PR : vérification des types, lint, tests, parcours Playwright ; allégée pour une PR de doc seule et pour un merge sur `main` (D-206). Elle ne consomme aucun déploiement Vercel.
- **Déploiements Vercel (D-044)** : au merge sur `main` (dev) et sur `production` (encave.ch, toujours construit) ; sur `main`, pas quand le merge ne touche que `docs/`, `caves/`, `.claude/`, `.github/`, `factory/` ou des fichiers `.md` (commande `ignoreCommand` de `vercel.json`, élargie par D-045). Les déploiements de branches sont coupés (`git.deploymentEnabled`). Un aperçu se lance à la demande, par le connecteur Vercel, quand Sam veut voir un écran. Limite du plan gratuit : 100 déploiements par jour (https://vercel.com/docs/limits).
- Commandes : `pnpm test` (Vitest), `pnpm test:e2e` (Playwright à 390 px), `pnpm lint`, `pnpm typecheck`. CI : `.github/workflows/ci.yml`. Socle posé le 2.12.2026 (D-045).

## Ce qui attend Sam

1. **Vercel Pro, 20 $ par mois : accepté par Sam le 2.12.2026 (D-041).** On passe en Pro le jour où la cave pilote prend ses réservations ; rien à payer avant.
2. **Comptes :** Neon, Brevo, OpenRouter et Stripe (test) sont ouverts. Reste l'application Meta d'EnCave pour WhatsApp (D-113). Le détail est dans [[infrastructure]].

## Sources

- Vercel, plan Hobby non commercial : https://vercel.com/docs/plans/hobby ; plan Pro : https://vercel.com/docs/plans/pro-plan
- Vercel Blob par région, prix à Francfort : https://vercel.com/changelog/vercel-blob-now-available-in-all-vercel-regions , https://vercel.com/docs/pricing/regional-pricing/fra1
- Neon, plan gratuit et Launch : https://neon.com/docs/introduction/plans , https://neon.com/pricing
- Brevo, 300 e-mails par jour gratuits : https://www.brevo.com/features/email-api/
- Resend, régions et données de compte : https://resend.com/docs/dashboard/domains/regions
- Stripe, TWINT avec Connect : https://docs.stripe.com/payments/twint ; prix en Suisse : https://stripe.com/ch/pricing
- Claude sur Bedrock depuis Zurich, inférence dans l'UE : https://aws.amazon.com/blogs/alps/unlocking-ai-flexibility-in-switzerland-a-guide-to-cross-region-inference-for-eu-data-processing-and-model-access
- Prix des modèles sur OpenRouter, relevés le 3.12.2026 (`https://openrouter.ai/api/v1/models`) : Claude Haiku 5.5, 0,10 $ par million de tokens lus et 0,50 $ écrits (https://openrouter.ai/anthropic/claude-haiku-5.5) ; Voxtral Mini Transcribe 3, environ 0,0035 $ la minute (https://openrouter.ai/mistralai/voxtral-mini-transcribe-3-0).
- Relevé le 25.12.2026 sur `https://eu.openrouter.ai/api/v1/models` : Mistral 5 Flash, 0,1155 $ par million de tokens lus et 0,33 $ écrits, servi par Mistral en Europe (`mistral/eu`), prix **remisé de moitié** au lancement (`discount: 0.5` dans l'API ; sans remise, environ 0,23 $ et 0,66 $, plus cher que Haiku à l'écriture), raisonnement obligatoire et « high » par défaut, réglé sur « low » dans `client.ts` ; Claude Haiku 5.5, 0,11 $ et 0,55 $, servi en Europe par Google Vertex et Amazon Bedrock ; Voxtral Mini Transcribe 3.1 servi par Mistral en Europe.
- OpenRouter, routage UE (plans Business et Enterprise) : https://openrouter.ai/docs/guides/features/in-region-routing ; aucune conservation des données : https://openrouter.ai/docs/guides/privacy/logging

**À vérifier** (connus de l'agent, non revérifiés le 2.12.2026) : Supabase gratuit en pause après 7 jours d'inactivité et Pro à 25 $ par mois (https://supabase.com/pricing) ; Cloudflare Workers gratuit en usage commercial (https://developers.cloudflare.com/workers/platform/pricing/) ; prix des SMS Brevo vers la Suisse : inconnu ; prix du plan Pro de Resend : environ 20 $ par mois d'après des guides tiers.
