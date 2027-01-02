---
type: infrastructure
maj: 2027-01-02
---

# Être prévenu quand un écran plante

> **Préparé, éteint.** Rien ne part tant que `NEXT_PUBLIC_SENTRY_DSN` n'est pas posée dans Vercel. Sam a accepté Sentry le 2.1.2027 (D-209). Il lui reste à ouvrir le compte.

## En bref

| Quoi | Réponse |
|---|---|
| Service | [Sentry](https://sentry.io/pricing/), formule gratuite : 5 000 erreurs par mois, un utilisateur, 30 jours d'historique (lu le 28.12.2026) |
| Ce qui est signalé | Une page, une action ou une route qui plante sur le serveur ; un écran qui plante dans le navigateur |
| Qui est prévenu | Sam, par e-mail, à chaque nouvelle erreur |
| Où | Francfort, à choisir à l'ouverture, **sans retour possible**. Le compte et ses réglages restent [aux États-Unis](https://docs.sentry.io/organization/data-storage-location/) |

## Ce qui part, et ce qui ne part pas
- **Part :** le type et le message de l'erreur, nettoyé ; les lignes de code traversées ; l'écran, sans identifiant ni jeton ; le code de la base ; « Safari, iPhone ou iPad » ; dev ou production ; la version.
- **Ne part pas :** noms, e-mails, téléphones, messages, formulaires, cookies, en-têtes, paramètres d'adresse, liens personnels, valeurs des requêtes, clics, enregistrement d'écran. EnCave demande aussi à Sentry de ne pas déduire l'adresse IP.
- **Limite :** le message est nettoyé par des règles (guillemets, e-mails, numéros, adresses). Un nom écrit sans guillemets dans le texte d'une erreur passerait : n'écris jamais une donnée de visiteur dans `new Error(…)`.
- **Laissé de côté :** réseau coupé, page quittée, extension du navigateur. Une session expirée aussi. Une même erreur part une fois par dix minutes et par écran, pour chaque serveur et chaque navigateur, donc le compteur de Sentry est un minimum.
- **Pas vu :** une erreur que le code rattrape lui-même (un e-mail refusé, un remboursement à refaire), ni un envoi resté sans réponse : si Vercel coupe la fonction, la cave lit « Un problème est survenu de notre côté » et Sentry n'en sait rien. La tâche du soir et la « Garde du soir » s'en chargent.

Le code : `src/lib/erreurs/`, `src/instrumentation.ts` (serveur), `src/instrumentation-client.ts` et les `error.tsx` (navigateur).

## À faire par Sam, une fois (environ 10 minutes)
Le service est en anglais, les boutons peuvent changer un peu.

1. Va sur [sentry.io/signup](https://sentry.io/signup/) et crée un compte avec l'adresse e-mail que tu lis sur ton téléphone. Aucune carte n'est nécessaire.
2. Nom de l'organisation : `encave`. À « Data Storage Location », choisis **European Union**. C'est le seul choix qu'on ne peut plus changer : si tu ne vois pas cette ligne, arrête-toi et envoie une capture.
3. Crée un projet : plateforme « Next.js », alerte « Alert me on every new issue », nom `encave`.
4. Sentry montre une adresse qui commence par `https://` et contient `.de.sentry.io` (le « DSN »). Colle-la dans le fil : elle n'est pas secrète. Ignore le reste des instructions d'installation, c'est déjà fait.
5. Dans les réglages, « Security & Privacy », active l'option qui empêche de garder les adresses IP. Puis, dans « Legal & Compliance » si tu vois cette page, accepte le contrat de traitement des données (« DPA », [texte](https://sentry.io/legal/dpa/)) : il couvre la Suisse. Si tu ne la trouves pas, dis-le dans le fil.
6. Dans les réglages de l'organisation, « Developer Settings », « Organization Tokens », crée un jeton nommé `vercel`. **Ne le colle pas dans le fil.** Dans Vercel, projet `encave`, « Settings », « Environment Variables », ajoute `SENTRY_AUTH_TOKEN` avec ce jeton, coché « Sensitive », pour Production et Preview.
7. Écris « Sentry est ouvert » dans le fil.

Si ça bloque, envoie une capture, sans le jeton.

## Ensuite, par le chef de cave
1. Poser `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ORG` et `SENTRY_PROJECT` dans Vercel (production et preview), puis redéployer : la première est lue au build.
2. Sur le dev, provoquer une erreur, vérifier qu'elle arrive avec la bonne ligne de code et sans donnée, et que Sam a reçu l'e-mail.
3. Encore jamais essayé : l'envoi des lignes de code avec un vrai jeton. S'il rate, le déploiement passe quand même.
