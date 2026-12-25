---
type: cadrage
auteur: agent directeur-produit, contrôlé par le chef de cave
maj: 2026-12-25
statut: proposition, à relire par Sam
---

# Le MVP et la suite

> **Le MVP :** une cave met tout son carnet dans EnCave et pose un lien sur son site et sa porte. Ses visiteurs réservent seuls et reçoivent leurs messages dans leur langue. Le samedi, elle coche qui est venu. Le paiement se fait sur place.

Aucune vraie cave n'a encore parlé. Ce qui suit vient du code, des agents testeurs, des sites des caves ou d'une supposition, et le texte le dit. Le détail de ce qui manque est dans [[pilote]], les sujets à coder dans [[produit/prochains-sujets]].

## Ce que la cave peut faire
État lu dans le code le 25.12.2026, pas essayé en réel.

| La cave peut | État | Ce qui manque | Qui |
|---|---|---|---|
| S'inscrire et publier une offre en quatre pas | En ligne | Les e-mails sont en mode test : le code de connexion arrive chez Sam, pas chez la cave. Une cave avec une adresse Gmail, comme celle affichée par [la Cave du Portail](https://www.cave-du-portail.ch/), attend une validation à la main | Sam, puis agent |
| Montrer son offre en allemand et en anglais | En ligne | La traduction n'a pas été essayée en vrai depuis le passage de l'IA en Europe (D-129) | Agents |
| Recopier son carnet | En ligne | L'heure libre arrive. Il manque la case pour ne pas écrire aux clients | Agents |
| Poser son lien, son code QR ou son bouton | En ligne | L'adresse est encore celle de Vercel : un code QR imprimé trop tôt serait à refaire | Sam (`encave.ch`) |
| Laisser un visiteur réserver seul, en trois langues | En ligne | Rien pour démarrer | |
| Envoyer la confirmation, le rappel et le merci | En ligne, en mode test | Le feu vert pour les e-mails en réel | Sam |
| Savoir qu'une réservation est arrivée | Par e-mail | Supposé suffisant au bureau. Pour un vigneron seul, l'alerte sur le téléphone | Maquette à valider |
| Tenir son samedi : liste, arrivées, absents, notes | En ligne | Rien pour démarrer | |
| Faire préparer une réponse par l'assistant, en brouillon | En ligne, en collant un message | Un essai réel de chaque usage de l'IA avant la première cave (D-147) | Agent |
| Demander de l'aide | En cours | Le contact que Sam donne aux caves | Sam |
| Repartir avec ses données | Par une commande de l'agent | L'effacement d'un compte, à écrire avant qu'une cave parte | Agents |

La première cave s'inscrit elle-même, Sam à côté d'elle (D-147). Elle reçoit l'assistant dès la première semaine : elle relit chaque réponse et l'envoie elle-même, rien ne part tout seul.

## Ce qui n'en fait pas partie
- **Paiement en ligne et TWINT :** une vraie cave ne peut pas encore relier Stripe. Payer sur place suffit pour apprendre.
- **WhatsApp, Gmail et Outlook reliés :** ils attendent Meta et Google, et aucune cave ne les a demandés.
- **Fiche Google et portails :** rang 2, préparé seulement.
- **Tableau de bord, SMS, caisse, factures de groupe :** aucune cave ne les a demandés.

## Comment on saura qu'il marche
Les critères du pilote sont dans [[pilote]]. Trois signes se voient dès les deux premières semaines :
1. la cave copie son lien le jour de son inscription ;
2. une réservation arrive par ce lien, sans appel ;
3. la cave coche les arrivées d'un samedi entier.

## La suite, sans dates
1. **Avant la première cave.** Les points de [[pilote]], une semaine jouée comme une vraie cave, le carnet sans écrire aux clients, le menu sans entrées mortes, `encave.ch`, les e-mails en réel avec une réservation d'essai, et un essai réel de l'IA : traduction, dictée et assistant.
2. **Le premier mois.** On corrige ce que la cave dit. Le bilan du mois (maquette validée, D-158), après la commande qui le calcule. L'alerte sur le téléphone suit la règle de D-152 : après trois semaines, si l'e-mail ne suffit pas, ou tout de suite pour un vigneron seul.
3. **Après quatre semaines sans incident.** Une deuxième cave, dans l'ordre de [[pilote]], puis jusqu'à cinq caves qui paient. La maquette de la fiche Google se dessine à ce moment-là.
4. **Cinq caves paient et utilisent l'agenda chaque semaine.** C'est la porte du rang 1 ([[produit/reference-encave]], section 5). Le rang 2 s'ouvre alors, avec la fiche Google en premier.

## Ce qui est risqué
- **On a testé une autre application que celle de la cave.** Les testeurs jouent toujours une cave de démonstration, qui encaisse en simulation et montre son code à l'écran. Une vraie cave voit d'autres écrans, et un seul test automatique couvre son premier jour.
- **Ardévaz propose déjà la réservation sur [son site](https://boven.ch/experiences/visite-de-cave-commentee/)** (vu le 25.12.2026) : une date, les heures libres, un bouton « Réserver ». « Vos visiteurs réservent seuls » ne lui apprend rien. Ce qu'on peut lui montrer : les messages en trois langues, la journée du samedi et l'assistant. À demander : cet outil sert-il vraiment ?
- **La Cave du Portail** a [un site](https://www.cave-du-portail.ch/) en français seul et des soirées dans les vignes, les Tavolatas. Supposé : une offre « dates précises » lui irait mieux qu'une dégustation chaque semaine.
- **Trois mois peuvent finir avant la belle saison.** « Trois mois au moins » (D-127) permet de prolonger.
