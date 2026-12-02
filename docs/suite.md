---
type: carte
version: v0
maj: 2026-12-02
---

# La suite EnCave : la carte des modules

> Idée de Sam du 2.12.2026 : « une suite complète EnCave de gestion administrative par IA, avec un seul but : s'intégrer à leur existant ».
> Cette carte liste les modules possibles pour les trier. Valeur, effort et risque sont des **estimations de l'agent**, pas des mesures. Les outils de chaque cave sont à relever (H-15, [[ecosysteme]]).

## Le principe
EnCave n'est pas un logiciel de plus. C'est une couche d'agents posée sur les outils de la cave (site, boutique, caisse, réseaux, Excel, mails), pilotée par le vigneron depuis sa messagerie (garde-fou 5, D-033). Chaque module :
- se vend et se teste seul ;
- se branche sur un outil existant avant d'en fournir un ;
- garde le vigneron maître de chaque envoi (pouce, D-028).

## Les modules

Effort : S (jours), M (semaines), L (mois). Risque : ce qui coûte la confiance de la cave si ça rate.

| # | Module | Ce que vit le vigneron | Se branche sur | Effort | Risque |
|---|---|---|---|---|---|
| 1 | **Fiches FR/DE** (MVP) | Un vocal ou une photo, une fiche publiée en deux langues | WordPress, Shopify, Wix ; sinon mail au webmaster | M | Faible : validé d'un pouce |
| 2 | **Newsletter** (MVP) | Une newsletter par mois, écrite depuis ses vocaux | Outil existant (Mailchimp, Brevo…) ou le nôtre | M | Moyen : envoi à des clients, loi sur l'alcool, nLPD |
| 3 | **QR client** | Le client scanne au caveau, laisse ses coordonnées et son accord ; il entre dans le fichier | Fichier clients, outil de newsletter | S | Faible ; règle l'accord nLPD à la source |
| 4 | **Ticket et fiche client après achat** | Ticket par mail, achat noté dans la fiche du client | La caisse existante (`inconnu` : SumUp, Shopify POS, autre) | M | Moyen : dépend des API de caisse |
| 5 | **Stock à la voix** | « 600 Petite Arvine en carton » ; alerte quand un vin baisse ; fiche « épuisé » sur le site | Excel, boutique en ligne | M | Moyen : un stock faux vend du vin qu'on n'a plus |
| 6 | **Réseaux sociaux** | 2 posts par semaine depuis ses photos de vigne, validés d'un pouce | Instagram, Facebook | M | Faible à moyen |
| 7 | **Relances clients** | « Les clients de la Petite Arvine 2024 n'ont pas recommandé » : message prêt | Fichier clients, ventes | S à M | Moyen : ton juste |
| 8 | **Réponses aux mails et avis** | Brouillons de réponse prêts à valider | Boîte mail, Google | M | Élevé si envoyé seul ; hors MVP (D-028) |
| 9 | **Caves ouvertes et événements** | Invitations, inscriptions, rappels, liste du jour | Fichier clients, newsletter, site | M | Faible |
| 10 | **Commandes professionnelles** | Commande d'un restaurant par mail ou WhatsApp, transformée en bon de livraison | Mails, WhatsApp, compta | L | Élevé : prix, quantités |
| 11 | **Réservations** | Disponibilités tenues à jour sur toutes les plateformes | Plateformes de réservation | L | Élevé ; douleur Gilliard, hors cible |
| 12 | **Administratif et compta** | Factures, rappels de paiement, déclarations | Logiciel comptable (`inconnu`) | L | Élevé : obligations légales |

## Commande, paiement, ticket : ne pas refaire la caisse
Le scénario de Sam (scanner pour s'identifier, payer, recevoir le ticket) touche à l'argent. La caisse et le paiement (TWINT, cartes, TVA) restent à l'outil que la cave utilise déjà. EnCave récupère la vente pour le ticket, la fiche client et le stock (modules 3, 4 et 5). Si une cave n'a aucune caisse, on lui en recommande une, on ne la construit pas.

## Ordre proposé
1. Modules 1 et 2 : le MVP (D-028), niveau 5.
2. Module 3, le QR client : peu d'effort, alimente la newsletter avec un accord propre. Candidat n°1 juste après le MVP, ou même dedans.
3. Ensuite, selon ce que les 5 caves du niveau 6 demandent : stock (5), réseaux (6), relances (7), événements (9).
4. Plus tard : 4, 10, 11, 12, qui dépendent d'outils qu'on ne connaît pas encore.

Le prix suit les modules : Essentiel (1 et 2), Cave (plus 6 et 7), Domaine (plus 9 et 11), comme dans l'étude ([[etude-marche-2026-12]]). Le module 3 pourrait être inclus partout, puisqu'il nourrit les autres.
