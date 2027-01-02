---
type: cadrage
auteur: agent directeur-produit, contrôlé par le chef de cave
maj: 2027-01-02
statut: pack des premières caves validé par Sam le 27.12.2026 (D-166)
---

# Le MVP et la suite

> **Le MVP :** une cave met tout son carnet dans EnCave et pose un lien sur son site et sa porte. Ses visiteurs réservent seuls et reçoivent leurs messages dans leur langue. Le samedi, elle coche qui est venu. Le paiement se fait sur place.

**C'est le pack des premières caves, validé par Sam le 27.12.2026 (D-166) :** le même pour toutes. Il se construit sur le dev et passe sur encave.ch quand Sam le demande (D-174). Ensuite on l'améliore avec la cave, pendant que la suite avance sur le dev. Le résumé pour Sam : [Le pack des premières caves](https://claude.ai/artifact/SVHkAA63bT95WxkYX2s4vq).

Aucune vraie cave n'a encore parlé. Ce qui suit vient du code, des agents testeurs, des sites des caves ou d'une supposition, et le texte le dit. Le détail de ce qui manque est dans [[pilote]], les sujets à coder dans [[produit/prochains-sujets]].

## Ce que la cave peut faire
État au 26.12.2026, lu dans le code et joué sur le terrain d'essai, pas essayé en réel.

| La cave peut | État | Ce qui manque | Qui |
|---|---|---|---|
| S'inscrire et publier une offre en quatre pas | En ligne | Les e-mails sont en mode test : le code de connexion arrive chez Sam, pas chez la cave. Une cave avec une adresse Gmail, comme celle affichée par [la Cave du Portail](https://www.cave-du-portail.ch/), attend une validation à la main | Sam, puis agent |
| Montrer son offre en allemand et en anglais | En ligne | Essayée avec la vraie IA sur le dev le 27.12.2026 (D-175). Rien pour démarrer | |
| Recopier son carnet | En ligne, à toute heure et sans écrire aux clients si la cave le choisit | Rien pour démarrer | |
| Poser son lien, son code QR ou son bouton | En ligne | Rien pour démarrer : l'adresse est `encave.ch` depuis le 26.12.2026 | |
| Laisser un visiteur réserver seul, en trois langues | En ligne | Rien pour démarrer | |
| Envoyer la confirmation, le rappel et le merci | En ligne, en mode test | Le feu vert pour les e-mails en réel | Sam |
| Savoir qu'une réservation est arrivée | Par e-mail, et la pastille « Nouvelle » dans l'application | L'e-mail est supposé suffisant au bureau. Pour un vigneron seul, l'alerte sur le téléphone | Maquette validée (D-170), à coder selon D-152 et D-181 |
| Tenir son samedi : liste, arrivées, absents, notes | En ligne | Rien pour démarrer | |
| Faire préparer une réponse par l'assistant, en brouillon | En ligne, en collant un message | Essayé sur le dev le 27.12.2026 (D-147, D-175). Avec la première cave : dicter avec une vraie voix, les essais utilisaient des voix de synthèse | Agents, avec la cave |
| Demander de l'aide | En ligne : « Un souci ? » donne le téléphone et l'e-mail | Le délai de réponse le samedi | Sam |
| Repartir avec ses données | Offres, réservations et visiteurs : dans « Mon compte » (D-163, D-169) | La fermeture d'un compte est une commande (D-164), à essayer sur une branche Neon avant qu'une cave parte, avec les précautions de [[technique/infrastructure]] | Agents |

La première cave s'inscrit elle-même, Sam à côté d'elle (D-147). Elle reçoit l'assistant dès la première semaine : elle relit chaque réponse et l'envoie elle-même, rien ne part tout seul.

## Ce qui n'en fait pas partie
- **Paiement en ligne et TWINT :** une vraie cave ne peut pas encore relier Stripe. Payer sur place suffit pour apprendre.
- **WhatsApp et boîte e-mail reliés :** WhatsApp attend Meta ; les e-mails passeront par un transfert, sans contrôle de Google (D-178). Aucune cave n'a demandé l'un ni l'autre.
- **Fiche Google et portails :** rang 2, préparé seulement.
- **Alerte sur le téléphone :** dans la v2 avec la vente de bouteilles, à son propre signal (D-181, D-188), maquette validée (D-170).
- **Tableau de bord, SMS, caisse, factures de groupe :** aucune cave ne les a demandés.

## Comment on saura qu'il marche
Les critères du pilote sont dans [[pilote]]. Trois signes se voient dès les deux premières semaines :
1. la cave copie son lien le jour de son inscription ;
2. une réservation arrive par ce lien, sans appel ;
3. la cave coche les arrivées d'un samedi entier.

## La suite, sans dates
Ce qui vient après ce pack est la v2, définie avec Sam le 28.12.2026 et recentrée le 29 sur la vente après la visite : [[produit/v2]] (D-181, D-188). Rien ne s'en code avant les retours de la première cave.

1. **Avant la première cave.** Les points de [[pilote]], et les e-mails en réel avec une réservation d'essai. L'IA est essayée sur le dev depuis le 27.12.2026 ; la dictée avec une vraie voix s'essaie avec la première cave (D-175). La liste à coder est la file « pack premières caves » de [[produit/prochains-sujets]].
2. **Le premier mois.** On corrige ce que la cave dit. Le bilan du mois part par e-mail le 1er (D-158, D-160). L'alerte sur le téléphone suit la règle de D-152 : après trois semaines, si l'e-mail ne suffit pas ; pour un vigneron seul, dès les premiers retours de la première cave (D-181).
3. **Après quatre semaines sans incident.** Une deuxième cave, dans l'ordre de [[pilote]], puis jusqu'à cinq caves qui paient. La maquette de la fiche Google se dessine à ce moment-là.
4. **Cinq caves paient et utilisent l'agenda chaque semaine.** C'est la porte du rang 1 ([[produit/reference-encave]], section 5). Le rang 2 s'ouvre alors, avec la fiche Google en premier.

## Ce qui est risqué
- **Aucune vraie cave n'a essayé.** Les testeurs ont joué une semaine dans une cave ordinaire le 25.12.2026 : un écart bloquait, il est corrigé (D-156). Ce terrain ne joue ni l'IA, ni les vrais e-mails, ni un vrai samedi.
- **Ardévaz propose déjà la réservation sur [son site](https://boven.ch/experiences/visite-de-cave-commentee/)** (vu le 25.12.2026) : une date, les heures libres, un bouton « Réserver ». « Vos visiteurs réservent seuls » ne lui apprend rien. Ce qu'on peut lui montrer : les messages en trois langues, la journée du samedi et l'assistant. À demander : cet outil sert-il vraiment ?
- **La Cave du Portail** a [un site](https://www.cave-du-portail.ch/) en français seul et des soirées dans les vignes, les Tavolatas. Supposé : une offre « dates précises » lui irait mieux qu'une dégustation chaque semaine.
- **Trois mois peuvent finir avant la belle saison.** « Trois mois au moins » (D-127) permet de prolonger.
