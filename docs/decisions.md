---
type: registre
maj: 2026-12-02
---

# Registre des décisions

> On n'efface jamais une décision. Si elle change, on en ajoute une nouvelle
> et on marque l'ancienne « Remplacée par D-xxx ».
> Format : ID · date · décision · pourquoi · statut.

## D-001 · 30.11.2026 · Repartir de zéro
**Décision :** concept, positionnement, prix et produit sont repris de zéro. Rien de l'ancien EnCave (prix Pro/Domaine, marketplace, channel manager) n'est un acquis.
**Pourquoi :** repenser le projet à partir des vrais besoins des caves.
**Statut :** active

## D-002 · 30.11.2026 · On garde la marque EnCave
**Décision :** EnCave reste le nom de l'entreprise et du produit (domaine encave.ch).
**Statut :** active

## D-003 · 30.11.2026 · Vision et promesse
**Décision :** « Permettre aux caves du Valais de vivre de leur vin en confiant leur bureau à des agents IA, et devenir la référence agentique du vin en Suisse romande. » Promesse : « Toi à la vigne, tes agents au bureau. »
**Pourquoi :** les vignerons, surtout dans les petites caves, veulent être à la vigne ; le marketing et l'administratif sont ce qu'ils veulent déléguer (retours terrain de Sam).
**Statut :** active

## D-004 · 30.11.2026 · Roadmap par niveaux, sans dates
**Décision :** pas de deadlines. La roadmap est une suite de niveaux d'objectifs, chacun = une compétence apprise + un résultat concret.
**Pourquoi :** garder la passion et apprendre en profondeur.
**Statut :** active ; les niveaux deviennent les rangs de la référence produit, avec leurs portes (D-036)

## D-005 · 30.11.2026 · Construire pour apprendre, sur de vrais cas
**Décision :** on peut construire avant d'avoir validé le marché, à condition que chaque chose construite serve à Sam ou à une vraie cave. Remplace l'idée « prouver avant de construire ».
**Pourquoi :** l'apprentissage de l'IA et des systèmes d'agents est un objectif en soi.
**Statut :** active

## D-006 · 30.11.2026 · Commencer par l'équipe d'agents de l'entreprise
**Décision :** on construit d'abord l'équipe d'agents d'EnCave. C'est elle qui créera le produit pour les caves et fera monter Sam en compétences.
**Statut :** réalisée (niveaux 1 à 3) ; dépassée par D-036 : on construit maintenant le produit

## D-007 · 30.11.2026 · Architecture : un orchestrateur, des skills
**Décision :** Sam = propriétaire ; Claude Code = chef de cave (orchestrateur). Par défaut, un seul agent avec des skills. Sous-agents seulement pour un contexte isolé. Découpage par contexte, pas par organigramme (pas d'« agent CEO / agent marketing »).
**Pourquoi :** recommandation Anthropic ; un système multi-agents coûte 3 à 15 fois plus de tokens et perd de l'information entre agents.
**Statut :** active

## D-008 · 30.11.2026 · Deux familles d'agents
**Décision :** A = les agents qui construisent EnCave (studio de dev, veille terroir, croissance, pilotage). B = les agents qui sont le produit (« bureau du vigneron »). On ne les mélange jamais.
**Statut :** active

## D-009 · 30.11.2026 · Cible prioritaire
**Décision :** d'abord les petites caves (vigneron seul), ensuite les caves moyennes diversifiées (œnotourisme, chambres d'hôtes, événements), puis les grandes structures et les organisateurs (projets sur mesure, ateliers). Le vigneron ne touche jamais un logiciel.
**Statut :** Remplacée par D-036 (la cible est toutes les caves du Valais)

## D-010 · 30.11.2026 · Outillage
**Décision :** Claude Code, Obsidian (le coffre = le repo), Linear (gratuit), GitHub (privé), Treg. Vercel et Supabase quand il y aura du code à mettre en ligne. On construit seulement ce qui est notre métier ou ce qu'on veut apprendre. CRM v0 = une note Obsidian par cave. Instagram : un agent rédige, publication via Meta Business Suite.
**Pourquoi :** un outil développé doit être entretenu ; le vrai CRM à construire est celui des caves pour leurs clients (produit), pas un outil interne.
**Statut :** active

## D-011 · 30.11.2026 · Objectif de revenu et double moteur
**Décision :** 10 à 20k CHF par mois, sans levée ni employés. Deux sources : le service aux caves, et la vente de la compétence de Sam (ateliers, projets d'agents).
**Pourquoi :** ne pas dépendre uniquement d'un secteur en crise ; la compétence se vend en Suisse romande (ateliers PME 800–2 900 CHF, agents sur mesure dès ~2 850 CHF — sources 2026).
**Statut :** active

## D-012 · 30.11.2026 · Les agents tranchent
**Décision :** les agents décident de tout (technique, architecture, code, organisation) sans poser de question à Sam, et notent chaque décision importante ici avec « Décidé par : agent ». Sam tranche seulement : la vision et les garde-fous, toute dépense de plus de 10 $ (par tâche cumulée ou abonnement récurrent), et toute action externe en son nom (message à une cave, publication, signature).
**Pourquoi :** Sam veut garder la vision et apprendre en relisant et en challengeant, pas être interrompu par des questions techniques. La règle des actions externes est ajoutée par prudence : elles engagent sa réputation et ne se rattrapent pas.
**Décidé par :** Sam
**Statut :** active

## D-013 · 30.11.2026 · Nouveau dossier encave-hq, la V3 archivée
**Décision :** le socle vit dans `Documents\encave-hq` et sur le repo privé `SamEncave/encave-hq`. L'ancien repo `Documents\encave\EnCave` (V3) n'est pas touché : il sert d'archive.
**Pourquoi :** D-001 (on repart de zéro) ; mélanger avec la V3 aurait réintroduit l'ancien code et les anciennes specs. Alternative écartée : réutiliser le repo `EnCave` existant.
**Décidé par :** agent
**Statut :** Remplacée par D-015

## D-014 · 30.11.2026 · Socle aligné sur les pratiques de fin 2026
**Décision :** (1) Claude Code s'utilise depuis l'app desktop (onglet Code, sessions en parallèle, pilotage depuis le téléphone), jamais le terminal pour Sam. (2) Les règles détaillées passent dans `.claude/rules/` (autonomie toujours chargée ; écriture des notes chargée seulement pour `docs/` et `caves/`), le CLAUDE.md reste court. (3) L'état du projet vit dans `docs/`, pas dans la mémoire automatique de Claude. (4) On ne régénère jamais un fichier entier : modification ciblée ou ajout, relecture avant écriture, git comme filet. (5) Mode de permission Auto + règles `deny` sur les secrets (`.env`, `secrets/`).
**Pourquoi :** recherche Treg sur les pratiques de nov.-déc. 2026 (docs officielles Claude Code, retours de fondateurs solo). Écarté : les « Claude Projects » de Claude Code, en bêta réservée aux plans Team et Enterprise ; le repo reste le point central.
**Décidé par :** agent
**Statut :** Partiellement remplacée par D-015 (points 1 et 5, et l'écart des Claude Projects). Les points 2, 3 et 4 restent actifs.

## D-015 · 30.11.2026 · Tout dans GitHub et le cloud, piloté depuis le téléphone
**Décision :** le repo `Samoulou/EnCave` (créé par Sam) est la seule source de vérité. Sam travaille depuis son téléphone (ou l'app desktop) avec Claude Code web, dans le Claude Project « EnCave » : aucun environnement local, aucune installation sur le PC. Chaque tâche = un thread cloud = une branche = une PR, que Sam relit dans GitHub ou dans Claude. Les outils externes (Treg, Linear) passent par les connecteurs du compte Claude. Obsidian devient optionnel : lecture sur PC via un clone, plus tard. Les anciens repos V3 (`Samoulou/encave-app`, `Samoulou/encave-assistant`, `Documents\encave\EnCave`) restent des archives.
**Pourquoi :** Sam a accès à la bêta des Claude Projects et veut piloter depuis son téléphone. Le repo `Samoulou/EnCave` existait déjà, créé par Sam pour ce nouveau départ. Les permissions locales ne s'appliquent pas aux threads cloud, qui sont déjà isolés ; le fichier `.claude/settings.json` est gardé pour d'éventuelles sessions locales.
**Décidé par :** Sam
**Statut :** active

## D-016 · 30.11.2026 · Connecteurs : GitHub natif, Linear en connecteur, pas de MCP Obsidian
**Décision :** GitHub n'a pas besoin de connecteur : les threads du Project travaillent directement dans le repo. Linear passe par le connecteur du compte Claude. Pas de MCP Obsidian : les notes sont les fichiers markdown du repo, que les threads lisent directement ; Obsidian sert seulement à les lire sur PC via un clone du repo (plugin Obsidian Git).
**Pourquoi :** un MCP Obsidian exige l'app Obsidian ouverte sur le PC, ce qui est incompatible avec des threads cloud pilotés depuis le téléphone. Écarté : MCP Obsidian local, et connecteur GitHub (redondant).
**Décidé par :** agent
**Statut :** active

## D-017 · 30.11.2026 · Fiches caves : nom officiel, et les caves hors cible sont fichées comme références
**Décision :** (1) Une fiche porte le nom officiel de la cave, pas le nom d'usage donné dans la demande : « Cave Gilliard » devient `caves/maison-gilliard-sion.md`. (2) Une cave hors de la cible prioritaire (D-009) est quand même fichée, avec `type: grande-structure` et la mention « hors cible prioritaire » dans « En bref ». Elle sert de cave étalon pour mesurer ce qui manque aux petites caves.
**Pourquoi :** le nom officiel évite les doublons quand une même cave revient sous un autre nom (Maison Gilliard, Robert Gilliard SA, Domaines Maison Gilliard SA). La Cave Gilliard (64 à 75 ha, direction marketing, webshop) n'est pas une petite cave ; la jeter aurait perdu un bon point de comparaison. Écarté : refuser la fiche, ou garder le nom de la demande.
**Décidé par :** agent
**Statut :** active

## D-018 · 30.11.2026 · Trois repos à terme : le QG, le produit, le studio en plugin
**Décision :** `Samoulou/EnCave` reste le QG (mémoire, décisions, caves, contenu). Le produit « bureau du vigneron » aura son propre repo dès qu'il y aura du code à déployer (niveau 4). Le studio de dev (agents, hooks, skills de développement) naît dans le QG au niveau 2, puis devient un plugin Claude Code dans son propre repo, installable sur le produit et sur n'importe quel autre projet.
**Pourquoi :** le produit traitera des données de caves et aura ses déploiements et ses tests : il doit être isolé des notes business. Le studio doit servir à plusieurs repos (produit, projets clients) : en plugin, il devient réutilisable et vendable (garde-fou 4). Écarté : un monorepo unique (mélange données business et produit) ; le studio copié dans chaque repo (dérive entre les copies).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (le code du produit vit dans ce repo ; plus de studio en plugin)

## D-019 · 30.11.2026 · Garde-fous avant merge : CI, relecteur à contexte vierge, index des caves
**Décision :** (1) Une CI GitHub Actions (« Vérification ») tourne sur chaque PR et sur `main` : elle lance `scripts/verifier.py`, qui contrôle les fiches caves (frontmatter, valeurs autorisées, sources), leur présence dans l'index, et la numérotation de `docs/decisions.md`. (2) Avant chaque merge, un sous-agent relecteur à contexte vierge relit le diff contre `CLAUDE.md` et `.claude/rules/` ; son verdict va dans la description de la PR (étape 7 de `/fin-de-session`). (3) `caves/README.md` sert d'index lisible sur téléphone : GitHub l'affiche en ouvrant le dossier `caves/`. D-012 ne change pas : l'agent merge seul, Sam relit après coup.
**Pourquoi :** remarques de Sam sur la PR #1 (pas de relecture, pas de CI, fiches difficiles à parcourir). Preuve immédiate : deux threads ont créé chacun une D-017 le même soir ; la CI l'aurait bloqué (corrigé : la seconde devient D-018). GitHub refuse qu'on demande la review de Sam sur ses propres PR (les threads poussent avec son compte), d'où un relecteur agent. Coût : 0 (GitHub Actions gratuit, ~10 s par run). Écarté : review obligatoire par Sam (contraire à D-012, bloquerait les threads) ; linter markdown générique (bruit sans valeur métier) ; site web pour les fiches (trop tôt, garde-fou 3).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (CI et scripts retirés ; la relecture à contexte vierge reste, par l'agent `verificateur` ; l'index des caves est tenu à la main)

## D-020 · 30.11.2026 · Le studio de dev : trois agents, tests d'abord imposés par des hooks
**Décision :** toute fonctionnalité qui touche du code passe par `/studio` : un **planificateur** écrit une spec dont chaque critère est un exemple vérifiable (`docs/specs/NNN-*.md`), un **codeur** écrit les tests d'abord puis le code minimal, un **vérificateur** à contexte vierge rend un verdict avant la PR. Les tests d'abord sont imposés par des hooks (`.claude/hooks/`) : refus d'écrire `scripts/x.py` sans `tests/test_x.py`, suite relancée après chaque modification, fin de tour bloquée si elle est rouge. Filet en CI : chaque script doit avoir son test, et toute la suite tourne sur chaque PR. Python standard et `unittest` uniquement. Les trois agents tournent sur Sonnet. Détails : `docs/studio.md`.
**Pourquoi :** c'est le contenu du niveau 2. Une consigne écrite peut être oubliée par un agent ; un hook, non. Séparer qui écrit et qui juge évite qu'un agent valide son propre travail. Écarté : un seul agent qui code et se relit (pas de regard neuf) ; pytest (dépendance à installer, rien à gagner à ce stade) ; Opus pour le codeur (CLAUDE.md : Sonnet par défaut).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (les trois agents restent ; les hooks Python sont retirés)

## D-021 · 30.11.2026 · Le codeur est lancé par `scripts/studio.py`, hooks passés explicitement
**Décision :** le codeur ne tourne pas comme simple sous-agent du thread : `scripts/studio.py` le lance en session Claude Code non interactive (`claude -p --agent codeur --settings .claude/settings.json`), avec un shell limité à lancer les tests, les scripts du repo et à lire git.
**Pourquoi :** essai réel du 30.11.2026 : dans les threads cloud du Project, les hooks déclarés dans `.claude/settings.json` ne se chargent pas, ni dans le thread, ni dans une session `claude -p` lancée depuis le thread. Passés avec `--settings`, ils marchent (le hook a refusé `scripts/bonjour.py` sans test). Coût : aucun dollar, le lanceur utilise l'abonnement Claude de Sam. Écarté : compter sur les hooks du repo seuls (inactifs dans le cloud) ; un sous-agent avec hooks dans son frontmatter (même risque de non-chargement, non prouvé).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (`scripts/studio.py` retiré)

## D-022 · 30.11.2026 · L'index des caves est généré depuis les fiches
**Décision :** le tableau de `caves/README.md` n'est plus édité à la main : `python3 scripts/caves.py` le régénère depuis le frontmatter des fiches (lancé par `/fiche-cave`), et la CI échoue s'il n'est pas à jour. `python3 scripts/caves.py --csv` exporte toutes les fiches dans `caves/caves.csv`, base de départ de la carte des caves (niveau 3). Une cave `grande-structure` s'affiche « (hors cible) » (D-009).
**Pourquoi :** les fiches sont la source de vérité ; un index tenu à la main finit par dériver dès qu'il y a des dizaines de caves. Premier cas réel du studio de dev (spec 001). Écarté : un site web pour l'index (trop tôt, D-019) ; garder l'édition manuelle avec un simple contrôle de présence (ne voit ni un statut ni un avis périmé).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (index des caves tenu à la main par `/fiche-cave`)

## D-023 · 30.11.2026 · Un agent spécialiste Treg, et le plafond de 10 $ contrôlé en CI
**Décision :** (1) Les appels payants passent par l'agent `treg` (`.claude/agents/treg.md`) : gratuit d'abord, puis l'API la moins chère qui marche (prix et taux de succès mesuré via `catalog_get`), `max_cost_usd` sur chaque appel, arrêt et question à Sam avant de dépasser 10 $ cumulés sur une tâche. (2) Chaque série d'appels est notée dans `docs/depenses.md` (en ajout seulement). (3) `python3 scripts/depenses.py --verifier` tourne en CI : elle échoue si une tâche dépasse 10 $ sans que Sam ait rempli « Accord de Sam » sur une de ses lignes (spec 002).
**Pourquoi :** Sam veut un spécialiste Treg pour exploiter le catalogue (demande notée dans la mémoire du Project, relayée au thread du 30.11.2026), et D-012 fixe le plafond de 10 $ ; sans journal ni addition, ce garde-fou n'était qu'une phrase. Le contrôle est fait après coup (en CI) ; l'arrêt avant l'appel reste la consigne de l'agent. Écarté : un plafond côté Treg seulement (ne voit pas le cumul par tâche) ; un hook qui bloque l'appel MCP (les hooks ne se chargent pas dans les threads cloud, D-021).
**Décidé par :** agent
**Statut :** active pour l'agent `treg` et le plafond de 10 $ ; contrôle en CI retiré (D-038)

## D-024 · 30.11.2026 · Recensement : un registre léger de toutes les caves, des fiches pour les prioritaires
**Décision :** (1) Toutes les caves du Valais vivent dans un registre léger, `caves/registre.csv` (une ligne par cave : commune, hectares, œnotourisme, certifications, associations, langues, site, réseaux), produit par `python3 scripts/recensement.py` depuis l'annuaire public de Swiss Wine Valais (https://swisswinevalais.ch/deguster/caves/, 343 caves au 30.11.2026). (2) Les fiches détaillées `caves/*.md` (avec avis Google via Treg) restent réservées aux caves prioritaires. (3) Le registre ne contient jamais de téléphone ni d'email, même publics. (4) Le relevé garde les pages en cache et tolère les pages en erreur.
**Pourquoi :** niveau 3, il faut la liste complète pour segmenter ; 343 fiches détaillées coûteraient des heures de recherche pour des caves qu'on ne contactera pas de sitôt (garde-fou 3). L'annuaire de l'interprofession est gratuit, structuré et couvre les caves actives (les Caves Ouvertes 2026 en comptaient 241). Coût : 0 $. Écarté : vinici.ch (inaccessible depuis le cloud le 30.11.2026), le site des Caves Ouvertes (moins de champs), une fiche `.md` par cave (trop lourd), extraire téléphones et emails (données personnelles inutiles à ce stade, et aucun contact ne part sans Sam).
**Décidé par :** agent
**Statut :** active pour le registre `caves/registre.csv` ; script de recensement retiré (D-038)

## D-025 · 30.11.2026 · La carte des caves : région, taille, quatre signaux publics
**Décision :** `python3 scripts/carte.py` génère `docs/carte-caves.md` depuis `caves/registre.csv` (CI : `--verifier`). Segmentation : (1) **région** par commune (Bas-Valais, Valais central, Haut-Valais, hors Valais) ; (2) **taille** par hectares (petite ≤ 5 ha, moyenne ≤ 20 ha, grande au-delà) ; (3) **quatre signaux de besoin** : sans site, sans réseaux, sans allemand, œnotourisme déjà proposé. Les besoins sont des hypothèses à valider en entretien, jamais des faits. Les « premières cibles » sont les petites caves (D-009). La carte vit dans `docs/` : dans `caves/`, chaque `.md` est contrôlé comme une fiche.
**Pourquoi :** fin du niveau 3, « la carte des caves et de leurs besoins ». Le plus simple qui se lit sur téléphone : des tableaux markdown générés, sans carte géographique ni géocodage (garde-fou 3). Limite connue : la surface n'est publiée que par 68 caves sur 343 (20 %), donc 275 tailles inconnues ; et « sans allemand » n'a pas de sens pour le Haut-Valais germanophone. Écarté : une carte géographique (coût et entretien sans gain de décision) ; un score de priorité (prématuré avant les premiers entretiens) ; déduire la taille du nombre de vins (lien trop faible).
**Décidé par :** agent
**Statut :** Remplacée par D-038 (carte figée au 30.11.2026, script retiré)

## D-026 · 30.11.2026 · Niveau 4 : entretiens d'abord, puis deux semaines à la main, puis seulement l'agent
**Décision :** (1) Le niveau 4 suit 4 étapes (`docs/niveau-4.md`) : entretiens avec 4 caves, essai à la main de deux semaines avec une cave sur la tâche qu'elle a classée en premier, agent v0 pour cette seule tâche, puis usage chaque semaine. (2) Les entretiens suivent un guide d'une page (`docs/entretiens/guide.md`) : faits passés plutôt qu'avis, 7 cartes de tâches à classer deux fois (temps passé, envie de s'en débarrasser) pour H-02, démonstration et proposition d'essai seulement en fin d'entretien pour H-03. (3) Chaque entretien devient un compte-rendu dans `docs/entretiens/`, via le nouveau skill `/compte-rendu-entretien`, qui met à jour la fiche et les hypothèses. (4) Ordre proposé à Sam : Jean Maret, Taramarcaz, Cave des Ponts (à ses caves ouvertes de décembre), La Cigale en janvier ; brouillons prêts, rien envoyé.
**Pourquoi :** on ne code pas l'agent avant de savoir quelle tâche une vraie cave veut confier (garde-fous 2 et 3) ; l'essai à la main teste H-03 sans rien installer chez le vigneron (garde-fou 5) et donne la référence de qualité de l'agent. Les questions sur des faits passés évitent les « oui, ce serait bien » de politesse. La 4e cave, plus organisée, sert de contraste. Contacter une cave reste une action au nom de Sam (D-012). Coût : 0 $. Écarté : un questionnaire en ligne (taux de réponse faible, pas de nuance, et le vigneron ne touche pas de logiciel) ; construire tout de suite un agent « réservations » (H-02 dit peut-être que ce n'est pas la priorité) ; contacter les 4 caves le même jour (on ajuste le guide après le premier entretien).
**Décidé par :** agent
**Statut :** Remplacée par D-029 (les preuves en ligne remplacent les entretiens de découverte). Le guide et les brouillons restent utiles pour la vente (niveau 7).

## D-027 · 02.12.2026 · Cible de départ : les caves indépendantes du Valais qui ont un site, mais ni newsletter ni allemand
**Décision :** (1) Cible de départ : caves indépendantes du Valais, de 5 à 100 avis Google, qui ont un site mais ni newsletter ni version allemande. (2) Extension ensuite à Vaud, Genève et Neuchâtel. (3) Deuxième marché : les brasseries artisanales (147 en Suisse romande), avec le même moteur, seulement après la preuve de paiement des caves. (4) Ne sont pas des cibles : coopératives et grandes caves (Provins, Celliers), qui ont déjà une équipe marketing. Précise D-009 sans la remplacer : les petites caves restent la porte d'entrée, désormais repérées par des signaux publics (avis, site, newsletter, allemand) plutôt que par la surface, inconnue pour 80 % des caves (H-08).
**Pourquoi :** étude de marché de Sam du 2.12.2026 ([[etude-marche-2026-12]]) : les caves indépendantes obtiennent 18/20 au score des métiers (brasseries et distilleries 12, fermes 11, coopératives 9). 10k CHF/mois demandent environ 53 caves à 190 CHF, soit 15 % des caves valaisannes : le Valais seul ne suffit pas. Écarté : les brasseries en premier (marché plus pauvre, accès de Sam plus faible) ; viser toute la Suisse romande d'emblée (dilue l'accès direct de Sam, garde-fou 1).
**Décidé par :** Sam (étude de marché), enregistré par l'agent
**Statut :** Remplacée par D-036 (la cible devient toutes les caves du Valais, référence produit du 2.12.2026).

## D-028 · 02.12.2026 · Le MVP : fiches et newsletters FR/DE écrites par des agents, validées depuis le téléphone
**Décision :** (1) Le premier produit du « bureau du vigneron » est « la newsletter et les fiches en allemand, écrites pour vous, validées d'un pouce » : le vigneron envoie une note vocale ou une photo d'étiquette (WhatsApp ou Telegram), l'agent rédige la fiche en français et en allemand dans le ton de la cave, prépare une newsletter par mois, le vigneron valide, corrige ou refuse depuis son téléphone, puis l'agent publie. (2) Hors MVP : boutique en ligne, réponses automatiques aux clients, réservations multi-plateformes (douleur Gilliard, gardée pour plus tard). (3) Offre à tester : mise en place 300 à 500 CHF, Essentiel 90 CHF/mois, Cave 190 CHF/mois, Domaine 390 CHF/mois. (4) Règles du produit dès le premier contenu : partir de la voix du vigneron et toujours le faire valider (authenticité) ; rien envoyé vers des mineurs et mentions légales sur les envois (loi sur l'alcool) ; listes clients hébergées en Suisse ou dans l'UE, avec contrat de sous-traitance simple (nLPD).
**Pourquoi :** étude de Sam ([[etude-marche-2026-12]]) : 75 % des sites ont déjà une boutique, 25 % seulement une newsletter, 33 % une version allemande ; « wein wallis » et proches pèsent 510 recherches/mois contre 260 pour « vin valais » ; personne n'occupe en Suisse romande le milieu entre le logiciel à 60-100 CHF/mois et le community manager à environ 600 €/mois. Le vigneron ne touche aucun logiciel (garde-fou 5). Les prix restent des hypothèses (H-09). Écarté : un agent « réservations » d'abord (une seule douleur entendue, chez une grande cave hors cible) ; une boutique en ligne (déjà réglée chez la plupart).
**Décidé par :** Sam (étude de marché), enregistré par l'agent
**Statut :** Remplacée par D-036 (le produit est le gestionnaire de réservations ; fiches et newsletters passent aux rangs 3 et 5).

## D-029 · 02.12.2026 · Roadmap revue : des preuves en ligne à seuils chiffrés remplacent les entretiens de découverte
**Décision :** (1) Les niveaux 1 à 3 restent acquis. Le niveau 4 n'attend plus d'entretien : il construit le premier agent (mini-audit d'un site et fiche traduite en allemand) sur des caves réelles, à partir de données publiques. (2) Les niveaux suivants sont des portes chiffrées, tirées de l'étude : niveau 5 l'intérêt (100 mini-audits envoyés, au moins 10 réponses), niveau 6 l'usage (5 caves utilisent le démonstrateur gratuit pendant un mois, au moins 3 valident 4 contenus ou plus), niveau 7 le paiement (offre fondatrice prépayée à -50 % la première année, au moins 5 précommandes, puis 80 % de rétention après le 3e mois), niveau 8 la croissance (Valais puis VD, GE, NE, puis brasseries, jusqu'à 10 à 20k CHF/mois). Un niveau ne s'ouvre que si la porte du précédent est franchie. (3) Moments visés, sans deadline : les Caves ouvertes du printemps 2027 pour l'usage (niveau 6), Noël 2027 pour la vente. Noël 2026 est trop proche pour un produit. (4) Le kit d'entretien (`docs/entretiens/`) est gardé pour la vente (niveau 7) ; la proposition des 4 premières caves est mise en pause, pas supprimée. (5) Chaque envoi aux caves (audits, invitations, offre Stripe) reste une action au nom de Sam (D-012).
**Pourquoi :** l'étude de Sam remplace les entretiens par des preuves indirectes et donne les seuils ; le niveau 4 bloquait depuis le 30.11 sur une prise de contact. Le tableau détaillé de la roadmap de l'étude n'était pas dans le texte transmis : cette version est reconstruite depuis ses portes (« les niveaux 5 et 6 se font sans parler à une seule cave ; le niveau 7 demande de vendre »), Sam peut la corriger. Les anciens niveaux 5 (croissance) et 6 (autonomie) fusionnent dans le niveau 8 : l'autonomie (routines, monitoring) se construit au fil des niveaux 6 à 8. Écarté : garder les entretiens avant tout (bloque le projet sur un contact) ; construire tout le MVP (vocal, newsletter, publication) avant la preuve d'intérêt (garde-fou 3 : l'audit et une fiche suffisent pour mesurer l'intérêt).
**Décidé par :** agent
**Statut :** Remplacée par D-036 (roadmap par rangs de la référence produit)

## D-030 · 02.12.2026 · Aucun audit envoyé : après le niveau 4, on construit le produit
**Décision :** (1) Aucun mini-audit n'est envoyé aux caves : la preuve « 10 réponses sur 100 audits » est abandonnée (H-10). (2) Niveau 4, le premier agent : à partir du site d'une cave de la cible (D-027), il rédige des fiches de vins en français et en allemand dans le ton de la cave ; terminé quand 10 caves réelles ont leurs fiches, relues par Sam sans correction de fond. Aucune cave n'est contactée. (3) Niveau 5, le produit : le MVP complet de D-028 (note vocale ou photo sur WhatsApp ou Telegram, fiches FR/DE, newsletter mensuelle, validation d'un pouce, publication, règles nLPD et loi sur l'alcool) ; terminé quand Sam, jouant le vigneron depuis son téléphone, fait passer une fiche et une newsletter de bout en bout. (4) Les niveaux 6 (usage, 3 caves actives sur 5), 7 (paiement) et 8 (croissance) de D-029 ne changent pas.
**Pourquoi :** choix de Sam dans le Project le 2.12.2026 (« on n'envoie pas d'audit », « après le niveau 4 on construit le produit »). Le niveau 4 garde son rôle d'apprentissage sur de vrais cas (garde-fou 2) sans action externe. Conséquence assumée : le premier contact avec les caves arrive au niveau 6, avec un produit fini à montrer au lieu d'un audit.
**Décidé par :** Sam
**Statut :** active pour « aucun audit envoyé » ; le reste est remplacé par D-036

## D-031 · 02.12.2026 · Skills tiers de construction versionnés dans le repo
**Décision :** (1) 11 skills tiers sont copiés dans `.claude/skills/` pour que tous les threads cloud les chargent : `grill-me` et `grilling` (mattpocock/skills), `apple-design` (emilkowalski/skills), `humanizer` (blader/humanizer), et 7 skills de coreyhaines31/marketingskills choisis pour EnCave (`product-marketing`, `copywriting`, `copy-editing`, `emails`, `content-strategy`, `pricing`, `launch`). (2) Sources, commits, licences MIT et règles d'usage dans [[skills-tiers/README]] (`docs/skills-tiers/README.md`). (3) Chaque skill tiers est relu avant le commit ; on copie seulement le texte (SKILL.md et références), jamais de script, d'evals ni de CLI. (4) Mise à jour à la main, en relisant le diff depuis le commit noté.
**Pourquoi :** demande de Sam du 2.12.2026. Les threads cloud chargent `.claude/skills` du repo mais pas les plugins ni les installations locales (`npx skills`, `/plugin`) : copier dans le repo est le seul moyen que chaque thread en profite (garde-fou 3). Les 7 skills marketing couvrent ce dont le MVP a besoin (D-028 : fiches, newsletters, offre, lancement) ; les 43 autres (pubs, SEO programmatique, paywalls SaaS…) n'apportent rien aujourd'hui. Coût : 0 $. Écarté : installer en plugin (invisible pour les threads cloud) ; tout le dépôt marketing (bruit dans la liste des skills, déclenchements hors sujet) ; un sous-module git (plus fragile, et on ne relit plus ce qui entre).
**Décidé par :** agent (choix des skills marketing), sur demande de Sam
**Statut :** active, précisée par D-038 (skills marketing et `grill-me` retirés)

## D-032 · 02.12.2026 · Le niveau 5 commence par une maquette cliquable du parcours vigneron
**Décision :** (1) Avant de coder le produit (niveau 5), on fixe le parcours du vigneron dans une maquette cliquable pour téléphone : vocal ou photo d'étiquette sur la messagerie, fiche FR/DE dans le ton de la cave, pouce pour valider, vocal pour corriger, refus, publication sur le site, newsletter du mois, envoi programmé. (2) La maquette v1 est publiée (https://claude.ai/artifact/6YrP5NLWiiQAJbmTbW1o1S) et versionnée dans `docs/maquettes/parcours-vigneron.html`, avec une cave fictive (Cave des Murgères, Chamoson, vigneron Lucien) : aucune vraie cave, aucune dépense, aucun envoi. (3) Elle devient la spec visuelle du niveau 5 : le studio construit ce parcours, écran par écran, et la porte du niveau 5 (Sam fait passer une fiche et une newsletter de bout en bout) se joue sur ce même parcours. Elle pourra servir de démonstration au niveau 6, si Sam le veut. (4) Ajout de la maquette, issu du skill `apple-design` (D-031) : après le pouce, 3 secondes pour annuler avant publication.
**Pourquoi :** question de Sam du 2.12.2026 (« on n'est pas censé maquetter le produit ? »). Une maquette coûte une heure et évite de coder le mauvais parcours (garde-fou 3) ; elle montre que le vigneron ne touche aucun logiciel, juste sa messagerie (garde-fou 5). Le délai d'annulation répond au principe de pardon : un pouce posé trop vite ne doit pas publier. Textes relus avec `humanizer`. Écarté : une maquette Figma ou un canevas de design (pas cliquable sur téléphone, et Sam relit sur mobile) ; attendre la fin du niveau 4 (le parcours ne dépend pas de l'agent fiches).
**Décidé par :** agent, sur question de Sam
**Statut :** Remplacée par D-036 (la maquette `parcours-vigneron.html` est caduque ; les maquettes de la livraison 1 la remplacent).

## D-033 · 02.12.2026 · Le produit se branche sur les outils de la cave et ne fournit que ce qui manque
**Décision :** (1) Contacts : à la mise en place, EnCave rassemble les clients là où ils sont déjà : boutique en ligne, boîte mail (Gmail, Outlook, avec l'accord du vigneron), fichier Excel, contacts du téléphone. (2) Si la cave a déjà un CRM ou un outil de newsletter, EnCave écrit dedans ; sinon, EnCave fournit l'outil d'envoi, hébergé en Suisse ou dans l'UE (D-028). (3) Publication : directe par API sur WordPress et WooCommerce, Shopify et Wix (accès collaborateur) ; pour tout autre site, la fiche part par mail au webmaster, prête à coller. Ce repli existe dès le premier jour. (4) WhatsApp sert à piloter (vocal, pouce) et de source de contacts, pas de canal de newsletter au MVP. (5) Les connecteurs se construisent un par un au niveau 5, dans l'ordre de fréquence relevé sur les 10 caves du niveau 4 (H-15).
**Pourquoi :** questions de Sam du 2.12.2026 sur la maquette (D-032) : la cible n'a en général ni CRM ni newsletter (D-027), mais ses clients existent déjà dans des outils variés. Remplacer ces outils obligerait le vigneron à changer ses habitudes (garde-fou 5) ; tout connecter d'emblée serait trop lourd (garde-fou 3). L'envoi de promotion par WhatsApp demande l'accord de chaque client et l'API WhatsApp Business, facturée au message (à vérifier au niveau 5) : à revoir après le MVP. Les accès par API aux trois plateformes de sites sont aussi à vérifier au niveau 5 (H-15). Écarté : un CRM EnCave imposé à toutes les caves ; ne publier que par copier-coller (le vigneron ou son webmaster ferait le travail).
**Décidé par :** agent, sur questions de Sam
**Statut :** Remplacée par D-036 (le principe « se brancher sur l'existant » reste, repris dans la référence produit).

## D-034 · 02.12.2026 · Avant le produit, on définit l'écosystème de la cave
**Décision :** (1) Le bureau du vigneron (niveau 5) ne se construit pas avant d'avoir décrit l'écosystème d'une cave : ses clients, ses canaux, ses outils, la filière, et l'endroit où EnCave se branche. (2) Version 0 dans [[ecosysteme]] (`docs/ecosysteme.md`), à partir de nos sources (étude, annuaire, carte). (3) Elle se complète sans contact au niveau 4 (relevé des outils des 10 caves, H-15), puis avec ce que Sam sait de l'intérieur. (4) Le niveau 5 s'ouvre quand Sam juge cette carte assez mûre.
**Pourquoi :** Sam, le 2.12.2026, après la maquette (D-032) et les questions sur les CRM, les newsletters et les sites (D-033) : « on n'est pas mûrs pour le bureau du vigneron, il faut définir un écosystème ». La maquette a montré qu'on supposait des outils que la cible n'a pas.
**Décidé par :** Sam
**Statut :** Remplacée par D-036 (la référence produit tient lieu de description de l'écosystème).

## D-035 · 02.12.2026 · Pile design : Impeccable (sans ses scripts), Emil Kowalski, GSAP ; Playwright sans MCP
**Décision :** (1) Ajout au repo des skills `impeccable` (direction), `animation-performance` (Emil Kowalski, à côté d'`apple-design` déjà présent) et des 8 skills officiels `gsap-*` (mouvement). (2) Impeccable est copié sans son dossier `scripts/` : uniquement `SKILL.md` et `reference/`. (3) Contrôle par Playwright, déjà installé dans les threads cloud, sans MCP. (4) Références : Claude Design et captures Playwright des sites cités par Sam. Sources, commits et licences : `docs/skills-tiers/`.
**Pourquoi :** pile design choisie par Sam le 2.12.2026. Le lanceur d'Impeccable télécharge un moteur binaire depuis GitHub, installe un hook et pousse une connexion à un compte : du code exécuté hors de notre contrôle, contraire à la règle de D-031 (que du texte). Le skill prévoit un mode sans lanceur. Les threads du Project ne chargent pas les MCP du repo (`.mcp.json`), seulement les connecteurs du compte Claude : un MCP Playwright n'y tournerait pas, alors que Playwright y est déjà. Écarté : Subframe (29 $ par mois et par éditeur au-delà du plan gratuit, écarté par Sam) ; uiscanner (local, connexion dans un navigateur, inutilisable dans les threads) ; Impeccable avec ses scripts.
**Décidé par :** Sam (la pile), agent (installation sans scripts, Playwright sans MCP)
**Statut :** active

## D-036 · 02.12.2026 · La référence produit remplace les positionnements précédents ; maquettes de la livraison 1 validées
**Décision :** (1) [[produit/reference-encave]] (`docs/produit/reference-encave.md`) est la seule référence du produit : EnCave est le gestionnaire de réservations des caves valaisannes (dégustations, visites, événements, forfaits). Elle remplace la place de marché (V3), le « bureau virtuel » des fiches et newsletters (D-028) et le « Vitisoft suisse » comme point de départ. (2) Les maquettes de la livraison 1 (E1 à E4) sont validées : 15 écrans dans `docs/maquettes/livraison-1.html`, publiés sur https://claude.ai/artifact/91puA1a7L1DLqdgPutFfJi, avec une table qui relie chacune des 32 fonctionnalités à ses écrans. Cave fictive (Trois Murets, Fully), aucune vraie cave. (3) Prochaine étape d'après la méthode de la référence : traduire les critères d'acceptation de E1 à E4 en tests, puis développer.
**Pourquoi :** Sam a écrit la référence le 2.12.2026 à partir du scan de 224 sites de caves (5 % ont un outil de réservation, 63 % proposent des dégustations) et du retour de Julien (Maison Gilliard). Sam a validé les maquettes et mergé la PR #19 le même soir. Écarté : garder plusieurs positionnements en parallèle (Sam s'y perdait).
**Décidé par :** Sam
**Statut :** active

## D-037 · 02.12.2026 · Garde-fou 5 précisé ; enfants acceptés aux dégustations
**Décision :** (1) Le garde-fou 5 devient « Le vigneron ne touche jamais un logiciel de bureau ». Jusqu'à l'assistant WhatsApp (E6, livraison 3), le vigneron seul passe par une petite application web sur son téléphone (écrans T1 à T6). (2) Les enfants sont acceptés aux dégustations, gratuits, avec du jus de raisin ; l'alcool n'est servi qu'aux adultes et la mention d'âge légal reste sur les offres. Le tarif enfant de E1.3 est donc conservé.
**Pourquoi :** deux tensions relevées en maquettant la livraison 1 : la référence veut tout faire depuis le téléphone, mais sans assistant avant la L3, le vigneron doit utiliser un écran ; et la référence prévoyait à la fois un tarif enfant et des offres « pour adultes ». Proposition de l'agent, acceptée par Sam le 2.12.2026. Écarté : avancer l'assistant WhatsApp en L1 (validation Meta longue, section 10 de la référence) ; offres réservées aux adultes (les familles visitent les caves).
**Décidé par :** Sam, sur proposition de l'agent
**Statut :** active

## D-038 · 02.12.2026 · Le repo devient celui du produit : on retire l'outillage Python de l'ancien studio
**Décision :** (1) Ce repo est celui du produit EnCave (D-036) : doc, maquettes, puis code. Le code du produit y vivra, avec sa pile technique choisie au premier thread de développement. (2) Retirés : `scripts/` (vérificateur, index et carte des caves, recensement, dépenses, lanceur du studio), `tests/` (tests de ces scripts), `.claude/hooks/` (hooks Python « tests d'abord »), la CI `.github/workflows/verifier.yml`, `docs/specs/`, `docs/studio.md`, `docs/niveau-4.md`, `docs/entretiens/`, la maquette `parcours-vigneron.html`, et les skills `studio`, `compte-rendu-entretien`, `grill-me` et les 7 skills marketing. (3) Gardés : les agents `planificateur`, `codeur`, `verificateur` et `treg`, réécrits pour le produit ; ajouté : l'agent `ux-ui` (pile design D-035). (4) Les tests d'abord restent la règle (référence, section 12), tenus par le `codeur` et contrôlés par le `verificateur` ; une CI reviendra avec le code. (5) L'index `caves/README.md` et la carte des caves ne sont plus générés : l'index est tenu à la main par `/fiche-cave`, la carte est un instantané du 30.11.2026. (6) Docs mis à jour pour la référence : progression (rangs), hypothèses (H-16 à H-21, anciennes fermées), écosystème v1, étude de marché réduite aux chiffres utiles, carte, dépenses, instructions du Project.
**Pourquoi :** demande de Sam du 2.12.2026 : « ce n'est pas le repo de la factory, c'est le repo EnCave », repo « pixel clean ». Les scripts et les tests ne servaient qu'aux outils internes des niveaux 2 et 3 (en Python), pas au produit ; les hooks n'agissaient que sur `scripts/`. Tout reste dans l'historique git. Écarté : garder la CI des fiches caves (un autre thread refait `caves/` depuis un nouveau scan, et la CI dépendait des scripts retirés) ; un repo produit séparé (D-018), plus lourd pour un projet mené seul.
**Décidé par :** Sam (le nettoyage et la liste), agent (D-018 remplacée, tests d'abord tenus par les agents, index tenu à la main)
**Statut :** active

## D-039 · 02.12.2026 · Relecture des PR : verdict du vérificateur sur GitHub, Claude dans GitHub en second avis
**Décision :** (1) Avant chaque merge, le `verificateur` relit à contexte vierge et son verdict est posté en commentaire sur la PR (`.claude/rules/git.md`). (2) Le workflow `.github/workflows/relecture-claude.yml` (`anthropics/claude-code-action@v1`, Sonnet 5.5) commente chaque PR à son ouverture et répond à « @claude ». Il dort tant que le secret `CLAUDE_CODE_OAUTH_TOKEN` (abonnement de Sam) ou `ANTHROPIC_API_KEY` n'existe pas. Il ne bloque pas le merge. Guide : `docs/relecture-pr.md`.
**Pourquoi :** Sam veut que Claude relise les PR sur GitHub (2.12.2026). Le vérificateur relisait déjà, mais son verdict restait dans le thread, invisible pour Sam. Le jeton d'abonnement ne coûte rien de plus ; la clé API coûterait environ 2 à 10 $ par mois (estimation). Écartés : rendre la relecture GitHub bloquante (les threads attendraient à chaque PR ; à revoir avec la CI du code) ; relire à chaque push (coût sans gain) ; une app GitHub tierce de relecture (dépense et compte de plus).
**Décidé par :** agent ; l'activation (jeton ou clé) revient à Sam
**Statut :** active

## D-040 · 02.12.2026 · Architecture : une application Next.js sur Vercel, Postgres Neon à Francfort, cloisonnée par cave
**Décision :** (1) Une seule application web Next.js (React, TypeScript) sert les trois usages : le vigneron sur son téléphone (application installable, PWA), le bureau sur ordinateur, le visiteur sur une page de réservation en français, allemand et anglais. (2) Hébergement Vercel, fonctions à Francfort (`fra1`) ; photos sur Vercel Blob à Francfort. (3) Base Postgres chez Neon, région Francfort, tables et migrations avec Drizzle. (4) Multi-caves : une seule base, `cave_id` dans chaque table, sécurité au niveau des lignes de Postgres (RLS), testée automatiquement. (5) Connexion sans mot de passe (code par e-mail) avec Better Auth et son module « organisation » pour les rôles propriétaire, bureau, accueil. (6) E-mails par Brevo, au nom de la cave, via une table « à envoyer » renvoyée par une tâche planifiée en cas d'échec. (7) IA : Claude via le SDK IA de Vercel (API Anthropic en L1, sans données de visiteurs ; Bedrock avec traitement dans l'UE en L3) ; dictée par Mistral Voxtral. (8) Paiement pressenti pour la L4 : Stripe Connect (TWINT, cartes, versement direct à la cave), à comparer avec Payrexx. (9) Interface : Tailwind CSS v4, shadcn/ui, next-intl. Tests : Vitest et Playwright, CI GitHub Actions. Détail, coûts et sources : [[architecture]] (`docs/architecture.md`).
**Pourquoi :** la référence produit (section 12) proposait une application web pensée pour le téléphone sur Vercel et une base gérée en Europe, cloisonnée par cave. Une seule application garde un seul compteur de places, un seul déploiement et un seul jeu de tests pour un projet mené seul (garde-fou 3). Postgres garantit par transaction qu'aucune place n'est vendue deux fois. Neon gratuit autorise l'usage commercial et ne met pas la base en pause, contrairement à Supabase gratuit. Better Auth et Brevo gardent comptes et e-mails dans l'UE (nLPD). Coût : ~1 $ par mois en développement, ~25 $ au lancement d'une cave pilote. Écartés : application mobile native (stores, deux codes) ; back-end séparé ; Supabase (pause en gratuit, 25 $ en Pro) ; Clerk (données aux États-Unis) ; Resend (données de compte aux États-Unis, région UE payante) ; une base par cave (lourde à migrer).
**Décidé par :** agent ; Vercel Pro (20 $ par mois, obligatoire dès l'usage commercial) revient à Sam
**Statut :** active, sauf le point (7) sur le fournisseur d'IA, remplacé par D-042

## D-041 · 02.12.2026 · Vercel Pro accepté dès la cave pilote
**Décision :** EnCave passe au plan Vercel Pro (20 $ par mois) le jour où une vraie cave, la cave pilote, prend ses réservations dans EnCave. Jusque-là, le développement reste sur le plan gratuit.
**Pourquoi :** le plan gratuit de Vercel interdit l'usage commercial (https://vercel.com/docs/plans/hobby). 20 $ par mois reste faible face au prix de test de 90 CHF par cave et garde les aperçus par PR (D-040). Écartés : héberger sur Cloudflare, gratuit mais plus de travail d'adaptation ; reporter la question.
**Décidé par :** Sam (carte de décision du 2.12.2026)
**Statut :** active

## D-042 · 02.12.2026 · L'IA intégrée à l'application passe par OpenRouter
**Décision :** (1) Tous les appels d'IA de l'application EnCave (traduction et rédaction des offres, dictée, puis l'assistant) passent par OpenRouter, sur les crédits de Sam, via le SDK IA de Vercel. Modèles par défaut : Claude ; Mistral Voxtral pour la voix. (2) Chaque appel active « aucune conservation des données » et refuse les fournisseurs qui collectent les données. (3) Avant la L3 (messages de visiteurs), on vérifie le prix du routage UE d'OpenRouter (plans Business et Enterprise) ; au-delà de 10 $ par mois, Sam tranche, sinon repli sur Claude via Bedrock dans l'UE. (4) Les agents de développement (Claude Code) ne sont pas concernés. Remplace sur ce point D-040 (7), qui prévoyait l'API d'Anthropic en L1.
**Pourquoi :** Sam a des crédits OpenRouter et veut les utiliser pour toute l'IA de l'application (2.12.2026). Une seule clé donne accès à Claude, Voxtral et aux autres modèles, ce qui laisse choisir le meilleur prix par usage. Point d'attention : OpenRouter est une société américaine ; sans risque en L1 (aucune donnée de visiteur), à régler avant la L3 pour la nLPD (contrat de sous-traitance d'OpenRouter à vérifier). Écartés : l'API d'Anthropic en direct (une clé et un compte de plus, sans les crédits de Sam) ; le Vercel AI Gateway (même rôle, payant à part). Sources : https://openrouter.ai/docs/guides/features/in-region-routing
**Décidé par :** Sam (le fournisseur), agent (réglages de confidentialité et repli L3)
**Statut :** active

## D-043 · 02.12.2026 · Design system de l'application ; la landing page sera traitée à part
**Décision :** (1) L'application a un design system, source dans `docs/design-system/project/` (`tokens.json`, `README.md`, 16 composants, `components/bundle.css`), résumé dans `DESIGN.md` à la racine, version navigable sur https://claude.ai/artifact/DVfWDPRcAvvgucNhSVcs54. Il est tiré de l'écran O1 « Catalogue d'offres » refait en haute fidélité (`docs/maquettes/o1-catalogue-offres.html`, https://claude.ai/artifact/Ahi8APeEnDqP6cjx4kqQpN). (2) Règles principales : un outil de travail sans rien de décoratif ; les listes sont rangées par ce qu'il y a à faire, pas en tableau à onglets ; une seule action principale par écran ; l'or veut dire « la cave a quelque chose à faire » ; on agit puis on peut annuler ; clair et sombre à égalité. (3) Les composants portent les noms de shadcn/ui et les tokens sont prêts pour le bloc `@theme` de Tailwind v4 (pile de D-040). (4) La landing page d'EnCave ne suit pas ce système : elle devra être beaucoup plus créative et moderne, et sera dessinée plus tard.
**Pourquoi :** Sam a validé la direction de O1 le 2.12.2026 (« c'est pas une landing page, il faut que ça soit facile à bosser dessus ») et a demandé un design system pour toute l'application, puis a précisé que la landing page demandera un autre registre. Un système unique évite que chaque écran réinvente ses couleurs et ses boutons, et donne aux agents de développement des composants déjà nommés comme dans le code. Écartés : garder le tableau à 9 colonnes et les onglets de filtre de la maquette de départ (trop pour 5 à 10 offres) ; un design system dans un outil externe (le repo est la seule source de vérité) ; appliquer la même sobriété à la landing page.
**Décidé par :** agent (le système et ses règles) ; Sam (la demande, et la landing page à part)
**Statut :** active

## D-044 · 02.12.2026 · Vercel : déploiement au merge sur main seulement, aperçus à la demande
**Décision :** (1) Vercel ne déploie que lors d'un merge sur `main` (la production). Pas d'aperçu automatique par PR ni par push de branche. (2) Un merge qui ne touche que `docs/`, `caves/` ou `.claude/` ne déclenche aucun déploiement. (3) Quand Sam veut voir un écran avant le merge, l'agent lance un aperçu à la demande. (4) Les tests tournent dans GitHub Actions, sans consommer de déploiement Vercel. Remplace la mention « aperçu par PR » de D-040 et D-041.
**Pourquoi :** Sam, le 2.12.2026 : le plan gratuit de Vercel limite à 100 déploiements par jour, aperçus compris (https://vercel.com/docs/limits), et plusieurs threads poussent en parallèle. « Donc pas faire sur chaque preview de PR. » Écarté : un aperçu par PR (épuiserait la limite et ne sert que quand il y a un écran à voir).
**Décidé par :** Sam (pas d'aperçu par PR), agent (règles de déclenchement)
**Statut :** active

## D-045 · 02.12.2026 · Socle du code : Next.js 16, une seule page, CI et vercel.json
**Décision :** (1) Le code vit à la racine du repo : Next.js 16 (App Router, TypeScript, dossier `src/`), pnpm, Tailwind CSS v4 avec les couleurs de `docs/design-system/project/tokens.json` recopiées en variables CSS et dans `@theme` (`src/app/globals.css`), polices Archivo (titres) et Inter (interface) via `next/font`. (2) Une seule page : « EnCave » au centre, en `title-page`, clair et sombre. (3) Tests : Vitest et Testing Library pour les composants, Playwright à 390 px pour les parcours. Commandes `pnpm test`, `pnpm test:e2e`, `pnpm lint`, `pnpm typecheck`. (4) CI GitHub Actions (`.github/workflows/ci.yml`) sur chaque PR et chaque merge sur `main`. (5) `vercel.json` : fonctions à Francfort (`fra1`), déploiement de `main` seulement (`"**": false, "main": true`), et `ignoreCommand` qui saute un merge ne touchant que `docs/`, `caves/`, `.claude/`, `.github/` ou des fichiers `.md` (D-044). (6) shadcn/ui, lucide-react, next-intl, Drizzle et Neon arrivent avec le premier écran ou la première table qui en a besoin, pas avant.
**Pourquoi :** demande de Sam du 2.12.2026 : commencer le code par la seule structure, avec une page simple. Une page sans composant ni texte traduit n'a besoin ni de shadcn ni de next-intl : les installer maintenant ajouterait du code mort (garde-fou 3). `"**"` plutôt que `"*"` parce que les branches des threads contiennent un `/` (`claude/…`), que `*` ne couvre pas. Écartés : code dans un sous-dossier `app/` (un seul projet, pas de monorepo) ; Jest (plus lent, moins bien intégré à TypeScript).
**Décidé par :** agent
**Statut :** active

## D-046 · 02.12.2026 · Base Neon branchée par l'intégration Vercel, sans Better Auth géré
**Décision :** (1) La base Postgres est créée chez Neon par l'intégration Vercel, région Francfort, plan gratuit, reliée au projet `encave` pour la production et les aperçus. (2) Le « Managed Better Auth » de Neon est désactivé : Better Auth tourne dans notre application (D-040). (3) Une copie de la base est créée pour chaque aperçu, jamais pour la production. (4) Les variables portent le préfixe `DATABASE` : l'application lit `DATABASE_URL`, les migrations `DATABASE_URL_UNPOOLED`. Détail : [[infrastructure]] (`docs/infrastructure.md`).
**Pourquoi :** l'intégration crée le compte Neon et range les clés dans Vercel sans qu'elles passent par un fil (les clés ne se transmettent jamais). Le Better Auth géré par Neon ferait doublon avec le nôtre et sortirait les rôles de la cave de notre code. Une copie par déploiement en production disperserait les réservations entre plusieurs bases. `DATABASE_URL` est le nom attendu par défaut par Drizzle et Better Auth. Écartés : créer un compte Neon à part (une étape de plus pour Sam) ; le préfixe par défaut `STORAGE`.
**Décidé par :** agent (réglages) ; Sam (installation, le 2.12.2026)
**Statut :** active

## D-047 · 02.12.2026 · Le repo passe dans l'organisation GitHub EnCave-organization
**Décision :** le repo s'appelle désormais `EnCave-organization/EnCave` (transféré par Sam depuis `Samoulou/EnCave`). Il reste la seule source de vérité (D-033 inchangée sur le fond). Les mentions de l'ancien nom sont remplacées dans `CLAUDE.md`, `.claude/rules/git.md`, `docs/infrastructure.md`, `docs/instructions-projet.md` et `docs/relecture-pr.md`. Les décisions plus anciennes gardent l'ancien nom (registre en ajout seulement).
**Pourquoi :** choix de Sam, le 2.12.2026 : une organisation dédiée à EnCave plutôt que son compte personnel. GitHub redirige l'ancienne adresse, mais les fils Claude et les commandes `gh api` doivent viser le nouveau nom. Vérifié après le transfert : la CI tourne, le projet Vercel `encave` reçoit les merges de `EnCave-organization/EnCave`.
**Décidé par :** Sam (transfert) ; agent (mise à jour des docs)
**Statut :** active

## D-048 · 02.12.2026 · Maquette cliquable de tout le rang 1 ; une seule application pour le bureau et le téléphone
**Décision :** (1) Tout le rang 1 (E1 à E8) a une maquette cliquable en haute fidélité, source dans `docs/maquettes/app/`, en ligne sur https://claude.ai/artifact/AXNkftJ8rN4wihHeTCLNcX. Elle applique le design system (D-043) et sert de base de discussion avant le développement de chaque epic. (2) La cave a une seule application : barre latérale sur ordinateur, barre d'onglets sur téléphone, mêmes écrans. Pas d'application à part pour le vigneron. (3) L'accueil est l'écran « Aujourd'hui » : ce qu'il y a à faire, puis la liste du jour. (4) Les demandes par e-mail et WhatsApp arrivent dans une boîte « Demandes » où l'assistant prépare la réponse et la cave valide. (5) Côté visiteur, le module prend la couleur de la cave et porte la mention « Réservation par EnCave ». (6) La maquette est en HTML, CSS et JavaScript sans bibliothèque, avec des données inventées écrites en dur ; ce n'est pas le code du produit. ESLint ignore `docs/`.
**Pourquoi :** Sam a demandé le 2.12.2026 l'application complète jusqu'à E8 en maquette haute fidélité, avec des données fictives. Voir tous les écrans reliés entre eux fait apparaître les trous avant d'écrire du code (garde-fou 2). Une seule application répond au garde-fou 5 (le vigneron n'ouvre jamais un logiciel de bureau, il a les mêmes gestes sur son téléphone) et suit D-040 (une seule application Next.js). Sans bibliothèque, la maquette se publie telle quelle et ne crée aucune dépendance. Écartés : maquetter dans l'application Next.js (mélange le jetable et le code du produit) ; une application séparée pour le vigneron (deux interfaces à tenir) ; des images fixes (on ne voit pas les parcours).
**Décidé par :** agent ; la demande vient de Sam
**Statut :** active

## D-049 · 02.12.2026 · Données d'EnCave : Drizzle, cloisonnement par rôle applicatif, migrations au build, aucune valeur en dur
**Décision :** (1) Les tables vivent dans `src/db/schema.ts` (Drizzle, colonnes en `snake_case`), les migrations dans `src/db/migrations/`, appliquées au build (`pnpm build` lance `src/db/migrer.ts` avec `DATABASE_URL_UNPOOLED`). (2) Cloisonnement : chaque table d'une cave porte `cave_id`, la sécurité au niveau des lignes est activée et **forcée**, et l'application lit et écrit sous un rôle `encave_app` sans droit de contournement. Le seul point d'entrée est `avecCave(caveId, …)` : une transaction qui déclare la cave (`app.cave_id`) et bascule sur ce rôle. Sans cave déclarée, aucune ligne n'est visible. (3) Règle de Sam : **aucune valeur codée en dur**. Une valeur vient de la base (la cave, son adresse, ses réglages de départ pour une nouvelle offre), ou d'une règle métier écrite dans `src/domaine/` avec sa source dans la référence (listes de types, modes de prix, langues, délais proposés). Les données d'exemple passent par le seed `src/db/seed.ts` (cave fictive « Cave des Trois Murets »), lancé seulement si `ENCAVE_DEMO=oui`. (4) Les tests de base tournent sur un vrai Postgres (service Postgres 17 dans la CI, `DATABASE_URL_TEST`). (5) Les montants sont en centimes entiers. (6) Toute action sur une offre est notée dans la table `journal` (traçabilité, référence section 9).
**Pourquoi :** la règle de cloisonnement (référence, section 12) doit tenir même si le code se trompe. Le propriétaire des tables chez Neon peut avoir le droit de contourner la sécurité des lignes ; un rôle applicatif dédié l'enlève dans tous les cas, et les tests le prouvent (une cave ne lit, ne modifie, n'archive ni n'écrit jamais au nom d'une autre). Les migrations au build gardent la base au niveau du code à chaque merge, sans action de Sam. Écartés : PGlite pour les tests (le conteneur et la CI ont un vrai Postgres, plus fidèle) ; une base par cave (D-040) ; des réglages de départ dans le code (contraire à la règle de Sam).
**Décidé par :** agent ; la règle « aucune valeur en dur » vient de Sam (2.12.2026)
**Statut :** active

## D-050 · 03.12.2026 · Écrans de l'application : CSS du design system et de la maquette, formulaires natifs, back-office sous /cave/<slug>
**Décision :** (1) L'application reprend telles quelles les feuilles de style du design system (`src/styles/tokens.css`, `src/styles/composants.css`, copies de `tokens.css` et `components/bundle.css`) et la structure de la maquette (`src/styles/application.css` : barre latérale, onglets du téléphone, listes, fiches, bascule à 899 px). Tailwind reste pour les petits ajustements. (2) Pas de shadcn/ui pour l'instant : les choix (type, mode de prix, confirmation) sont des boutons radio natifs habillés en pastilles, le menu « … » d'une offre est un `<details>`, les actions sont des formulaires qui marchent sans JavaScript. shadcn arrivera avec le premier composant qui a besoin de son comportement (fenêtre modale, menu au clavier complet). (3) Le back-office d'une cave vit sous `/cave/<slug>/…`. Tant que la connexion n'existe pas (Better Auth, fil à part), l'adresse suffit pour l'ouvrir : seule la cave fictive de démonstration existe en production. (4) Le menu ne montre que les sections déjà développées (aujourd'hui : Offres). (5) Une page introuvable (cave ou offre inconnue, ou offre d'une autre cave) affiche « Page introuvable » ; avec le rendu en continu de Next.js, le code HTTP reste 200.
**Pourquoi :** le design system dit que `bundle.css` est l'implémentation de référence ; la recopier garde l'application identique à la maquette validée, sans réécrire chaque composant. Des formulaires natifs sont le plus simple qui marche, au clavier comme au pouce (garde-fou 3). Le slug dans l'adresse prépare les comptes à plusieurs caves. Écartés : réécrire chaque composant en shadcn dès maintenant (beaucoup de code pour le même rendu) ; un back-office sans cave dans l'adresse (impossible à étendre à plusieurs caves).
**Décidé par :** agent
**Statut :** active
