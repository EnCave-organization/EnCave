---
type: produit
maj: 2026-12-29
---

# La suite EnCave : roadmap et backlog

> Pour garder la trace de l'idée de Sam (29.12.2026) : « un agent encaveur, un agent œnologue à travers un système », « les réservations c'est la porte d'entrée ». Rien n'est codé ni promis à une cave (D-191).
> L'analyse complète : [La suite EnCave, en détail](https://claude.ai/artifact/RaSurWGja4VY8PgYnH5Nvt). La vision : [le doc](https://claude.ai/artifact/KPk8evCxhEj6FHHiprk4Zq). La vidéo est dans les fichiers du projet, `suite-encave/video/`.

**L'idée en une phrase :** relier la cuve à celui qui la boira. EnCave connaît les visiteurs d'une cave ; les logiciels de cave connaissent les cuves ; personne ne fait encore le lien, à notre connaissance.

## Où ça se place
1. **La v1**, la réservation et l'agent du bureau : la porte d'entrée.
2. **La v2**, la vente de bouteilles après la visite ([[produit/v2]]).
3. **La suite**, les agents de la cave : cette page. La première visite peut se faire tout de suite, à la main ; le code passe après la première cave en service.

## La roadmap, étape par étape
Chaque étape a une porte. Si elle ne s'ouvre pas, on s'arrête là.

| Étape | Ce que la cave y gagne | On passe à la suite si |
|---|---|---|
| 1. La visite | Rien à installer : trois photos de vraies pages, une cuve difficile à vendre | La cave accepte, et l'essai est fait à la main |
| 2. L'inventaire | Une photo du carnet devient la liste des cuves, puis un brouillon d'inventaire | 9 informations sur 10 sont justes sur de vraies pages, et le vigneron veut le garder (H-56) |
| 3. La cuve promise | Des visiteurs réservent des bouteilles avant la mise | Deux caves reçoivent chacune au moins 30 bouteilles promises (H-55) |
| 4. La voix de tous les jours | Le vigneron dicte, le carnet se tient | Il dicte encore après trois semaines |
| 5. Le dossier de l'œnologue | Une page prête avant chaque passage de l'œnologue | Un œnologue du Valais a validé les calculs et trouve la page utile |
| 6. La vigne | Les travaux et les parcelles dans le même carnet | Une cave le demande |

L'inventaire se fait au 31 décembre et se communique au plus tard le 31 janvier (ordonnance fédérale sur le vin, [article 34d](https://www.fedlex.admin.ch/eli/cc/2007/833/fr#art_34_d), version du 1er janvier 2026 ; [même délai chez le Contrôle suisse du commerce des vins](https://www.cscv-swk.ch/faq/bases-et-informations-generales)). Janvier est donc le bon moment pour la première visite.

## Le backlog
États : **essayé** sur des exemples inventés, **à essayer** avec une vraie cave, **attend un accord**, **idée** gardée pour plus tard.

### L'encaveur
| Fonction | État | Ce qu'il faut |
|---|---|---|
| Lire une page du carnet en photo | essayé | De vraies pages, une vraie écriture |
| Montrer les trous et poser la question | essayé | Une vraie cave |
| Préparer le brouillon d'inventaire, que la cave déclare elle-même | essayé | Un vigneron qui le compare à sa déclaration |
| Dicter un travail de cave (« j'ai soutiré la cuve 4 ») | essayé par écrit | Une vraie voix, dans le bruit de la cave |
| Rappeler un travail oublié | idée | L'étape 4 réussie |
| Remplacer la comptabilité officielle | attend un accord | Le Contrôle suisse du commerce des vins, avant tout usage |

### La cuve et les visiteurs
| Fonction | État | Ce qu'il faut |
|---|---|---|
| Choisir les visiteurs à qui parler d'une cuve | à essayer | Leur accord, et la relecture d'un juriste |
| Réserver des bouteilles avant la mise, sans payer | à essayer | Une cuve, une date de mise, un prix fixé par la cave |
| Suivre sa cuve jusqu'à la mise | à essayer | Une cuve promise |
| Payer à la réservation | attend un accord | Un juriste, puis les premières promesses tenues |
| Décider la mise d'après les bouteilles promises | idée | Un millésime suivi |
| Le jury des bouches : les goûts des visiteurs aident l'assemblage | idée | Assez d'avis pour qu'ils veuillent dire quelque chose |

### L'œnologue
| Fonction | État | Ce qu'il faut |
|---|---|---|
| Ranger les analyses de labo par cuve | à essayer | De vrais bulletins d'analyse |
| Préparer la page du prochain passage de l'œnologue | à essayer | Un œnologue du Valais |
| Calculer une dose | attend un accord | Un œnologue valide chaque formule ; l'agent ne décide jamais seul |
| Un œnologue suit plus de caves avec le même outil | idée | L'étape 5 réussie |
| Le contradicteur, et l'agent qui note ses erreurs | idée | Un millésime suivi |

### Entre caves
| Fonction | État | Ce qu'il faut |
|---|---|---|
| L'essai du millésime, comparé entre caves | idée | Une dizaine de caves et leur accord |
| La bourse muette du vin en vrac | idée | Un avis de droit |
| La vigne, les parcelles et les traitements | idée | Une cave qui le demande |

## Ce qu'on ne refait pas
- **Un logiciel de cave complet.** Valvin, en Valais, suit déjà les cuves sur téléphone. Un partenariat est possible : les contacter revient à Sam.
- **Un œnologue IA seul.** Il en existe déjà en anglais (Vinni, Winemaker AI, InnoVint).

## On s'arrête si
- les photos demandent plus de corrections qu'une saisie à la main ;
- les visiteurs ne promettent pas de bouteilles, même pour une cuve qui leur a plu ;
- le vigneron cesse de dicter après la nouveauté.

## Ce qui revient à Sam
- La cave de la première visite, avant le 31 janvier.
- Contacter ou non Valvin, un œnologue, le Contrôle suisse du commerce des vins.
- Lever « pas de registre de cave » dans la référence, si l'étape 2 réussit.

**Tenir cette page à jour :** une idée nouvelle entre dans le backlog avec son état et ce qu'il faut pour la prouver. Après chaque essai, changer l'état ici et sur la [roadmap en ligne](https://claude.ai/artifact/D46mfqZDHntEyEGGpUEEg9).
