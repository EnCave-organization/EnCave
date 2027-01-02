---
type: strategie
auteur: agent tech-lead
date: 2026-12-16
horizon: décembre 2026 à fin 2031
statut: proposition, à relire par Sam
---

# EnCave sur 5 ans (2027 à 2031)

> Demandée par Sam le 16.12.2026. Ce document ne remplace pas la référence produit ([[produit/reference-encave]], D-036) : il place ses rangs dans le temps, chiffre le revenu et range les idées de Sam. Les années sont des horizons indicatifs, pas des deadlines (garde-fou 7). On passe d'une étape à la suivante quand la porte est franchie, pas quand l'année change.

## 1. En une page

**Recommandation.** EnCave reste au centre : un abonnement de réservations pour les caves, vendu d'abord en Valais, puis à Vaud, puis dans le reste de la Suisse (D-149, jalons dans [[produit/jalons-suisse]]). Tout le reste (sites, ateliers, LinkedIn de Sam) sert à vendre cet abonnement ou attend qu'il marche. Le pari IA de long terme est un **carnet de cave à la voix** pour le vigneron. On le teste petit, pendant une vendange, avec trois caves déjà clientes, et il ne devient un produit que si elles s'en servent.

**Pourquoi ce chemin.** Le Valais compte 343 caves, dont 319 font de l'œnotourisme ([[carte-caves]]). L'objectif de 10 000 CHF par mois demande environ 60 caves payantes : c'est 19 % des caves qui accueillent, mais 43 % des 141 sites qui annoncent des dégustations. C'est faisable, et serré. Vaud vient juste après (D-149), une fois 25 caves payantes en Valais. Si le Valais plafonne avant, Sam tranche (section 8, question 3).

**Le chiffre visé chaque année (fin d'année, revenu brut mensuel des abonnements)**

| Fin | Caves payantes | Revenu par mois |
|---|---|---|
| 2027 | 15 | ~1 900 CHF |
| 2028 | 35 | ~5 600 CHF |
| 2029 | 60 | ~10 800 CHF |
| 2030 | 80 | ~15 400 CHF |
| 2031 | 100 | ~20 000 CHF |

**Le calcul.** Les 5 caves pilotes paient la moitié à vie (D-093), environ 70 à 80 CHF en moyenne, soit 350 CHF par mois (arrondi bas). Elles sont gratuites pendant le pilote : ces 350 CHF ne comptent qu'une fois la porte du rang 1 franchie. Les autres paient le prix plein (D-092). Je suppose deux caves sur trois en formule Cave (190 CHF) et une sur trois en Essentiel (90 CHF), soit environ 157 CHF en moyenne, qui monte avec Domaine (390 CHF) une fois le rang 2 construit :
- 2027 : 350 + 10 × 157 = 1 920 CHF.
- 2028 : 350 + 30 × 175 = 5 600 CHF (premières caves en Domaine).
- 2029 : 350 + 55 × 190 = 10 800 CHF.
- 2030 : 350 + 75 × 200 = 15 350 CHF.
- 2031 : 350 + 95 × 205 = 19 830 CHF.

Le calcul du coordinateur (55 caves à 190 CHF) tient seulement si toutes les caves prennent la formule Cave. Avec un mélange réaliste, il en faut 60 à 65. Ces chiffres restent des hypothèses (H-16, H-26) : aucune cave n'a encore payé. Sans la formule Domaine, 100 caves font environ 15 300 CHF, pas 20 000 ([[produit/preparer-la-suisse]], D-150).

## 2. Les étapes

Chaque étape reprend les rangs de la référence (section 5). Les horizons sont indicatifs.

### Étape 1 : prouver (décembre 2026 à fin 2027)

- **Objectif :** une cave pilote, puis 5 caves qui paient et utilisent l'agenda chaque semaine.
- **On construit :** hors du pack et des correctifs du test de Sam, rien de neuf avant les retours de la première cave ; puis les blocs de la v2, chacun à son signal, d'abord la vente de bouteilles après la visite, puis l'alerte sur le téléphone ([[produit/v2]], D-181, D-188). Le reste du rang 1 (E1 à E8) est en code, à quelques restes près, listés dans [[progression]]. On le met en vrai : Brevo pour de vrais visiteurs, Stripe en réel, les e-mails des caves par transfert quand une cave le demande (E6.1, D-178), le jeu de 100 demandes, compté à l'usage (H-21, D-147), puis les écarts trouvés chez la cave pilote.
- **Ça rapporte :** 15 caves et environ 1 900 CHF par mois en fin d'étape, plus 2 ou 3 sites (section 3).
- **Sam apprend :** vendre un logiciel à une cave, faire passer une IA du test au réel avec des évaluations, tenir un service en production. C'est ce qu'il revendra ensuite.
- **Porte :** 5 caves payantes, actives chaque semaine pendant 8 semaines de suite (porte du rang 1 de la référence). Elle ouvre le rang 2, comme dans la référence.
- **Plan B :** si 6 mois après la première cave pilote il y a moins de 5 caves actives, on arrête de coder. Sam fait 15 visites de caves pour comprendre pourquoi. Si le blocage est le prix, on teste une offre petite cave (D-094). Si c'est l'usage, on réduit le produit à l'agenda et au lien de réservation.

### Étape 2 : vendre en Valais (2028)

- **Objectif :** 35 caves, et le rang 2 qui rend EnCave difficile à quitter.
- **On construit :** le rang 2, dans l'ordre que donnera la cave pilote : fiche Google (E9), portails locaux (E10), puis GetYourGuide et Winalist (E11). La formule Domaine se vend à ce moment. Le back-office passe en allemand (principe 4 de la référence) dès que deux caves du Haut-Valais s'engagent par écrit (D-150).
- **Ça rapporte :** environ 5 600 CHF par mois.
- **Sam apprend :** les connecteurs vers des plateformes tierces et la vente par les associations de caves (Coteaux de Sierre, 33 caves ; Chamoson, 25 ; Salquenen, 23 : [[ecosysteme]]).
- **Porte :** celle du rang 2 dans la référence (une cave publie sur 3 canaux sans ressaisie, 15 caves payantes), et 80 % des caves encore là 3 mois après leur premier paiement (H-12).
- **Plan B :** si les portails n'ouvrent aucune connexion, on garde la fiche Google et la fiche prête à envoyer, et Domaine reste « Bientôt ». Si la croissance plafonne sous 25 caves, Sam décide d'ouvrir Vaud ou non (H-26, section 8).

### Étape 3 : devenir la référence (2029)

- **Objectif :** 60 caves et 10 000 CHF par mois.
- **On construit :** le rang 3 (E12 fichier visiteurs, E13 newsletter, E14 événements, E15 bons cadeaux), vendu en partie en options (D-092). Vaud, une fois sa propre porte franchie (25 caves payantes en Valais, dont trois inscrites sans aide), avec un registre des caves par région et une page d'accueil adaptée (les caves vaudoises ont les mêmes besoins ; les Caves ouvertes vaudoises ont compté environ 80 000 visites en 2025, [La Télé](https://latele.ch/articles/80-000-visites-lors-des-caves-ouvertes-vaudoises)).
- **Ça rapporte :** environ 10 800 CHF par mois.
- **Sam apprend :** faire travailler des agents sur la relation client (newsletters, relances) dans le respect de la nLPD et de la loi sur l'alcool. C'est la compétence la plus revendable hors du vin.
- **Porte :** 60 caves payantes, au moins une campagne par trimestre chez la moitié d'entre elles, et Sam qui tient le support en moins d'une heure par cave et par trimestre (H-31).
- **Plan B :** si le support dépasse ce temps, on gèle les nouveautés pendant un trimestre et on automatise ce qui revient le plus souvent (aide intégrée, assistant pour les caves). Si le revenu stagne sous 8 000 CHF, on n'ajoute pas de rang : on vend mieux ce qui existe.

### Étape 4 : le vin, pas seulement les visites (2030 à 2031)

- **Objectif :** 80 puis 100 caves, 15 000 à 20 000 CHF par mois, et un deuxième produit si le carnet de cave a marché.
- **On construit :** le rang 4 (E16 boutique, E17 relance d'achat, E18 statistiques). Le rang 5 change de contenu si Sam le décide (section 4) : un carnet de cave à la voix à la place d'un « Vitisoft suisse » de factures et de stock, un marché déjà occupé (Cepaos, Bexio, logiciels de cave suisses).
- **Ça rapporte :** environ 15 400 CHF par mois fin 2030, environ 20 000 CHF fin 2031, plus le carnet en option (H-29).
- **Sam apprend :** un assistant vocal fiable sur des données métier, avec des règles de sécurité écrites et mesurées. C'est la compétence « agents IA » la plus rare et la plus chère.
- **Porte :** des ventes de vin attribuées à une relance EnCave (porte du rang 4), et pour le carnet, les critères de la section 4.
- **Plan B :** à 20 000 CHF, on s'arrête de grandir (garde-fou 6). Au-delà, il faudrait un employé pour le support. Si le carnet de cave ne prend pas, on le retire et EnCave reste un outil de réservation et de relation client, ce qui suffit à l'objectif.

## 3. Les revenus à côté de l'abonnement

| Idée | Position | Raison |
|---|---|---|
| Sites pour les caves | Garder, petit | Sert à vendre l'abonnement |
| E-commerce | Refuser | Alcool, livraison, déjà là |
| Marque de Sam | Garder comme canal | LinkedIn, D-098 |
| Formations, masterclass | Reporter | Ateliers vin d'abord |
| Vendre des données | Refuser | Sous-traitant, nLPD |
| Missions IA hors vin | Reporter | Après 10 000 CHF |

**Sites.** Je confirme l'avis du coordinateur, avec deux réserves. D'abord, la cible est petite : 29 caves sur 343 n'ont pas de site ([[carte-caves]]). Le vrai marché, ce sont les sites vieillis, et là Sam devient une agence, avec des retouches sans fin. Ensuite, le prix du marché est bas : un revendeur romand affiche un site vitrine à 890 CHF et une boutique à 1 490 CHF ([webromand.ch chez Infomaniak](https://www.infomaniak.com/fr/creer-un-site/professionnel/nos-agences-partenaires/23617)). Ma proposition : un **« site de cave EnCave »** construit à partir de ce qui est déjà dans l'application (offres, photos, textes traduits en allemand et en anglais, module de réservation), sur un modèle unique, à **1 500 CHF** avec 12 mois d'abonnement Cave. Pas de sur-mesure, pas plus d'un site par mois. Ça touche la référence (« pas de site web à la place de ceux de la cave ») : pour une cave sans site, il ne remplace rien, mais Sam doit le dire (question 2).

**E-commerce.** Refusé. Le petit échantillon lu montre que 75 % des caves ont déjà une boutique ([[etude-marche-2026-12]]). Vendre de l'alcool en ligne oblige à contrôler l'âge (16 ans pour le vin), et seuls 8 % de 115 boutiques testées par Addiction Suisse le faisaient ([Radio Lac](https://www.radiolac.ch/actualite/suisse/encore-trop-de-ventes-illegales-dalcool-a-des-jeunes/), [OFDF](https://www.bazg.admin.ch/fr/spiritueux-interdictions-commeriales)). S'y ajoutent la livraison et la TVA. Le rang 4 se branche sur les boutiques existantes (WooCommerce d'abord).

**Marque de Sam.** Oui, comme canal, ce qui est déjà décidé (D-098). Le LinkedIn de Sam raconte comment on construit une entreprise avec des agents. Une marque « Sam » séparée d'EnCave (site, produits à son nom) diviserait le peu de temps disponible.

**Formations et masterclass.** Les ateliers « IA pour vignerons » restent un outil de prospection (H-05), gratuits ou à petit prix, avec une association de caves. Une formation payante attend 20 caves clientes : on aura alors de vrais exemples à montrer. Repère de prix déjà noté : ateliers PME en Suisse romande de 800 à 2 900 CHF (D-011).

**Données.** EnCave traite les données des visiteurs pour le compte des caves (référence, section 12). Les revendre est exclu. Un baromètre anonyme de l'œnotourisme valaisan (taux de remplissage, part de visiteurs alémaniques) pourra servir de vitrine auprès de Swiss Wine Valais à partir de 60 caves, avec l'accord des caves, sans en faire un revenu.

**Missions IA hors vin.** D-011 prévoit un « double moteur » (le service aux caves et la compétence de Sam). Je le garde, mais après 10 000 CHF par mois : avant, chaque mission prend des heures au seul produit qui peut atteindre l'objectif.

## 4. Le pari IA à long terme : le carnet de cave à la voix

### Ce que dit le marché (recherche du 16.12.2026)

- **Logiciels de vinification avec IA, aux États-Unis.** InnoVint a lancé en 2026 un assistant qui crée des ordres de travail à la voix ou par écrit et lit les analyses manuscrites prises en photo ([InnoVint](https://www.innovint.us/insight/intelligent-winery-workflows-powered-by-ai/), [Wine Industry Advisor](https://wineindustryadvisor.com/2026/06/15/innovint-intelligent-winery-workflow-powered-by-ai/)). Vinni vise les petites caves : suivi des cuves, relevés de fermentation saisis à la main ou par une phrase, assistant basé sur Claude, 99 $ par mois, pensé pour les déclarations fiscales américaines ([itsvinni.ai](https://itsvinni.ai/)). Les deux sont en anglais, sans adaptation suisse.
- **Capteurs de fermentation.** Ils existent (Winegrid chez Enartis : densité, température, niveau, une mesure toutes les 30 minutes, [fiche](https://www.enartis.com/wp-content/uploads/2024/03/WINEGRID-datasheet-WP1100_pol_EN.pdf)), mais restent rares : l'institut australien du vin note que la plupart des caves mesurent encore la densité à la main ([AWRI](https://www.awri.com.au/wp-content/uploads/2020/09/Nordestgaard2020-TechHistoryOpportunity-Part2.pdf)). Aucun prix public trouvé.
- **Correction d'un point dit à Sam.** Fruition Sciences ne suit pas la fermentation : l'entreprise mesure le flux de sève et le stress hydrique de la vigne ([Bloomberg](https://www.bloomberg.com/news/articles/2019-09-26/fruition-science-360viti-gadgets-take-guesswork-out-of-winemaking), [CORDIS](https://cordis.europa.eu/article/id/88462-sensors-and-software-to-monitor-fermentation-realtime)).
- **Assemblage par l'IA.** Tastry analyse la chimie des vins et prédit les assemblages qui plairont, autour de 370 $ par échantillon en laboratoire ([Wine Industry Advisor](https://wineindustryadvisor.com/2024/01/12/intuitive-wine-blending-software-powered-by-ai/)). C'est fait pour les gros volumes américains.
- **En Suisse.** Agroscope publie Agrometeo, des modèles de prévision des maladies de la vigne à partir de la météo ([Agroscope](https://www.agroscope.admin.ch/en/plant-protection-in-viticulture)), sans IA générative trouvée. Le canton fournit e-Vendanges pour la fiche de cave et le contrôle de vendange ([vs.ch](https://www.vs.ch/fr/web/sca/controle-de-vendange-et-e-vendanges)). Cepaos couvre la traçabilité et cite la Suisse parmi ses pays ([Capterra](https://www.capterra.co.uk/software/1103344/cepaos)).
- **Ce que je n'ai pas trouvé :** un assistant vocal en français ou en allemand pour le vigneron d'une petite cave, qui rassemble météo, notes de cuve et dégustations. Le seul exemple de voix à la cave est un vigneron d'Arizona qui fait ses conversions à la voix ([Vinetur](https://www.vinetur.com/en/20260506100266/arizona-winemakers-turn-to-ai-for-routine-tasks.html)). Le créneau semble libre en Suisse romande, mais l'absence de résultat ne prouve pas l'absence d'acteur : à revérifier avant de construire.

### Où EnCave a un avantage

1. Le vigneron parle déjà à l'assistant d'EnCave, au micro (E6.7, E6.8). Un carnet de cave réutilise la même voie : dictée, transcription par Voxtral, lecture par le modèle choisi via OpenRouter (Mistral 5 Flash à l'essai, D-129).
2. EnCave connaît le vigneron en français et en allemand, et sera dans son téléphone tous les jours de l'année grâce aux réservations. Un outil de vinification seul ne sert que deux mois par an.
3. Sam est à Fully, au milieu des caves. Les concurrents sont américains.

### La porte d'entrée la plus simple

Un **carnet de cuve à la voix**, sans capteur et sans déclaration officielle. Le vigneron dit « cuve 3, densité 1040, 18 degrés, ça sent un peu le soufre » ; EnCave l'inscrit dans le journal de la cuve 3, avec la date et la météo du jour (MeteoSwiss ou Agrometeo). Il demande « où en est la 3 ? » et reçoit la courbe et ses dernières notes. Une règle simple, écrite et testée, signale une densité qui ne baisse plus depuis 48 heures.

Ce que le carnet ne fait pas : donner une dose de sulfite, un traitement ou un diagnostic. L'IA rappelle ce qui a été dit et calcule ; l'œnologue décide. C'est la même règle que pour les réservations (« l'IA propose, la cave décide »), plus stricte parce qu'une erreur abîme une cuve entière.

### À quel moment

- **Vendanges 2028 au plus tôt** (étape 2, seulement si la porte de l'étape 1 est franchie, et après l'essai du souvenir de dégustation, D-150, D-154) : essai gratuit avec 3 caves clientes, une page dans l'application, deux semaines de travail au plus.
- **Porte :** au moins 2 caves sur 3 dictent 3 notes par cuve et par semaine pendant la fermentation, et demandent à le garder (H-28).
- **2030 à 2031** (étape 4) : option payante, 30 à 50 CHF par mois (H-29), puis peut-être des capteurs, si des caves en ont déjà.

### Comment ça s'articule avec D-036

La référence dit : « pas de registre de cave, de traçabilité ni de comptabilité : d'autres logiciels suisses le font ». Un carnet de cuve n'est pas le registre officiel : il ne remplace ni e-Vendanges ni la comptabilité de cave. Mais il en prend le chemin, et une cave demandera vite « et ça peut remplir ma fiche de cave ? ». Je recommande donc à Sam de décider deux choses : (1) ouvrir un essai « carnet de cave » hors des rangs, limité à une vendange ; (2) si l'essai passe sa porte, remplacer le contenu du rang 5 (« bureau complet » : factures, stock, comptabilité) par le carnet du vigneron. La règle « pas de registre officiel ni de comptabilité » resterait vraie.

## 5. La technique sur 5 ans

La pile ne change pas (D-040) : Next.js sur Vercel et Postgres chez Neon, à Francfort, l'IA par OpenRouter. On ajoute seulement ce qu'une étape exige.

**Avant la première vraie cave (étape 1)**
- Vercel Pro (D-041) et le plan payant de Neon, pour que la base ne s'endorme plus ([[architecture]]).
- Copie chiffrée de la base chaque nuit (en place depuis le 25.12.2026), et un essai de restauration à la main avant la cave pilote (à faire).
- Lecture des messages des visiteurs dans l'UE : fait, par l'adresse européenne d'OpenRouter (D-129).
- Le jeu de 100 demandes réelles, réuni à l'usage (H-21, D-147), devient une **évaluation automatique** : chaque changement de prompt ou de modèle la repasse, et le score est noté dans la PR.
- Contrat de sous-traitance (nLPD) et conditions générales : en ligne (D-159), à faire relire par un juriste.

**15 à 35 caves (étape 2)**
- Back-office en allemand, si deux caves du Haut-Valais s'engagent par écrit (D-150).
- Coût de l'IA suivi par cave, avec un plafond qui coupe l'assistant avant une facture surprise (H-32).
- Journal des erreurs en production et alerte à Sam.
- WhatsApp Cloud API (compte Meta d'EnCave, D-065), puis OAuth Google et Microsoft si l'iCal ne suffit pas (H-24).

**60 caves et plus (étapes 3 et 4)**
- Un deuxième fournisseur de modèle testé sur les mêmes évaluations, prêt à remplacer le premier par une variable (c'est déjà le cas pour les modèles, D-059).
- Un audit de sécurité externe (payant, donc à Sam) avant 60 caves.
- Les outils d'EnCave exposés en serveur MCP (déjà prévu dans l'architecture), utile pour le carnet de cave et revendable.
- Le carnet de cave : des lignes datées par cuve dans Postgres suffisent. Pas de base spéciale pour les séries temporelles avant des capteurs réels.

**Ce qu'on ne fait pas :** application native, micro-services, modèle entraîné maison, réglage fin d'un modèle tant que les évaluations ne montrent pas qu'un prompt ne suffit pas, cache partagé entre caves (D-049).

## 6. Risques majeurs et parades

**Sam seul, à côté d'un emploi.** C'est le risque n° 1 : la vente et le support ne se délèguent pas aux agents comme le code. Parades : vérifier le contrat de travail avant la première facture ; une porte par étape, pas de rang lancé sans elle ; mesurer le temps de support (H-31) ; fixer à l'avance le seuil où Sam réduit son emploi (question 4).

**Crise du vin en Valais.** Le rendement brut de la viticulture valaisanne est estimé à 110 millions de francs en 2025, 28 % sous la moyenne de dix ans ([vs.ch](https://www.vs.ch/documents/d/sca/rapport-rendement-brut-2025-pdf)). La Confédération et le canton financent l'arrachage de vignes en 2026 et 2027 ([vs.ch](https://www.vs.ch/web/sca/aides-arrachage)). Des caves vont couper toute dépense. En face, la consommation totale a baissé de 3,3 % en 2025, mais le vin suisse a gagné deux points, à 37,5 % du marché ([swissinfo](https://www.swissinfo.ch/eng/various/consumption-of-swiss-wine-increases-despite-declining-market/91289904)). Parades : vendre EnCave comme un outil de vente directe (des visiteurs qui achètent au caveau), garder Essentiel à 90 CHF, chiffrer chez la cave pilote les ventes après visite.

**Outils de réservation généralistes.** bookingkit est affiché de 49 à 99 € par mois plus des frais par réservation ([Capterra](https://www.capterra.com/p/148805/Booking-System-for-Leisure-Activity-Providers/pricing/)), Regiondo a une formule gratuite ([xpay](https://www.xpay.sh/saas-pricing/regiondo-software)), et Swiss Wine Tour regroupe depuis 2022 les activités œnotouristiques des six régions suisses ([communiqué](https://www.agirinfo.com/fileadmin/agir/Medias/Communique_de_presse/2022/05/24052022_CP_Swiss_Wine_Promotion_Reservez_vos_activites_oenotouristiques.pdf)). Parades : sans commission, en français et en allemand, branché sur les portails valaisans (rang 2), un assistant qui répond aux e-mails, et Sam sur place. Swiss Wine Tour devient un canal à alimenter (E10).

**Dépendance aux modèles d'IA.** Prix, qualité ou disponibilité peuvent changer du jour au lendemain. Parades : évaluations automatiques, deux fournisseurs testés, modèle choisi par une variable, et le produit qui marche sans l'assistant (référence, section 11).

**Erreur de l'IA chez un client.** Une réponse fausse à un visiteur ou une note de cuve mal comprise coûte la confiance d'une cave. Parades : mode brouillon par défaut, places revérifiées à l'envoi, et pour le carnet aucune recommandation œnologique.

**Marché trop petit.** 60 caves en Valais demandent une part forte des caves qui accueillent. Parade : Vaud en deuxième région (D-149) ; si la croissance plafonne avant 25 caves, Sam tranche (H-26).

## 7. Hypothèses nouvelles

À ajouter à [[hypotheses]] (statut : à tester).

| ID | Hypothèse | Comment on la teste |
|---|---|---|
| H-26 | 60 caves payantes sont atteignables en Valais seul. | Après 12 mois de vente active, moins de 25 caves : Sam décide d'ouvrir Vaud ou non (D-149). |
| H-27 | Une cave sans site ou au site vieilli achète un « site de cave EnCave » à 1 500 CHF avec 12 mois d'abonnement. | Proposer à 5 caves ; au moins 2 oui. |
| H-28 | Un vigneron dicte ses notes de cuve à la voix pendant la fermentation si c'est aussi simple qu'un message vocal. | Vendanges 2028, 3 caves : au moins 2 dictent 3 notes par cuve et par semaine et veulent garder l'outil. |
| H-29 | Une cave paie 30 à 50 CHF de plus par mois pour le carnet de cave. | Après H-28, proposer l'option payante aux caves de l'essai ; 2 sur 3 la prennent. |
| H-30 | Le LinkedIn de Sam amène au moins une demande de mission IA par trimestre dès 2028. | Noter l'origine de chaque demande ; pas de demande en 4 trimestres : LinkedIn ne sert qu'à vendre EnCave. |
| H-31 | Sam tient 60 caves seul, avec moins d'une heure de support par cave et par trimestre. | Journal du support dès la cave pilote ; au-dessus, gel des nouveautés et aide intégrée. |
| H-32 | Le coût de l'IA reste sous 10 % de l'abonnement de chaque cave. | Coût OpenRouter suivi par cave chaque mois ; au-dessus, modèle moins cher ou plafond d'usage. |

## 8. À trancher par Sam

1. **Carnet de cave.** Ouvre-t-on un essai gratuit avec 3 caves aux vendanges 2028, et, s'il réussit, le carnet remplace-t-il le « bureau complet » au rang 5 ? (Ça revient sur une partie de D-036.)
2. **Sites.** Acceptes-tu le « site de cave EnCave » à 1 500 CHF avec 12 mois d'abonnement, sur un modèle unique, un site par mois au plus ? La référence disait « pas de site web » ; pour une cave sans site, ce site ne remplace rien.
3. **Vaud.** Tranché : Vaud est la deuxième région (D-149). Reste ouvert : si le Valais plafonne sous 25 caves, ouvre-t-on Vaud quand même ?
4. **Ton temps.** Combien d'heures par semaine peux-tu donner, et à quel revenu stable réduis-tu ton emploi (par exemple 6 000 CHF par mois pendant 6 mois) ?
5. **Missions IA hors vin.** D'accord pour les refuser jusqu'à 10 000 CHF par mois d'abonnements ?
