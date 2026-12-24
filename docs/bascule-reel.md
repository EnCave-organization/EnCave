---
type: infrastructure
maj: 2026-12-18
---

# Passer EnCave en réel pour la cave pilote

> Liste préparée le 18.12.2026, **rien n'est basculé**. Chaque étape « Sam » est une action en ton nom ou une dépense : elle attend ton feu vert (D-012).
> Ordre conseillé : de haut en bas. Les étapes « Agent » se font dans un thread, après ton « go ».
> Détail de ce qui tourne aujourd'hui : [[infrastructure]].

## Avant même la cave pilote (cette semaine)

**Inscriptions (D-125)** — Configurer `ENCAVE_EMAIL_ALERTES` dans Vercel avec la boîte interne d’EnCave. Sous 24 h, consulter `pnpm cave:attente`, vérifier l’identité auprès de la cave, puis publier avec `pnpm cave:valider <slug>` ou libérer la fiche avec `pnpm cave:valider <slug> --refuser`. Les inscriptions dont l’adresse confirmée correspond au domaine du site du registre sont publiées automatiquement, hors messageries grand public. Vérifier aussi la reprise des messages par la tâche du soir.

| # | Qui | Quoi | Pourquoi |
|---|---|---|---|
| 1 | Sam | Ajouter `CRON_SECRET` dans Vercel (étapes ci-dessous) | Sans lui, la tâche du soir ne tourne pas : pas de rappel la veille, pas de résumé du soir, places des paiements abandonnés jamais rendues |
| 2 | Sam | Confirmer que le pilote est gratuit pour la cave (D-093) | La landing et l'entretien le disent |

**Ajouter `CRON_SECRET` (5 minutes, sur ordinateur de préférence) :**
1. Ouvre https://vercel.com, projet `encave`, puis **Settings**, puis **Environment Variables**.
2. **Key** : `CRON_SECRET`. **Value** : une longue suite de lettres et de chiffres (par exemple, tape au hasard 40 caractères). Coche **Production**. Laisse « Sensitive » coché.
3. **Save**. Puis **Deployments**, les trois points du dernier déploiement, **Redeploy**.
4. Écris « CRON_SECRET posé » dans le fil : je vérifie le soir même dans les journaux de Vercel que la tâche a tourné.
5. Si Vercel refuse la valeur : enlève les espaces et les caractères spéciaux.

## Quand la cave pilote a dit oui

| # | Qui | Quoi | Vérification |
|---|---|---|---|
| 3 | Agent | Ouvrir la cave (`pnpm cave:creer`), ses offres en trois langues, ses horaires, son équipe | La cave se connecte avec son propre e-mail |
| 4 | Cave | Dans Réglages, Paiement : remplir **Mentions légales et conditions** (nom légal, forme juridique, adresse complète) | La carte dit « Tout ce que TWINT demande est sur ta page » |
| 5 | Sam | Passer Vercel en Pro (20 $ par mois, accepté le 2.12.2026, D-041) et Neon en payant (base qui ne s'endort plus) | Plus de seconde d'attente au premier affichage |
| 6 | Sam | Remplacer les pages provisoires `/conditions` et `/confidentialite` d'EnCave (mentions légales d'EnCave, nLPD) | L'agent rédige les textes quand tu donnes : raison individuelle ou société, adresse à publier, e-mail, numéro IDE |
| 7 | Sam | Authentifier `encave.ch` chez Brevo (DKIM) si ce n'est pas fait | Les e-mails n'arrivent plus en indésirables |
| 8 | Sam | **Dire « on passe les e-mails en réel »** | L'agent ou toi mettez `EMAILS_MODE=reel` dans Vercel (production) et retirez `EMAILS_ADRESSES_TEST`. Premier test : une réservation à ton nom, l'e-mail arrive chez toi en direct |
| 9 | Sam | **Dire « on retire la démo »** | Retirer `ENCAVE_DEMO` de Vercel (production). La cave fictive n'affiche plus son code à l'écran et n'est plus recréée |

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
- Domaine `encave.ch` sur Vercel au lieu de `encave-ashen.vercel.app`.
- GitHub : protéger `main` avec la CI obligatoire (étapes dans [[infrastructure]]).
