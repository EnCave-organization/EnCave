---
type: carte
version: v0
maj: 2026-12-02
---

# L'écosystème d'une cave du Valais

> Version 0, posée le 2.12.2026 à la demande de Sam (D-034) : avant de construire le bureau du vigneron (niveau 5), on décrit le monde dans lequel il devra vivre.
> Ce qui est chiffré vient de nos sources ; le reste est marqué `inconnu` ou « à relever ». Rien ici n'a été vérifié auprès d'une cave.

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
  subgraph Filiere[Filière]
    SWV[Swiss Wine Valais, annuaire]
    AS[Associations locales]
    L[Labels]
  end
  V((La cave))
  Clients --- Canaux --- V
  V --- Outils
  V --- Filiere
```

## Ce qu'on sait, ce qu'on ignore

### Les clients
| Qui | Ce qu'on sait | Source |
|---|---|---|
| Particuliers romands | « vin valais » : 260 recherches/mois en Suisse | [[etude-marche-2026-12]] |
| Particuliers alémaniques | « wein wallis » et proches : 510 recherches/mois, deux fois plus que le public romand | [[etude-marche-2026-12]] |
| Acheteurs de fin d'année | « petite arvine » passe de 1 900 à 3 600 recherches en décembre | [[etude-marche-2026-12]] |
| Restaurants, cavistes | `inconnu` : part des ventes, outils de commande | |
| Touristes | 319 caves sur 343 proposent de l'œnotourisme (visite, dégustation) | [[carte-caves]] |

### Les canaux
| Canal | Ce qu'on sait | Ce qu'on ignore |
|---|---|---|
| Site | 90 % des 242 caves de l'échantillon Google Maps ont un site ; 29 caves sur 343 n'en ont pas dans l'annuaire | Sur quel outil il tourne (à relever, H-15) |
| Boutique en ligne | 75 % des 12 sites lus | Sur quel outil, et qui la tient à jour |
| Version allemande | 33 % des 12 sites ; 140 caves sur 343 n'accueillent pas en allemand | |
| Newsletter | 25 % des 12 sites | Avec quel outil, à quel rythme |
| Facebook / Instagram | 240 caves sur 343 ont une page Facebook, 207 un compte Instagram (annuaire) | Activité réelle des comptes |
| Mails, téléphone, WhatsApp | Probablement le canal n°1 des commandes de fidèles | `inconnu` : à apprendre au niveau 6 |
| Caves ouvertes | « caves ouvertes valais » : 710 recherches/mois en moyenne, pic au printemps | Comment une cave s'y inscrit et s'y prépare |

### Les outils de la cave
| Outil | Ce qu'on sait | Ce qu'EnCave en ferait |
|---|---|---|
| Site (WordPress, Wix, Shopify…) | Répartition `inconnu`, à relever sur 10 caves (H-15) | Publier les fiches FR/DE (D-033) |
| Outil de newsletter, CRM | Rare dans la cible (D-027) | Écrire dedans s'il existe, sinon fournir l'outil |
| Excel, carnet, boîte mail | Supposés être le « CRM » réel | Lire pour construire la liste de clients |
| Logiciel de cave, de stock, de compta | `inconnu` | Rien au MVP ; à comprendre avant d'aller plus loin |
| Plateformes de réservation | Douleur entendue chez Gilliard : disponibilités saisies à la main sur chaque plateforme | Hors MVP (D-028) |

### La filière
| Acteur | Ce qu'on sait | Source |
|---|---|---|
| Swiss Wine Valais | Tient l'annuaire des 343 caves (surface, vins, langues, œnotourisme, réseaux) | https://swisswinevalais.ch/deguster/caves/ |
| Associations locales | Les plus citées : Coteaux de Sierre (33 caves), Chamoson Swiss Wine (25), Weindorf Salgesch (23), Les Petites Arvines de Fully (20), Sion Wine (17), Encaveurs du Haut-Plateau (17) | `caves/registre.csv` |
| Labels | Bio Bourgeon (48 caves), Bio fédéral (23), Marque Valais (21), Vinatura (21), Demeter (7) | `caves/registre.csv` |

Les associations sont aussi un canal possible pour EnCave lui-même : un groupe de caves d'un même village, déjà organisé. À garder pour la vente (niveau 7).

## Où EnCave se branche
1. **Entrée** : le vigneron parle sur la messagerie qu'il utilise déjà (vocal, photo, pouce).
2. **Lecture** : site, boutique, mails, Excel pour connaître les vins et les clients.
3. **Écriture** : fiches sur le site, newsletter dans l'outil existant ou le nôtre (D-033).
4. **Hors champ pour l'instant** : logiciel de cave, compta, réservations, ventes aux restaurants.

## Ce qu'il reste à remplir
- **Sans contact (niveau 4)** : pour les 10 caves, relever l'outil du site, de la boutique et de la newsletter, l'activité réelle sur les réseaux, et la présence d'un formulaire d'inscription.
- **Avec Sam** : ce qu'il sait de l'intérieur (logiciels de cave courants, rôle des associations, comment se passent les commandes des fidèles). Une demi-heure de questions suffirait.
- **Avec les caves (niveau 6)** : ce qui circule vraiment par mail, téléphone et WhatsApp.
