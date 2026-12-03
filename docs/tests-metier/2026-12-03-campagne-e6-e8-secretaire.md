# Campagne E6 à E8 : assistant, Jour J et paiement, vus par la secrétaire

Date : 3.12.2026. Application en ligne (https://encave-ashen.vercel.app), cave fictive Trois Murets, comptes claire (propriétaire), pierre (bureau) et lea (accueil). Playwright à 390 px, vérifié aussi avec un réseau lent simulé pour le Jour J. Captures `e6e8-secretaire-*` dans ce dossier. Un autre testeur (vigneron novice) travaillait en même temps sur les mêmes données : les lignes « TEST vigneron » ne sont pas de moi.

## En bref

- **Ça colle.** Le paiement de bout en bout fonctionne : acompte arrondi au franc supérieur, places tenues 15 minutes, remboursement automatique et intégral, remboursement partiel plafonné, relevé et export CSV justes au centime. Le Jour J est rapide (276 à 547 ms, 0,8 s en réseau lent) et « Arrivé » ou « Absent » se fait en un geste. Tous les messages portent « Mode essai : rien n'est parti ».
- **Ça ne marche pas.** En production, l'assistant ne lit aucun message collé (6 sur 6 : « n'a pas pu lire ») et le vigneron ne peut pas dicter « ajoute… » ni poser une question avec une heure. E6.2 à E6.4 et E6.7 sont donc hors service. Seule la traduction de la réponse fonctionne.
- **Ça coince.** La page du visiteur affiche « 160 CHF, à régler sur place » alors qu'il a payé 48 CHF en ligne. Une réservation « Paiement en cours » ne peut pas être annulée par la cave et reste dans l'agenda après les 15 minutes. Un message non lu par l'IA part en français à un client alémanique si on n'y prend pas garde.
- **À trancher par Sam :** acompte d'un client absent, réservation prise par téléphone sur une offre à acompte, visiteurs de passage au-delà de la capacité (section 5).

## 1. Garde-fou

Première réservation de test avant toute autre : N° 1045, `test.gerber@example.com`. Sa fiche montre pour chaque message « Mode essai : rien n'est parti ». Même état pour les 14 réservations suivantes, les 5 réponses de la boîte Demandes et les 3 messages de remboursement. Aucun « envoyé » ni « en cours » vu. Une réponse WhatsApp est « à copier », pas envoyée. Voir l'écart 8 pour un libellé trompeur juste après la validation.

## 2. Tableau des scénarios

| # | Scénario | Réf. | Verdict | Ce qui s'est passé |
|---|---|---|---|---|
| 1 | Message français collé : « on serait 8 samedi à 15 h, ça joue ? » | E6.2, E6.3 | **écart** | « À traiter à la main : l'assistant n'a pas pu lire ce message », en 3 s. Idem pour 5 autres messages (FR, DE, EN). |
| 2 | Mail en allemand d'une entreprise de Bâle, 30 personnes, « wir brauchen eine Rechnung » | E6.3, langue | **écart** | Non lu. Étiqueté « FR » dans la liste. Aucun choix de langue : la réponse partirait en français. |
| 3 | Brouillon allemand déjà lu (Anna Müller, 6 personnes samedi 15 h), envoi puis « Le visiteur a confirmé » | E6.4, E6.5, E6.6 | **colle** | Texte juste (créneau, 25 CHF, 150 CHF, lien). Envoi en mode essai. Un geste inscrit la réservation N° 1040 en revérifiant les places. |
| 4 | Même scénario : la cliente a déjà une réservation au même créneau (N° 1003) | règle des places | **coince** | Aucune alerte de doublon ; le créneau passe à « complet » avec deux Anna Müller à 15 h. |
| 5 | Demande de groupe de 25 (Tom Baker, anglais) : traduire ma réponse, envoyer | E6.4, E6.5 | **coince** | Traduction en 8 s, relue, envoyée. Mais le bouton « Inscrire la demande » disparaît dès la réponse : la demande n'existe jamais comme « à chiffrer ». |
| 6 | Question simple d'un client : parking pour un camping-car (WhatsApp) | E6.5, règles | **colle** | « À traiter à la main », réponse écrite par moi, « à copier ». Libellé contradictoire juste après l'envoi (écart 8). |
| 7 | Assistant du vigneron : « qui vient demain ? », « qui vient samedi ? », « combien de places samedi ? » | E6.8 | **colle** | Réponse en 1,1 s, juste, liste claire. |
| 8 | « Combien de places samedi à 15 h ? », « qui vient le 5 décembre ? », « de la place demain à 10 h ? » | E6.8 | **écart** | « L'assistant ne répond pas pour l'instant ». |
| 9 | « Combien de places pour la raclette ? » | E6.8 | **écart** | Répond sur aujourd'hui et une autre offre (« trop proche pour être réservé »). Fausse réponse sans le dire. |
| 10 | « Ajoute 4 personnes vendredi 10 h, groupe Müller » | E6.7 | **écart** | « L'assistant ne répond pas pour l'instant ». |
| 11 | Réglages, Assistant : passer en « Il répond seul », puis revenir | §11 niveaux d'autonomie | **colle** | Réglage gardé après rechargement, remis sur « Je valide ». Mode automatique non testé (l'IA ne lit pas). |
| 12 | Hors sujet : compté, jamais gardé | E6, règle de conservation | **non testé** | Impossible sans lecture. Le compteur « 1 message sans rapport cette semaine » est affiché. |
| 13 | Jour J : liste du jour, ouverture | E7.1 | **colle** | 276 à 547 ms, 0,8 s à 400 ms de latence. Heure, offre, nom, langue, personnes, montant, remarques. |
| 14 | Corriger une arrivée en absence (accueil) et inversement | E7.2 | **coince** | Marche, message clair (« Aucun message de suivi ne lui sera envoyé »). Mais le lien « Corriger » se cache sous « Ajouter une note ». |
| 15 | Note après la visite avec les trois mots d'un geste | E7.3 | **colle** | Notée en un temps, visible dans la page du jour, la fiche et le visiteur. Détails d'écriture, écarts 15 et 16. |
| 16 | Un car de 15 Zurichois sans réservation sur une visite de 10 places | E7.6 | **coince** | Ajouté en 2 touches et 2 champs, mais « 18 / 10 » sans avertissement et 675 CHF comptés. À trancher. |
| 17 | Avis Google : lien refusé sans https, accepté avec, remis à vide | E7.5 | **colle** | Message clair sur « https:// ». |
| 18 | Merci du lendemain, absent sans suivi, une invitation par an | E7.4, E7.5 | **non testé** | Dépend de la tâche du soir. Aucun écran ne montre à l'avance qui recevra le merci. |
| 19 | Offre à acompte créée par la cave (30 %) | E8.1 | **colle** | Une offre « TEST secrétaire acompte dégustation » en environ 4 minutes, 9 champs, 2 pages. Refus clair d'un paiement en ligne sur une offre à valider, mais seulement à l'enregistrement. |
| 20 | Visiteur alémanique réserve et paie l'acompte (TWINT) | E8.1, E8.2, E5 | **coince** | Page de paiement et confirmation justes en allemand. « (Carte) » reste en français et la page « Meine Buchung » donne un montant faux (écart 1). |
| 21 | Visiteur annule dans le délai (offre à 2 jours) | E8.3 | **coince** | Remboursement automatique de 48 CHF, message « Zurückerstattet 48 CHF ». Mais ni l'écran d'annulation ni la page finale ne disent qu'il sera remboursé. |
| 22 | Visiteur ne peut plus annuler (demain) | E8.3 | **coince** | « Trop tard pour annuler en ligne », sans dire que l'acompte reste acquis. |
| 23 | La cave annule une réservation payée (météo) | E8.3, règle « intégral » | **colle** | Remboursement intégral de 120 CHF, noté au journal et dans le relevé. |
| 24 | La cave annule « à la demande du visiteur » (demain, payé 24 CHF) | E8.3, §9 traçabilité | **écart** | Écran muet sur l'argent. Fiche « Annulée par le visiteur », journal « Le visiteur » au lieu de Claire, « Reste à rembourser 24 CHF ». |
| 25 | La cave annule « Doublon ou erreur » une réservation payée | E8.3 | **écart** | 24 CHF remboursés, aucun message au visiteur. |
| 26 | Remboursement manuel : 30 sur 24 payés, puis 10, puis 14 | E8.4 | **colle** | Refus clair du 30. Deux messages « Votre remboursement » dans la langue du visiteur. |
| 27 | Groupe qui passe de 10 à 12 puis à 2 sur une réservation payée 120 CHF | E3.6 + E8 | **écart** | Total 80 CHF, payé 120 CHF, la fiche dit « Payé en ligne » sans signaler 40 CHF en trop. |
| 28 | Places tenues : une réservation de 10 non payée, un autre visiteur | E8, règle des 15 min | **colle** | Le 2e visiteur voit « Plus que 2 places ». |
| 29 | Paiement qui arrive après 15 minutes, créneau repris par un autre | E8, règle des 15 min | **colle** | « Le temps pour payer est passé et le créneau n'a plus de place. Rien n'a été débité. » |
| 30 | Paiement en retard alors que la place est libre | D-079 (4) | **écart** | Même message « plus de place » alors que le créneau annonce 12 places libres au même moment. |
| 31 | Deuxième paiement sur le même lien | E8 | **colle** | Renvoyé à la page de confirmation, pas de double débit. |
| 32 | Réservation prise au téléphone sur l'offre à acompte | E8.1, règle « confirmée après paiement » | **écart** | « Confirmée », « À encaisser sur place : 80 CHF ». Aucun lien de paiement à envoyer. |
| 33 | Annuler une réservation « Paiement en cours » | §9, cycle de vie | **écart** | Pas de bouton ; l'adresse directe répond « Cette action n'est plus possible ». |
| 34 | Onglet Paiements et export CSV | E8.5 | **colle** | Encaissé 1712, remboursé 1516, net 196 = somme des lignes. CSV au point-virgule, date suisse, ligne « Net ». Accueil refusé (403), visiteur anonyme renvoyé à la connexion. |
| 35 | Acompte arrondi : 33 CHF × 3, 30 % | E8.1 | **colle** | 29,70 devient 30 CHF, solde 69 CHF. |
| 36 | Rôles : bureau et accueil | §9 | **colle** | Bureau voit Demandes et Paiements, pas les réglages de l'assistant. Accueil sans « Rembourser », sans « Annuler », sans onglet Paiements. |

## 3. Écarts avec la référence

### Grave

**1. L'assistant ne lit aucun message en production (E6.2, E6.3, E6.4, E6.7, critère « brouillon en moins de 2 minutes »).**
Où : Demandes, « Coller un message reçu » ; page Assistant.
Ce que j'ai fait : collé 6 messages en français, allemand et anglais, dont des demandes simples.
Attendu : une lecture (offre, date, personnes, langue) et un brouillon.
Constaté : toujours « À traiter à la main : l'assistant n'a pas pu lire ce message », sans raison. L'autre testeur a le même résultat. Dans l'assistant du vigneron, tout ce qui passe par l'IA répond « ne répond pas pour l'instant » (`e6e8-secretaire-assistant-ne-repond-pas.png`). Les trois demandes d'exemple de la démo sont lues, mais elles ont été écrites au seed. La traduction d'une réponse (même connecteur) fonctionne, donc la clé et le réseau marchent. L'analyse et l'intention échouent : à vérifier côté code (schéma strict refusé par OpenRouter, modèle, variable `OPENROUTER_MODELE_ASSISTANT`). Je n'ai pas accès aux journaux.

**2. Quand l'assistant ne lit pas, la langue tombe sur le français sans qu'on le demande (langue, section 9).**
Où : fiche d'une demande « à traiter à la main ».
Ce que j'ai fait : collé le mail de Bâle en allemand (TEST Meier).
Attendu : au minimum un choix de langue pour la réponse, ou la langue détectée au texte.
Constaté : étiquette « FR », une seule zone « Ta réponse » avec « Envoyer la réponse », pas de « Traduire et relire ». Un message de la cave partirait en français à un client alémanique. Aucun bouton pour en faire une réservation ou une demande à chiffrer non plus.

**3. La page du visiteur donne un mauvais montant après paiement (E8.5, E8.1).**
Où : `/v/trois-murets/…`, « Meine Buchung ansehen ».
Ce que j'ai fait : payé l'acompte de 48 CHF sur 160, puis ouvert le lien personnel. Même chose avec un paiement complet de 80 CHF.
Attendu : « 48 CHF payés, solde de 112 CHF sur place » (comme sur la page de confirmation et dans l'e-mail), ou « payé » pour un paiement complet.
Constaté : « Betrag 160 CHF, vor Ort zu bezahlen » ; « Amount 80 CHF, to be paid at the cellar » pour une réservation entièrement payée (`e6e8-secretaire-page-visiteur-montant.png`). Le visiteur croit devoir payer le tout au caveau. Même défaut dans le message de confirmation quand la cave le rouvre après l'annulation : il redit « 160 CHF vor Ort », alors que le message parti disait 48 CHF payés. L'historique des messages ne montre donc pas ce qui est parti.

### Moyen

**4. Une réservation « Paiement en cours » ne s'annule pas, et reste affichée après 15 minutes (section 9, E8).**
Où : fiche, liste et agenda.
Ce que j'ai fait : laissé une réservation de 12 personnes sans payer, attendu 15 minutes, laissé un autre visiteur prendre le créneau, puis voulu annuler la première.
Attendu : annulation possible (« demandée » ou en attente de paiement, section 9), et un état « délai dépassé » visible.
Constaté : pas de bouton « Annuler » ; l'adresse directe dit « Pas enregistré. Cette action n'est plus possible pour cette réservation » (`e6e8-secretaire-paiement-en-cours-pas-annulable.png`). Dans l'agenda, le créneau affiche « 12 / 12 Complet » avec deux lignes de 12 personnes : l'une « Confirmée », l'autre « Paiement en cours » depuis plus de 15 minutes. Un visiteur qui téléphone « je ne paierai pas, annulez » ne peut pas être traité avant la tâche du soir. Quatre réservations de test sont encore dans cet état (section 6).

**5. Réservation prise par la cave sur une offre à acompte : confirmée sans acompte, sans lien de paiement (E8.1, règle E8 « confirmée une fois le paiement reçu »).**
Où : Nouvelle réservation (téléphone, comptoir).
Ce que j'ai fait : saisi « TEST secrétaire Tel », 2 personnes, offre à acompte.
Constaté : « Confirmée », « À encaisser sur place : 80 CHF ». Le formulaire ne dit pas que l'offre demande un acompte. Aucun moyen d'envoyer un lien de paiement. À trancher (question 1 de la section 5).

**6. La cave annule « à la demande du visiteur » : écran muet, mauvais auteur (section 9 traçabilité, E8.3).**
Où : Annuler une réservation payée.
Constaté : l'écran ne parle pas d'argent. Après validation, la fiche dit « Annulée par le visiteur », le journal « Le visiteur » alors que c'était Claire, et « Reste à rembourser 24 CHF » (le délai de 2 jours était dépassé). Le résultat est logique, mais la cave l'apprend après coup. Attendu : l'écran dit « le visiteur est dans/hors le délai : remboursé / pas remboursé », et le journal nomme Claire.

**7. « Doublon ou erreur de saisie » sur une réservation payée : remboursée en silence (E8.3, D-079 point 5).**
Constaté : 24 CHF remboursés, aucun message « Annulation » ni « Remboursement » au visiteur. Il verra l'argent revenir sans explication. À corriger, ou à dire sur l'écran d'annulation.

**8. Libellé « Prêt à partir » / « Elle part maintenant » juste après la validation d'une réponse (garde-fou D-064).**
Où : Demandes, après « Envoyer la réponse ».
Constaté : au retour de l'action, la fiche affiche « Validée par Claire · Prêt à partir » et la bannière « Réponse validée. Elle part maintenant ». Quelques secondes plus tard, après rechargement : « Mode essai : rien n'est parti » (e-mail) ou « Retenu : adresse hors de la liste de test · WhatsApp n'est pas encore relié : copie la réponse » (WhatsApp). C'est le défaut que la campagne 3 avait fait corriger sur la fiche de réservation ; il revient ici. Pour un WhatsApp, « part maintenant » est faux dans tous les cas.

**9. Le visiteur n'est pas dit remboursé, ni privé de remboursement (E8.3, E8.5).**
Où : `/v/…?annuler=1` et page après annulation ; page « trop tard ».
Constaté : « Ja, stornieren » ne mentionne pas l'acompte ; après, « Storniert… eine Bestätigung wird gesendet » sans montant. Hors délai : « Il est trop tard pour modifier ou annuler en ligne » sans dire que l'acompte reste acquis. Seul l'e-mail d'annulation dit « Zurückerstattet 48 CHF ».

**10. Un groupe qui diminue sur une réservation payée (E3.6 + E8).**
Constaté : de 12 à 2 personnes, total 80 CHF, payé 120 CHF, la fiche affiche « Payé en ligne » sans signaler 40 CHF en trop ni proposer de les rendre. Dans l'autre sens (10 à 12), l'acompte reste à 120 CHF et le solde passe à 360 CHF, sans demande d'acompte complémentaire. Pas d'erreur visible, mais la cave doit le voir seule.

**11. Paiement en retard, place libre : refusé quand même (D-079 point 4).**
Où : lien de paiement ouvert après 15 minutes.
Constaté : « Le temps pour payer est passé et le créneau n'a plus de place. Rien n'a été débité », alors que le créneau annonçait 12 places libres au même moment. Le texte est faux et la règle « encore accepté s'il reste la place » n'est pas atteinte par ce chemin. Rien n'est débité, mais le visiteur perd sa réservation sans raison. À vérifier dans le code : peut-être que le cas ne vaut que pour l'arrivée d'un vrai paiement (Stripe).

**12. Page du visiteur pour une réservation en attente de paiement (E8).**
Constaté : « 480 CHF, à régler sur place », « Ajouter à mon agenda », « Changer d'heure », aucun bouton « Payer ». Le visiteur qui ferme la page de paiement n'a plus aucun moyen d'y revenir (aucun message n'est parti avant le paiement). Il doit tout refaire.

**13. L'assistant du vigneron répond à côté sans le dire (E6.8).**
Constaté : « Combien de places pour la raclette ? » donne les créneaux d'aujourd'hui et une autre offre. Une phrase avec heure (« samedi à 15 h », « le 5 décembre ») n'est comprise que par l'IA, donc plus du tout aujourd'hui.

**14. « Inscrire la demande » disparaît après la réponse (E6.5, E3 demandes à chiffrer).**
Constaté : pour le groupe de 25, le bouton est là avant la réponse, absent après. Si on répond d'abord, la demande passe en « Répondu » et le groupe n'existe nulle part comme « à chiffrer » : plus de prix à envoyer, plus de rappel.

### Petit

**15.** Libellés : « (Carte) » reste en français dans « 80 CHF online bezahlt (Carte) » et « paid online (Carte) ». Sur la page Jour J : « solde de 84 chf sur place » en minuscules (`e6e8-secretaire-jour-j-chf-minuscule.png`). Le journal écrit « Note apres » sans accent. Le mot « A acheté du vin » garde une majuscule au milieu de la note.

**16.** « Corriger : en fait absent » est sous « Ajouter une note » (E7.2). « Absent » se coche d'un geste sans confirmation, donc un faux doigt coupe le merci.

**17.** Visiteurs de passage au-delà de la capacité : « 18 / 10 » en rouge, sans message, et 675 CHF comptés comme encaissés. Prévu par D-078 (« la cave accueille »), mais l'avertissement manque.

**18.** Formulaire d'offre : « Je valide chaque demande » laisse les trois paiements en ligne cochables. Le refus arrive à l'enregistrement : bannière « Certains champs sont à corriger », sans dire lesquels, et la raison est tout en bas au bloc Paiement.

**19.** Accueil : les pages Demandes, Paiements et Réglages renvoient à « Aujourd'hui » sans explication visible (D-077 point 3 en promettait une). Je n'ai vu le message que pour Visiteurs (`?refus=role`).

**20.** Pages visiteur : erreur « Cette page n'existe pas, ou elle n'est pas à ta cave » (tutoiement de la cave pour un visiteur). Anglais : sur la page de paiement, le titre de l'offre non traduite est le nom de la cave. En allemand : « Sofortige Bestätigung » à l'étape contact alors que la confirmation suit le paiement ; « Plätze soeben erneut geprüft » est lourd pour un visiteur.

**21.** Le formulaire de remboursement est tout en bas de la fiche (sous l'historique) au téléphone.

## 4. Trous dans la référence

- **Que fait l'assistant quand il ne comprend pas ?** Section 11 dit « il passe la main », sans demander ce que la cave fait ensuite : choisir la langue, créer une réservation ou une demande à chiffrer depuis le message. C'est le cas courant tant que l'IA est fragile.
- **Offre à acompte réservée par la cave.** E8 parle du visiteur en ligne. Rien sur le téléphone, le comptoir ou l'assistant (« ajoute 6 personnes… ») : confirmée, payable sur place, ou lien envoyé ?
- **Visiteur absent avec acompte.** Rien dans E7 ni E8. L'acompte est-il gardé, rendu, rendu en partie ? Marquer « Absent » ne change rien au paiement aujourd'hui.
- **Réservation modifiée après paiement.** Plus de personnes : acompte complémentaire ? Moins : remboursement du trop-perçu ? Rien n'est dit.
- **Paiement abandonné.** Combien de temps reste-t-il affiché, qui peut l'annuler, la cave relance-t-elle ?
- **Encaissement sur place.** Le relevé ne contient que le paiement en ligne. Un solde encaissé au caveau, ou les visiteurs de passage, ne sont consignés nulle part. Pour une comptabilité, la cave voit la moitié de l'argent.
- **Reçu et TVA.** E8.5 parle d'un « reçu » : c'est une ligne dans la confirmation. Pas de document, pas de TVA ni de frais du prestataire dans le relevé, pas de facture d'entreprise (déjà noté).
- **Merci du lendemain.** Aucun écran ne montre à l'avance qui va le recevoir ni pourquoi quelqu'un n'est pas sur la liste (sans e-mail, absent, déjà invité).
- **Questions du vigneron.** Par offre (« places pour la raclette »), par heure, ou une date écrite. La référence n'en liste que deux.

## 5. À trancher par Sam

1. **Offre à acompte réservée par la cave** (téléphone, comptoir) : confirmer sans paiement comme aujourd'hui, ou envoyer un lien de paiement au visiteur ? Le lien est un message extérieur en mode essai (D-064).
2. **Acompte d'un visiteur absent** : le garder, le rendre, laisser la cave décider à chaque fois ? C'est une règle commerciale, pas technique.
3. **Visiteurs de passage au-delà de la capacité** : accepter avec avertissement (proposé), ou refuser ?
4. **Mode automatique de l'assistant** : à ne pas activer tant que la lecture ne marche pas. Je n'ai pu rien vérifier de ce mode.
5. **Compte Stripe** : toujours ouvert par Sam (D-079). Tout ce rapport porte sur le mode simulé ; les écarts 3 et 11 sont à reprendre avec de vrais paiements.

## 6. Données de test créées et nettoyées

Tout est préfixé « TEST ». Les motifs d'annulation sont ceux de la liste de l'interface (pas de motif « test » libre). J'ai mis « test » comme motif de remboursement manuel.

**Réservations annulées ou remboursées :** N° 1045, 1046 (remboursée 10 + 14 CHF), 1048, 1049, 1050, 1051, 1054, 1056 (remboursée 119 CHF), 1040 (Anna Müller, créée par E6.6 sur la demande de démonstration).

**Restées en place, à nettoyer par un autre moyen :**
- N° 1052, 1055, 1057, 1058 : « Paiement en cours », non annulables par l'interface (écart 4). La tâche du soir doit les annuler. L'offre est archivée, donc elles ne sont plus dans l'agenda.
- N° 1047 « TEST secrétaire Rappaz », à Jour J, venue : non annulable ; l'acompte de 36 CHF est remboursé (motif « test »).
- Jour J : « TEST secrétaire couple de Berne » (3 personnes) et « TEST secrétaire car zurichois » (15 personnes) sur la visite de 13 h, venus, non annulables.
- Visiteurs créés : TEST secrétaire Gerber, Dubuis, Rappaz, Hold, Doublon, Tel, Baumann, Smith, Arrondi, Arrondi2, Tardif, Retard, Concurrent. Le relevé de décembre garde les encaissements et remboursements de ces visiteurs (net 196 CHF avant les derniers remboursements).

**Offre :** « TEST secrétaire acompte dégustation » archivée. Passage rapide à « Paiement complet » puis retour à « Acompte » : sans effet restant.

**Demandes collées (classées sans réponse, ou répondues en mode essai) :** TEST Huber (répondue), TEST Meier, TEST Bonvin, TEST Hofer (classées). J'ai aussi répondu aux trois demandes d'exemple de la démo (Luc Carron, Anna Müller, Tom Baker) : elles ne sont plus « à traiter ». Réponses collées « TEST … ».

**Réglages :** lien d'avis Google remis à vide ; assistant remis sur « En service », « Je valide ».

**Aucune sortie réelle :** tous les messages en mode essai ou « retenu : adresse hors de la liste de test ».
