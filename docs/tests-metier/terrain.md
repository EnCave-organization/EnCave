---
type: guide
maj: 2026-12-26
---

# Terrain d'essai

> Consignes communes à `secretaire-cave` et `vigneron-novice` (D-135).

## Où tester
- **Par défaut, sur la machine :** lance `scripts/terrain-essai.sh` depuis la racine du dépôt (dépendances installées : `pnpm install --frozen-lockfile`). En moins d'une minute, l'application complète tourne sur `http://localhost:3100` avec la cave fictive « trois-murets », des données neuves et une base jetable. Le script teste le code de la branche ouverte et n'a aucune clé : aucun e-mail, aucun paiement réel. `scripts/terrain-essai.sh stop` arrête tout. Si le chef de cave dit qu'il tourne déjà, ne le relance pas : le script efface les données.
- **Dans une cave ordinaire, si le chef de cave te le demande :** `scripts/terrain-essai.sh ordinaire`, section suivante.
- **En ligne seulement si le chef de cave te le demande :** https://dev.encave.ch, même cave fictive. Il faut être connecté à Vercel : seul le chef de cave y lit les pages, par le connecteur. Les agents testeurs n'y entrent pas : ce que le terrain local ne sait pas faire reste « non testé » chez eux, et Sam l'essaie. Jamais sur encave.ch, qui est la production (D-167).
- **Ce que le terrain local ne sait pas faire :** l'IA (traduction, dictée, lecture des messages, assistant), la page Stripe, les photos. Note « non testé, à essayer sur le dev », jamais « marche » ni « écart ».

## Le terrain d'une cave ordinaire
La cave fictive est une démonstration : son code s'affiche à l'écran et ses messages sont simulés, même quand les e-mails sont en réel (sauf vers `EMAILS_ADRESSES_TEST`). Pour jouer la semaine d'une vraie cave (D-146), lance `scripts/terrain-essai.sh ordinaire`. Il n'y a alors aucune cave au départ : tu ouvres la tienne. L'application croit envoyer pour de vrai, mais chaque e-mail devient un fichier sur la machine.

- **Ta boîte de réception :** `/tmp/encave-terrain/courriels/`, un fichier par e-mail, rangé par date, avec le destinataire, le sujet et le texte. Les codes de connexion, les confirmations aux visiteurs et les alertes à la cave y arrivent. Dans une cave en attente, les messages aux visiteurs ne partent qu'après la validation.
- **Ouvrir une cave publiée tout de suite :** sur `/inscription`, entre une adresse en `@example.org`, lis le code dans le dossier, cherche « Cave des Essais » et choisis-la sans changer son nom. Le français et l'allemand y sont déjà cochés. Une seule cave peut la prendre.
- **Ouvrir une cave à vérifier :** même chemin avec une adresse en `@example.com` et « Ma cave n'est pas dans la liste ». Elle attend, comme une vraie. Pour la publier : `scripts/terrain-essai.sh valider <slug>` (le slug est dans l'adresse de ses pages, après `/cave/`).
- **Le soir :** `scripts/terrain-essai.sh soir` lance la tâche du soir. Le résumé part à la cave s'il est activé. Le rappel part seulement si la visite de demain a été réservée au moins 24 heures avant : choisis demain, à une heure plus tardive que maintenant.
- **Limites de codes :** 5 par heure pour une adresse, 20 par heure pour une adresse IP. Change d'adresse IP avec l'en-tête `x-forwarded-for`.
- **À ne pas faire :** relier un agenda. Cet appel-là n'est pas bloqué et sortirait de la machine.
- **Ce que ce terrain ne joue pas :** le merci du lendemain, car le temps ne s'avance pas, et l'IA. L'allemand des offres se tape à la main.

Relancer le script efface tout. `valider` et `soir` n'effacent rien.

## Se connecter
Sur le terrain par défaut, ouvre `/connexion` et entre `claire@trois-murets.example` (propriétaire), `pierre@trois-murets.example` (bureau) ou `lea@trois-murets.example` (accueil). Le code s'affiche à l'écran.

Écrans de la cave, sous `/cave/trois-murets/` : `aujourdhui`, `agenda`, `reservations`, `demandes`, `offres`, `visiteurs`, `paiements`, `assistant`, `plus`, et les réglages par le menu (par exemple `reglages/messages`). Page du visiteur : `/r/trois-murets`. Lien personnel d'un visiteur : `/v/…`. Inscription d'une cave : `/inscription`.

## Outil
Playwright, déjà installé (`require('playwright')`, `chromium.launch()` sans option). Tes scripts vont dans le dossier de travail temporaire, pas dans le dépôt. Regarde tes captures avant de conclure.

## Garde-fous
- **Adresses de test seulement :** e-mails en `@example.com` (ou en `@example.org` sur le terrain d'une cave ordinaire, en `.example` pour ouvrir une cave d'essai sur le terrain par défaut), téléphones fictifs (`+41 79 000 00 xx`). Jamais une vraie personne ni une vraie cave.
- Ne touche ni à Vercel, ni à la base, ni au code. Tu passes par l'interface, comme une cave.
- **En ligne, en plus :**
  - Crée d'abord une seule réservation de test et ouvre sa fiche : chaque message doit porter « Mode essai : rien n'est parti ». Si l'un est « envoyé » ou « en cours », arrête et signale-le. Exception : le chef de cave t'a confirmé le mode test, où tout part vers Sam (D-082).
  - Chaque visiteur ou offre créé commence par « TEST » et ton nom de rôle. À la fin, annule tes réservations (motif « Doublon ou erreur de saisie »), archive tes offres, ne laisse ni créneau bloqué ni fermeture. Ne touche pas aux modèles de messages de la cave.

## Trier ce que tu trouves
1. Un défaut de l'application, à corriger.
2. Un trou dans la référence : le métier demande quelque chose qu'elle ne dit pas.
3. Une question qui revient à Sam : vision, garde-fou, dépense, action externe.

Un manque annoncé comme reporté dans `docs/progression.md` n'est pas un écart : note-le à part.

Avant de rendre le rapport, relis-le avec `.claude/skills/humanizer/SKILL.md`.
