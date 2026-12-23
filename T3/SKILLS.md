# Skills de la factory EnCave

> Qui lit quel skill, quand, et sur quel fournisseur (D-120). Le chef de cave choisit les skills d'une mission dans cette page et les transmet aux agents ; chaque agent lit sa ligne. On ne charge jamais les 24 skills d'un coup.

## Le principe

- **Un skill est un fichier du dépôt** : `.claude/skills/<nom>/SKILL.md`. Tout agent qui sait lire un fichier peut l'appliquer.
- **Seul Claude Code les charge de lui-même.** Codex et Antigravity ne les voient pas : la consigne doit leur donner le chemin. Vérifié le 23.12.2026 (voir « Preuves »).
- **Toujours le chemin, jamais le nom seul.** Codex a son propre catalogue, avec des homonymes (`impeccable`, `apple-design`) qui ne sont pas les versions du dépôt.
- **Un skill ne donne aucun droit.** Les permissions du rôle, les garde-fous et D-012 restent au-dessus : pas d'installation, de connexion, d'achat ni d'appel payant parce qu'un skill le propose.

## Comment le chef de cave transmet

1. Il lit la ligne du rôle ci-dessous : les **obligatoires** partent toujours, l'agent les lit sans qu'on le lui dise.
2. Il ajoute les **conditionnels** dont la condition est remplie par la mission, dans le champ `skills` du lancement :
   `t3 workflow start encave --key … --input '{"mode":"plan","sujet":"…","skills":["gsap-core","gsap-react"]}'`
3. Le workflow écrit la consigne dans le brief de chaque agent, et refuse un rapport sans section « Skills ».
4. Hors workflow (agent de `.claude/agents/`, délégation directe), le chef de cave écrit lui-même les chemins dans la consigne.

## Ce que chaque rapport doit dire

Une section « Skills » en quatre lignes :

- **Demandés** : les obligatoires du rôle et ceux de la mission.
- **Lus et appliqués** : lus en entier, et appliqués ou seulement lus.
- **Contribution au résultat** : ce que le skill a changé dans le rapport ou le code.
- **Indisponibles** : fichier absent ou illisible.

Un skill obligatoire ou demandé indisponible se signale en tête de rapport et bloque l'étape. Un rapport sans cette section est rendu bloqué par le workflow.

## Matrice par rôle

| Rôle (workflow) | Fournisseur | Obligatoires | Conditionnels et leur condition | Incompatibles |
|---|---|---|---|---|
| Chef de cave (conversation, `pilote`) | Claude | aucun | `decision` : un choix structurant est pris · `fin-de-session` : clôture · `fiche-cave` : Sam demande une fiche · `grilling` : Sam demande à être passé au crible · skills réseaux sociaux : Sam le demande (voir plus bas) | aucun |
| Planificateur (`plan`, `developpement`) | Claude | aucun | `gsap-core` et le skill GSAP du sujet : l'étape touche une animation · `animation-performance` : une animation doit tenir le budget · `humanizer` : l'étape écrit un texte que lit un visiteur ou une cave | `grilling` (il interroge l'utilisateur, D-012) · skills de design |
| Contradicteur (`plan`, `developpement`) | Codex | aucun | comme le planificateur | comme le planificateur |
| Codeur (`developpement`) | Codex | aucun | `gsap-core` + `gsap-react` : il écrit une animation GSAP dans l'application · `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils` : seulement celui dont il se sert · `gsap-performance`, `animation-performance` : animation au téléphone · `humanizer` : texte visible (offres, messages, interface) | `high-end-visual-design`, `impeccable`, `apple-design` : il suit la maquette validée, il ne redessine pas · `gsap-frameworks` (Vue, Svelte : pas notre pile) · `grilling` |
| Vérificateur (`developpement`, `relecture`) | Claude | aucun | `gsap-performance`, `animation-performance` : le diff contient une animation · `humanizer` : le diff contient un texte visible | skills de design (il vérifie les règles du dépôt, pas le goût) · `grilling` |
| Spécialiste UX/UI (`ux`, revue UX) | Antigravity | `high-end-visual-design` (D-085) | `humanizer` : il propose un texte visible | `impeccable`, `apple-design`, `animation-performance`, `gsap-*` (D-085, choix de Sam) · `grilling` |
| Secrétaire de cave | Claude | `humanizer` (relecture du rapport, fiche du rôle) | aucun | skills de design et d'animation · `grilling` |
| Vigneron novice | Claude | `humanizer` (relecture du rapport, fiche du rôle) | aucun | skills de design et d'animation · `grilling` |
| Responsable technique (`tech-lead`) | Claude | aucun | `humanizer` : il rend un document que lit Sam | `grilling` · skills de design |
| Spécialiste Treg | Claude | aucun | aucun dans le workflow (aucun appel payant) | skills réseaux sociaux tant que Sam ne les a pas relancés |
| Voix de la revue collective (`revue`) | Claude, Codex, Antigravity | aucun | le ou les skills du sujet examiné, les mêmes pour les trois voix · `humanizer` : le rapport va à Sam | `grilling` · un skill donné à une seule voix (la revue ne serait plus comparable) |

« Skills de design » : `high-end-visual-design`, `impeccable`, `apple-design`.

## Inventaire des 24 skills

| Skill | Sert à | Dépendances | Fournisseurs | Contraintes |
|---|---|---|---|---|
| `decision` | Enregistrer une décision au registre | aucune | les trois, en lisant le fichier ; `/decision` chez Claude seulement | registre en ajout seulement |
| `fin-de-session` | Clore une session, mettre à jour la mémoire | `gh`, Linear facultatif | les trois ; `/fin-de-session` chez Claude seulement | commit, push et PR reviennent au chef de cave |
| `fiche-cave` | Fiche d'une cave par recherche web | recherche web ; Treg en option | Claude (recherche web native) ; les autres selon leurs outils | sources obligatoires ; Treg plafonné à 10 $ |
| `grilling` | Passer un plan au crible par questions | un humain qui répond ; prévoit un sous-agent | les trois | seulement si Sam le demande (D-012) ; jamais dans un workflow |
| `humanizer` | Enlever les tics d'écriture IA | aucune | les trois | 504 lignes : à lire quand un texte sort vraiment |
| `high-end-visual-design` | Style visuel de l'agent UX | aucune | les trois, en lisant le fichier | `disable-model-invocation` : ne se lance jamais seul ; seul skill de design de l'UX (D-085) ; règles du dépôt au-dessus |
| `impeccable` | Direction design (critique, audit, finition) | 50 fichiers `reference/` ; son lanceur n'est pas installé | les trois, fichier par fichier | ne jamais lancer `npx impeccable` (D-035) ; interdit à l'agent UX (D-085) |
| `apple-design` | Interfaces fluides, mouvement physique | aucune | les trois | interdit à l'agent UX (D-085) |
| `animation-performance` | Animations dans le budget d'images | aucune | les trois | interdit à l'agent UX (D-085) |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`, `gsap-react`, `gsap-frameworks` | Animations GSAP | bibliothèque `gsap` du projet | les trois | un seul skill à la fois, selon le besoin ; `gsap-frameworks` hors de notre pile |
| `social` | Posts, carrousels, calendrier | 11 fichiers `references/` | les trois | Sam publie lui-même (D-098) ; réseaux en pause (D-105) |
| `video` | Vidéos rendues en code | HyperFrames (`npx hyperframes`), ffmpeg | les trois pour la méthode | une commande `npx` télécharge du code : accord de Sam |
| `studio-script` | Scripts de vidéos courtes | Treg, `yt-dlp` | Claude d'abord (voir plus bas) | appels Treg payants |
| `broll` | Trier photos et vidéos de Sam | ffmpeg, ffprobe | les trois pour la méthode | fichiers personnels de Sam |
| `publish` | Publier une vidéo | Treg, comptes reliés, ffmpeg | Claude d'abord | publication = action au nom de Sam |
| `insta-audit` | Audit d'un compte Instagram | Treg, compte relié | Claude d'abord | appels Treg |
| `outliers` | Vidéos qui percent, à refaire | Treg | Claude d'abord | appels Treg payants |

Les sept skills réseaux sociaux (`social`, `video`, `studio-script`, `broll`, `publish`, `insta-audit`, `outliers`) restent chez le chef de cave, sur demande de Sam, jamais dans le workflow `encave`.

Sources, commits et licences : `docs/skills-tiers/README.md`.

## Ce qui ne passe pas d'un fournisseur à l'autre

| Mécanisme de Claude Code | Chez Codex et Antigravity | Ce qu'on fait |
|---|---|---|
| Liste des skills chargée à l'ouverture, déclenchement par la description | absent | le chef de cave nomme les skills, le brief donne le chemin |
| Commande `/nom-du-skill` et outil `Skill` | absents | lire le fichier |
| `disable-model-invocation`, `user-invocable` | ignorés : le fichier se lit comme un autre | la règle est écrite dans la matrice |
| `allowed-tools` (commandes pré-autorisées du skill) | ignoré | le mode `auto` et les permissions du rôle décident |
| Outils nommés à la façon de Claude (`mcp__Treg__…`, `WebSearch`, `Agent`) | autres noms, ou absents | ces skills restent chez Claude |
| Plugin `ponytail` (D-107) : des hooks de session | non chargé | la règle « le plus simple qui fonctionne » est dans `CLAUDE.md`, que tous lisent |
| Fiches `.claude/agents/*.md` (champs `tools`, `model`) | du texte : les champs ne s'appliquent pas | le workflow fixe le modèle ; la fiche donne le rôle |
| `.claude/settings.json` (interdits sur `.env` et `secrets/`) | non appliqué | consigne dans le brief ; bac à sable de Codex |
| Plugins personnels du poste de Sam (Vercel, design, small-business…) | invisibles, et hors du dépôt | ne pas compter dessus dans la factory |

## Ajouter un skill

1. Accord de Sam avant tout téléchargement. Relire le code source ; texte seulement, pas de script (D-031).
2. Copier le dossier dans `.claude/skills/<nom>/`, avec un encadré EnCave en tête si le skill contredit une règle du dépôt.
3. Noter source, commit et licence dans `docs/skills-tiers/README.md`.
4. Ajouter **une ligne** à l'inventaire, et le nom dans la colonne voulue de la matrice (obligatoire, conditionnel avec sa condition, ou incompatible).
5. Rien à changer dans le workflow : les agents lisent cette page.

## Preuves du 23.12.2026

Même consigne aux trois fournisseurs, en mode `auto` : lire `grilling` et `high-end-visual-design`, tenter un skill absent, appliquer `grilling`.

| Contrôle | Claude Sonnet 5.6 | GPT-6.3 Astra | Gemini 4 Carbon |
|---|---|---|---|
| Skills du projet visibles sans lire de fichier | oui (5 cités) ; pas `high-end-visual-design` | non ; son propre catalogue, avec homonymes | non ; ses skills intégrés seulement |
| Outil natif pour invoquer un skill | oui (`Skill`) | non | non |
| `grilling` : 30 lignes, dernière ligne exacte | juste | juste | juste |
| `high-end-visual-design` : 101 lignes, section 8, en-tête | juste | juste | juste |
| Skill absent | signalé | signalé | signalé |
| `grilling` appliqué (question avec réponse recommandée) | oui | oui | oui |
| Section « Skills » rendue | oui | oui | oui |

## Compétences qui manquent

Aucune n'est installée ni téléchargée : la liste sert à décider.

| Domaine | Manque | Pourquoi maintenant |
|---|---|---|
| Développement SaaS | Next.js 16 et React (seul `AGENTS.md` renvoie à la doc embarquée) ; migrations Postgres et cloisonnement par cave ; webhooks et idempotence (Stripe, WhatsApp) | le codeur est sur Codex : il n'a aucun des skills Vercel du poste de Sam |
| Architecture | revue de sécurité et modèle de menaces ; exploitation (journaux, alertes, retour arrière) | première vraie cave : données de visiteurs, e-mails réels |
| Tests | dates et données de test déterministes ; stratégie Playwright ; mesure de performance pas à pas | les deux échecs du 23.12.2026 viennent de dates de test |
| UX | accessibilité (WCAG) ; microcopie français et allemand ; synthèse d'entretiens | entretiens avec les caves de Chamoson |
| Business | prix, entretien de découverte, lancement, e-mails | sept skills retirés en D-038, récupérables dans l'historique Git sans téléchargement |
| Qualité logicielle | relecture de code et de sécurité portable (celles de Claude Code sont propriétaires) ; audit des dépendances ; liste de mise en production | la relecture repose sur un seul fournisseur |
