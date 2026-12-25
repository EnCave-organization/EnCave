---
type: roadmap
auteur: agent directeur-produit
maj: 2026-12-25
statut: proposition, à relire par Sam
---

# Prochains sujets

> 1. **Le but :** une première cave qui lâche son carnet, puis cinq qui paient.
> 2. **À prendre en premier :** recopier son carnet dans EnCave sans écrire à vingt clients.
> 3. **Ensuite :** la maquette de la fiche Google et, si tu dis oui, l'alerte sur le téléphone et le bilan du mois.
> 4. **Le pari à montrer :** ce que ChatGPT répond quand on cherche une cave en Valais.
> 5. **Pour toi :** deux questions, tout en bas.

Aucune vraie cave n'utilise encore EnCave. Les besoins ci-dessous viennent des agents testeurs, de Sam ou de nos suppositions, et chaque sujet le dit.

Déjà en route, pas recopié ici : les six corrections de [[pilote]] et l'assistant en vraie conversation (PR 160). La suite des tâches est dans [[progression]].

## À construire

### 1. Recopier son carnet sans écrire aux clients
**État :** `prêt`, à coder après les corrections 1, 3 et 4 de [[pilote]], qui touchent le même formulaire.

**Le problème.** Une cave démarre un mardi avec vingt réservations dans son carnet. Une fois les e-mails en réel, chaque ligne recopiée avec une adresse envoie une confirmation. Vingt clients reçoivent un message pour une visite réglée au téléphone il y a un mois.
- **D'où on le sait :** vu par la `secretaire-cave` le 25.12, et vérifié dans le code. Le formulaire annonce la confirmation, sans choix. [[pilote]] le range dans le premier mois ; je le remonte, parce que le carnet se recopie le premier jour.

**Ce qui change pour la cave.** Dans « Nouvelle réservation », une case « Ne pas envoyer de confirmation ».
- Décochée au départ. Après un enregistrement coché, la saisie suivante la garde cochée et le dit.
- Elle retient seulement la confirmation. Le rappel de la veille part comme d'habitude.
- La fiche de la réservation dit que la confirmation n'est pas partie, et pourquoi.

**Réussi quand :** vingt réservations fictives recopiées ne préparent aucune confirmation, et la `secretaire-cave` y arrive sans aide. Avec la vraie cave, on chronomètre : le testeur estime 15 à 20 minutes, personne ne l'a mesuré.

**Remarquable ?** Non, c'est nécessaire. La version qui étonne est le pari 2.

**Hors sujet :** import de fichier, liste de clients, saisie en tableau.

### 2. Une réservation arrive, le téléphone du vigneron le dit
**État :** `attend Sam` (question 2). Hors référence : E4.4 prévoit l'e-mail et WhatsApp. Après son oui : avis du tech lead, puis maquette.

**Le problème.** Vendredi soir, une famille de Zurich réserve pour samedi 10 h. Le vigneron est à la vigne et n'ouvre pas ses e-mails. Il l'apprend quand la voiture se gare.
- **D'où on le sait :** le `vigneron-novice` l'a relevé le 25.12. Les alertes partent par e-mail seulement, et rien ne marque une réservation comme nouvelle dans l'application. WhatsApp attend le compte Meta.
- **Supposé :** qu'un vigneron lit mieux une notification qu'un e-mail. On le demande à la première cave.

**Ce qui change pour la cave.** EnCave s'installe sur l'écran d'accueil et prévient comme une application : « Samedi 10 h, 4 personnes, en allemand ». Un toucher ouvre la réservation. Pour une demande, il ouvre une réponse préparée, à relire et à valider. Cette réponse est à construire pour les demandes venues du site ; elle existe aujourd'hui pour les messages collés dans l'assistant.
- Une réservation venue du site reste marquée « nouvelle » jusqu'à ce que la cave l'ouvre.
- Pas de nom de visiteur sur l'écran verrouillé.
- L'e-mail reste, pour ceux qui n'installent rien.

**Faisable ?** Sur iPhone, oui depuis iOS 16.4, si l'application est sur l'écran d'accueil et si la personne accepte d'un geste, sans compte développeur Apple ([WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)). L'architecture prévoit une application installable (D-040), mais le code n'a encore ni manifeste ni service de notification.

**Réussi quand :** l'alerte arrive en moins d'une minute sur un iPhone et un Android réels, et la première cave ouvre huit réservations en ligne sur dix le jour même.

**Remarquable :** la réponse préparée à un toucher de l'alerte, en allemand pour le client et en français pour la cave. Une simple alerte, tout le monde en a.

**Hors sujet :** SMS, WhatsApp, réglage fin par type d'alerte, application de store, travail hors réseau.

### 3. Le bilan du mois : « voilà ce qu'EnCave a fait pour toi »
**État :** `attend Sam` (question 2). Hors référence : c'est proche des statistiques d'E18, au rang 4, donc cela avancerait une petite partie de ce rang. À avoir avant la fin du premier mois de la première cave.

**Le problème.** Après trois mois gratuits, la cave décide de payer 45 ou 95 CHF. Elle se souvient de deux réservations et d'un bug. Sam n'a rien à poser sur la table.
- **D'où on le sait :** la porte du rang 1 demande cinq caves qui paient (H-16), et [[pilote]] fixe des chiffres de réussite que personne ne calcule. La vision 2031 dit de montrer chaque mois le travail fait.
- **Supposé :** qu'un bilan aide à dire oui. On le saura au premier bilan de pilote.

**Ce qui change pour la cave.** Le premier du mois, un e-mail court, lisible en vingt secondes :
- les réservations et les personnes attendues, et la part arrivée sans appel ;
- celles prises le soir ou le dimanche, et celles en allemand ou en anglais ;
- les réponses préparées par l'assistant, et le délai pour répondre ;
- les absents.

La base garde déjà le canal, la langue, l'heure de création, l'arrivée et l'heure de réponse. Un chiffre nul ou trop petit ne s'affiche pas.

**Réussi quand :** chaque chiffre se retrouve en comptant à la main sur la cave fictive, et la première cave dit au bilan lequel compte pour elle.

**Remarquable :** le bilan compte le travail fait par les agents, pas les clics. Il ne contient ni « heures gagnées » inventées, ni comparaison avec une autre cave.

**Hors sujet :** tableau de bord, graphiques, chiffre d'affaires du vin, statistiques E18.

### 4. La fiche Google de la cave (E9), préparée seulement
**État :** `maquette à valider par Sam`. La maquette reste à dessiner. Aucun code avant la porte du rang 1.

**Le problème.** Un couple cherche une dégustation sur Google Maps, tombe sur la fiche de la cave et trouve un téléphone, des horaires d'un autre été et aucun bouton pour réserver.
- **D'où on le sait :** la situation est supposée. Le fait connu : 12 caves sur 224 ont un outil de réservation en ligne, d'après notre scan du 2.12.2026. À vérifier en regardant la fiche des trois caves proposées par Sam.

**Ce qui change pour la cave.** Un bouton « Réserver » et des horaires justes, vendanges comprises, sans ressaisie. Le plan existe : [[produit/plans/e9-fiche-google]].

**À dessiner :** l'étape 0, où la cave copie ce qu'EnCave a préparé, et l'écran « Aujourd'hui sur Google » face à « Ce qu'EnCave propose ».

**Réussi quand :** Sam valide la maquette au téléphone. Plus tard, 10 % des réservations en ligne viennent de la fiche en trois mois (H-43).

**Remarquable :** une fermeture saisie dans EnCave depuis la vigne ferme aussi la fiche Google.

**Hors sujet :** réponses aux avis, création d'une fiche, portails (E10).

### Déjà notés dans [[progression]], du rang 1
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
- **L'essai :** un week-end chez la première cave, une note de dix secondes après chaque visite. Aucun envoi, aucun code.
- **On continue si** la note est faite deux fois sur trois sans rappel (H-35). La relance elle-même attend les rangs 3 et 4 (E12, E17).
- **Attend une cave**, et l'accord de Sam sur le goût des visiteurs (tout en bas).

## Écarté ou plus tard
- **Caves ouvertes au printemps :** plus tard. La dernière édition de printemps trouvée est celle de mai 2026, les dates 2027 ne sont pas publiées sur [le site officiel](http://caves-ouvertes-valais.ch/). À reprendre dès qu'une cave est en service.
- **Groupes d'entreprise, acompte et facture :** attend une cave qui en reçoit vraiment. La secrétaire testeuse le demande, aucune cave ne l'a dit.
- **Portails locaux et GetYourGuide (E10, E11) :** plus tard, un seul epic d'avance.
- **Guichet du vin valaisan pour les IA :** pas avant cinq caves en service, comme déjà recommandé.
- **Traduction en direct pendant la visite :** plus tard, les écouteurs d'Apple le font déjà en français et en allemand ([Apple](https://www.apple.com/ie/newsroom/2025/11/live-translation-on-airpods-expands-to-the-eu/)). À essayer un samedi avec la première cave.
- **Carnet de cuve à la voix :** vendanges 2028, comme la feuille de route.
- **Place de marché « pépite » et enchères (idée de Sam) :** non. Il faut des vendeurs, des acheteurs et des litiges à régler, pour une bouteille à 10 CHF.
- **Club ultra premium (idée de Sam) :** pas maintenant. Un club vit de soirées et de réseau, ce que Sam ne veut pas faire.
- **Tableau de bord, SMS, caisse, robot d'aide :** non avant le pilote, déjà écarté dans [[pilote]].

## À trancher par Sam
1. **Montrer aux vignerons ce que les IA disent de leur cave ?** Tu avais refusé d'envoyer des audits (D-030). Ici rien ne part : c'est toi qui le montres, assis avec eux. Je recommande oui.
2. **Ajouter les sujets 2 et 3 à la référence du produit ?** Les alertes sur le téléphone et le bilan du mois n'y sont pas. Je recommande oui pour les deux : l'une évite un visiteur devant une porte fermée, l'autre aide une cave à décider de payer. Le bilan prend un petit morceau des statistiques du rang 4 (E18) : dire oui, c'est l'avancer.

La question du goût des visiteurs (pari 3) est déjà posée dans [[produit/vision-ia-2031]], section 9, question 2. Sans ton oui, ce pari s'arrête à la note interne.
