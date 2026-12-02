# Sources brutes des caves

## scan-2026-12-02.csv

Scan technique des sites de 258 caves du Valais, fourni par Sam le 2.12.2026 (séparateur `;`, fichier gardé tel quel). Colonnes : site, nombre d'avis Google (la note n'est remplie que pour 26 lignes), CMS, vente en ligne, paiements vus, dégustation, outil de réservation, newsletter, allemand, anglais, réseaux, bons cadeaux, club, carnotzet, Google Analytics.

« Non détecté » veut dire que le scan n'a rien trouvé sur le site, pas que la cave ne l'a pas.

## Ce qui en a été fait

Les données sont reportées dans [registre.csv](../registre.csv), dans des colonnes `scan_*` ajoutées à droite (une par colonne du scan, plus `scan_releve` et `scan_remarque`). Les colonnes de l'annuaire ne sont pas modifiées.

Choix (décidé par l'agent) : le scan enrichit le registre et les fiches existantes, sans créer de fiche `.md` par cave. Une fiche reste une recherche sourcée faite avec `/fiche-cave` ; 250 fiches sans recherche ne diraient rien de plus que le registre.

| Résultat | Lignes du scan |
|---|---|
| Rapprochées d'une cave du registre (212 caves, dont 2 doublons fusionnés) | 214 |
| Caves absentes de l'annuaire, ajoutées au registre (`source` = scan) | 25 |
| Commerces, caveaux ou cas ambigus, non ajoutés (liste plus bas) | 16 |
| Ignorées | 3 |
| **Total** | **258** |

Rapprochement : par domaine du site d'abord (186), puis par nom, chaque rapprochement par nom relu à la main (28). Les rapprochements douteux ont été rejetés plutôt que forcés.

7 des 9 fiches ont une ligne « Scan du 2.12.2026 » dans « Présence en ligne ». La Cave des Ponts et la Cave Jean Maret ne sont pas dans le scan.

## Points à vérifier

**Ignorées :** EnCave lui-même ; « Виноградник » (nom en cyrillique, 1 avis, pas de site) ; Del Genio Artisans Bouchers (boucherie).

**Doublons du scan :** Domaines Chevaliers (Sion avec site, et Salgesch sans site) ; Cave la Vignolle (Vétroz avec site, et Conthey sans site). La ligne avec site est gardée.

**Commerces, caveaux ou cas ambigus, non ajoutés au registre :**
- Château de Villa (Sierre) : restaurant et oenothèque, probablement pas un producteur.
- Arkanum (Salgesch) : hôtel du vin.
- Caveau de Saillon, Caveau de Chamoson, Caveau du Moulin Semblanet (Martigny) : caveaux.
- L'Oenothèque de Sion, Cave 23 Oenothèque (Fully), Quality Wine Shop (Fully), Vinothèque Nobilis (Sion) : commerces.
- La grappe (Sierre), Au Cœur des Vendanges (Sion) : probablement des commerces.
- Castle Vaas (Château de Vaas, Flanthey) : lieu de dégustation, producteur à confirmer.
- Cevins SA (Martigny) : négoce, producteur à confirmer.
- Weinwanderung Salgesch : sentier viticole.
- Caveau Mont d'Or (Sion, caveaumontdor.ch) : lien avec le Domaine du Mont d'Or (montdor.ch) à confirmer.
- « St -Pierre SA » (Sierre, saintgeorges.ch) : nom proche de la Cave St-Pierre (Chamoson, saintpierre.ch), mais commune et site différents.

**Rapprochements à confirmer :**
- Ozenit : rapprochée via la ligne « Le Caveau Saviésan » (Drône), dont le site est ozenit.ch.
- Varone Vins : rapprochée par le nom « Philippe Varone Vins SA » (sans site). La Cave Sophie Varone (Savièse) est traitée comme une autre cave.
- Caldelari Weinkellerei : le site du scan est salgesch.ch, le site de la commune. Les données « site » de cette ligne ne valent rien.
- Marius Pitteloud & Fils : Sion dans le scan, Martigny dans l'annuaire.

**Sites différents entre le scan et l'annuaire** (le scan a peut-être le site actuel) : Abbet-vins (abbet-vins.ch / .com), Adrian & Diego Mathier (mathier.com / mathier-shop.com), Château Constellation, Sélection Comby (comby-vins.ch / vins-comby.com), La Vignolle (cavelavignolle.ch / saveursetnature.ch), Julien Guillon, Cave des Tilleuls (fabiennecottagnoud.ch), Cave du Forum (universduvin.ch), Chevalier Bayard, Clos de Tsampéhro.

**Nouvelles caves à confirmer :** les 25 ajoutées viennent du scan seul (nom et commune tels quels). La Cave de Tourbillon a un site sans rapport dans le scan (leaddevcorps.com) : il n'est pas repris.

## Effets ailleurs

- Les fiches gardent leur `sources_maj` (date de la dernière recherche web) : le scan est daté dans sa propre ligne.
- `docs/carte-caves.md` est régénérée (`python3 scripts/carte.py`) parce qu'elle se calcule sur le registre : 368 caves au lieu de 343. Les 25 nouvelles n'ont pas les colonnes de l'annuaire (langues, liens des réseaux) : la carte les compte « sans réseaux » et « sans allemand » à tort. Les colonnes `scan_instagram`, `scan_facebook` et `scan_allemand` donnent la vraie réponse.
