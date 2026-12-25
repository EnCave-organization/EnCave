---
type: carte
version: v2
maj: 2026-12-25
---

# L'écosystème d'une cave du Valais

> Écrit le 2.12.2026, mis à jour le 25.12.2026 pour le gestionnaire de réservations ([[produit/reference-encave]], D-036). La référence décrit le produit ; ce fichier décrit le monde où il se branche : clients, canaux, outils, portails.
> Ce qui est chiffré vient de nos sources ; le reste est marqué `inconnu`. Seul retour direct d'une cave : Julien, Maison Gilliard.

## Le schéma

```mermaid
flowchart LR
  subgraph Clients
    P[Particuliers romands]
    A[Particuliers alémaniques]
    R[Restaurants et cavistes]
    T[Touristes de passage]
  end
  subgraph Canaux
    CV[Caveau, visites, dégustations]
    S[Site et boutique en ligne]
    M[Mails et téléphone]
    W[WhatsApp]
    RS[Facebook, Instagram]
    N[Newsletter]
    E[Caves ouvertes, salons]
  end
  subgraph Outils
    X[Excel ou carnet]
    CMS[WordPress, Wix, Shopify...]
    NL[Outil de newsletter]
    LC[Logiciel de cave, compta]
  end
  subgraph Portails
    VS[valais.ch, offices du tourisme]
    CO[Caves ouvertes, swisswinevalais.ch]
    G[Fiche Google]
    GY[GetYourGuide, Winalist]
  end
  subgraph Filiere[Filière]
    SWV[Swiss Wine Valais, annuaire]
    AS[Associations locales]
    L[Labels]
  end
  V((La cave))
  Clients --- Canaux --- V
  V --- Outils
  V --- Filiere
  V --- Portails
```

## Ce qu'on sait, ce qu'on ignore

### Les clients
| Qui | Ce qu'on sait | Source |
|---|---|---|
| Particuliers romands | « vin valais » : 260 recherches/mois en Suisse | [[etude-marche-2026-12]] |
| Particuliers alémaniques | « wein wallis » et proches : 510 recherches/mois, deux fois plus que le public romand | [[etude-marche-2026-12]] |
| Acheteurs de fin d'année | « petite arvine » passe de 1 900 à 3 600 recherches en décembre | [[etude-marche-2026-12]] |
| Restaurants, cavistes | `inconnu` : part des ventes, outils de commande | |
| Touristes, groupes, entreprises | 319 caves sur 343 proposent de l'œnotourisme ; 141 sites sur 224 annoncent des dégustations | [[carte-caves]], [[produit/reference-encave]] |

### Les canaux
| Canal | Ce qu'on sait | Ce qu'on ignore |
|---|---|---|
| Site | 90 % des 242 caves de l'échantillon Google Maps ont un site ; WordPress 49 %, Wix 16 % (scan de 224 sites) | |
| Réservation | 12 caves sur 224 ont un outil en ligne ; 92 renvoient vers « sur rendez-vous », un formulaire, un e-mail ou le téléphone | Combien de réservations par mois, et par quel canal |
| Boutique en ligne | 75 % des 12 sites lus | Sur quel outil, et qui la tient à jour |
| Version allemande | 48 % des 224 sites ; 140 caves sur 343 n'accueillent pas en allemand | |
| Newsletter | 54 % des caves n'ont pas d'outil de newsletter (scan de 224 sites) | Avec quel outil, à quel rythme |
| Événements | 51 % des sites en annoncent | |
| Facebook / Instagram | 240 caves sur 343 ont une page Facebook, 207 un compte Instagram (annuaire) | Activité réelle des comptes |
| Mails, téléphone, WhatsApp | Canal principal des demandes de réservation (scan) | Volume réel : à mesurer chez la cave pilote |
| Caves ouvertes | « caves ouvertes valais » : 710 recherches/mois en moyenne, pic au printemps | Comment une cave s'y inscrit et s'y prépare |

### Les outils de la cave
| Outil | Ce qu'on sait | Ce qu'EnCave en fait |
|---|---|---|
| Agenda Outlook ou Google | Supposé courant, à confirmer chez la cave pilote | Relié dans les deux sens par iCal, en ligne (E2.6, D-100) |
| Carnet, Excel, boîte mail | Le « système de réservation » réel de la plupart des caves | Remplacés par l'agenda EnCave ; import du fichier visiteurs au rang 3 (E12) |
| Site (WordPress, Wix, HTML) | 65 % des sites sur WordPress ou Wix | Module de réservation à coller, en ligne (E5, D-072) |
| Boîte e-mail, WhatsApp professionnel | Où arrivent les demandes | Message collé à la main, réponse validée par la cave (E6) ; WhatsApp direct codé, attend l'application Meta (D-113) ; Gmail et Outlook pas reliés |
| Boutique (WooCommerce 36 %, Wix Stores, Shopify) | | Connecteur au rang 4 (E16) |
| Outil de newsletter (Mailchimp, Brevo) | Absent chez 54 % des caves | Connecteur ou envoi depuis EnCave au rang 3 (E13) |
| Logiciel de cave, compta | Vinosoft, Cepaos, VINMA, vinoo, WineKit (repères de [[hypotheses]], nov. 2026) ; Bexio pour la compta ([[produit/reference-encave]]) | Hors champ (rang 5 au plus tôt) |

### La filière
| Acteur | Ce qu'on sait | Source |
|---|---|---|
| Swiss Wine Valais | Tient l'annuaire des 343 caves (surface, vins, langues, œnotourisme, réseaux) | https://swisswinevalais.ch/deguster/caves/ |
| Associations locales | Les plus citées : Coteaux de Sierre (33 caves), Chamoson Swiss Wine (25), Weindorf Salgesch (23), Les Petites Arvines de Fully (20), Sion Wine (17), Encaveurs du Haut-Plateau (17) | `caves/registre.csv` |
| Labels | Bio Bourgeon (48 caves), Bio fédéral (23), Marque Valais (21), Vinatura (21), Demeter (7) | `caves/registre.csv` |

### Les portails
La même offre est recopiée à la main sur chacun : c'est le problème n° 1 cité par Julien (Gilliard). Ils sont l'objet du rang 2.

| Portail | Connexion possible | Epic |
|---|---|---|
| Fiche Google | Oui, API Business Profile ; accès à demander à Google (D-114) | E9 |
| valais.ch, offices du tourisme, swisswinevalais.ch, Caves ouvertes du Valais | Aucune interface publique trouvée : à vérifier avec chaque organisme | E10 |
| GetYourGuide, Winalist | Réservé aux systèmes partenaires | E11 |

Les associations sont aussi un canal possible pour EnCave lui-même : un groupe de caves d'un même village, déjà organisé. À garder pour la prospection.

## Où EnCave se branche
1. **Au centre** : l'agenda EnCave, une seule vérité pour les places (rang 1).
2. **Entrées** : le module sur le site de la cave, sa boîte e-mail et son WhatsApp professionnel, la saisie à la main ou à la voix.
3. **Synchronisé** : l'agenda Outlook ou Google de la cave.
4. **Diffusé** : la fiche Google et les portails (rang 2).
5. **Plus tard** : fichier visiteurs et newsletter (rang 3), boutique (rang 4).
6. **Hors champ** : logiciel de cave, registre, comptabilité.

## Ce qu'il reste à apprendre
Les questions ouvertes de la référence (section 13), à poser à la cave pilote : quels portails elle ressaisit et à quelle fréquence, combien de réservations par mois et par canal, quel agenda elle utilise, si le paiement par offre lui convient.
