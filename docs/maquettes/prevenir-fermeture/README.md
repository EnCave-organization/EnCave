# Prévenir les visiteurs d'une fermeture (E2.4)

Maquette : `index.html`, un seul fichier, à ouvrir au téléphone ou à l'ordinateur. [Visible en ligne](https://claude.ai/artifact/BWCuMpm4DUabmmyfP9CWkR). **Dessinée le 29.12.2026, à valider par Sam : aucun code avant son oui.** Cave et visiteurs fictifs. En haut, ‹ et › passent d'un écran à l'autre, le titre ouvre le sommaire, « Pourquoi » explique l'écran.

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
- **État réel** : les e-mails partent après la réponse (`after`, `src/app/envois.ts`). Afficher « Envoi en cours » tant que `envoyeLe` est vide, puis « Prévenu le… ». Un double toucher ne doit pas envoyer deux fois.
- **« Réessayer »** renvoie le même message avec le même mot.
- **Qui a une case** : la règle de `peutPrevenir`, pas seulement la présence d'une adresse.
- **Retirer une fermeture** dont des visiteurs sont prévenus le rappelle avant de confirmer.
- **Seuil de repli** : `TOUCHEES_MONTREES` (5), inchangé. « Tout décocher » suit le même seuil.

### À régler en même temps
- **Le rappel de la veille partirait quand même** : `rappelDu` ne regarde pas les fermetures. Anna Müller, prévenue mais pas encore déplacée, recevrait un rappel pour un jour fermé. Ne pas l'envoyer à un visiteur **prévenu**. Les autres gardent leur rappel : une cave peut fermer et accueillir quand même un groupe déjà inscrit.
- **L'ancien lien du visiteur** : il permet encore d'annuler avant le délai d'annulation gratuite, avec remboursement. Après ce délai, il ne le permet plus (`etatLien`) et renvoie à la cave. Rien à changer pour l'argent ; vérifier que la page ne se réjouit pas de l'accueillir.
- **Sans e-mail de la cave, pas d'adresse de réponse** (`repondreA`) : la phrase « Répondez à cet e-mail » doit alors donner le téléphone.

## Pas vérifié
- L'allemand et l'anglais n'ont pas été relus par une personne dont c'est la langue.
- L'e-mail n'a pas été ouvert dans une vraie messagerie, ni la maquette sur un vrai téléphone ou au lecteur d'écran.
- Les demandes à valider ou à chiffrer qui tombent pendant une fermeture ne sont pas dessinées : elles n'ont pas encore de réservation confirmée, donc un autre message.
- Le moyen de paiement (TWINT), les numéros de réservation et les 18 réservations de vendanges sont inventés.
