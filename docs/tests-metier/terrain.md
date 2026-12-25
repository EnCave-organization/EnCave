---
type: guide
maj: 2026-12-25
---

# Terrain d'essai

> Consignes communes à `secretaire-cave` et `vigneron-novice` (D-135).

## Où tester
- **Par défaut, sur la machine :** lance `scripts/terrain-essai.sh` depuis la racine du dépôt (dépendances installées : `pnpm install --frozen-lockfile`). En moins d'une minute, l'application complète tourne sur `http://localhost:3100` avec la cave fictive « trois-murets », des données neuves et une base jetable. Le script teste le code de la branche ouverte et n'a aucune clé : aucun e-mail, aucun paiement réel. `scripts/terrain-essai.sh stop` arrête tout. Si le chef de cave dit qu'il tourne déjà, ne le relance pas : le script efface les données.
- **En ligne seulement si le chef de cave te le demande :** https://encave-ashen.vercel.app, même cave fictive. Elle disparaîtra à l'arrivée de la première vraie cave.
- **Ce que le terrain local ne sait pas faire :** l'IA (traduction, dictée, lecture des messages, assistant), la page Stripe, les photos. Note « non testé, demande la version en ligne », jamais « marche » ni « écart ».

## Se connecter
Ouvre `/connexion` et entre `claire@trois-murets.example` (propriétaire), `pierre@trois-murets.example` (bureau) ou `lea@trois-murets.example` (accueil). Le code s'affiche à l'écran.

Écrans de la cave, sous `/cave/trois-murets/` : `aujourdhui`, `agenda`, `reservations`, `demandes`, `offres`, `visiteurs`, `paiements`, `assistant`, `plus`, et les réglages par le menu (par exemple `reglages/messages`). Page du visiteur : `/r/trois-murets`. Lien personnel d'un visiteur : `/v/…`. Inscription d'une cave : `/inscription`.

## Outil
Playwright, déjà installé (`require('playwright')`, `chromium.launch()` sans option). Tes scripts vont dans le dossier de travail temporaire, pas dans le dépôt. Regarde tes captures avant de conclure.

## Garde-fous
- **Adresses de test seulement :** e-mails en `@example.com` (ou en `.example` pour ouvrir une cave d'essai sur le terrain local), téléphones fictifs (`+41 79 000 00 xx`). Jamais une vraie personne ni une vraie cave.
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
