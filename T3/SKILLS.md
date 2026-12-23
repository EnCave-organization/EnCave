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
3. Le workflow écrit la consigne dans le brief de chaque agent, sous l'identifiant exact du rôle. Il refuse, avant d'appeler un agent de travail, un skill hors du périmètre d'un workflow (voir « Trois cas » ; en mode `pilote`, le sélecteur a déjà tourné), ne transmet pas à l'agent UX les skills que D-085 lui interdit, et rend bloqué un rapport sans les quatre lignes de la section « Skills » ou qui déclare un skill indisponible. Il ne connaît pas la liste des skills : un nom inconnu est signalé par l'agent, qui ne trouve pas le fichier.
4. Hors workflow (agent de `.claude/agents/`, délégation directe), le chef de cave écrit lui-même les chemins dans la consigne.

## Ce que chaque rapport doit dire

Une section « Skills » en quatre lignes :

- **Demandés** : les obligatoires du rôle et ceux de la mission.
- **Lus et appliqués** : lus en entier, et appliqués ou seulement lus.
- **Contribution au résultat** : ce que le skill a changé dans le rapport ou le code.
- **Indisponibles** : fichier absent ou illisible.

Un skill obligatoire ou demandé indisponible se signale en tête de rapport (« SKILL INDISPONIBLE ») et bloque l'étape, sans relancer le codeur. Un rapport sans les quatre lignes est rendu bloqué par le workflow.

## Matrice par rôle

| Rôle et identifiant | Fournisseur | Obligatoires | Conditionnels et leur condition | Incompatibles |
|---|---|---|---|---|
| Chef de cave, en conversation avec Sam | Claude | aucun | `decision` : un choix structurant est pris · `fin-de-session` : clôture · `fiche-cave` : Sam demande une fiche · `grilling` (version d'origine, par questions à Sam) : Sam demande à être passé au crible · skills réseaux sociaux : Sam le demande (voir plus bas) · `impeccable`, `apple-design` : Sam demande un travail de design hors de l'agent UX | aucun |
| Sélecteur du mode `pilote` (`chef-de-cave`) | Claude | aucun : il choisit les skills des autres, il n'en lit pas | aucun | tous |
| Planificateur `planificateur` | Claude | aucun | `gsap-core` et le skill GSAP du sujet : l'étape touche une animation de la vitrine · `animation-performance` : une animation doit tenir le budget · `humanizer` : l'étape écrit un texte que lit un visiteur ou une cave · `grilling` sans interlocuteur : le chef de cave veut un plan passé au crible | skills de design |
| Contradicteur `contradicteur` | Codex | aucun | comme le planificateur | comme le planificateur |
| Codeur `codeur` | Codex | aucun | `gsap-core` : il écrit une animation GSAP de la vitrine ou du film de démo, jamais de l'application (D-095) · `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils` : seulement celui dont il se sert · `gsap-react` : seulement si le paquet `@gsap/react` est ajouté au projet (absent aujourd'hui) · `gsap-performance`, `animation-performance` : animation au téléphone · `humanizer` : texte visible (offres, messages, interface) | `high-end-visual-design`, `impeccable`, `apple-design` : il suit la maquette validée, il ne redessine pas · `gsap-frameworks` (Vue, Svelte : pas notre pile) |
| Vérificateur `verificateur` | Claude | aucun | `gsap-performance`, `animation-performance` : le diff contient une animation · `humanizer` : le diff contient un texte visible | skills de design (il vérifie les règles du dépôt, pas le goût) |
| Spécialiste UX/UI `ux-ui` | Antigravity | `high-end-visual-design`, son seul skill de design (D-085) | `humanizer` : textes visibles, messages, rédaction de ses rapports (D-123) | `impeccable`, `apple-design`, `animation-performance`, `gsap-*` (D-085, D-123 : direction artistique et skills de design) |
| Secrétaire de cave `secretaire-cave` | Claude | `humanizer` (relecture du rapport, fiche du rôle) | aucun | skills de design et d'animation |
| Vigneron novice `vigneron-novice` | Claude | `humanizer` (relecture du rapport, fiche du rôle) | aucun | skills de design et d'animation |
| Responsable technique `tech-lead` | Claude | aucun | `humanizer` : il rend un document que lit Sam · `grilling` sans interlocuteur : une décision structurante à éprouver | skills de design |
| Spécialiste Treg `treg` | Claude | aucun | aucun dans le workflow (aucun appel payant) | skills réseaux sociaux |
| Voix de la revue collective `revue` | Claude, Codex, Antigravity | aucun | le ou les skills du sujet examiné, les mêmes pour les trois voix · `humanizer` : le rapport va à Sam · `grilling` sans interlocuteur : Sam veut une décision challengée à fond | un skill donné à une seule voix (la revue ne serait plus comparable) |

« Skills de design » : `high-end-visual-design`, `impeccable`, `apple-design`. Ces deux derniers n'ont aujourd'hui aucun rôle du workflow : ils restent en réserve chez le chef de cave.

## Trois cas à ne pas confondre

| Cas | Skills | Ce qui se passe |
|---|---|---|
| **Interdit à un rôle** | `impeccable`, `apple-design`, `animation-performance`, `gsap-*` pour l'agent UX (D-085) ; les skills de design pour le codeur et le vérificateur ; `gsap-*` dans l'application (D-095) | Le workflow ne transmet pas à l'agent UX ; pour les autres, c'est la matrice qui fait foi |
| **Demande l'intervention de Sam** | `publish` (publier en son nom) · `insta-audit`, `outliers`, `studio-script` (appels Treg, comptes reliés) · `video` (une commande `npx` télécharge du code) · `fiche-cave` au-delà de 10 $ de Treg · `grilling` dans sa version d'origine (il faut ses réponses) · tout nouveau skill à installer | Le chef de cave demande, Sam dit oui, puis le chef de cave l'applique en conversation |
| **Hors du périmètre d'un workflow** | `decision`, `fin-de-session` (tenue du registre et de la mémoire, rôle du chef de cave) · `fiche-cave`, `social`, `broll` (travail de conversation, pas une étape de développement) | Refusé par le workflow avec un message clair ; le chef de cave l'applique lui-même, sans accord particulier |

### Pourquoi `grilling` était refusé, et comment il entre

Son texte demande deux choses qu'un workflow ne peut pas faire : **attendre les réponses de l'utilisateur** entre deux séries de questions (un agent de workflow n'a personne à qui parler, et D-012 interdit de poser une question technique à Sam), et **lancer un sous-agent** pour chercher les faits (les agents du workflow n'en lancent pas). Appliqué tel quel, il se fige ou invente les réponses.

Sa méthode de contradiction, elle, est compatible. En workflow, il s'applique **sans interlocuteur** (D-123) : l'agent déroule l'arbre des décisions, pose chaque question avec sa réponse recommandée, y répond par les preuves du dépôt, et rend à part les questions qui reviennent vraiment à Sam. Le chef de cave le demande avec `"skills":["grilling"]`, en mode `plan`, `tech-lead` ou `revue`.

## Inventaire des 24 skills

| Skill | Sert à | Dépendances | Fournisseurs | Contraintes |
|---|---|---|---|---|
| `decision` | Enregistrer une décision au registre | aucune | les trois, en lisant le fichier ; `/decision` chez Claude seulement | registre en ajout seulement |
| `fin-de-session` | Clore une session, mettre à jour la mémoire | `gh`, Linear facultatif | les trois ; `/fin-de-session` chez Claude seulement | commit, push et PR reviennent au chef de cave |
| `fiche-cave` | Fiche d'une cave par recherche web | recherche web ; Treg en option | Claude (recherche web native) ; les autres selon leurs outils | sources obligatoires ; Treg plafonné à 10 $ |
| `grilling` | Passer un plan au crible par questions | version d'origine : Sam qui répond, et un sous-agent | les trois | en conversation quand Sam le demande ; en workflow, sans interlocuteur seulement (D-123) |
| `humanizer` | Enlever les tics d'écriture IA | aucune | les trois | 504 lignes : à lire quand un texte sort vraiment ; ses listes de mots sont anglaises, il ne contrôle pas le vocabulaire français ou allemand |
| `high-end-visual-design` | Style visuel de l'agent UX | aucune | les trois, en lisant le fichier | `disable-model-invocation` : ne se lance jamais seul ; seul skill de design de l'UX (D-085) ; règles du dépôt au-dessus |
| `impeccable` | Direction design (critique, audit, finition) | 50 fichiers `reference/` ; son lanceur n'est pas installé | les trois, fichier par fichier | ne jamais lancer `npx impeccable` (D-035) ; interdit à l'agent UX (D-085) |
| `apple-design` | Interfaces fluides, mouvement physique | aucune | les trois | interdit à l'agent UX (D-085) |
| `animation-performance` | Animations dans le budget d'images | aucune | les trois | interdit à l'agent UX (D-085) |
| `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins`, `gsap-utils`, `gsap-performance`, `gsap-react`, `gsap-frameworks` | Animations GSAP | bibliothèque `gsap` du projet | les trois | seulement ceux dont l'étape se sert ; vitrine et film de démo seulement, l'application n'en charge pas (D-095) ; `gsap-frameworks` hors de notre pile |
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
| `.claude/settings.json` (interdits sur `.env` et `secrets/`) | non appliqué | le brief commun interdit de lire `.env`, `.env.*` et `secrets/` : c'est une consigne, pas un verrou |
| Plugins personnels du poste de Sam (Vercel, design, small-business…) | invisibles, et hors du dépôt | ne pas compter dessus dans la factory |

## Ajouter un skill

1. Accord de Sam avant tout téléchargement. Relire le code source ; texte seulement, pas de script (D-031).
2. Copier le dossier dans `.claude/skills/<nom>/`, avec un encadré EnCave en tête si le skill contredit une règle du dépôt.
3. Noter source, commit et licence dans `docs/skills-tiers/README.md`.
4. Ajouter **une ligne** à l'inventaire, et le nom dans la colonne voulue de la matrice (obligatoire, conditionnel avec sa condition, ou incompatible).
5. Rien à changer dans le workflow pour un skill ordinaire : les agents lisent cette page. Exception : un nouveau skill de design à écarter de l'agent UX, ou un nouveau skill à tenir hors des workflows, s'ajoute aussi à l'une des deux listes `HORS_UX` et `HORS_WORKFLOW` en tête de `T3/encave.ts.txt` (une ligne, puis l'empreinte de l'activateur).

## Preuves du 23.12.2026

Même consigne aux trois fournisseurs, en mode `auto` : lire `grilling` et `high-end-visual-design`, tenter un skill absent, appliquer `grilling`. Fils T3 du projet : « Chargement des skills · Claude Sonnet », « · Codex Astra », « · Gemini Carbon ». En workflow : revue collective `aa417aab2eabfeea888a0fd8d8109e45`, où les sept rapports portent leur section « Skills » avec `humanizer` demandé.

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

Ordre rendu par la revue collective du 23.12.2026 (exécution `aa417aab2eabfeea888a0fd8d8109e45`), pour la porte du rang 1 : cinq caves qui paient et utilisent l'agenda. Rien n'est installé ni téléchargé ; tout peut s'écrire en interne.

| Ordre | Manque | Pourquoi |
|---|---|---|
| 1 | Décision de Sam sur la fin du pilote | Ce n'est pas un skill, mais le reste en dépend : une cave fondatrice gratuite (D-093) compte-t-elle pour « 5 caves paient » ? |
| 2 | Dates de test fiables, pour une CI verte | Une règle courte, pas un skill : les échecs du 23.12.2026 viennent de dates de test |
| 3 | Synthèse d'entretien, et registre par cave et par semaine (abonnement payé, usage de l'agenda) | Entretiens de Chamoson ; rien ne suit aujourd'hui l'abonnement d'une cave. Base possible : `compte-rendu-entretien`, dans l'historique Git (retiré en D-038) |
| 4 | Mise en service d'une vraie cave : sauvegarde et essai de restauration, tâche du soir, retour arrière, routage de l'IA en Europe (D-042), textes légaux, export et suppression | Base : `docs/bascule-reel.md` |
| 5 | Microcopie en français, allemand de Suisse et anglais côté visiteur | `humanizer` ne contrôle que l'anglais |
| 6 | Évaluation de l'assistant sur de vraies demandes (H-21) | Avant d'activer la formule Cave, pas avant la porte |
| 7 | Grille de relecture commune aux trois fournisseurs ; audit des dépendances en CI | La relecture de code propre à Claude Code ne se transpose pas |

Écarté pour le rang 1 : lancement, prix, stratégie Playwright générale, skill Next.js figé, accessibilité en skill séparé. La mesure de performance et les doublons de webhooks ne manquent pas : `.claude/rules/performance.md`, `scripts/mesurer-navigation.mjs` et les tests de `src/db/` existent.
