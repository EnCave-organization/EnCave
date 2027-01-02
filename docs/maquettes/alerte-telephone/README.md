# L'alerte sur le téléphone (E4.7, D-145, D-152, D-170)

Maquette : `index.html`, un seul fichier, à ouvrir au téléphone ou à l'ordinateur. [Visible en ligne](https://claude.ai/artifact/KbNapoGDY2tCtcmpg4ZMHh). **Validée par Sam le 27.12.2026 (D-170) ; à coder selon D-152 et D-181.** Cave et visiteurs fictifs. En haut, ‹ et › passent d'un écran à l'autre ; le titre ouvre le sommaire ; « Pourquoi c'est comme ça » explique l'écran.

Les écrans d'EnCave reprennent les styles de `src/styles` au 27.12.2026. Les écrans gris et bleus appartiennent au téléphone : EnCave ne les dessine pas.

**Avant de coder :** la maquette dit encore « caveau » une fois ; écrire « cave » ou « carnotzet » (D-201).

## Choix faits
- **Proposer au bon moment.** La carte paraît quand la personne ouvre, sur son téléphone, une réservation confirmée arrivée du site, pour un jour à venir. Jamais au premier jour, ni sur une demande à valider : il faut d'abord répondre.
- **EnCave demande avant le téléphone.** Un refus donné au téléphone est définitif ; un « Plus tard » donné à EnCave ne coûte rien. La carte revient une seule fois, un mois après, puis plus jamais.
- **iPhone : quatre gestes écrits**, car Apple n'offre pas de bouton. **Android : la fenêtre d'installation s'ouvre directement**, avec une page de secours si elle ne vient pas.
- **Après l'installation, un écran, une action**, avec l'alerte telle qu'elle arrivera.
- **Le texte de l'alerte** commence par le jour, l'heure et le nombre de personnes, ou par « À valider ». Ni nom, ni remarque : une allergie peut y être écrite. La date est écrite, jamais « demain » ni « encore 48 h », qui deviennent faux si on lit plus tard.
- **Plusieurs arrivées :** chacune prévient tout de suite. S'il en reste à ouvrir, l'alerte suivante remplace la précédente et donne le total. Elle ouvre une liste courte, sans recherche ni filtres.
- **Le toucher ouvre la fiche d'aujourd'hui**, dans son état du moment. Une phrase dit ce qui a changé : « Pierre l'a confirmée à 19:52 », « Annulée par le visiteur à 20:31 ».
- **Voir et couper : Mon compte, Alertes.** Les Réglages valent pour toute la cave et l'accueil n'y entre pas. Chacun voit ses téléphones et peut en couper un à distance.
- **Couper ne demande pas de confirmation** : « Annuler » remet en place.
- **L'alerte d'essai part après 5 secondes**, le temps de verrouiller le téléphone.
- **L'icône est le C de vin**, le logo choisi par Sam (version 2, dessin simplifié), sur fond clair.
- **Pas d'heures de silence dans EnCave** : « Ne pas déranger » du téléphone le fait déjà.

## Tranché par Sam (D-170)
Le 27.12.2026 : la maquette est validée, et une annulation par le visiteur prévient aussi le téléphone.

## Pour le codeur

### Une page, cinq états
`/cave/<slug>/compte/alertes` : à installer, à autoriser, actives, coupées, bloquées. Mon compte y mène avec l'état écrit. À l'ordinateur, la page montre les téléphones et permet de les couper ; elle dit d'ouvrir EnCave sur le téléphone pour activer.

### Les textes
| Cas | Titre | Texte |
|---|---|---|
| Confirmée | Sam. 9 janv., 10:00 · 4 pers. | Réservation confirmée, en allemand. *Offre.* |
| À valider | À valider : sam. 9 janv., 13:00 | 6 personnes, en allemand. *Offre.* Réponds avant ven. 8 janv., 19:42. |
| Groupe ou devis | À chiffrer : ven. 15 janv., 19:00 | 14 personnes, en français. *Offre.* |
| Annulée par le visiteur | Annulée : sam. 9 janv., 10:00 | 4 personnes ne viennent plus. *Offre.* Les places sont de nouveau libres. |
| Plusieurs | 3 nouvelles réservations | Dont 1 à valider. La première visite est sam. 9 janv., 10:00. |

Titre d'une trentaine de caractères au plus, le téléphone coupe le reste. Le français est la langue de la cave. Pour une personne qui a plusieurs caves, ajouter le nom de la cave au texte.

### Règles
- **Quand :** réservation ou demande venue du site seulement, et annulation par le visiteur d'une visite à venir, quel que soit le canal d'origine. Une annulation ne se fond pas dans « 3 nouvelles ». Une réservation à payer en ligne prévient une fois payée.
- **Arrêter l'envoi :** alerte coupée, déconnexion, personne retirée de l'équipe, cave fermée, abonnement refusé par Apple ou Google (404 ou 410).
- **Une alerte reçue n'est pas une ouverture.** Seule la fiche affichée retire « Nouvelle » (`MarquerVue`).
- **Tout déjà ouvert** quand on touche « 3 nouvelles » : la liste dit « Tout est ouvert » et mène aux réservations à venir.
- **Session expirée :** après le code, ouvrir la réservation. Aujourd'hui, `src/app/acces.ts` ne garde que la cave dans `suite`, pas la fiche.
- **Autorisation changée dans les réglages :** la relire à chaque retour dans l'application.
- **iPhone trop ancien** (avant [iOS 16.4](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)) : ne pas proposer les alertes.

### Pièges du téléphone
- L'application n'a aucun manifeste, et la pose du logo n'en ajoute pas (PR 211). Il en faudra un, avec `standalone` et une adresse de départ, réservé à l'espace de la cave : la page de réservation d'un visiteur ne doit pas s'installer.
- L'iPhone ne connaît ni `tag`, ni `renotify`, ni les boutons dans une alerte ([données de compatibilité MDN](https://github.com/mdn/browser-compat-data), version 8.1.14, relues le 27.12.2026). Pour remplacer une alerte : `getNotifications()` puis `close()`. À essayer sur un vrai iPhone ; sinon les alertes s'empilent, et la dernière donne quand même le total. Sur Android, `tag` avec `renotify: true`, sans quoi le remplacement est muet.
- Sur iPhone, chaque message reçu doit afficher une alerte, et l'accord se demande dans le geste du bouton.
- Sans navigateur, plus de bouton retour : vérifier les pages ouvertes dans un nouvel onglet et les trois téléchargements de Mon compte.
- Prévoir les bords de l'écran (`viewport-fit=cover`) : la barre du bas utilise déjà `safe-area-inset-bottom`.
- La demande de code après l'installation ne devrait pas venir : l'iPhone copie la connexion depuis iOS 17.2, d'après [firt.dev](https://firt.dev/notes/pwa-ios/).
- Deux cibles de l'application sont sous 44 px : le bouton du message en bas (36 px) et le nom du visiteur dans la liste du jour (20 px). La maquette les agrandit ; à reprendre dans le code.

## Vérifié et pas vérifié
Libellés lus le 27.12.2026 : [Apple, transformer un site en app](https://support.apple.com/fr-fr/guide/iphone/iphea86e5236/ios), [Apple, notifications](https://support.apple.com/fr-fr/guide/iphone/iph7c3d96bab/ios), [Google Chrome, applications web](https://support.google.com/chrome/answer/9658361?hl=fr&co=GENIE.Platform%3DAndroid), et la question d'Android dans son code public (adresse pas gardée : à relire).

À lire sur de vrais téléphones avant de coder : les mots exacts de la question de l'iPhone et de la fenêtre d'installation de Chrome, écrits ici de mémoire ; la ligne que le téléphone ajoute parfois sous le titre ; le chemin des réglages selon la marque Android.

## Plus tard (deuxième étape)
Le dernier écran montre la réponse préparée à une demande, dans la langue du visiteur (formule Cave, sauf groupe et devis). On la construit quand l'assistant aura servi chez une cave.
