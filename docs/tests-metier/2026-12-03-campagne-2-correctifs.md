# Campagne 2 : vérification des correctifs de la PR #57 (D-070)

Date : 3.12.2026. Application en ligne https://encave-ashen.vercel.app, cave fictive Trois Murets. Écrans à 390 px (tout) et 1280 px (messages). Captures préfixées `c2-` dans ce dossier. Scripts non conservés.

## En bref

- **Garde-fou tenu.** Première réservation (N° 1018) : « Mode essai : rien n'est parti ». Même état sur toutes les autres. Aucune traduction IA, aucune dictée.
- **Corrigé : 9 points sur 10** (heure figée et nombre tapé, fermeture visible, bandeau « Publier », recherche sans accent, langue reprise, boutons « Bloquer 10:00 », onglets, « 7 days », annulation sans message). Les petites choses du point 10 (signature, dernière venue, boutons serrés, boutons de langue) sont aussi réglées.
- **Pas tout à fait corrigé : le lieu en allemand.** Le champ « lieu » allemand existe et fonctionne, mais les offres déjà en place (cépages, etc.) ne l'ont pas rempli : leur confirmation allemande dit encore « Au caveau ».
- **Deux nouveaux défauts mineurs :** après « Annuler sans prévenir », le toast dit « Le message au visiteur est prêt » (faux) ; un lieu allemand saisi sans titre allemand n'est pas gardé, sans avertissement.
- **À trancher par Sam :** rien.

## Tableau

| Point | Verdict | Ce que j'ai vu |
|---|---|---|
| 1. Heure figée + nombre tapé | **corrigé** | Samedi 5 déc., créneau de 15:00 (6 places) : j'ai tapé 8, puis 40. L'heure reste 15:00, message « Il reste 6 places sur ce créneau, pas 40 », bouton « Forcer la saisie ». Le nombre se tape en une fois (champ, plus de « + » à répéter). Prix recalculé (1000 CHF). Capture `c2-heure-figee-groupe-40.png`. |
| 2. Fermeture sur un jour avec réservation | **corrigé** | Fermeture du 10.12 sur mon offre : à l'ajout, la ligne dit « 5 pers. réservées quand même : à prévenir ». L'agenda du jour affiche un bandeau rouge « Fermé : …, mais 5 personnes sont réservées… préviens les visiteurs, déplace ou annule depuis la fiche » et garde les deux réservations visibles sous leur créneau. Capture `c2-fermeture-reservation-visible.png`. |
| 3. « Publier » avec langue non relue | **corrigé** | Un appui sur « Publier » : bandeau « Des langues restent à relire » avec « Relire maintenant » et « Publier sans ces langues ». Un appui sur ce dernier : « Publiée, sans créneau ». Le texte du bandeau n'est plus celui du premier rapport (« une langue »). Capture `c2-bandeau-publier.png`. |
| 4. « muller » trouve « Müller » | **corrigé** | « muller », « MULLER », « müller » : mêmes résultats, en 2 s environ avec Entrée. Le compteur dit « 2 résultats pour « muller » · 11 réservations à venir ». « mueller » trouve ceux dont l'e-mail contient « mueller » : logique. |
| 5. Langue reprise avec l'e-mail | **corrigé** | Formulaire en FR par défaut, je tape `test.weber@example.com` (connu en allemand) : la langue passe à DE toute seule. Pour un visiteur anglais : EN. Aucune mention à l'écran qui dit pourquoi la langue a changé (voir plus bas). |
| 6. Confirmation allemande : « Im Weinkeller », rien en français | **corrigé en partie** | Offre « cépages » (existante) : lieu encore « Au caveau, Chemin des Murets 3 ». Sur mon offre de test, où j'ai écrit le lieu allemand à la main : « Im Weinkeller, Chemin des Murets 3, 1926 Fully », titre allemand, aucun mot français hors nom de la cave. Capture `c2-confirmation-allemande-lieu-francais.png` (cépages). |
| 7. Boutons de l'agenda | **corrigé** | « Bloquer 10:00 », « Bloquer 15:00 »…, avec le nom de l'offre dans la description du bouton (aria-label « Bloquer 10:00, Dégustation des cépages autochtones »). À l'écran seul « Bloquer 10:00 » est visible : le nom de l'offre est dans la carte au-dessus. |
| 8. Onglets de la fiche d'offre à 390 px | **corrigé** | Plus de chevauchement. Les onglets défilent de côté ; le dernier (« Lieu et photos », « Réservation ») est coupé au bord, sans indice qu'on peut faire glisser. Capture `c2-onglets-390.png`. |
| 9. Lien d'un visiteur anglais | **corrigé** | Offre réglée à « 7 jours avant » : « Free cancellation up to 7 days before the visit ». Plus de « 168 hours ». |
| 10. Motif « Doublon ou erreur de saisie » | **corrigé** | Quatrième motif dans la liste. Une fois choisi : « Aucun message ne part au visiteur : l'annulation est seulement notée dans l'historique », bouton « Annuler sans prévenir », champ « mot » disparu. Historique : « Annulée. Motif : doublon ou erreur de saisie ». Aucun message d'annulation dans la fiche. 3,5 s pour l'action. Capture `c2-annuler-sans-prevenir.png`. |
| Nouveau : toast après « Annuler sans prévenir » | **nouveau défaut** | Bandeau noir : « Réservation annulée. Le message au visiteur est prêt. » C'est faux : aucun message n'est préparé. Il reste aussi affiché après un rechargement de la page. Capture `c2-toast-faux-apres-annulation.png`. |
| Nouveau : lieu allemand sans titre allemand | **nouveau défaut** | Sur une offre neuve, j'ai rempli seulement le lieu allemand (onglet Allemand, titre vide) puis « Enregistrer le brouillon » : à la réouverture, le lieu allemand était vide. Rien n'a prévenu. Il se garde si le titre et la description allemands sont remplis. |
| Petite chose : signature en double | **corrigé** | Dans la confirmation allemande : « Bis bald im Weinkeller, Cave des Trois Murets » une seule fois dans le texte, plus la bande de tête et le pied « bei Cave des Trois Murets », ce qui est normal. |
| Petite chose : dernière venue d'un visiteur | **corrigé** | Claire Rochat : liste « Mercredi 2 décembre » (la visite faite) ; sa réservation annulée du 12.12 n'y compte plus. Sa fiche dit « 2 réservations, 1 visite ». |
| Petite chose : jours qui se décochent | **inchangé, pas un défaut** | Après « Ajouter cette heure », mes jours (mer., jeu., sam.) restent cochés et le champ heure se vide : j'ai ajouté 15:00 sans rien recocher, c'est bon. Rien ne dit à l'écran que les jours sont gardés. Ils ne se décochent pas tout seuls. |
| Petite chose : boutons serrés à 390 px | **corrigé** | Fiche « À chiffrer » (Fiduciaire Morand) : « Refuser » et « Modifier » ont de l'air. Le bouton « Le visiteur a accepté » n'a pas été revu (il faut une demande déjà chiffrée). Le bandeau « Publier sans ces langues » a deux boutons côte à côte, un peu justes mais lisibles. |
| Petite chose : boutons de langue à 1280 px | **corrigé** | Réglages > Messages : FR, DE, EN entiers, sans rognure. Capture `c2-boutons-langue-1280.png`. Un champ « Signature » existe aussi côté droit. |

## Nouveaux défauts et restes, du plus gênant au moins gênant

1. **Lieu allemand vide sur les offres existantes** (E4.6, « aucun texte en français »). Où : confirmation allemande de la dégustation des cépages. Attendu : « Im Weinkeller ». Constaté : « Au caveau », parce que le champ de l'offre est vide. Rien n'avertit la cave qu'il manque, et la traduction IA du lieu n'a pas été essayée (garde-fou). Piste : au passage à « relu » d'une langue, signaler « lieu non traduit » ; ou afficher ce manque dans l'aperçu du message.
2. **Lieu allemand perdu quand le titre allemand est vide.** Silencieux. Voir le tableau.
3. **Message « Le message au visiteur est prêt »** après une annulation sans message.
4. **Message allemand avec offre non relue :** quand le titre allemand n'est pas relu, la confirmation écrit « Angebot Degustation » (le type d'offre, pas le titre). Pas faux, mais vague pour une offre « Visite des vignes ». Sur la réservation N° 1019, avant que j'aie relu l'allemand.
5. **Langue changée sans le dire :** à la saisie, la langue bascule sur DE quand l'e-mail est connu, mais aucun texte ne l'explique (« Langue de ce visiteur : allemand »). Une secrétaire pressée peut ne pas le voir.
6. **Onglets qui défilent** sans indice visuel à droite (fiche d'offre, 390 px).

## Trous dans la référence

- **Traduction du lieu** : la référence ne dit pas qui traduit le lieu d'une offre existante, ni comment la cave voit qu'il manque.
- **Annuler sans prévenir** : le motif existe maintenant ; la référence (E3.7) doit l'écrire, avec le texte du toast.
- **Rien d'autre de nouveau.** Les trous du premier rapport restent ouverts : visiteur sans e-mail (texte à copier), facturation d'entreprise, groupe qui change à la veille.

## À trancher par Sam

Rien qui relève de la vision, d'une dépense ou d'une action externe.

## Données de test

Créées, toutes préfixées « TEST secrétaire », adresses `@example.com` :

- **Offre :** « TEST secrétaire Dégustation Fendant » (créneaux mer., jeu., sam. à 10:00 et 15:00, allemand saisi à la main, annulation gratuite 7 jours). **Archivée** (vérifié : fiche « Archivée »).
- **Réservations (4), toutes annulées avec le motif « Doublon ou erreur de saisie » (aucun message parti) :** N° 1018 Weber (cépages, 9.12), N° 1019 et 1023 Schmid (mon offre, 10.12), N° 1024 Smith (mon offre, 12.12). Vérifié sur chaque fiche : « Annulée par la cave », pas de message d'annulation.
- **Fermeture :** une (10.12), **retirée** (vérifié).
- **Visiteurs :** « TEST secrétaire Schmid » est nouveau et reste dans la liste. Weber et Smith existaient du premier passage.
- **Hors de mes données :** rien touché. Les N° 1020 à 1022 et les offres « TEST vigneron » sont à un autre testeur. Je n'ai pas modifié les offres existantes de la cave.
- **Reste du premier rapport :** la réservation N° 1010 (Keller, « Venue ») ne peut toujours pas être annulée ; je ne l'ai pas revue.
- **IA :** aucun appel.
