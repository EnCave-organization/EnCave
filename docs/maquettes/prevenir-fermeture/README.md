# Prévenir les visiteurs d'une fermeture (E2.4)

Maquette : `index.html`, un seul fichier, à ouvrir au téléphone ou à l'ordinateur. [Visible en ligne](https://claude.ai/artifact/BWCuMpm4DUabmmyfP9CWkR). **Dessinée et validée par Sam telle quelle le 29.12.2026, puis développée.** Cave et visiteurs fictifs. En haut, ‹ et › passent d'un écran à l'autre, le titre ouvre le sommaire, « Pourquoi » explique l'écran.

D'où elle vient : au test du 28.12.2026 (étape 5.7), l'écran Fermetures disait « 3 réservations ces jours-là : à prévenir » et laissait la cave se débrouiller.

## Choix faits
- **Le bouton d'envoi est au-dessus de la liste.** Placé dessous, le message « Fermeture ajoutée » le cachait à 390 px.
- **Une seule action rouge.** « Ajouter la fermeture » passe en bouton clair tant qu'une réservation tombe pendant la fermeture.
- **Tout se lit avant l'envoi** : qui, dans quelle langue, avec quels mots. Au téléphone, « Lire le message » est à côté du bouton d'envoi.
- **Le message s'ouvre en français**, même si personne ne le reçoit en français : la cave comprend ce qui part. Les autres langues sont à un toucher.
- **Sans e-mail, pas de case** : « À appeler », le numéro en lien, puis « J'ai appelé », qui se rattrape avec « Annuler ».
- **Après l'envoi, ce qui reste à faire monte en haut** : pas partis, puis à appeler, puis prévenus.
- **« Déplacer ou annuler » ouvre la fiche.** Une réservation déplacée ou annulée quitte la liste.
- **Pas de lien d'annulation dans l'e-mail** : c'est la cave qui ferme, elle s'occupe de la suite. Le visiteur n'a qu'à répondre.

## Pour le codeur
- **Écrans** : `CarteFermetures` (`calendrier-ui.tsx`) et une nouvelle page, par exemple `agenda/fermetures/[id]/prevenir`. Les classes nouvelles sont dans la partie 2 du style de `index.html` ; le reste vient de `src/styles`.
- **Message** : un nouveau type dans `MODELES_DEPART`, en fr, de et en (`MODELE` dans le script). Pas d'IA. Lignes : offre, date, personnes, montant seulement s'il est payé, numéro. Le mot suit la règle de l'annulation (`motDeLaCave`, D-156).
- **Aperçu** : le vrai rendu de `rendreMessageVisiteur`, dans un cadre isolé comme `apercu-cadre`.
- **Prévenu est noté par réservation et par fermeture**, avec le moyen (e-mail ou téléphone) et la date. Une réservation arrivée ou déplacée ensuite dans ces jours est « À prévenir ».
- **État réel** : les e-mails partent après la réponse (`after`, `src/app/envois.ts`). L'écran suit `etat`, pas `envoyeLe` : `a_envoyer` et `en_cours` donnent « Envoi en cours », `envoye` « Prévenu le… », `echec` et `bloque` « Pas parti ». Exception : `bloque` avec `ERREUR_PREVENU` (« C'est réglé » dans « À faire ») donne « Prévenu », sans « Réessayer ». Un double toucher ne doit pas envoyer deux fois.
- **« Réessayer »** renvoie le même message avec le même mot. Ajouter le nouveau type à `messageUtile` (visite à venir, non annulée, date inchangée, et fermeture toujours là pour cette date), sinon rien ne repart ; une réservation déplacée ne doit plus recevoir « nous sommes fermés ». Un message en échec se reprend déjà seul, trois fois au plus (`TENTATIVES_MAX`), et se voit dans « À faire », et corriger l'adresse le fait repartir : le bouton remet le message en file de la même façon, avec un test contre le double envoi.
- **Qui a une case** : une réservation `confirmee` pour laquelle `peutPrevenir` dit oui. La liste d'aujourd'hui (`encoreAttendue`) contient aussi les demandes (`demandee`) et les paiements en cours (`a_payer`) : ils ne reçoivent jamais ce message. Une demande porte « Demande » et « Répondre » (écran « Une demande »). Un paiement en cours attend d'être confirmé ou abandonné : une ligne « Paiement en cours », sans bouton.
- **Une adresse, mais aucun envoi possible** (e-mails en test sur encave.ch) : « E-mail pas possible, à appeler », et non « Pas d'adresse e-mail ». Si personne n'a de case, pas de bouton d'envoi.
- **Envoi en deux fois** : ceux qui restent sont recochés à l'ouverture de l'écran.
- **Retirer une fermeture** dont des visiteurs sont prévenus le rappelle avant de confirmer.
- **Seuil de repli** : `TOUCHEES_MONTREES` (5), inchangé. « Tout décocher » suit le même seuil.

### À régler en même temps
- **Le rappel de la veille partirait quand même** : `rappelDu` ne regarde pas les fermetures. Anna Müller, prévenue mais pas encore déplacée, recevrait un rappel pour un jour fermé. Ne pas l'envoyer à un visiteur **prévenu**. Les autres gardent leur rappel : une cave peut fermer et accueillir quand même un groupe déjà inscrit.
- **L'ancien lien du visiteur** : il permet encore d'annuler avant le délai d'annulation gratuite, avec remboursement. Après ce délai, il ne le permet plus (`etatLien`) et renvoie à la cave. Rien à changer pour l'argent ; vérifier que la page ne se réjouit pas de l'accueillir.
- **Sans e-mail de la cave, pas d'adresse de réponse** (`repondreA`) : la phrase « Répondez à cet e-mail » doit alors donner le téléphone.

## Pas vérifié
- L'allemand et l'anglais n'ont pas été relus par une personne dont c'est la langue.
- L'e-mail n'a pas été ouvert dans une vraie messagerie, ni la maquette sur un vrai téléphone ou au lecteur d'écran.
- « Paiement en cours » et « E-mail pas possible, à appeler » sont écrits ici, pas dessinés.
- Le moyen de paiement (TWINT), les numéros de réservation et les 18 réservations de vendanges sont inventés.
