---
type: roadmap
auteur: agent directeur-produit
maj: 2026-12-29
statut: proposition, à relire par Sam
---

# Prochains sujets

> 1. **Le but :** une première cave qui lâche son carnet, puis cinq qui paient. Le périmètre est dans [[produit/mvp]].
> 2. **À prendre en premier :** finir le pack des premières caves, validé par Sam le 27.12.2026 (D-166). La deuxième file, « projet », porte une maquette à valider (P1) ; le reste de la suite attend la première cave (D-181).
> 3. **La v2 est définie** ([[produit/v2]], D-181, D-188) : la vente de bouteilles après la visite, puis l'alerte. Rien ne s'en code avant la première cave ; la vente attend l'essai à la main. Déjà validée : [la maquette de l'alerte sur le téléphone](https://claude.ai/artifact/KbNapoGDY2tCtcmpg4ZMHh), le 27.12.2026 (D-170).
> 5. **La suite, les agents de la cave** ([[produit/suite-agents]], D-191) : encaveur, œnologue, cuve promise. Backlog gardé, rien à coder avant la première visite.
> 4. **Fait le 27.12.2026 :** l'essai du pari 1. Dans les six réponses aux questions générales, aucune des trois caves pilotes n'est proposée. À toi de montrer la page aux vignerons.

Aucune vraie cave n'utilise encore EnCave. Les besoins ci-dessous viennent des agents testeurs, de Sam ou de nos suppositions, et chaque sujet le dit.

## Les deux files des codeurs
> Deux files depuis le 27.12.2026 (D-166), une par codeur. Chacun prend la première ligne libre de la sienne et ne touche pas à l'autre. « Pris » : un thread y travaille, une routine n'y touche pas ; une ligne qui a une PR ouverte compte comme prise. La PR qui finit une ligne la retire d'ici.
> Tout part sur `main` (dev.encave.ch) ; encave.ch se met à jour quand Sam le demande (D-174).

**Codeur « pack premières caves »** (prioritaire ; routine « Reste à faire »). Le contenu du pack : [[produit/mvp]].

| | Quoi | Peut partir |
|---|---|---|
| 6 | Lire les e-mails, bilan du mois compris, dans de vraies boîtes Gmail, Outlook et Apple Mail | attend Sam |
| 7 | Restaurer une sauvegarde de la nouvelle base et essayer un retour en arrière | attend Sam : son accord pour chaque geste dans Neon ou Vercel |
| 8 | Brancher l'alerte si le site tombe : étapes dans [[technique/alerte-panne]] | attend que la correction de `/api/etat` (faite le 28.12.2026) soit sur encave.ch, puis Sam : ouvrir le compte gratuit |
| 9 | Heure libre : avertir quand elle chevauche une autre visite de la même offre (cadrage ci-dessous) | oui, après l'essai de la personne novice du 29.12.2026 |

**Ligne 9, le cadrage (28.12.2026).** La cave note un groupe à 14 h 30 hors horaires, puis un autre à 15 h pour la même offre : rien ne l'avertit. Ajouter une ligne d'aide, là où l'écran dit déjà qu'une heure « reste ouverte en ligne » : « Tu as déjà une visite à 14 h 30 ce jour-là : les deux se chevauchent. » C'est un avertissement, pas un refus. Les offres différentes sont hors sujet : les incompatibilités s'en chargent. Fini quand un test montre la ligne dans ce cas, et son absence quand les visites se suivent.

**Codeur « projet »** (la suite, en parallèle ; routine « Avancer la roadmap »)

| | Quoi | Peut partir |
|---|---|---|
| P1 | Prévenir les visiteurs d'une fermeture (lot 3 du test de Sam, étape 5.7) | attend Sam : [la maquette](https://claude.ai/artifact/BWCuMpm4DUabmmyfP9CWkR) à valider ; aucun code sans son oui |

**P1, le cadrage (29.12.2026).** La cave ferme et trois réservations tombent dans ces jours. L'écran dit « à prévenir » et la laisse ouvrir chaque fiche. La maquette montre un bouton sur la fermeture, la liste et le message avant l'envoi, puis « Prévenu le… » sur chaque ligne. Un visiteur sans e-mail reste « à appeler ». Source et règles pour le codeur : `docs/maquettes/prevenir-fermeture/`.
- **D'où on le sait :** le test de Sam du 28.12.2026. Supposé : qu'une cave ferme alors qu'elle a déjà des réservations.
- **À ajouter à la référence si Sam dit oui :** elle ne parle que des fermetures (E2.4), pas de l'envoi groupé.
- **Hors sujet :** annuler ou rembourser d'office, SMS, WhatsApp, l'assistant qui ferme des jours (après le cœur de la v2, [[produit/v2]], D-188).
- **Réussi quand :** trois visiteurs sont prévenus en moins d'une minute, et rien ne part sans avoir été montré.

Le reste de la suite est la v2 ([[produit/v2]]), et Sam ne veut rien en coder avant les retours de la première cave (D-181). Quand sa file est vide, le codeur « projet » demande la suite au `directeur-produit`. Le rang 2 se prépare, il ne se code pas avant sa porte.

**Pas à coder maintenant**
- **Attend la première cave, maquette validée :** l'alerte sur le téléphone (sujet 5).
- **Attend un geste de Sam :** les e-mails en réel, Vercel Pro (et avec lui la reprise des envois plusieurs fois par jour), l'application Meta, l'accès à la fiche Google.
- **Attend la première cave :** les outils d'écriture de l'assistant, « payé sur place », la liste imprimable, l'essai du souvenir de dégustation (à la main).
- **Attend cinq caves qui paient, ou plus tard :** la fiche Google et les portails, et tout le travail suisse. Le recoupement n'a rien trouvé de suisse à coder aujourd'hui.

## À construire

### Faits les 25 et 26.12.2026 (sujets 1 à 4, et 6)
- **La semaine jouée comme une vraie cave** (D-156) : les restes sont dans [[tests-metier/points-ouverts]].
- **Recopier son carnet sans écrire aux clients.** Vingt lignes recopiées, aucune confirmation préparée, 13 minutes à la main d'après la `secretaire-cave`. À prendre si la première cave bute :
  - une demande sur devis recopiée écrit au client dès qu'on note le prix puis son accord ;
  - un appel enregistré avec la case cochée par erreur : la fiche n'a pas de bouton « Envoyer la confirmation » ;
  - pas de « Nouvelle réservation » sur la fiche : deux touchers de plus par ligne.
- **Une cave ne voit que ce qui marche chez elle** (E8.7). Restent les mentions « Bientôt » à l'intérieur de Demandes et de Réglages, Assistant.
- **Une réservation venue du site se voit comme nouvelle** (E4.7). À voir avec la première cave : l'e-mail d'alerte suffit-il (H-53) ? La réponse décide du sujet 5.
- **Le bilan du mois, par e-mail** (E4.8, D-158) : il part le 1er et s'arrête dans Réglages, Messages. À regarder dans de vraies boîtes Gmail, Outlook et Apple Mail avant les e-mails en réel. Réussi si la première cave dit, à son bilan, quel chiffre compte pour elle.

### 5. Une réservation arrive, le téléphone du vigneron le dit
**État :** `attend une cave`. [La maquette](https://claude.ai/artifact/KbNapoGDY2tCtcmpg4ZMHh) est validée par Sam, annulations comprises (D-170 ; source et règles pour le codeur : `docs/maquettes/alerte-telephone/`). Avis du tech lead rendu le 25.12. Dans la référence : E4.7 (D-145).
**Quand la coder (D-152) :** maquette validée et `encave.ch` en place, car changer d'adresse fait perdre l'application installée et ses alertes. Puis on regarde trois semaines d'usage, avec la pastille « Nouvelle », en ligne depuis le 25.12.2026, car elle seule mesure les ouvertures : si la première cave ouvre huit réservations du site sur dix le jour même grâce à l'e-mail (H-53), l'alerte attend. Exception : pour un vigneron seul, on la code dès les premiers retours de la première cave, jamais avant (D-181).

**Le problème.** Vendredi soir, une famille de Zurich réserve pour samedi 10 h. Le vigneron est à la vigne et n'ouvre pas ses e-mails. Il l'apprend quand la voiture se gare.
- **D'où on le sait :** le `vigneron-novice` l'a relevé le 25.12. Les alertes partent par e-mail seulement. WhatsApp attend le compte Meta.
- **Supposé :** qu'un vigneron lit mieux une notification qu'un e-mail. On le demande à la première cave.

**En deux étapes.** D'abord l'application installée, l'alerte et le toucher qui ouvre la réservation. La réponse préparée vient ensuite, quand l'assistant a servi chez une cave.

**Ce qui change pour la cave.** EnCave s'installe sur l'écran d'accueil et prévient comme une application : « Samedi 10 h, 4 personnes, en allemand ». Un toucher ouvre la réservation. Pour une demande, sauf groupe ou devis, il ouvre une réponse préparée, à relire et à valider, dans la formule Cave seulement (E6). Cette réponse est à construire pour les demandes venues du site ; elle existe aujourd'hui pour les messages collés dans l'assistant.
- Pas de nom de visiteur sur l'écran verrouillé.
- L'e-mail reste, pour ceux qui n'installent rien.

**Faisable ?** Sur iPhone, oui depuis iOS 16.4, si l'application est sur l'écran d'accueil et si la personne accepte d'un geste, sans compte développeur Apple ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). L'architecture prévoit une application installable (D-040), mais le code n'a encore ni manifeste ni service de notification. À prévoir : une aide pour l'installer sur iPhone, un retour sur chaque écran (il n'y a plus de bouton du navigateur), la fin des alertes pour une personne retirée de l'équipe, et trois clés que Sam pose dans Vercel. Taille : gros, trois PR.

**Réussi quand :** l'alerte arrive en moins d'une minute sur un iPhone et un Android réels, et la première cave ouvre huit réservations en ligne sur dix le jour même.

**Remarquable :** la réponse préparée à un toucher de l'alerte, en allemand pour le client et en français pour la cave. Une simple alerte, tout le monde en a.

**Hors sujet :** SMS, WhatsApp, réglage fin par type d'alerte, application de store, travail hors réseau.

### 7. Repartir avec ses données : fait
Les trois fichiers, offres, réservations et visiteurs, sont dans « Mon compte » (D-163, D-169), la fermeture est une commande de l'agent (D-164). À faire avant qu'une cave parte : ouvrir les fichiers dans un vrai Excel suisse, essayer la fermeture sur une branche Neon, avec les précautions de [[technique/infrastructure]].

### Déjà notés ailleurs
- **Fiche Google (E9), maquette :** `attend une cave`. D'abord regarder la fiche Google des trois caves proposées ; au scan du 2.12.2026, 12 caves sur 224 avaient un outil de réservation en ligne. Elle se dessine à la deuxième cave en service, après la maquette de l'alerte. Le plan existe : [[produit/plans/e9-fiche-google]]. Aucun code avant la porte du rang 1.
- **Alertes à la cave par WhatsApp (E4.4) :** `attend Sam`, l'application Meta d'EnCave.
- **Relier Gmail et Outlook à l'assistant (E6.1) :** `attend une cave`. La règle de Google est vérifiée : on commence par un transfert vers une adresse EnCave, sans contrôle de Google (D-178, [[recherche/lire-les-emails-2026-12-28]]). À demander aux caves pilotes : quelle boîte ouvrent-elles le matin ?
- **Paiement en ligne d'une offre que la cave valide elle-même (E8) :** `attend une cave` qui le demande.

## Paris
Un essai minuscule chacun, un à la fois. Aucun ne retarde la première cave.

### Pari 1. « Voilà ce que ChatGPT dit de ta cave »
**État :** essai fait le 27.12.2026, `attend Sam`. Il montre la page aux vignerons, assis avec eux (D-165).

- **L'idée :** Sam s'assied chez un vigneron et lui montre ce que les assistants IA répondent quand un Zurichois cherche une dégustation à Fully. Puis, un mois après la mise en service, la même question.
- **Ce qui existe :** la page de chaque cave se lit déjà par les IA, avec prix et prochain jour libre (D-112). Personne n'a mesuré l'effet.
- **Pourquoi nous :** aux États-Unis, Jessup Cellars a mis en janvier 2025 un assistant sur son propre site ([PR Newswire](https://prnewswire.com/news-releases/jessup-cellars-and-winespeakai-announce-a-first-of-its-kind-virtual-concierge-and-wine-educator-at-jessupcellarscom-302343575.html)). Il aide celui qui a déjà trouvé la cave. Pour le Valais, une recherche rapide le 25.12.2026 n'a rien montré ; cela ne prouve pas qu'il n'y a personne.
- **L'essai :** cinq questions à trois assistants, en français et en allemand. On note les caves citées et les erreurs. À faire avant que la première cave colle son lien, sinon le point de départ est perdu.
- **Le résultat :** quinze réponses, comparées aux pages publiques des caves ([la page à montrer](https://claude.ai/artifact/BazoFWTZDTSav3RUvc1JaN), un onglet par cave ; questions et relevé dans [[recherche/releve-assistants-ia-2026-12-27]]).
  - Questions générales : dix-huit caves proposées en six réponses, aucune des trois caves pilotes. La Cave du Vieux Pressoir revient cinq fois, et ses heures du samedi sont reprises à chaque fois.
  - Ardévaz : prix justes. Heures justes aussi, sauf que Gemini ajoute « dès 9 h » le samedi, alors que la cave ouvre à 9 h 45. Aucun assistant ne donne toutes les formules, et ChatGPT oublie celle à 20 CHF.
  - Cave du Portail : les trois donnent la route de la Gare 19, l'adresse écrite sur son site. Pour ses Caves ouvertes, la cave donne rendez-vous route de la Forêt 4. Les heures se contredisent d'un annuaire à l'autre.
  - Pierre-Elie Carron : contacts justes, ni heures ni prix, car ils ne sont publiés nulle part où nous avons regardé.
  - Pour ces deux caves, Gemini écrit que la dégustation est « souvent » offerte en cas d'achat, sans source.
- **Limites :** une seule réponse par question, et Perplexity interrogé par son moteur, pas par son site.
- **On continue si** un vigneron, devant sa page, veut corriger quelque chose. Les erreurs et les oublis sont là ; reste à savoir si cela compte pour lui. La mesure complète, vingt questions, reste H-33.

### Pari 2. Le carnet en photo
**État :** `attend Sam`. Il démarre quand Sam envoie la photo de sa page inventée.

- **L'idée :** le vigneron photographie une page de son carnet. EnCave en tire les réservations, il corrige et valide. Le premier jour passe de la corvée au « montre-moi ça ».
- **Supposé :** qu'une IA lit une écriture de vigneron, avec ses ratures et ses abréviations. EnCave ne lit aucune photo aujourd'hui.
- **L'essai :** Sam écrit à la main une page de dix réservations inventées et la photographie. Un agent la fait lire par une IA, sans toucher à l'application. Jamais un vrai carnet : il contient des noms et des numéros.
- **On continue si** neuf lignes sur dix ont la bonne date, l'heure et le nombre de personnes, et si les lignes douteuses sont signalées. Ensuite, avis du tech lead.

### Pari 3. La mémoire du goût
- **L'idée de Sam (25.12.2026) :** savoir qu'un visiteur a aimé la Petite Arvine, et le lui rappeler quand le nouveau millésime sort.
- **Ce qui existe :** la note après la visite, avec « Ce qu'ils ont aimé, ce qu'ils ont acheté », et la case d'accord pour recevoir des nouvelles.
- **L'essai :** un week-end chez la première cave, quand elle tient depuis quatre semaines sans carnet. Une note de dix secondes après chaque visite, puis un seul souvenir écrit à la main, relu par la cave et envoyé avec l'accord du visiteur. La cave demande cet accord de vive voix à chaque groupe et compte les oui à la main. La case « recevoir des nouvelles » (E5.7) ne compte pas : elle dit autre chose. Aucun code.
- **Le souvenir est un texte à part (D-154).** La note interne n'est jamais envoyée : l'application le promet à la cave.
- **On continue si** la note est faite deux fois sur trois sans rappel (H-35), si six visiteurs sur dix ont donné leur accord (H-36), et si la cave veut envoyer un deuxième souvenir. La relance elle-même attend les rangs 3 et 4 (E12, E17).
- **Attend une cave.** Sam a dit oui à l'envoi (D-154).

## Écarté ou plus tard
- **Les trois autres points du lot 3 (test de Sam du 28.12.2026) :** « EnCave sur son site » attend la [nouvelle page d'accueil](https://claude.ai/artifact/96tdba96tkZUFpwc8aM6zx), une maquette que Sam doit encore valider (28.12.2026) et qui travaille le même message ; le guide WordPress et Wix existe déjà, il manque un accès bien visible. « Parler d'événements plutôt que d'heures » touche la saisie, l'agenda et l'assistant : à découper d'abord. « Une aide qui répond à tout » n'est pas dans la référence : à rouvrir par Sam.
- **Caves ouvertes au printemps :** plus tard. La dernière édition de printemps trouvée est celle de mai 2026, les dates 2027 ne sont pas publiées sur [le site officiel](http://caves-ouvertes-valais.ch/). À reprendre dès qu'une cave est en service.
- **Groupes d'entreprise, acompte et facture :** attend une cave qui en reçoit vraiment. La secrétaire testeuse le demande, aucune cave ne l'a dit.
- **Portails locaux et GetYourGuide (E10, E11) :** plus tard, un seul epic d'avance.
- **Guichet du vin valaisan pour les IA :** pas avant cinq caves en service, comme déjà recommandé.
- **Traduction en direct pendant la visite :** plus tard, les écouteurs d'Apple le font déjà en français et en allemand ([Apple](https://www.apple.com/ie/newsroom/2025/11/live-translation-on-airpods-expands-to-the-eu/)). À essayer un samedi avec la première cave.
- **Carnet de cuve à la voix :** vendanges 2028, comme la feuille de route.
- **Place de marché « pépite » et enchères (idée de Sam) :** non. Il faut des vendeurs, des acheteurs et des litiges à régler, pour une bouteille à 10 CHF.
- **Club ultra premium (idée de Sam) :** pas maintenant. Un club vit de soirées et de réseau, ce que Sam ne veut pas faire.
- **Case « payé sur place », assistant qui modifie ou annule seul, liste du jour imprimable :** attendent qu'une cave le demande.
- **Tableau de bord, SMS, caisse, robot d'aide :** non avant le pilote, déjà écarté dans [[pilote]].

## À trancher par Sam
Rien pour l'instant. Montrer aux vignerons ce que les IA disent de leur cave : c'est oui (D-165).

La relance qui cite le goût d'un visiteur (E17, rang 4) se décidera à son tour. L'envoi du souvenir est déjà accepté (D-154).
