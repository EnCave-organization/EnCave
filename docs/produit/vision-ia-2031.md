---
type: vision
auteur: agent tech-lead
date: 2026-12-16
horizon: 2027 à 2031
statut: proposition, à relire par Sam
---

# Le vin en 2031 : la vision IA d'EnCave

> Demandée par Sam le 16.12.2026. La [[produit/roadmap-5-ans]] dit ce qu'on vend et quand. Ce document décrit le monde du vin quand l'IA est partout, et les places qu'EnCave peut prendre avant les autres. Les scènes de la section 1 sont imaginées. Chaque fait porte sa source, et chaque phrase qui commence par « Projection » est mon avis d'ingénieur. Rien ici ne change la référence produit ([[produit/reference-encave]], D-036) sans un oui de Sam (section 9).

## 1. Le vin en 2031, en une page

**La thèse.** En 2031, la plupart des clients auront un assistant IA qui cherche, compare, réserve et se souvient pour eux. Chaque cave aura des agents qui répondent, planifient et remplissent les formulaires. Le travail de bureau entre un client et une cave (trouver, réserver, confirmer, traduire, relancer, déclarer) se fera de machine à machine, pour presque rien. La valeur ira vers ce qu'aucune machine ne fabrique : un lieu, un goût, une personne, et des informations vraies, de première main, sur les trois.

J'en tire deux conséquences. Une cave que les assistants ne savent pas lire sortira d'une partie des recherches, comme une cave sans site il y a dix ans. Et une cave qui aura gardé dix ans de sa propre mémoire (ses cuves, ses parcelles, ses visiteurs, ses histoires) possédera quelque chose qu'aucun géant ne peut copier.

**Ma recommandation.** Quatre paris, chacun essayé en un week-end avec la cave pilote, une fois celle-ci en service :
1. rendre chaque cave lisible, puis réservable, par les assistants IA des clients ;
2. garder la mémoire du goût de chaque visiteur ;
3. porter la voix du vigneron dans la langue du visiteur ;
4. faire du carnet de cuve la mémoire de la cave.

La section 3 décrit les sept changements de paradigme qui portent ces paris, dont l'ordinateur qu'on dirige à la voix (Skydive, décembre 2026).

J'écarte pour EnCave les robots, les capteurs, les jumeaux numériques et le vin sur mesure. Ils figurent en section 4 comme horizon ou comme partenariat.

### Trois scènes de 2031 (imaginées)

**Samedi 14 juin 2031, Fully, 7 h 10.** Christophe ébourgeonne sa Petite Arvine sur les terrasses de Branson. Le téléphone reste dans sa poche. Il demande : « Qui vient aujourd'hui ? » Une voix répond : à 10 h 30, un couple de Zurich, réservé jeudi par leur assistant, en allemand ; elle avait aimé une Arvine sèche aux Caves ouvertes de 2029. À 14 h, douze personnes d'une entreprise de Lausanne, dont le devis a été accepté dans la nuit, dans les limites qu'il a fixées. Pendant qu'il dormait, ses agents ont aussi répondu à neuf demandes et préparé la déclaration du mois. Ils lui ont laissé une seule question : un restaurant de Berne veut soixante bouteilles de Cornalin avec un rabais. Ça, il le décide lui-même. À 10 h 30, il sert et raconte en français, avec son accent. Le couple l'entend en allemand dans ses écouteurs. Personne ne regarde un écran. Le soir, il dicte : « Les Keller ont pris douze Arvine, lui préfère le Cornalin 2029. »

**Jeudi 5 juin 2031, Zurich, 21 h.** Anna Keller dit à son assistant : « Organise-nous le week-end du 14 en Valais. Du vin, et pas trop de voiture. » L'assistant sait qu'elle aime les blancs secs, que son mari préfère les rouges et qu'ils voyagent en train. Il interroge le guichet du vin valaisan : quelles caves ont de la place samedi matin, en allemand, près d'une gare ? Trois réponses arrivent en une seconde, avec de vrais créneaux et de vrais prix. Il réserve, verse l'acompte dans la limite qu'Anna a fixée, puis ajoute le train et un restaurant. Anna a dit oui deux fois.

**Mardi 23 septembre 2031, 5 h 30, vendange.** Le copilote de vendange a croisé la prévision de la nuit (foehn annoncé jeudi), les sucres dictés la veille, la mémoire de la parcelle (« en 2028, le haut a perdu son acidité en trois jours de foehn ») et les disponibilités de huit vendangeurs. Il propose de cueillir l'Arvine du haut demain au lieu de vendredi, et les messages à l'équipe sont prêts. Christophe goûte les baies, décide, puis dit « envoie ». Le soir, la déclaration de vendange est remplie à partir des poids dictés au pressoir. Il la relit et la signe.

### Ce qui ne changera pas

Sur des terrasses à murs, la taille et la cueillette resteront un travail de la main. Le terroir ne se copie pas. Le goût se passe dans une bouche : un modèle lit des analyses, il ne goûte pas ([Falstaff](https://www.falstaff.com/nordics/news/ai-cant-taste-so-why-do-we-let-it-choose-our-wine/amp)). On viendra toujours à Fully pour une personne et pour un lieu. Et le vigneron continuera de choisir son vin, pendant que les agents font le bureau. La promesse d'EnCave le dit déjà : « Toi à la vigne, tes agents au bureau. »

## 2. Où va l'IA de 2027 à 2031, vue d'ingénieur

Chaque projection porte un niveau : très probable, probable, ou pari.

**Agents autonomes sur des tâches longues.** L'organisme METR mesure la durée des tâches qu'un agent termine seul une fois sur deux. Cette durée doublait environ tous les 7 mois depuis 2019 ([METR, 2025](https://arxiv.org/abs/2503.14499)). En mars 2026, une préversion de Claude Mythos atteignait au moins 16 heures, avec une marge de 8,5 à 55 heures, mais environ 3 heures quand on exige 8 réussites sur 10 ([Wikipedia, d'après METR](https://en.wikipedia.org/wiki/METR)). Projection, très probable : en 2031, un agent mène seul un travail de bureau de plusieurs jours, comme préparer la saison d'une cave. Pari : qu'il le fasse sans point de contrôle humain. Une cave a besoin de 99 réussites sur 100, et c'est ce chiffre qu'EnCave devra mesurer sur ses propres tâches.

**Voix en temps réel et dialectes.** Les modèles qui écoutent et parlent sans passer par le texte sont en service. Google annonce plus de 90 langues pour Gemini 3.1 Flash Live ([Google, mars 2026](https://blog.google/innovation-and-ai/technology/developers-tools/build-with-gemini-3-1-flash-live/)), et la voix de ChatGPT tourne par défaut sur un modèle de ce type depuis le 11.12.2026 ([OpenAI](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)). Le suisse allemand reste difficile : la haute école FHNW annonce 15 % de mots faux, tous dialectes confondus ([FHNW](https://www.fhnw.ch/en/about-fhnw/schools/school-of-engineering/institutes/research-projects/speech-recognition-for-swiss-german)), et une étude de mai 2026 mesure 25,6 % et montre que les tests publiés flattent les modèles ([arXiv](https://arxiv.org/abs/2606.07608)). Je n'ai trouvé aucune mesure pour le haut-valaisan. Projection, très probable : le français parlé avec l'accent d'ici est compris sans effort (à mesurer, H-38). Pari : le Walliserdeutsch parlé vite, dans le bruit d'une cave.

**Photo, vidéo, drone, satellite.** InnoVint lit déjà des analyses manuscrites prises en photo (roadmap, section 4). À Sierre, 3D2cut et l'Idiap de Martigny ont entraîné une vision qui reconnaît les sarments et propose où tailler, dans des lunettes ([Idiap](https://idiap.ch/en/allnews/enhanced-vine-pruning-thanks-to-artificial-intelligence-and-augmented-reality)). En Espagne, un domaine a estimé sa récolte par images satellite avec 91 à 95 % de justesse ([congrès OIV 2023](https://www.bio-conferences.org/articles/bioconf/abs/2023/13/bioconf_oiv2023_01013/bioconf_oiv2023_01013.html)). En Valais, un drone d'épandage doit être homologué par Agroscope ([vs.ch](https://www.vs.ch/web/sca/traitement-par-voie-a%C3%A9rienne)). Projection, très probable : en 2028, le téléphone du vigneron suffit pour lire une feuille de vigne, une étiquette ou une analyse. Pari : le suivi par satellite sur les terrasses étroites du Valais, où les images gratuites risquent de mélanger la vigne, le mur et la route (à vérifier).

**Mémoire longue.** Claude garde une mémoire d'une conversation à l'autre pour tous ses utilisateurs depuis mars 2026, séparée par projet ([Bloomberg](https://www.bloomberg.com/news/articles/2026-03-03/anthropic-tries-to-win-users-from-chatgpt-with-memory-feature), [Engadget](https://www.engadget.com/claude-can-now-compartmentalize-as-part-of-a-major-memory-upgrade-170000194.html)). Projection, très probable : en 2031, l'assistant d'un client connaît ses goûts et ses voyages depuis des années. Probable : un agent de cave s'appuie sur dix ans de notes, si elles sont rangées proprement. La limite sera la qualité de ce qu'on a gardé, et le droit de corriger ou d'effacer (nLPD).

**Agents qui parlent à d'autres agents.** MCP, le protocole qui branche un assistant sur des outils, a été confié à la Linux Foundation le 9.12.2025. ChatGPT, Gemini et Copilot l'ont adopté, et plus de 10 000 serveurs publics existaient déjà ([Anthropic](https://www.anthropic.com/news/donating-the-model-context-protocol-and-establishing-of-the-agentic-ai-foundation)). ChatGPT réserve des tables de restaurant depuis le 10.8.2026, par OpenTable dans le monde entier, et paie depuis le 13.11.2026 pour des abonnés américains, après un accord biométrique ([OpenAI](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)). Google et Shopify ont publié en janvier 2026 un protocole d'achat pour agents, UCP ([Computer Weekly](https://www.computerweekly.com/blog/Open-Source-Insider/Google-banks-on-Universal-Commerce-Protocol-UCP-for-agentic-commerce)). Deux freins sont mesurés. OpenAI a réduit son paiement dans la conversation en mars 2026, quelques mois après le lancement ([Digital Commerce 360](https://www.digitalcommerce360.com/2026/03/06/openai-shifts-checkout-plans-agentic-commerce-strategy/)). Et si 36 % des voyageurs interrogés par Global Rescue préparent leurs voyages avec l'IA ([août 2026](https://www.globalrescue.com/common/blog/detail/ai-use-for-international-trip-planning-jumps-64-in-six-months-traveler-resistance-continues-to-decline/)), seuls 13 % de ceux qui comptent s'en servir lui confieraient la réservation ([IMG, mars 2026](https://www.aap.com.au/aapreleases/cision20260324ae17026)). Projection, très probable : dès 2027 ou 2028, l'assistant devient la première porte de recherche. Probable : réserver une dégustation par son assistant est banal vers 2029. Pari : le paiement et la négociation entre agents, sans humain, avant 2031.

**Modèles sur l'appareil.** Les lunettes de Meta traduisent sans réseau avec des langues téléchargées ([TechRadar](https://www.techradar.com/computing/virtual-reality-augmented-reality/your-ray-ban-meta-smart-glasses-just-became-an-even-better-travel-companion-thanks-to-live-translation)), et de petits modèles tournent dans des applications Android en production ([arXiv](https://arxiv.org/abs/2604.24636)). Projection, probable : vers 2029, dicter une note et la faire comprendre se fait sur le téléphone, sans réseau. C'est utile à la vigne, et pour la vie privée.

**Coût.** Le prix pour atteindre un niveau donné baisse de 9 à 900 fois par an selon le niveau, et de 40 fois par an pour le niveau de GPT-4 sur des questions de science ([Epoch AI, mars 2025](https://epoch.ai/data-insights/llm-inference-price-trends)). Les modèles de pointe, eux, coûtent de plus en plus cher à faire tourner ([Gundlach et al.](https://arxiv.org/abs/2511.23455)). Chez nous, passer de Sonnet à Haiku a divisé le coût par 20 environ (D-059). Projection, très probable : ce qui coûte 1 franc d'IA aujourd'hui coûtera quelques centimes en 2029. Le frein sera alors la confiance et les données.

**Capteurs.** Une station météo connectée Sencrop est affichée à 900 € environ, plus 16 € par mois ([Chambre d'agriculture de Haute-Saône, 2025](https://haute-saone.chambres-agriculture.fr/fileadmin/user_upload/231_chambre_dagriculture_de_haute-saone/Actus/FlyerA5-Network_VERSION_FINALE_2025.pdf)). Les capteurs de fermentation existent, mais la plupart des caves mesurent encore à la main (roadmap, section 4). Projection, probable : en 2031, les capteurs restent une option pour les caves équipées, et la voix du vigneron reste le capteur le moins cher.

**Robots à la vigne.** Saga Robotics annonce plus de 150 robots Thorvald aux États-Unis et au Royaume-Uni, qui traitent l'oïdium la nuit aux ultraviolets (chiffres de l'entreprise, [Fruitnet](https://www.fruitnet.com/fresh-produce-journal/thorvald-strawberry-robot-closes-biggest-season-to-date/269525.article)). Kubota a annoncé la vente d'un tracteur étroit autonome, d'abord pour la vigne et les vergers ([Vinetur, janvier 2026](https://www.vinetur.com/en/2026010994612/kubotas-autonomous-tractor-boosts-vineyard-efficiency-fivefold-amid-labor-shortages.html)), et un robot hybride annonce 58 % de pente ([Réussir](https://www.reussir.fr/vigne/vigne-en-pente)). Projection, pari : sur les terrasses à murs du Valais, le robot reste marginal en 2031.

**Météo et climat.** Les prévisions par IA du centre européen sont en service depuis 2025, plus de dix fois plus rapides et environ mille fois moins gourmandes en énergie ([ECMWF](https://www.ecmwf.int/en/about/media-centre/news/2025/ecmwfs-ensemble-ai-forecasts-become-operational)). MétéoSuisse prévoit grêle, foudre et fortes pluies par IA toutes les cinq minutes depuis l'été 2026 ([swissinfo](https://www.swissinfo.ch/eng/climate-solutions/meteoswiss-uses-ai-to-provide-more-accurate-thunderstorm-warnings/91965019)). Une étude genevoise rappelle que les modèles classiques restent plus fiables pour les extrêmes ([UNIGE, mai 2026](https://www.unige.ch/lejournal/recherche/printemps-2026/ia-meteo/)). Les scénarios CH2025 annoncent des étés plus secs et, dans un monde à +3 °C, un réchauffement de 10 à 15 % plus fort que dans les scénarios de 2018 ([MétéoSuisse](https://www.meteoswiss.admin.ch/about-us/research-and-cooperation/projects/2023/climate-ch2025.html)). Agroscope a montré à Leytron qu'un manque d'eau modéré améliore l'Humagne rouge, cépage par ailleurs sensible au flétrissement ([Recherche agronomique suisse](https://www.agrarforschungschweiz.ch/en/2022/06/humagne-rouge-moderate-water-stress-improves-wine-quality/)), et mène une sélection de Petite Arvine jusqu'en 2031 ([Agroscope](https://www.agroscope.admin.ch/dam/fr/sd-web/qkSrRl72fY9c/vs_viticulture.pdf)). Projection, très probable : une prévision à l'heure et à la parcelle vers 2029. Probable : un outil qui relie cette prévision à l'histoire propre d'une parcelle.

**Règles.** Dans l'Union européenne, l'obligation de dire à quelqu'un qu'il parle à une IA s'applique depuis le 2.8.2026, et les obligations des systèmes « à haut risque » sont repoussées à fin 2027 et 2028 ([Gibson Dunn](https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/), [CMS](https://cms.law/en/gbr/publication/the-eu-s-digital-omnibus-on-ai-what-the-provisional-agreement-really-changes)). La Suisse ratifie la convention du Conseil de l'Europe, prévoit sa consultation au printemps 2027 et préfère des règles par secteur ([Conseil fédéral, 28.10.2026](https://www.admin.ch/fr/newnsb/s2TQiUUjrA5D)). La nLPD s'applique déjà à tout ce qu'EnCave garde sur un visiteur (référence, section 12). Projection, très probable : en 2031, annoncer « vous parlez à une IA » et garder un humain qui décide sera la règle partout. EnCave le fait déjà (principe 6 de la référence).

**En résumé**

| Déjà là fin 2026 | Très probable d'ici 2031 | Pari |
|---|---|---|
| Dictée, traduction écrite et en direct | Voix naturelle en français d'ici | Haut-valaisan parlé vite |
| Assistants qui cherchent et réservent une table | Réserver une dégustation par son assistant | Payer et négocier entre agents, sans humain |
| Agents fiables sur des tâches de quelques heures | Agents sur plusieurs jours, avec contrôle | Agents sans aucun contrôle |
| Lire une photo, une analyse, une étiquette | Assistant qui connaît son client depuis des années | Jumeau d'un millésime |
| Prévision météo par IA | Prévision à la parcelle | Robots sur les terrasses |

## 3. Les changements de paradigme

Une capacité qui progresse ne change pas un métier. Ce qui le change, c'est le jour où une vieille habitude devient inutile. Sam cite un bon exemple. Le 14.12.2026, OpenAI a lancé Skydive : on parle à son ordinateur, ChatGPT voit l'écran, clique et tape à notre place, et on peut l'arrêter à tout moment. OpenAI annonce une réaction 17 fois plus rapide que sa version précédente, et une tâche de test qui passe de 11 minutes à 2, avec une justesse à peu près égale ([OpenAI](https://openai.com/index/meet-skydive/), [CNBC](https://www.cnbc.com/2026/12/14/openai-rolls-out-skydive-lets-users-control-computer-by-talking-to-it.html)). Les abonnés suisses n'y ont pas encore accès. Ce lancement va plus loin qu'un assistant amélioré : il retire l'idée qu'un humain doit apprendre un logiciel.

Je vois sept bascules de ce genre d'ici 2031. Pour chacune : l'habitude qui tombe, ce que ça fait à une cave, ce que ça fait à EnCave.

### Bascule 1 : on n'apprend plus un logiciel, on dit ce qu'on veut

- **Avant.** Chaque outil a ses écrans, ses menus, son mode d'emploi. Celui qui ne les apprend pas reste dehors.
- **Après.** On dit « mets ma nouvelle offre sur valais.ch et sur ma fiche Google », et un agent le fait dans les écrans qui existent déjà. Skydive le montre fin 2026. Projection, très probable : c'est banal sur tout ordinateur et tout téléphone vers 2028.
- **Pour une cave.** Le garde-fou 5 (« le vigneron ne touche jamais un logiciel de bureau ») devient vrai pour tous ses outils, pas seulement pour EnCave.
- **Pour EnCave.** Deux conséquences. La première touche le rang 2. La référence craint que « les portails n'offrent aucune connexion ». Un agent qui conduit un navigateur n'a pas besoin de connexion : il remplit le formulaire du portail comme le ferait la secrétaire. E10 pourrait passer de « fiche prête à envoyer » à « c'est fait, relis ». Deux limites : les conditions de chaque portail doivent le permettre (à vérifier), et rien ne se publie au nom d'une cave sans son oui. La seconde conséquence touche nos écrans. Ils compteront moins que nos données et nos règles. Projection, probable : en 2031, une cave ouvre l'écran d'EnCave surtout pour vérifier.

### Bascule 2 : on ne cherche plus, on reçoit une réponse

- **Avant.** Le client tape dans Google, ouvre dix sites, compare.
- **Après.** Il demande à son assistant et reçoit une réponse avec trois caves. 36 % des voyageurs interrogés préparent déjà leurs voyages avec l'IA (section 2).
- **Pour une cave.** Être en première page ne veut plus rien dire. La cave est dans la réponse, ou elle n'existe pas pour ce client.
- **Pour EnCave.** C'est le pari 1 : des offres, des prix et des créneaux vrais, lisibles par les machines.

### Bascule 3 : le client qui réserve est un agent

- **Avant.** Un site doit séduire un œil humain : photos, mise en page, bouton bien placé.
- **Après.** Il doit répondre juste à une machine : créneau, prix, langue, conditions d'annulation. ChatGPT réserve déjà des tables de restaurant (section 2). Projection, probable : réserver une dégustation ainsi est banal vers 2029.
- **Pour une cave.** Le premier contact n'est plus humain. La rencontre commence à la porte de la cave, et c'est une raison de plus de la soigner.
- **Pour EnCave.** Une porte à part pour les bons agents (H-22), et des limites que la cave fixe une fois : taille de groupe, rabais possible, ce qui demande toujours son oui.

### Bascule 4 : on n'achète plus un logiciel, on achète du travail fait

- **Avant.** La cave paie un abonnement pour un outil, puis fait le travail elle-même dans l'outil.
- **Après.** Elle paie pour que le travail soit fait : les demandes ont une réponse, l'agenda est juste, les portails sont à jour. Projection, pari : vers 2029, une cave compare EnCave au coût d'une secrétaire à temps partiel, pas à un autre logiciel de réservation.
- **Pour une cave.** Elle juge sur le résultat. Un outil que personne n'a le temps d'ouvrir ne vaut rien.
- **Pour EnCave.** La promesse le dit depuis le début : « Toi à la vigne, tes agents au bureau. » Le forfait par cave, sans prix par utilisateur (D-092), va dans ce sens. Il faudra montrer chaque mois à la cave le travail fait pour elle.

### Bascule 5 : le code devient abondant

- **Avant.** Écrire un logiciel demande une équipe et des mois.
- **Après.** Tout le rang 1 d'EnCave (E1 à E8) a été codé par des agents entre le 2 et le 5 décembre 2026, par une personne seule, à côté d'un emploi ([[progression]]).
- **Pour une cave.** Projection, probable : vers 2029, un outil s'adapte à elle seule. Elle veut un forfait raclette avec navette, l'agent l'ajoute pour elle dans la journée.
- **Pour EnCave.** Ce que Sam a fait, un concurrent peut le faire aussi. Les fonctions ne protègent plus. Ce qui protège : la confiance des caves, les données qu'elles ont accumulées chez nous, la connaissance du Valais, et la vitesse à laquelle on les écoute.

### Bascule 6 : on ne saisit plus, on dit et on montre

- **Avant.** Une information existe quand quelqu'un a rempli un champ.
- **Après.** Le vigneron parle ou prend une photo, et l'agent range. La dictée d'une offre marche déjà dans EnCave (E1.8).
- **Pour une cave.** Ce qui se perdait, comme les notes de cuve, les goûts d'un visiteur ou l'histoire d'une parcelle, peut se garder sans effort.
- **Pour EnCave.** Ce sont les paris 2 et 4. Ce qui devient rare, ce sont dix ans de notes vraies, datées, dites par la personne qui a fait le vin.

### Bascule 7 : l'expertise devient abondante, et le vrai devient rare

- **Avant.** Un traducteur, un juriste, un conseiller en marketing coûtent cher. Seules les grandes maisons en ont.
- **Après.** Une cave de quatre hectares a ces compétences dans sa poche. En même temps, n'importe quel texte, photo ou avis peut être fabriqué. Dans l'Union européenne, il faut déjà dire à quelqu'un qu'il parle à une IA (section 2).
- **Pour une cave.** Elle obtient les moyens d'une grande maison. Mais son histoire ne vaut que si on peut la croire.
- **Pour EnCave.** Tout ce qu'on publie pour une cave vient d'elle, avec sa date : une note de cuve, une photo, une parole du vigneron. C'est le sens de l'idée 8, la bouteille qui raconte.

### Ce que ces bascules changent dans notre plan

1. **Relire le rang 2 avec un agent qui conduit un navigateur.** Essai minuscule, avec la cave pilote et son accord : un agent prépare en brouillon la fiche d'une offre sur un portail, à partir des données d'EnCave, sans rien publier. On compte les champs justes (H-41). Nos agents `secretaire-cave` et `vigneron-novice` conduisent déjà un navigateur pour tester l'application.
2. **Mettre l'effort dans les données et les règles avant les écrans.** Chaque action d'EnCave doit pouvoir être faite par un agent, pas seulement par un doigt. L'architecture le prévoit avec le serveur MCP ([[architecture]]).
3. **Garder la preuve.** Chaque texte publié garde sa source et sa date, et chaque action d'un agent laisse une trace que la cave peut relire.

## 4. Les cas d'usage, du plus proche au plus fou

Chaque idée dit ce qui est nouveau, ce qu'il faut, et qui s'en approche aujourd'hui. « Personne trouvé » veut dire que ma recherche du 16.12.2026 n'a rien donné : un acteur peut exister sans que je l'aie vu.

### L'accueil et la vente

**1. La cave que les assistants savent lire** (déjà possible). Un Zurichois demande à son assistant où goûter de la Petite Arvine samedi, et la cave de Fully sort avec ses vrais créneaux, ses prix et ses langues.
- Nouveau : aujourd'hui l'assistant devine à partir d'un vieux site ; là, il lit une source tenue à jour par la cave.
- Il faut : les offres et les disponibilités déjà dans EnCave, publiées dans un format pour machines (données structurées, puis serveur MCP en lecture).
- Aujourd'hui : CellarPass, un outil américain de réservation pour caves, a un connecteur MCP fait par un tiers et tourné vers le personnel ([Vinkius](https://vinkius.com/client/mastra-ai/connect/cellarpass-mcp)). Pour le vin suisse : personne trouvé.

**2. Le guichet du vin valaisan pour les agents** (vers 2028). L'assistant d'Anna pose une seule question pour tout le Valais et reçoit trois caves libres samedi matin, en allemand, près d'une gare.
- Nouveau : un annuaire fait pour les machines, avec la disponibilité en direct, que ni un moteur de recherche ni un portail touristique n'ont.
- Il faut : une trentaine de caves dans EnCave, leur accord, les horaires des transports.
- Aujourd'hui : des bénévoles ont publié des serveurs MCP pour les horaires CFF ([G2](https://ai.g2.com/marketplace/tools/sbb-mcp)) et le tourisme zurichois ([mcpservers.org](https://mcpservers.org/servers/malkreide/zurich-opendata-mcp)). Pour le vin : personne trouvé. Cette idée touche la référence (« pas de portail EnCave »).

**3. Le sommelier de la cave, avec les histoires du vigneron** (vers 2028). À 23 h, un client de Berne demande quel vin servir avec sa raclette, et la cave lui répond en allemand avec les mots et les anecdotes du vigneron.
- Nouveau : les assistants existants parlent de tous les vins du monde, celui-ci ne connaît qu'une cave et parle comme elle.
- Il faut : une à deux heures d'histoires dictées, les fiches des vins, et un accord écrit si la voix est clonée.
- Aujourd'hui : WineSpeak fournit un concierge écrit au site de Jessup Cellars, en Californie ([PR Newswire](https://prnewswire.com/news-releases/jessup-cellars-and-winespeakai-announce-a-first-of-its-kind-virtual-concierge-and-wine-educator-at-jessupcellarscom-302343575.html)), et Chronic Cellars a cloné en 2023 la voix d'un personnage de dessin ([Paso Robles Daily News](https://pasoroblesdailynews.com/?p=185294)). La voix d'un vrai vigneron : personne trouvé.

**4. La traduction en direct pendant la dégustation** (déjà possible). Le vigneron parle français, les visiteurs l'entendent en allemand dans leurs écouteurs, et leurs questions lui reviennent en français.
- Nouveau : la visite en mauvais anglais disparaît, alors que la demande en ligne est plus forte côté alémanique (H-06).
- Il faut : presque rien au début. La réservation dit déjà la langue, et EnCave peut préparer le lexique de la cave (cépages, lieux-dits).
- Aujourd'hui : les AirPods traduisent en direct le français et l'allemand ([Apple](https://www.apple.com/ie/newsroom/2025/11/live-translation-on-airpods-expands-to-the-eu/)). Un réglage pour le vocabulaire du vin : personne trouvé.

**5. La dégustation augmentée, sans écran** (vers 2030). Personne ne sort son téléphone pendant la visite. À la sortie, chacun reçoit le récit de ce qu'il a goûté et aimé, avec les phrases du vigneron et sa commande prête.
- Nouveau : la cave écoute la dégustation, avec l'accord de tous, et en écrit le souvenir.
- Il faut : un micro sur la table ou des lunettes pour le vigneron, l'accord de chaque visiteur, la page du jour (E7).
- Aujourd'hui : des lunettes décrivent ce qu'on regarde ([TechRadar](https://www.techradar.com/computing/virtual-reality-augmented-reality/your-ray-ban-meta-smart-glasses-just-became-an-even-better-travel-companion-thanks-to-live-translation)). Dans une cave : personne trouvé.

### Le client et la mémoire du goût

**6. La mémoire du goût, tenue par la cave** (déjà possible). Deux ans après sa visite, Anna reçoit : « L'Arvine sèche que vous aviez aimée en juin 2029 sort dans son nouveau millésime. »
- Nouveau : la relance parle d'elle, et de ce qu'elle a bu ici.
- Il faut : une note de goût dictée par le vigneron après chaque visite (E7), l'accord du visiteur, puis le fichier visiteurs (E12) et la relance (E17).
- Aujourd'hui : Vivino construit un profil de goût à partir des scans et des notes de ses utilisateurs, pour tous les vins ([App Store](https://apps.apple.com/gb/app/id414461255)). Du côté d'une petite cave : personne trouvé.

**7. Le passeport du goût que le client emporte** (pari). Anna entre dans une cave qu'elle ne connaît pas. Son assistant a partagé son profil valaisan, avec son accord : sec, minéral, peu de bois. Le vigneron ouvre les trois bonnes bouteilles.
- Nouveau : la mémoire appartient au client et le suit de cave en cave.
- Il faut : un format commun entre caves, et des assistants qui partagent à la demande.
- Aujourd'hui : Preferabli fournit son moteur de recommandation à un distributeur américain, Albertsons ([Trend Hunter](https://www.trendhunter.com/trends/wine-recommendation-platform)). Entre caves indépendantes : personne trouvé.

**8. La bouteille qui raconte** (vers 2028). Au restaurant, un client scanne la contre-étiquette et entend le vigneron raconter la vendange de cette cuvée : la date, la parcelle, le foehn de la veille.
- Nouveau : la traçabilité devient un récit tiré de notes vraies.
- Il faut : le carnet de cuve (idée 12) et un code par cuvée.
- Aujourd'hui : le luxe équipe ses bouteilles de puces et de registres contre la contrefaçon ([Vinetur](https://www.vinetur.com/en/20260602101876/luxury-wine-brands-turn-to-smart-closures.html)), et un projet européen relie un passeport à la signature chimique du vin ([Commission européenne](https://projects.research-and-innovation.ec.europa.eu/en/horizon-magazine/bottling-trust-researchers-are-using-chemistry-and-blockchain-discourage-wine-fraud)). Le récit d'un millésime de petite cave, tiré de ses notes : personne trouvé.

### La vigne

**9. Le copilote de vendange** (vers 2029). C'est la scène du 23 septembre : une proposition d'ordre de cueillette, que le vigneron goûte et tranche.
- Nouveau : l'outil croise la prévision par parcelle, la maturité dictée, la mémoire des années passées et les disponibilités de l'équipe.
- Il faut : trois millésimes de notes par parcelle, les prévisions de MétéoSuisse, le planning des vendangeurs.
- Aujourd'hui : Deep Planet annonce des prévisions de maturité et de rendement par satellite, avec ses propres chiffres ([PIRSA](https://pir.sa.gov.au/research/agtech/find_solutions/products/deep-planet-vinesignal)). Avec la main-d'œuvre et la mémoire d'une petite cave, en français : personne trouvé.

**10. Le jumeau de la parcelle** (vers 2030, en partenariat). Le vigneron demande ce qui se passe s'il n'arrose pas sa parcelle du haut cet été, et reçoit une fourchette tirée de cinq ans de ses notes et des essais publics.
- Nouveau : un modèle par parcelle, pour une cave de quatre hectares.
- Il faut : des années de notes, la météo, quelques capteurs, un partenaire de recherche. C'est trop gros pour Sam seul.
- Aujourd'hui : Agroscope, le canton et Vitival suivent le stress hydrique sur 40 parcelles jusqu'en 2029 ([Agroscope](https://www.agroscope.admin.ch/dam/fr/sd-web/qkSrRl72fY9c/vs_viticulture.pdf)).

**11. L'atlas vivant des cépages valaisans face au climat** (vers 2030, en partenariat). Un jeune vigneron qui replante demande comment le Cornalin a tenu les années chaudes, coteau par coteau, et ce que les scénarios CH2025 disent de sa pente.
- Nouveau : les observations de dizaines de caves, réunies avec les essais publics.
- Il faut : la coopérative de données (idée 15) et les publications d'Agroscope.
- Aujourd'hui : la recherche existe cépage par cépage (section 2). Un outil pour le vigneron : personne trouvé.

### La cave et la vinification

**12. Le carnet de cuve qui devient conseiller** (carnet vers 2028, conseiller vers 2030). « La 3 ralentit. » « En 2027, elle avait fait pareil au même stade. Tu avais réchauffé de deux degrés et noté que c'était reparti en un jour. »
- Nouveau : le conseiller rappelle au vigneron ses propres décisions et leurs résultats, sans donner de dose.
- Il faut : au moins trois millésimes de notes (roadmap, section 4).
- Aujourd'hui : InnoVint et Vinni, aux États-Unis, en anglais (roadmap). En français, pour une petite cave : personne trouvé.

**13. Le jumeau du millésime** (pari, en partenariat). Avant d'assembler, le vigneron demande comment la cuvée évoluerait avec dix pour cent de barrique en plus.
- Nouveau : une simulation nourrie par ses propres cuves.
- Il faut : des analyses de laboratoire, des capteurs, des modèles de recherche. C'est hors de portée de Sam seul, et proche de la ligne à ne pas franchir (section 7).
- Aujourd'hui : le CSIC espagnol construit des jumeaux numériques de la fermentation, encore en usine pilote ([Vinetur, février 2026](https://vinetur.com/en/2026020996087/spanish-scientists-use-artificial-intelligence-to-revolutionize-wine-fermentation-modeling.html)), et Tastry prédit des assemblages pour de gros volumes (roadmap).

**14. La mémoire de la cave transmise à la relève** (vers 2030). La fille de Christophe reprend le domaine. Elle demande pourquoi son père cueille toujours le haut en dernier, et entend sa réponse, dictée en 2028.
- Nouveau : trente ans de gestes disparaissent d'habitude à la retraite ; ici, ils ont été notés jour après jour.
- Il faut : le carnet tenu pendant des années, et quelques heures d'entretiens.
- Aujourd'hui : des outils interrogent les experts qui partent à la retraite dans les entreprises ([Université du Vermont](https://learn.uvm.edu/news/how-to-capture-knowledge-retiring-employees-ai/)). Pour la vigne : personne trouvé.

### Le collectif valaisan et les données

**15. La coopérative de données des caves** (vers 2030, en partenariat). Chaque cave voit où elle se situe (remplissage, part de visiteurs alémaniques, ventes après visite) par rapport aux autres, et aucune ne voit les chiffres de sa voisine.
- Nouveau : les données appartiennent aux caves ensemble, EnCave les garde et ne les vend pas.
- Il faut : 60 caves, un accord écrit, des moyennes sur cinq caves au moins, puis l'apprentissage fédéré (le modèle apprend chez chaque cave et les données n'en sortent pas).
- Aujourd'hui : des plateformes de recherche américaines le font pour des fermes ([arXiv](https://arxiv.org/abs/2609.01667), [arXiv](https://arxiv.org/abs/2511.15990)). Pour le vin : personne trouvé.

**16. L'administratif suisse entièrement préparé** (vers 2029). Le soir du pressoir, la déclaration de vendange est prête à partir des poids dictés. En janvier, le registre des traitements aussi. Le vigneron relit et signe.
- Nouveau : l'agent remplit lui-même les portails.
- Il faut : le carnet, un accès aux portails délégué par le vigneron, une signature humaine. Cette idée touche la référence (« pas de registre de cave »).
- Aujourd'hui : ChatGPT remplit des formulaires sur des sites où l'on est connecté, pour ses clients professionnels, et demande confirmation avant un acte qui engage ([OpenAI, 25.8.2026](https://help.openai.com/en/articles/6825453-chatgpt-release-notes)). Le canton a e-Vendanges ([vs.ch](https://www.vs.ch/fr/web/sca/controle-de-vendange-et-e-vendanges)), et l'annonce des produits phytosanitaires dans digiFLUX est prévue pour 2027, contestée au Parlement ([Vaud](https://vd.ch/fileadmin/user_upload/organisation/gc/fichiers_pdf/2022-2027/24_INT_101_TexteCE.pdf), [Parlement](https://www.parlament.ch/fr/services/news/Pages/2026/20260618121528000194158159026_bsf111.aspx)). Un agent pour ces portails suisses : personne trouvé.

### Les idées folles

**17. Les agents qui négocient entre eux** (pari). L'agent d'un restaurant bernois demande soixante bouteilles de Cornalin. L'agent de la cave répond dans la fourchette fixée par le vigneron (prix plancher, quantité par client) et passe la main au-delà.
- Nouveau : une vente entre professionnels sans échange d'e-mails.
- Il faut : le stock et les prix (rang 4), des règles écrites par la cave.
- Aujourd'hui : une étude montre que des agents vendeurs acceptent parfois un prix sous le coût et que des agents acheteurs dépassent leur budget ([arXiv](https://arxiv.org/abs/2506.00073)). Rien à construire avant d'avoir mesuré zéro échec de ce type sur nos propres tests.

**18. La cuvée des habitués** (pari). Deux cents clients fidèles reçoivent trois échantillons et disent lequel ils préfèrent. Le vigneron choisit son assemblage en le sachant, et la cuvée est vendue avant la mise en bouteille.
- Nouveau : la mémoire du goût sert avant la mise, plus seulement après.
- Il faut : l'idée 6 et une liste d'habitués. Le goût du vigneron doit rester le maître (section 7).
- Aujourd'hui : Australian Vintage a vendu en 2024 un vin dont les cépages ont été choisis par une IA et assemblés par ses œnologues ([AMI](https://ami.org.au/knowledge-hub/australian-vintage-unveils-australias-first-ai-curated-wine-blend/)).

**19. Le cep parrainé qui donne des nouvelles** (vers 2028). Une famille genevoise parraine cinquante ceps. Chaque mois, elle reçoit trente secondes de la voix du vigneron, une photo, la météo de sa rangée, puis l'invitation à vendanger.
- Nouveau : ces nouvelles ne coûtent rien au vigneron, elles sortent de son carnet.
- Il faut : le carnet, des photos, la newsletter (E13).
- Aujourd'hui : à Tourtemagne, un forfait à 500 CHF donne cinquante ceps à son nom, trois jours à la vigne et six bouteilles par an ([valais.ch](https://www.valais.ch/fr/savourer/activites/oenotourisme/experiences-autour-du-vin/devenez-proprietaire-de-vigne)). Des nouvelles tirées automatiquement du journal de la cave : personne trouvé.

## 5. Les paris qu'EnCave devrait prendre avant les autres

J'en retiens quatre, dans cet ordre, et j'en garde un en réserve. Deux règles valent pour tous. Aucun essai ne commence avant que la cave pilote soit en service (étape 1 de la roadmap). Et chaque essai tient en un week-end, avec ce qui est déjà en code.

### Pari 1 : la cave lisible, puis réservable, par les assistants

- **Pourquoi EnCave et pas un géant.** Un assistant sait lire le web, mais il ne connaît ni les créneaux libres de samedi ni le prix à jour d'une cave de Fully. EnCave les a, en trois langues, parce que la cave y tient son agenda. Je ne vois aucun géant aller chercher 343 caves valaisannes une par une.
- **Notre avantage.** La disponibilité en direct et la confiance de la cave, qui décide de ce qu'elle montre. L'architecture prévoit déjà d'exposer les outils d'EnCave en serveur MCP ([[architecture]]).
- **Essai 2027.** Avec la cave pilote, on pose vingt questions à trois assistants (ChatGPT, Claude, Gemini), du type « où goûter de la Petite Arvine à Fully samedi, en allemand ? ». On publie ensuite ses offres en données structurées sur sa page de réservation, et on repose les questions un mois plus tard. Coût : une journée d'agent, zéro franc.
- **Signal.** On continue si la cave est citée avec des informations justes dans au moins la moitié des réponses, contre moins d'un quart avant (H-33). Sinon, on refait le test chaque année sans rien construire. La réservation par un agent attend que 5 % des réservations en ligne d'une cave viennent d'un assistant (H-34).
- **Rangs.** C'est un nouveau canal du rang 2 (diffusion), à côté de la fiche Google (E9). Un point technique à régler : la protection contre les robots du module (H-22) bloquera aussi les bons agents, il faudra leur ouvrir une porte à part.
- **Fait le 18.12.2026 (D-112).** La page de réservation de chaque cave porte ses offres en schema.org et a son `llms.txt` ; l'origine « assistant IA » de chaque réservation en ligne est notée (H-34).
- **Revient à Sam.** Publier les offres d'une cave pour les machines ne change rien à la référence. Le guichet commun à toutes les caves (idée 2) la change : elle dit « pas de portail EnCave au départ ».

### Pari 2 : la mémoire du goût

- **Pourquoi EnCave et pas un géant.** Vivino sait ce que des millions de gens notent. Il ne sait pas ce que Mme Keller a aimé dans cette cave en juin, de la bouche du vigneron.
- **Notre avantage.** La réservation dit qui est venu, quand et dans quelle langue. La note après la visite existe déjà (E7), au micro.
- **Essai 2027.** Un week-end chez la cave pilote : après chaque visite, le vigneron dicte dix secondes (« les Keller ont aimé l'Arvine, pas le Cornalin »). La cave demande son accord de vive voix à chaque groupe (D-154).
- **Signal.** On continue si une note est dictée pour deux visites sur trois sans rappel (H-35), et si six visiteurs sur dix donnent leur accord (H-36). Plus tard, une relance qui cite le goût doit obtenir deux fois plus de réponses qu'un message général (H-37).
- **Rangs.** C'est la matière des rangs 3 et 4 (E12, E17), commencée dès le rang 1.
- **Revient à Sam.** Le goût d'une personne est une donnée personnelle de plus. La référence dit « données au strict nécessaire » : il faut son accord, et celui du visiteur, écrit clairement. Sam a dit oui à l'envoi du souvenir de dégustation (D-154) ; la relance d'achat reste à décider.

### Pari 3 : la voix du vigneron, dans la langue du visiteur

- **Pourquoi EnCave et pas un géant.** La traduction d'Apple est générale : rien ne dit qu'elle reconnaît « Combe d'Enfer », et elle ignore l'histoire de la cave. Les sommeliers IA parlent de tous les vins, aucun ne parle comme un vigneron de quatre hectares.
- **Notre avantage.** EnCave sait avant la visite qui vient et dans quelle langue, et le vigneron lui dicte déjà ses offres.
- **Essai 2027.** Un samedi avec des visiteurs alémaniques : traduction en direct avec le matériel que la cave ou Sam possède déjà (téléphone, écouteurs), et un lexique de la cave préparé par EnCave. Trois questions sur papier aux visiteurs à la sortie.
- **Signal.** On continue si plus de la moitié des groupes disent que ça les a aidés et si le vigneron veut recommencer (H-39). On arrête si le vigneron sent que l'outil casse la rencontre.
- **Rangs.** La suite est le sommelier écrit de la cave (idée 3), dans l'assistant E6, puis la voix.
- **Revient à Sam.** Cloner la voix d'un vigneron est un choix de vision : je propose un accord écrit, révocable, et l'annonce « voix générée par IA » à chaque écoute.

### Pari 4 : la mémoire de la cave

- **Pourquoi EnCave et pas un géant.** InnoVint et Vinni vendent un logiciel de cave en anglais. EnCave est déjà dans le téléphone du vigneron toute l'année, en français et en allemand.
- **Notre avantage.** Chaque année de notes rend la cave plus difficile à copier, et EnCave plus difficile à quitter. Le conseiller (idée 12), la bouteille qui raconte (8), le cep parrainé (19) et la transmission (14) sortent tous de ce même carnet.
- **Essai 2027.** Avant l'essai des vendanges 2028 prévu par la roadmap (H-28) : un vigneron, un week-end de travail en cave, des notes dictées à l'assistant existant, rangées telles quelles. La semaine suivante, il pose trois questions sur ses notes.
- **Signal.** On continue s'il dicte dix notes sans rappel, si la transcription fait moins d'une erreur gênante pour dix notes (H-38) et si les trois réponses sont justes.
- **Rangs.** C'est le pari de la roadmap (section 4), vu sur dix ans au lieu d'une vendange.
- **Revient à Sam.** La même question que la roadmap : le carnet remplace-t-il le « bureau complet » au rang 5 ?

### En réserve : la coopérative de données

Elle n'a de sens qu'avec 60 caves. D'ici là, un seul geste : dès cinq caves, un comparatif anonyme en retour de leurs chiffres (H-40). Les jumeaux, l'atlas du climat et les capteurs passent par un partenaire de recherche valaisan (Agroscope, Idiap, HES-SO), et prendre contact est une action au nom de Sam.

## 6. Ce que Sam doit apprendre pour être en avance

| Horizon | Compétence à bâtir | Ce que Sam pourra vendre |
|---|---|---|
| 2027 | Évaluations automatiques ; données lisibles par les machines et serveur MCP en lecture ; transcription d'un vocabulaire de métier | Rendre une PME visible et juste dans les assistants IA |
| 2028 | Agents qui écrivent chez un tiers (réserver) ; identité et permissions d'un agent inconnu ; défense contre les consignes cachées dans un message | Ouvrir un service aux agents sans se faire abuser |
| 2029 | Mémoire longue : ranger, corriger, oublier (nLPD) ; voix en temps réel ; suivi des coûts et des erreurs en production | Un assistant vocal de métier, mesuré |
| 2030 | Agents sur des tâches de plusieurs jours, avec points de contrôle ; modèles sur l'appareil | Déléguer un processus administratif entier |
| 2031 | Données partagées sans les trahir (moyennes, apprentissage fédéré) ; règles de négociation entre agents | La gouvernance des données d'une filière |

La compétence de 2027 est la plus vendable hors du vin : tout hôtel, restaurant ou artisan qui reçoit du public aura le même problème que les caves. Elle va dans le sens de H-14 et du double moteur (D-011), après 10 000 CHF par mois comme le dit la roadmap.

## 7. Les risques et la ligne à ne pas franchir

**Ce que l'IA ne fait pas chez EnCave.**
- Elle ne remplace pas la rencontre. La voix du sommelier ne joue jamais à la place d'un vigneron présent, et elle dit toujours qu'elle est une IA.
- Elle ne dicte pas le goût. La mémoire du goût sert à mieux raconter et à mieux relancer. Le jour où elle dit au vigneron quel vin faire, tous les vins se ressemblent et le terroir perd (garde-fou 1).
- Elle ne trahit pas une cave. Rien ne passe d'une cave à l'autre (D-049), rien n'est vendu, et un chiffre commun n'existe que sous forme de moyenne, avec l'accord écrit de chacune.
- Elle ne prescrit ni dose, ni traitement, ni diagnostic. L'œnologue décide (roadmap, section 4).
- Elle n'enregistre personne sans son accord, et la voix d'un vigneron lui appartient : accord écrit, révocable, arrêt à sa demande.

**Un nouvel intermédiaire.** Si les assistants deviennent la porte d'entrée, leurs éditeurs pourront faire payer le passage, comme les plateformes de réservation l'ont fait aux hôtels. Parade : la cave garde le lien direct avec son visiteur, sans commission, et EnCave publie dans des formats ouverts plutôt que chez un seul éditeur.

**Effet de mode.** OpenAI a lancé puis réduit son paiement dans la conversation en quelques mois (section 2). Parade : ne rien bâtir sur un protocole jeune. On tient des données propres et à jour, et on les branche sur le protocole qui a gagné.

**Dépendance aux modèles.** Les parades de la roadmap restent : évaluations automatiques, deux fournisseurs testés, un produit qui marche sans l'assistant.

**Agents malveillants.** Un agent inconnu peut envoyer de fausses réservations ou glisser des consignes dans un message. Parade proposée : l'assistant de la cave ne suit jamais une consigne lue dans un message. Les places sont déjà revérifiées à l'envoi (référence, section 11).

**Crise du vin.** La consommation mondiale de 2024 était la plus basse depuis 1961 ([bluewin, d'après l'OIV](https://www.bluewin.ch/en/news/global-wine-consumption-at-lowest-level-since-li.2655197)), et le Valais arrache des vignes (roadmap, section 6). Une cave qui coupe ses dépenses ne paiera pas pour une idée folle. Chaque pari doit donc aider à vendre du vin en direct, et se prouver en un week-end.

**Sam seul.** Dix-neuf idées pour une seule personne, c'est trop. Les paris se prennent dans l'ordre, un à la fois, et aucun ne passe avant la cave pilote.

## 8. Hypothèses nouvelles

À ajouter à [[hypotheses]] (statut : à tester).

| ID | Hypothèse | Comment on la teste |
|---|---|---|
| H-33 | Une cave dont les offres sont publiées pour les machines est citée plus souvent, et sans erreur, par les assistants IA. | 20 questions à 3 assistants, avant puis un mois après, pour la cave pilote : citée juste dans la moitié des réponses au moins, contre moins d'un quart avant. |
| H-34 | D'ici fin 2028, une part mesurable des réservations en ligne arrive par un assistant IA. | Noter l'origine de chaque réservation du module ; à 5 % chez une cave, on ouvre la réservation aux agents. |
| H-35 | Un vigneron dicte une note de goût de dix secondes après une visite. | Un week-end chez la cave pilote : note dictée pour 2 visites sur 3, sans rappel. |
| H-36 | Un visiteur accepte que la cave garde ce qu'il a aimé. | Pendant l'essai du souvenir (D-154), la cave demande l'accord de vive voix à chaque groupe et compte les oui : six sur dix. Ensuite, une case d'accord à part à la réservation, distincte de « recevoir des nouvelles » (E5.7). |
| H-37 | Une relance qui cite le goût du visiteur marche mieux qu'un message général. | Deux groupes de visiteurs d'une même cave : deux fois plus de réponses ou d'achats. |
| H-38 | La transcription comprend le vocabulaire de cave et l'accent valaisan. | 50 notes dictées par deux vignerons : moins d'une erreur gênante pour 10 notes. Le haut-valaisan se teste à part. |
| H-39 | La traduction en direct aide une dégustation au lieu de la gêner. | Un samedi, trois questions aux visiteurs alémaniques : plus de la moitié des groupes disent oui, et le vigneron veut recommencer. |
| H-40 | Les caves partagent des chiffres anonymes si elles reçoivent un comparatif en retour. | Proposer aux 5 caves pilotes : 4 acceptent par écrit. |
| H-41 | Un agent qui conduit un navigateur remplit la fiche d'une offre sur un portail, sans connexion technique. | Avec la cave pilote, en brouillon, sans publier : 9 champs justes sur 10, et la cave n'a plus qu'à relire. Vérifier d'abord que les conditions du portail le permettent. |

## 9. À trancher par Sam

1. **Le guichet pour les agents.** Veux-tu qu'EnCave devienne l'endroit que les assistants IA interrogent pour tout le vin valaisan ? C'est un annuaire pour machines, et la référence dit « pas de portail EnCave au départ ».
2. **Le goût des visiteurs.** Tranché en partie le 25.12.2026 : le souvenir de dégustation peut être envoyé au visiteur, avec son accord (D-154). Restent ouvertes la relance d'achat (E17) et le passeport du goût (idée 7). Question d'origine : acceptes-tu qu'une cave garde ce qu'un visiteur a aimé, avec son accord ? C'est une donnée personnelle de plus que le « strict nécessaire » de la référence.
3. **La voix du vigneron.** La traduction en direct, oui ou non ? Et la voix clonée d'un vigneron : jamais, ou avec un accord écrit et l'annonce « voix générée par IA » ?
4. **Le rythme.** Un week-end d'essai par pari en 2027, dans l'ordre de la section 5, après la mise en service de la cave pilote : d'accord ? Sinon, lequel passe en premier ?
5. **Les partenaires de recherche.** Veux-tu qu'on prépare une prise de contact avec Agroscope, l'Idiap ou la HES-SO Valais pour les idées trop grosses pour toi seul (jumeau de parcelle, atlas du climat) ? Le message partirait en ton nom.
