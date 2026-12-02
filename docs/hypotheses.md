---
type: registre
maj: 2026-12-02
---

# Hypothèses

> Ce qu'on croit vrai, mais qui n'est pas prouvé. Chaque hypothèse a un test.
> Statuts : à tester · en test · confirmée · infirmée · abandonnée.

| ID | Hypothèse | Comment on la teste | Statut |
|---|---|---|---|
| H-01 | Le problème n°1 des petites caves est le temps passé au bureau (marketing, administratif). | Entretiens : « Combien d'heures par semaine au bureau ? Quelle tâche tu détestes le plus ? » Guide prêt : `docs/entretiens/guide.md`, partie 2 (30.11.2026). Depuis D-029 (2.12.2026), plus d'entretien de découverte : testée indirectement par l'usage du démonstrateur (H-11). Indice : note Google moyenne de 4,75 sur 242 caves, le problème n'est pas l'accueil mais le temps et la visibilité ([[etude-marche-2026-12]]). | à tester |
| H-02 | Vendre plus et garder ses clients compte plus pour une cave que gérer des réservations. | Entretiens : faire classer 7 tâches par temps passé et par envie de s'en débarrasser. Les 7 cartes sont dans `docs/entretiens/guide.md`, partie 3 : confirmée pour une cave si commandes, fidélisation ou prospection passent avant les réservations dans le classement « à donner en premier ». Depuis D-029 : on observe quels contenus les caves valident au niveau 6. Indice (étude du 2.12.2026) : 75 % des sites ont une boutique, 25 % une newsletter : garder ses clients est le manque le plus net. | à tester |
| H-03 | Un vigneron accepte de piloter ses agents depuis son téléphone (note vocale, validation en un clic), sans logiciel. | Test à la main avec 1 cave avant tout développement : proposé en fin d'entretien (guide, partie 4), protocole de deux semaines et mesures dans `docs/niveau-4.md`. Depuis D-029 : testée par le démonstrateur gratuit d'un mois (H-11), sans essai à la main préalable. | à tester |
| H-04 | Une petite cave paie si elle voit le résultat en heures gagnées et en CHF de vin vendu. | Premier pilote payant. Depuis D-029 : offre fondatrice prépayée (H-09), puis rétention (H-12). | à tester |
| H-05 | Un atelier « IA pour vignerons » sert à la fois de revenu, d'entretiens et de prospection. | Organiser 1 atelier avec 10–15 caves. | à tester |
| H-06 | Côté visiteurs, la demande en ligne est faible en Suisse romande et plus forte en Suisse alémanique : le contenu doit exister en allemand. | Volumes Google (DataForSEO, nov. 2026) : « dégustation vin valais » 70/mois, « weindegustation » 1 000/mois. Étude du 2.12.2026 ([[etude-marche-2026-12]]) : « wein wallis » et proches 510/mois contre 260 pour « vin valais » ; 33 % seulement des sites de caves ont une version allemande. Deux mesures concordantes, à confirmer par l'usage réel des fiches en allemand (niveau 6). | en test |
| H-07 | Le système multi-agents demandera l'abonnement Claude à 100 dès les niveaux 2–3. | Suivre la consommation (`/usage`) au niveau 2. | à tester |
| H-08 | Les petites caves (≤ 5 ha) sont la bonne porte d'entrée, mais la carte n'en voit que 37 : la surface n'est publiée que par 68 caves sur 343 (annuaire Swiss Wine Valais, 30.11.2026). Le vrai nombre de petites caves est bien plus grand. | Compléter la taille par les fiches (`/fiche-cave`) des caves prioritaires, en commençant par Fully, puis par les entretiens. Premier indice (30.11.2026) : la Cave des Ponts annonce 3 ha dans l'annuaire mais 6,5 ha sur son site, et un site web que l'annuaire ne montre pas : l'annuaire peut être en retard. Deuxième indice (30.11.2026) : le Domaine Passaquay annonce 1,5 ha sur son site depuis 2024, l'annuaire en affiche encore 4. | en test |
| H-09 | Une cave indépendante paie 90 à 190 CHF/mois (plus 300 à 500 CHF de mise en place) pour des fiches et newsletters FR/DE faites pour elle. C'est la décision que l'étude laisse ouverte. | Niveau 7 : offre fondatrice prépayée en ligne (Stripe), -50 % la première année. Seuil : **5 précommandes**. Le plein tarif se teste au renouvellement. | à tester |
| H-10 | Un mini-audit gratuit du site, avec une fiche de la cave déjà traduite en allemand, suffit à intéresser une cave sans entretien. | Niveau 5 : envoi à 100 caves de la cible (D-027). Seuil : **10 réponses ou plus**. Abandonnée le 2.12.2026 : Sam ne veut pas envoyer d'audit (D-030). | abandonnée |
| H-11 | Une cave utilise vraiment un démonstrateur piloté depuis le téléphone (note vocale, photo, validation d'un pouce). | Niveau 6 : 5 caves, 1 mois gratuit. Seuil : **3 caves qui valident au moins 4 contenus**. Teste aussi H-03. | à tester |
| H-12 | Une cave qui paie reste. | Niveau 7 : abonnement après le 3e mois. Seuil : **80 % des caves restent**. | à tester |
| H-13 | Le manque n°1 des caves de la cible est la newsletter et la version allemande (25 % et 33 % sur un échantillon de 12 sites, étude du 2.12.2026). | Relevé de boutique, newsletter, allemand et réservation sur les sites lus pour la cible (niveau 4), sans coût et sans contacter les caves. | à tester |
| H-14 | Le même moteur (fiches, newsletter, validation au téléphone) sert les brasseries artisanales, 2e marché (147 en Suisse romande). | Seulement après la porte du niveau 7 (D-027) : mini-audits sur 20 brasseries. | à tester |
| H-15 | Les caves de la cible n'ont ni CRM ni outil de newsletter : leurs clients sont dans la boutique en ligne, un fichier Excel ou un carnet. EnCave doit donc fournir l'outil d'envoi et construire la liste à la mise en place (import, formulaire d'inscription), et publier sur des sites très différents (WordPress, Wix, boutiques). | Niveau 4 : pour les 10 caves, relever l'outil du site et la présence d'un formulaire d'inscription (sans contact). Niveau 5 : vérifier les règles d'envoi aux clients existants (droit suisse), les accès par API à WordPress, Shopify et Wix, et les conditions de WhatsApp Business pour la promotion, et choisir l'outil d'envoi hébergé en Suisse ou dans l'UE. Niveau 6 : noter ce que chaque cave avait vraiment. Question de Sam du 2.12.2026 sur la maquette (D-032). | à tester |

## Repères chiffrés (nov. 2026, avec sources)
- ~356 à 600+ vignerons-encaveurs en Valais selon les sources ; Provins ≈ 850 membres, ≈ 14 % de la récolte valaisanne. — vinici.ch, provins.ch
- Crise : consommation de vin −3,3 % en 2025 ; aucun prix indicatif fixé pour la vendange 2026 en Valais. — blw.admin.ch, rts.ch
- Caves Ouvertes du Valais 2026 : 241 caves ; jusqu'à 10 % des ventes directes annuelles et ~40 % des nouveaux clients. — swisswine.com
- Concurrence : Swiss Wine Tour (plateforme officielle nationale depuis 2026), Winalist (2 100+ activités) ; logiciels de cave suisses : Vinosoft, Cepaos, VINMA, vinoo, WineKit.
- Repères US : capture d'email 50 % en moyenne (65–75 % pour les meilleurs) ; relance sous 48–72 h ≈ 7,5 % de conversion. — anyroad.com
