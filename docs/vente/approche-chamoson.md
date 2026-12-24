---
type: guide-vente
maj: 2026-12-24
---

# Approcher les caves de Chamoson

> Pour Sam, qui passe par ses contacts à Chamoson. Rien ne part en ton nom sans toi : ce guide te prépare, tu parles.

**En bref.** Au contact, demande une présentation, pas une vente : « trois quarts d'heure avec la cave pour comprendre comment elle gère ses visites ». À la cave, écoute d'abord (20 minutes), montre ensuite sur *ses* offres (10 minutes), puis imaginez ensemble sa cave en 2030 (5 minutes). Tu repars avec une réponse claire : pilote ou non.

## 1. Quelles caves demander à ton contact

Le secteur de Chamoson compte 38 caves au registre (26 à Chamoson, 12 à Saint-Pierre-de-Clages), dont 25 dans l'association Chamoson Swiss Wine. Source : `caves/registre.csv` (relevés des 30.11 et 2.12.2026). Les chiffres sont à revérifier avant chaque entretien.

**1. Sélection Comby.** Jusqu'à 200 personnes, visites, vignoble, vendanges, 32 avis Google. Site Wix, aucune réservation en ligne, pas de version allemande relevée.
*Ce qu'on lui apporte :* groupes et devis (E3), réservation en allemand (E5), assistant qui prépare les réponses aux demandes (E6).

**2. La Tornale et Petite Vertu.** 50 personnes chacune, visites et dégustations, aucune réservation en ligne.
*Ce qu'on leur apporte :* le module sur leur site (E5), un seul agenda.

**3. Le Banneret, Vieux Pressoir (Crittin), Cave St-Pierre.** Elles utilisent déjà Eventbrite ou Weezevent pour leurs événements : le besoin existe.
*Ce qu'on leur apporte :* tout au même endroit, sans commission EnCave sur les billets (quand le paiement en ligne sera ouvert, les frais de Stripe resteront à la cave).

**4. Cave Cybèle.** Pas de site. Petit domaine (1,5 ha), 23 vins, visites, vendanges, allemand et italien.
*Ce qu'on lui apporte :* la page de réservation hébergée par EnCave (`/r/<cave>`), sans site à faire.

**5. Cave Claire Remondeulaz.** Pas de site, active sur Instagram, 10 personnes au plus.
*Ce qu'on lui apporte :* le lien de réservation dans sa bio Instagram, le code QR à la cave.

Mon conseil : vise une cave du haut du tableau pour le pilote (beaucoup de visiteurs, un vrai test) et une petite cave sans site pour vérifier que l'outil tient pour une personne seule. Si ton contact connaît quelqu'un d'autre, prends : la meilleure cave est celle qui accepte de te recevoir.

## 2. Ce que tu dis au contact

Le contact te prête sa confiance. Demande-lui peu, et dis-lui ce que tu ne feras pas.

**Message (WhatsApp ou de vive voix), à adapter à ta façon de parler :**

> Salut [prénom] ! Je développe EnCave, un outil pour que les caves du Valais gèrent leurs dégustations et leurs visites sans y passer leurs soirées : les visiteurs réservent seuls en ligne, en allemand comme en français, et un assistant prépare les réponses aux demandes, qu'il n'a plus qu'à valider.
>
> Je cherche deux ou trois caves de Chamoson pour le tester cet hiver et le construire avec elles. Tu connais bien [cave] : tu serais d'accord de me présenter ? Trois quarts d'heure, à la cave, quand ça les arrange. Je ne viens pas vendre, je veux surtout comprendre comment ils s'organisent.
>
> Si ce n'est pas le moment pour eux, aucun souci.

**Si le contact demande « c'est quoi exactement ? » :** montre-lui la démo d'une minute sur ton téléphone (https://encave-ashen.vercel.app/demo). Elle parle d'elle-même.

**Ce que tu peux lui demander, en plus de la présentation :**
- Qui, dans la cave, s'occupe des visites et des e-mails (le vigneron, sa femme ou son mari, une secrétaire) ? C'est cette personne qu'il faut voir, pas seulement le patron.
- Est-ce qu'il y a eu une galère récente (groupe oublié, double réservation, Alémaniques sans réponse) ? Ça te donne la première question de l'entretien.

**Moment (mon conseil) :** lance les présentations maintenant, et place les entretiens après les fêtes, dès la mi-janvier. Demande au contact quelle période la cave préfère.

## 3. Préparer l'entretien

### La veille (je peux le faire pour toi en une heure)
Donne-moi le nom de la cave : je fais sa fiche (`/fiche-cave`) et je te prépare une page d'une seule feuille.
- Ce qu'elle propose aujourd'hui (offres, prix, capacité, langues) et comment on réserve chez elle (téléphone, formulaire, Eventbrite…).
- Ses avis Google : ce que les visiteurs aiment, ce dont ils se plaignent (réponse lente, pas d'allemand…).
- **Ses propres offres saisies dans EnCave**, en français et en allemand, en captures d'écran sur ton téléphone. Rien n'est mis en ligne à son nom. Une cave réagit mieux à ses propres offres qu'à une cave fictive.

### Ce que tu prends
- Ton téléphone avec la démo et les captures de sa cave. Pas d'ordinateur : le vigneron ne touche jamais un logiciel de bureau (D-037), et c'est un argument.
- Un carnet. Ou tu dictes tes notes en sortant, dans la voiture.

### L'état réel du produit, pour ne rien promettre de faux
- **Prêt :** offres en trois langues, agenda, réservations, page et module de réservation, liste du jour, paiement par carte (test), lien avec Google ou Outlook Agenda (pas encore essayé dans une vraie cave).
- **Pas encore branché :** les e-mails sont en mode test (ils partent tous vers toi tant que tu n'as pas dit « on passe en réel »). La lecture de la boîte e-mail de la cave n'est pas construite. WhatsApp est codé mais attend l'application Meta d'EnCave. Pour l'instant, on colle le message reçu dans l'assistant. TWINT attend la validation de Stripe.
- Phrase honnête : « Ce que je te montre tourne en mode test. Les vrais e-mails partent dès la mise en service. WhatsApp attend une démarche chez Meta, et ta boîte e-mail n'est pas encore reliée. »

## 4. L'entretien (45 minutes)

### Ouvrir (5 min)
« Merci de me recevoir. Je ne viens pas vendre : je construis un outil pour les caves et je veux qu'il colle à ce que tu vis vraiment. Je vais surtout poser des questions. Si à la fin ça t'intéresse, on en parle. Sinon tu m'auras quand même beaucoup aidé. »

### Écouter (20 min)
La règle : demander **ce qui s'est passé**, jamais « est-ce que tu utiliserais… ». Les gens sont polis avec les idées, honnêtes avec leurs souvenirs.

1. Raconte-moi la dernière réservation de groupe. Comment elle est arrivée, combien d'échanges, combien de temps ?
2. Par où arrivent les demandes ? Téléphone, e-mail, WhatsApp, Instagram, offices du tourisme, valais.ch ? Laquelle prend le plus de temps ?
3. Où est-ce que tu notes les réservations ? Qui d'autre doit les voir ?
4. Combien de demandes par semaine en haute saison ? Combien restent sans réponse ou partent trop tard ?
5. Les Alémaniques : qui leur répond, en quelle langue, en combien de temps ?
6. La dernière fois qu'il y a eu un raté (oubli, doublon, groupe qui ne vient pas) : qu'est-ce qui s'est passé, et qu'est-ce que ça a coûté ?
7. Est-ce que tu as déjà essayé un outil (Eventbrite, formulaire, agenda partagé) ? Pourquoi tu l'as gardé ou laissé ?
8. Si tu avais deux heures de plus par semaine, tu les mettrais où ?
9. Ce que tu paies aujourd'hui pour ton site, tes billets, ta pub : à peu près combien par mois ?

Note les mots exacts : ce sont ceux de la landing et des messages de demain.

### Montrer (10 min)
Sur ton téléphone, dans cet ordre, en reprenant ce qu'il vient de dire :
1. **Ses offres**, déjà en allemand : « Voilà ta dégustation, telle qu'un Zurichois la voit. »
2. **Le visiteur qui réserve** seul, de jour comme de nuit, sur la page de la cave.
3. **L'assistant** qui lit une demande de groupe en allemand et prépare la réponse avec les vrais créneaux et le prix. Le vigneron valide d'un geste.
4. **La liste du jour** : qui vient, combien, quelle langue.

Puis tais-toi et regarde sa réaction. La question qui compte : « Qu'est-ce qui te manquerait pour l'utiliser dès le printemps ? »

### Imaginer le futur ensemble (5 min)
Voir la section 5. C'est le moment où la cave cesse d'être cliente et devient partenaire.

### Conclure (5 min)
Une seule proposition, simple :
- **Le pilote :** on met ses offres en ligne ensemble (une heure, je fais la saisie), il utilise EnCave pendant le pilote ([à trancher par Sam : gratuité et durée du pilote]), et on se voit une fois par mois pour corriger ce qui gêne. *La proposition de D-093 (gratuit jusqu'à la porte du rang 1) n'est pas confirmée : tranche avant le premier entretien.*
- **En échange :** son avis franc, et le droit de dire « Cave X à Chamoson l'utilise » si ça lui plaît.
- **Après le pilote :** il fait partie des 5 caves fondatrices, -50 % à vie (D-093), soit 45 CHF par mois pour Essentiel ou 95 CHF pour Cave avec l'assistant.

Un « je vais réfléchir » vaut non. Fixe alors une date : « Je te rappelle le 20 janvier, ça te va ? »

**Signaux d'un vrai oui :** il te donne ses offres et ses prix sur place, il te présente la personne qui gère les e-mails, il fixe la date de mise en route, il cite un autre vigneron à qui en parler.

## 5. Imaginer le futur avec la cave

Le but : que la cave construise EnCave avec toi, pas qu'elle achète un logiciel. On s'appuie sur la vision « Le vin en 2031 » (`docs/produit/vision-ia-2031.md`), racontée simplement.

### Comment l'amener (trois temps)

**1. Sa semaine idéale.** « Imagine un samedi de juin, en 2030. Tout se passe bien. Tu es où, tu fais quoi ? Qu'est-ce qui s'est passé tout seul pendant la nuit ? » Laisse-le parler. Il dira presque toujours « à la vigne » ou « avec les clients », pas « au bureau ».

**2. Une scène.** Raconte-lui la scène du samedi de juin 2031 (la vision, section 1), à Chamoson au lieu de Fully : le vigneron demande « qui vient aujourd'hui ? » sans sortir le téléphone, un couple de Zurich a réservé par son assistant, la voix du vigneron est traduite en allemand dans leurs écouteurs, le soir il dicte ce que les clients ont aimé. Puis : « Qu'est-ce qui te plaît là-dedans ? Qu'est-ce qui te fait peur ? »

**3. Les quatre paris, comme une carte à choisir.** Montre-les et demande lequel il voudrait essayer en premier, avec toi :

- **La cave lisible par les assistants.** « Quand un Zurichois demande à ChatGPT où goûter du Johannisberg à Chamoson, c'est toi qui sors, avec tes vrais horaires. » *Essai :* on pose 20 questions à trois assistants, on publie ses offres, on recommence un mois plus tard. Zéro franc.
- **La mémoire du goût.** « Tu te souviens de ce que chaque client a aimé, même trois ans après. » *Essai :* un week-end, après chaque visite, il dicte dix secondes.
- **Ta voix dans la langue du visiteur.** « Tu racontes en français, ils t'entendent en allemand. » *Essai :* un samedi avec des Alémaniques, son téléphone et des écouteurs.
- **La mémoire de la cave.** « Ton carnet de cuve, dicté, qui répond à tes questions. » *Essai :* un week-end de travail en cave, notes à la voix.

### Chamoson, premier village pilote
Une idée à tester sur le contact et la première cave, sans rien promettre : 25 caves de Chamoson et Saint-Pierre-de-Clages sont dans la même association. **« Chamoson, le premier village du vin réservable en ligne, en trois langues, et par les assistants IA. »** Une page commune « Que faire à Chamoson ce samedi ? » avec les créneaux de toutes les caves participantes, un week-end d'essai partagé, un comparatif anonyme des chiffres dès cinq caves (vision, section 5). C'est le terroir avant l'outil, et ça parle à l'association. Contacter l'association est une action en ton nom : à décider après les deux premiers entretiens.

### Ce qu'il faut dire clairement
- Le vigneron décide toujours. Les agents font le bureau, pas le vin ni le prix.
- Ses données restent à lui, cloisonnées, et il peut partir avec (pas encore de bouton d'export : on les lui sort dans un fichier).
- Rien de « futur » n'est essayé sans son accord écrit (le goût des visiteurs et la voix touchent des données personnelles).

### Les questions à noter pour nous
- Lequel des quatre paris l'attire le plus ? Lequel le gêne ?
- Accepterait-il qu'un assistant réserve chez lui, dans des limites qu'il fixe ?
- Qu'est-ce qu'il aimerait que ses visiteurs retrouvent de lui après la visite ?

## 6. Ce qu'il ne faut pas faire
- **Ne pas critiquer son site** ni lui envoyer un audit (D-030 : aucun audit ne part).
- **Ne pas parler d'IA en premier.** On parle de temps gagné, de visiteurs, d'allemand. L'IA vient dans la partie « futur ».
- **Ne pas promettre une date** pour WhatsApp ou la boîte e-mail. « Ce n'est pas encore ouvert, je te dirai quand ça l'est. »
- **Ne pas laisser l'appli à installer.** On fait la mise en route ensemble, sur place ou au téléphone.
- **Ne pas parler des autres caves** par leur nom, sauf celles qui ont dit oui pour être citées.

## 7. Après l'entretien
1. Dans la voiture, dicte tes notes (5 minutes) et colle-les dans le fil : mots exacts, chiffres, galères, réaction à la démo, pari choisi.
2. Je mets à jour la fiche de la cave dans `caves/`, et les hypothèses touchées (H-16 : une cave paie ; H-33 à H-39 pour les paris).
3. Si c'est un oui : je prépare la cave dans EnCave avec ses offres. Avant qu'un vrai visiteur ne réserve, il te faudra dire « on passe les e-mails en réel » (D-082) et retirer la cave de démonstration de la production.
4. Remercie ton contact, quel que soit le résultat.

## À trancher par Sam
- **Gratuité pendant le pilote :** je l'ai proposée en D-093, tu ne l'as pas confirmée. Le guide ne la promet qu'une fois que tu as dit oui. [à trancher par Sam : gratuité et durée du pilote]
- **L'idée « Chamoson village pilote »** : on la teste seulement en entretien, ou tu en parles à l'association ?
