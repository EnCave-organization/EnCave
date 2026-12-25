---
type: roadmap
auteur: agent directeur-produit
maj: 2026-12-25
statut: proposition, à relire par Sam
---

# Prochains sujets

> 1. **Le but :** une première cave qui lâche son carnet, puis cinq qui paient. Le périmètre est dans [[produit/mvp]].
> 2. **À prendre en premier :** le terrain où jouer une semaine comme une vraie cave.
> 3. **Ensuite :** recopier son carnet sans écrire aux clients, cacher ce qui ne marche pas chez une vraie cave, puis montrer les réservations nouvelles.
> 4. **À te montrer :** la maquette du bilan du mois, puis celle de l'alerte sur le téléphone.
> 5. **Pour toi :** une question, tout en bas.

Aucune vraie cave n'utilise encore EnCave. Les besoins ci-dessous viennent des agents testeurs, de Sam ou de nos suppositions, et chaque sujet le dit.

## La file des codeurs
> Recoupée le 25.12.2026 avec les corrections du pilote et [[produit/preparer-la-suisse]] (D-152). Les lettres renvoient aux PR de [[produit/plans/mvp-suite]], qui ont leurs tests : pas besoin de rappeler le `planificateur`. La PR qui finit une ligne la retire d'ici. « Pris » : un thread y travaille, une routine n'y touche pas.

**Déjà pris** par le thread « Trouver ce qui manque au pilote » : les messages non partis, « Un souci ? », l'offre dictée et le lien secret de l'agenda (la PR qui suit la 168). L'heure libre, la coupure de réseau et l'e-mail faux sont mergés (PR 168).

**À coder, dans cet ordre**

| | Quoi | Peut partir | Qui |
|---|---|---|---|
| C | Terrain d'essai d'une cave ordinaire (sujet 1) | tout de suite | **pris**, « Créer une cave d'essai ordinaire » |
| – | Pages légales liées sur la vitrine, formulaires ouverts dans deux onglets | tout de suite | **pris**, « Coder la suite du MVP » |
| A | Compter dès le premier jour ce qui ne se rattrape pas | tout de suite | **pris**, « Coder la suite du MVP » |
| – | Lire en français le brouillon allemand de l'assistant avant de l'envoyer (`recevoirDemande` ne remplit pas `reponseFr`) | après A, même fichier ; petit, sans plan | **pris**, « Coder la suite du MVP » |
| D | Recopier son carnet sans écrire aux clients (sujet 2) | après A | **pris**, « Coder la suite du MVP » |
| B | La démo n'envoie jamais de vrai e-mail ; pas de résumé du soir vide | après D et la PR qui suit la 168 | **pris**, « Coder la suite du MVP » |
| E | Cacher ce qui ne marche pas chez une vraie cave (sujet 3) | après B | **pris**, « Coder la suite du MVP » |
| F | « Nouvelle » sur une réservation du site (sujet 4) | après D et B | **pris**, « Coder la suite du MVP » |
| G | La commande qui calcule le bilan du mois | après A et D | Reste à faire |
| – | Export des réservations et des visiteurs à l'écran (sujet 7) | après G, à planifier | Avancer la roadmap |
| – | Fermeture d'un compte de cave, par une commande (sujet 7) | après l'export, avant qu'une cave puisse partir, à planifier | Avancer la roadmap |
| – | Finitions du premier mois : une fermeture nomme les réservations touchées, le nom remplacé en silence, l'alerte du soir qui compte les vieux échecs. Rejouer chaque point d'abord | après F ; petit, sans plan | Reste à faire |
| – | Un numéro de réservation propre à chaque cave | après F, avant la deuxième cave, à planifier | Avancer la roadmap |

B passe obligatoirement avant les e-mails en réel. Les lignes de C à E passent avant la première cave ; F et G aussi si elles sont prêtes, sans la retarder.

**Pas à coder maintenant**
- **Attend une maquette, puis le oui de Sam :** l'e-mail du bilan (sujet 6), l'alerte sur le téléphone (sujet 5).
- **Attend un geste de Sam :** `encave.ch`, le contact d'aide, les textes légaux, les e-mails en réel, Vercel Pro (et avec lui la reprise des envois plusieurs fois par jour), l'application Meta, l'accès à la fiche Google.
- **Attend la première cave :** les outils d'écriture de l'assistant, « payé sur place », la liste imprimable, l'essai du souvenir de dégustation (à la main).
- **Attend cinq caves qui paient, ou plus tard :** la fiche Google et les portails, et tout le travail suisse. Le recoupement n'a rien trouvé de suisse à coder aujourd'hui.

## À construire

### 1. Une semaine jouée comme une vraie cave
**État :** `en cours`, terrain pris par le thread « Créer une cave d'essai ordinaire » : PR C de [[produit/plans/mvp-suite]]. La semaine elle-même est prise par le thread « Trouver ce qui manque au pilote », qui la fait jouer après ses corrections. Aucun écran ne change.

**Le problème.** Le jour de la mise en service, la cave ouvre une application où aucun testeur n'a passé une semaine. Un seul test automatique couvre son premier jour. Nos deux testeurs jouent toujours une cave de démonstration : « Trois Murets », ou une cave ouverte avec une adresse d'essai, que le code traite aussi en démonstration.
- **D'où on le sait :** lu dans le code le 25.12 (`src/db/inscription.ts`, `src/domaine/paiement/disponibilite.ts`). Une vraie cave a d'autres écrans de paiement, un code de connexion qui ne s'affiche pas, et parfois une attente de validation.

**Ce qui change.** Le terrain d'essai sait ouvrir une cave ordinaire, sans rien affaiblir en production. La `secretaire-cave` et le `vigneron-novice` y jouent le parcours entier : inscription, première offre, lien, réservation d'un visiteur en allemand, samedi, lendemain.

**Réussi quand :** les deux rapports existent, et chaque écart est corrigé ou rangé ici.

**Remarquable ?** Non, c'est nécessaire.

**Hors sujet :** vrais e-mails, Stripe, IA, données d'une vraie cave.

### 2. Recopier son carnet sans écrire aux clients
**État :** `en cours`, PR D de [[produit/plans/mvp-suite]]. À coder après la PR A du même plan et les corrections 1, 3 et 4 de [[pilote]], qui touchent le même formulaire.

**Le problème.** Une cave démarre un mardi avec vingt réservations dans son carnet. Une fois les e-mails en réel, chaque ligne recopiée avec une adresse envoie une confirmation. Vingt clients reçoivent un message pour une visite réglée au téléphone il y a un mois.
- **D'où on le sait :** vu par la `secretaire-cave` le 25.12, et vérifié dans le code. Le formulaire annonce la confirmation, sans choix. Il passe avant la première cave, parce que le carnet se recopie le premier jour.

**Ce qui change pour la cave.** Dans « Nouvelle réservation », une case « Ne pas envoyer de confirmation ».
- Décochée au départ. Après un enregistrement coché, la saisie suivante la garde cochée et le dit.
- Elle retient seulement la confirmation. Le rappel de la veille part comme d'habitude.
- La fiche de la réservation dit que la confirmation n'est pas partie, et pourquoi.

**Réussi quand :** vingt réservations fictives recopiées ne préparent aucune confirmation, et la `secretaire-cave` y arrive sans aide. Avec la vraie cave, on chronomètre : le testeur estime 15 à 20 minutes, personne ne l'a mesuré.

**Remarquable ?** Non, c'est nécessaire. La version qui étonne est le pari 2.

**Hors sujet :** import de fichier, liste de clients, saisie en tableau.

### 3. Une cave ne voit que ce qui marche chez elle
**État :** `en cours`, PR E de [[produit/plans/mvp-suite]], après la PR B (un fichier commun) et le lien « Un souci ? » de [[pilote]], qui touche le même menu.

**Le problème.** Le vigneron ouvre « Plus » et touche « Paiements » : un relevé à zéro, qui le restera. Sa liste « Pour aller plus loin » lui propose « Encaisser en ligne », qui ne peut pas aboutir, et « Recevoir les alertes sur WhatsApp », marqué « Bientôt ».
- **D'où on le sait :** lu dans le code le 25.12 (`sections.ts`, `src/domaine/inscription/premiers-pas.ts`, `offres/fiche.tsx`). Aucun testeur ne l'a signalé : la cave de démonstration, elle, encaisse en simulation.

**Ce qui change pour la cave.** Tant qu'elle ne peut pas relier Stripe et n'a encaissé aucun paiement : pas d'entrée « Paiements », pas de ligne « Encaisser en ligne », et une nouvelle offre propose seulement les paiements qui marchent. La ligne WhatsApp et la phrase sur Meta reviennent le jour où WhatsApp marche.
- **À garder :** les mentions légales de la cave, qui se remplissent dans Réglages, Paiement. Une offre déjà réglée sur un acompte ne change pas toute seule.

**Réussi quand :** sur une cave ordinaire, chaque entrée du menu et de la liste mène à quelque chose qui marche. La cave de démonstration ne change pas.

**Remarquable ?** Non, c'est de la finition.

**Hors sujet :** nouveau réglage, ordre des onglets du téléphone, assistant.

### 4. Une réservation venue du site se voit comme nouvelle
**État :** `en cours`, après la PR B, le sujet 2 et les corrections 6 et 8. Plan : PR F de [[produit/plans/mvp-suite]] (corrections 6 et 8 : celles de [[produit/plans/corrections-pilote]]). Sorti de l'alerte sur le téléphone (E4.7), pour ne pas attendre sa maquette.

**Le problème.** Lundi matin, la secrétaire ouvre EnCave. Trois réservations sont arrivées par le lien pendant le week-end, mêlées aux vingt qu'elle a recopiées. Elle doit relire ses e-mails pour savoir lesquelles elle n'a jamais vues.
- **D'où on le sait :** relevé par le `vigneron-novice` le 25.12. Vérifié : aucun champ ne dit qu'une réservation a été ouverte.

**Ce qui change pour la cave.** Une réservation prise par un visiteur porte la pastille « Nouvelle » dans la liste, l'agenda et « Aujourd'hui », jusqu'à ce qu'une personne de la cave ouvre sa fiche. Celles que la cave saisit elle-même ne la portent jamais.

**Réussi quand :** la `secretaire-cave` retrouve les trois réservations du week-end sans ouvrir ses e-mails.

**Remarquable ?** Non. Elle dit aussi si l'e-mail d'alerte suffit, ce qui décide du sujet 5.

**Hors sujet :** compteur sur l'icône, notification, marque par personne.

### 5. Une réservation arrive, le téléphone du vigneron le dit
**État :** `maquette à valider par Sam`. Maquette à dessiner, après celle du bilan. Avis du tech lead rendu le 25.12. Dans la référence : E4.7 (D-145).
**Quand la coder (D-152) :** maquette validée et `encave.ch` en place, car changer d'adresse fait perdre l'application installée et ses alertes. Puis on regarde trois semaines d'usage, une fois la pastille « Nouvelle » (sujet 4) en ligne, car elle seule mesure les ouvertures : si la première cave ouvre huit réservations du site sur dix le jour même grâce à l'e-mail (H-53), l'alerte attend. Exception : si la cave suivante est un vigneron seul, on la code sans attendre.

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

### 6. Le bilan du mois : « voilà ce qu'EnCave a fait pour toi »
**État :** `maquette à valider par Sam`. La maquette de l'e-mail reste à dessiner, en premier. Le calcul n'attend pas : la commande `pnpm cave:bilan` est la PR G de [[produit/plans/mvp-suite]]. Dans la référence : E4.8 (D-145), une petite partie des statistiques d'E18. À avoir avant la fin du premier mois de la première cave.

**Le problème.** Après trois mois gratuits, la cave décide de payer 45 ou 95 CHF. Elle se souvient de deux réservations et d'un bug. Sam n'a rien à poser sur la table.
- **D'où on le sait :** la porte du rang 1 demande cinq caves qui paient (H-16), et [[pilote]] fixe des chiffres de réussite que personne ne calcule. La vision 2031 dit de montrer chaque mois le travail fait.
- **Supposé :** qu'un bilan aide à dire oui. On le saura au premier bilan de pilote.

**Ce qui change pour la cave.** Le premier du mois, un e-mail court, lisible en vingt secondes :
- les réservations et les personnes attendues, et la part arrivée sans appel ;
- celles prises le soir ou le dimanche, et celles en allemand ou en anglais ;
- les réponses préparées par l'assistant, et le délai pour répondre ;
- les absents.

La part de l'assistant compte : c'est lui qui sépare la formule Cave de la formule Essentiel (D-092).

La base garde déjà le canal, la langue, l'heure de création, l'arrivée et l'heure de réponse. Un chiffre nul ou trop petit ne s'affiche pas.

**Réussi quand :** chaque chiffre se retrouve en comptant à la main sur la cave fictive, et la première cave dit au bilan lequel compte pour elle.

**Remarquable :** le bilan compte le travail fait par les agents, pas les clics. Il ne contient ni « heures gagnées » inventées, ni comparaison avec une autre cave.

**Hors sujet :** tableau de bord, graphiques, chiffre d'affaires du vin, statistiques E18.

### 7. Repartir avec ses données
**État :** à planifier, après la PR G (rien à prendre avant). Premier mois, et avant qu'une cave puisse partir.

**Le problème.** Au bilan, la cave dit non et demande ses réservations et ses clients. Aujourd'hui, un agent lance une commande et envoie des fichiers JSON qu'elle ne sait pas ouvrir. L'accord de pilote promet aussi l'effacement, que rien ne sait faire.
- **D'où on le sait :** référence, section 9. Vérifié : `pnpm cave:exporter` existe, aucune commande n'efface une cave entière.

**Ce qui change pour la cave.** Le propriétaire télécharge depuis « Mon compte » deux fichiers qui s'ouvrent dans Excel : ses réservations et ses visiteurs. La fermeture est une commande de l'agent, à écrire, lancée à chaque fois avec l'accord écrit de Sam : elle exporte, puis efface. Le journal garde les faits, sans les noms ni les e-mails.

**Réussi quand :** le fichier s'ouvre avec les accents et les numéros intacts ; sur le terrain, une cave effacée ne laisse aucune donnée personnelle, et la cave voisine est intacte.

**Remarquable :** pouvoir dire « tu repars avec tout, d'un bouton » avant que la cave ne signe.

**Hors sujet :** import, export programmé, bouton « Supprimer ma cave ».

### Déjà notés ailleurs
- **Fiche Google (E9), maquette :** `attend une cave`. D'abord regarder la fiche Google des trois caves proposées ; au scan du 2.12.2026, 12 caves sur 224 avaient un outil de réservation en ligne. Elle se dessine à la deuxième cave en service, après les maquettes de l'alerte et du bilan. Le plan existe : [[produit/plans/e9-fiche-google]]. Aucun code avant la porte du rang 1.
- **Alertes à la cave par WhatsApp (E4.4) :** `attend Sam`, l'application Meta d'EnCave.
- **Relier Gmail et Outlook à l'assistant (E6.1) :** `attend une cave`. D'abord vérifier la règle de sécurité de Google pour lire Gmail.
- **Paiement en ligne d'une offre que la cave valide elle-même (E8) :** `attend une cave` qui le demande.

## Paris
Un essai minuscule chacun, un à la fois. Aucun ne retarde la première cave.

### Pari 1. « Voilà ce que ChatGPT dit de ta cave »
- **L'idée :** Sam s'assied chez un vigneron et lui montre ce que les assistants IA répondent quand un Zurichois cherche une dégustation à Fully. Puis, un mois après la mise en service, la même question.
- **Ce qui existe :** la page de chaque cave se lit déjà par les IA, avec prix et prochain jour libre (D-112). Personne n'a mesuré l'effet.
- **Pourquoi nous :** aux États-Unis, Jessup Cellars a mis en janvier 2025 un assistant sur son propre site ([PR Newswire](https://prnewswire.com/news-releases/jessup-cellars-and-winespeakai-announce-a-first-of-its-kind-virtual-concierge-and-wine-educator-at-jessupcellarscom-302343575.html)). Il aide celui qui a déjà trouvé la cave. Pour le Valais, une recherche rapide le 25.12.2026 n'a rien montré ; cela ne prouve pas qu'il n'y a personne.
- **L'essai :** cinq questions à trois assistants, en français et en allemand. On note les caves citées et les erreurs. À faire avant que la première cave colle son lien, sinon le point de départ est perdu.
- **On continue si** les réponses contiennent des erreurs ou des oublis qu'un vigneron voudrait corriger. La mesure complète, vingt questions, reste H-33.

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
1. **Montrer aux vignerons ce que les IA disent de leur cave ?** Tu avais refusé d'envoyer des audits (D-030). Ici rien ne part : c'est toi qui le montres, assis avec eux. Je recommande oui.

La relance qui cite le goût d'un visiteur (E17, rang 4) se décidera à son tour. L'envoi du souvenir est déjà accepté (D-154).
