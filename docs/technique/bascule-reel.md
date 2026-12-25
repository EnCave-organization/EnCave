---
type: infrastructure
maj: 2026-12-25
---

# Passer EnCave en réel pour la cave pilote

> Liste préparée le 18.12.2026, **rien n'est basculé**. Chaque étape « Sam » est une action en ton nom ou une dépense : elle attend ton feu vert (D-012).
> Ordre conseillé : de haut en bas. Les étapes « Agent » se font dans un thread, après ton « go ».
> Détail de ce qui tourne aujourd'hui : [[infrastructure]].

## Avant même la cave pilote (cette semaine)

**Domaines du registre (D-125)** — Avant chaque import et une fois par mois, lancer `pnpm registre:domaines --reseau`. Vérifier les domaines signalés par RDAP et les réponses incertaines, puis mettre à jour les exceptions avant l’import. Sans `--reseau`, la commande classe les fiches localement. Avec le réseau, elle attend au moins une seconde entre deux requêtes, respecte les délais de reprise et conserve les résultats concluants 24 h dans `encave-rdap-v1.json` dans le dossier temporaire du système. Relance la commande pour reprendre les domaines non vérifiés.

**Suspension (D-125)** — Pour retirer une cave publiée à tort, lance `pnpm cave:valider <slug> --suspendre`. Le bouton peut persister cinq minutes. Vérifie que la page de réservation et le texte des assistants sont inaccessibles, que le lien visiteur indique une indisponibilité et que la cave apparaît dans `pnpm cave:attente`. Si l’inscription est frauduleuse, lance ensuite `pnpm cave:valider <slug> --refuser`. Pour la republier après vérification, lance `pnpm cave:valider <slug>`.

**Inscriptions (D-125)** — Configurer `ENCAVE_EMAIL_ALERTES` dans Vercel avec la boîte interne d’EnCave. Sous 24 h, consulter `pnpm cave:attente`, vérifier l’identité auprès de la cave, puis publier avec `pnpm cave:valider <slug>` ou libérer la fiche avec `pnpm cave:valider <slug> --refuser`. Les inscriptions dont l’adresse confirmée correspond au domaine du site du registre sont publiées automatiquement, si le nom correspond à la fiche, que le code a été envoyé en mode réel et que le domaine est propre à cette fiche, hors messageries, sites tiers et exceptions de D-125. Les confirmations, rappels et remerciements des visites déjà commencées sont clos à la validation. Vérifier aussi la reprise des messages par la tâche du soir.

| # | Qui | Quoi | Pourquoi |
|---|---|---|---|
| 1 | Sam | Ajouter `CRON_SECRET` et `ENCAVE_EMAIL_ALERTES` dans Vercel (étapes ci-dessous) | Le secret autorise la tâche du soir. L’adresse reçoit le bilan en cas d’incident |
| 2 | Sam | Rappel (D-127) : pilote gratuit trois mois au moins, puis moitié prix à vie si la cave continue | À dire tel quel à l'entretien et dans l'accord |

Les places d’un paiement abandonné cessent de compter après 15 minutes, même si la tâche ne tourne pas. Le soir, EnCave marque les réservations impayées comme annulées une fois le délai de la page de paiement écoulé.

**Configurer la tâche du soir**
1. Ouvre https://vercel.com, projet `encave`, puis **Settings**, puis **Environment Variables**.
2. **Key** : `CRON_SECRET`. **Value** : une longue suite de lettres et de chiffres (par exemple, tape au hasard 40 caractères). Coche **Production**. Laisse « Sensitive » coché.
3. **Save**. Ajoute aussi `ENCAVE_EMAIL_ALERTES` avec l’adresse où EnCave doit recevoir les alertes, en production. Puis **Deployments**, les trois points du dernier déploiement, **Redeploy**.
4. Écris « CRON_SECRET posé » dans le fil : je vérifie le soir même dans les journaux de Vercel que la tâche a tourné.
5. Si Vercel refuse la valeur : enlève les espaces et les caractères spéciaux.

## Préalable : la copie de la base (avant toute vraie cave)

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| S1 | Sam | Poser `SAUVEGARDE_DATABASE_URL` et `SAUVEGARDE_PHRASE` dans GitHub ([[sauvegarde]]) | **Fait le 25.12.2026** : exécution 51776303571 lancée à la main, verte |
| S2 | Agent | Faire une restauration d'essai ([[sauvegarde]], « Restauration d'essai ») | Caves, réservations, rôle et politiques de cloisonnement retrouvés |

**Aucune vraie cave tant que S2 n'est pas fait** (S1 est fait).

## Quand la cave pilote a dit oui

En mode test, le code de connexion d’une adresse absente de la liste arrive à la première adresse de test. En mode essai, aucun e-mail ne part.

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| 3 | Sam, puis agent | Mettre le domaine `encave.ch` sur Vercel (étapes dans [[progression]]), puis régler `ENCAVE_ADRESSE` | Le lien et le code QR de la cave portent `encave.ch` **avant** d'être imprimés ou collés sur son site |
| 4 | Sam | Passer Vercel en Pro (20 $ par mois, accepté le 2.12.2026, D-041) et Neon en payant (base qui ne s'endort plus) | Plus de seconde d'attente au premier affichage. Le contrat de Vercel sur les données ne couvre que les formules payantes : à faire **avant** les données d'une vraie cave, puis citer Vercel avec Neon dans `/confidentialite` (D-159) |
| 5 | Fait | Textes `/conditions` et `/confidentialite` définitifs, avec l'identité de l'éditeur (D-159, 25.12.2026) | Sam confirme la localité et l'IDE ; un juriste relit avant la première signature. Toute cave ouverte avant sous le texte provisoire accepte par e-mail |
| 6 | Sam | Contrôler dans Brevo que `encave.ch` est « authentifié » (l'enregistrement DKIM est dans le DNS, vu le 25.12.2026) | Les e-mails n'arrivent plus en indésirables |
| 7 | Sam | **Dire « on passe les e-mails en réel »** | L'agent ou toi mettez `EMAILS_MODE=reel` dans Vercel (production) et **retirez `EMAILS_ADRESSES_TEST`** : les messages de la cave fictive sont alors simulés. Si tu la gardes, ils arrivent chez toi, et n'importe quel visiteur de la démo peut remplir ta boîte et user les 300 e-mails par jour de Brevo, communs aux vraies caves. Premier test : une réservation à ton nom, l'e-mail arrive chez toi en direct |
| 8 | Cave, Sam à côté | S'inscrire sur `/inscription` et publier sa première offre (D-147). **Après** les étapes au-dessus, et la liste d'avant la première cave de [[pilote]] | Le code arrive dans la boîte de la cave. Si elle reste en attente, l'agent vérifie l'identité avec Sam puis lance `pnpm cave:valider <slug>`. Le mode automatique de l'assistant reste coupé pendant le pilote |
| 8 bis | Cave | Dans Réglages, Paiement : remplir **Mentions légales et conditions** (nom légal, forme juridique, adresse complète) | La carte dit « Tout ce que TWINT demande est sur ta page » |
| 9 | Sam | **Dire « on retire la démo »** | Retirer `ENCAVE_DEMO` de Vercel (production). On ne peut plus recréer la démo ni ouvrir une cave d'essai. La cave fictive reste en ligne et son code reste affiché ; elle n'écrit à personne |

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
- GitHub : protéger `main` avec la CI obligatoire (étapes dans [[infrastructure]]).
