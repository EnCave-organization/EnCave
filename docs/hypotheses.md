---
type: registre
maj: 2027-01-02
---

# Hypothèses

> Ce qu'on croit vrai, mais qui n'est pas prouvé. Chaque hypothèse a un test.
> Statuts : à tester · en test · confirmée · infirmée · abandonnée.
> Revu le 2.12.2026 pour le gestionnaire de réservations ([[produit/reference-encave]], D-036). Les numéros ne sont jamais réutilisés.

## Actives

| ID | Hypothèse | Comment on la teste | Statut |
|---|---|---|---|
| H-16 | Une cave paie un abonnement mensuel pour gérer ses réservations (formules décidées par Sam, D-092 : Essentiel 90, Cave 190, Domaine 390 CHF par mois, sans commission). | Porte du rang 1 : **5 caves paient et utilisent l'agenda chaque semaine**. Une cave fondatrice gratuite valide le produit, pas cette hypothèse : elle compte quand elle paie (D-121). Le premier paiement possible arrive trois mois après la première mise en service (D-127). Prix confrontés d'abord à la cave pilote (référence, question ouverte 4). | à tester |
| H-17 | La double saisie des offres sur les portails est le problème n° 1 des caves qui accueillent beaucoup. | Seul témoignage : Julien (Gilliard). Demander à la cave pilote quels portails elle ressaisit et à quelle fréquence (question ouverte 5) ; porte du rang 2 : une cave publie sur 3 canaux sans ressaisie. | en test |
| H-18 | Les petites caves, qui se contentent souvent de « sur rendez-vous », utilisent aussi un agenda de réservation. | La Cave du Portail ou Pierre-Elie Carron parmi les pilotes (D-148) ; usage chaque semaine. Indice : 92 caves sur 224 renvoient vers « sur rendez-vous », un formulaire, un e-mail ou le téléphone. | à tester |
| H-19 | Plus de la moitié des visiteurs réservent depuis un téléphone. | Mesure sur le module (E5, livraison 2). Le module ne note pas encore l'appareil : à ajouter avec la cave pilote. | à tester |
| H-20 | Après 3 mois, plus de la moitié des réservations d'une cave arrivent en ligne ou par l'assistant. | Indicateur de la référence (section 13), mesuré chez les caves pilotes. | à tester |
| H-21 | L'assistant comprend les demandes réelles : date et nombre de personnes justes dans au moins 95 cas sur 100, et 80 % des brouillons envoyés sans correction. | Jeu de 100 demandes réelles en français, allemand et anglais (anonymisées, données par la cave pilote) passé dans `analyseurOpenRouter`. Depuis D-147, la cave pilote a l'assistant en brouillon dès la première semaine : les demandes se comptent à l'usage, brouillons corrigés compris. Garanti par construction depuis D-076 : aucun créneau complet n'est confirmé (EnCave décide et revérifie à l'envoi), seule la lecture peut se tromper. | à tester |
| H-22 | Sans captcha, le champ piège, le jeton signé et les limites par e-mail et par adresse suffisent contre les robots et les réservations abusives (E5.8, D-072). | Compter les tentatives refusées et les réservations en ligne annulées comme fausses par la cave pilote pendant 3 mois ; ajouter un captcha seulement si plus d'une fausse réservation par mois passe. | à tester |
| H-23 | Instagram et le LinkedIn de Sam amènent des caves à nous écrire (D-098). | Demander « Comment avez-vous connu EnCave ? » à chaque cave ; au moins une conversation par mois venue des réseaux après 3 mois de publication, sinon réduire à un post par semaine. | à tester |
| H-24 | Les caves acceptent de coller l'adresse iCal de leur agenda, et Google et Outlook publient un changement assez vite pour que « moins de 5 minutes » tienne en vrai (D-100). | Avec la cave pilote : relier son agenda en moins de 5 minutes sans aide, puis mesurer le délai entre un rendez-vous ajouté dans Google ou Outlook et le créneau fermé dans EnCave, et entre une réservation et son arrivée dans son agenda. Si c'est trop lent ou trop compliqué : OAuth Google et Microsoft (comptes au nom de Sam). | à tester |
| H-25 | Une cave publie sa première offre et copie son lien de réservation en moins de 5 minutes, seule, depuis l'inscription (D-099, D-102). | Mesure `caves.lien_copie_le - caves.creee_le` sur les caves `origine = 'inscription'` : médiane sous 5 minutes et au moins 8 caves sur 10 qui copient leur lien dans la journée. Parcours Playwright complet : moins de 5 minutes. | à tester |
| H-26 | 60 caves payantes sont atteignables en Valais seul. | Après 12 mois de vente active, moins de 25 caves : Sam décide d'ouvrir Vaud ou non (D-149). | à tester |
| H-27 | Une cave sans site ou au site vieilli achète un « site de cave EnCave » à 1 500 CHF avec 12 mois d'abonnement. | Proposer à 5 caves ; au moins 2 oui. | à tester |
| H-28 | Un vigneron dicte ses notes de cuve à la voix pendant la fermentation si c'est aussi simple qu'un message vocal. | Vendanges 2028, 3 caves : au moins 2 dictent 3 notes par cuve et par semaine et veulent garder l'outil. | à tester |
| H-29 | Une cave paie 30 à 50 CHF de plus par mois pour le carnet de cave. | Après H-28, proposer l'option payante aux caves de l'essai ; 2 sur 3 la prennent. | à tester |
| H-30 | Le LinkedIn de Sam amène au moins une demande de mission IA par trimestre dès 2028. | Noter l'origine de chaque demande ; pas de demande en 4 trimestres : LinkedIn ne sert qu'à vendre EnCave. | à tester |
| H-31 | Sam tient 60 caves seul, avec moins d'une heure de support par cave et par trimestre. | Journal du support dès la cave pilote ; au-dessus, gel des nouveautés et aide intégrée. | à tester |
| H-32 | Le coût de l'IA reste sous 10 % de l'abonnement de chaque cave. | Coût OpenRouter suivi par cave chaque mois ; au-dessus, modèle moins cher ou plafond d'usage. | à tester |
| H-33 | Une cave dont les offres sont publiées pour les machines est citée plus souvent, et sans erreur, par les assistants IA. | 20 questions à 3 assistants, avant puis un mois après, pour la cave pilote : citée juste dans la moitié des réponses au moins, contre moins d'un quart avant. Publication en place depuis le 18.12.2026 (schema.org et `llms.txt`, D-112) : poser les 20 questions avant que la cave pilote colle son lien partout. Premier relevé, 5 questions, le 27.12.2026 (D-165) : aucune des trois caves pilotes proposée dans les six réponses aux questions générales ([[recherche/releve-assistants-ia-2026-12-27]]). | à tester |
| H-34 | D'ici fin 2028, une part mesurable des réservations en ligne arrive par un assistant IA. | Noter l'origine de chaque réservation du module (en place depuis le 18.12.2026 : `origine` au journal de la réservation, D-112) ; à 5 % chez une cave, on ouvre la réservation aux agents. | à tester |
| H-35 | Un vigneron dicte une note de goût de dix secondes après une visite. | Un week-end chez la cave pilote : note dictée pour 2 visites sur 3, sans rappel. | à tester |
| H-36 | Un visiteur accepte que la cave garde ce qu'il a aimé. | Pendant l'essai du souvenir (D-154), la cave demande l'accord de vive voix à chaque groupe et compte les oui : six sur dix. Ensuite, une case d'accord à part à la réservation, distincte de « recevoir des nouvelles » (E5.7). | à tester |
| H-37 | Une relance qui cite le goût du visiteur marche mieux qu'un message général. | Deux groupes de visiteurs d'une même cave : deux fois plus de réponses ou d'achats. | à tester |
| H-38 | La transcription comprend le vocabulaire de cave et l'accent valaisan. | 50 notes dictées par deux vignerons : moins d'une erreur gênante pour 10 notes. Le haut-valaisan se teste à part. | à tester |
| H-39 | La traduction en direct aide une dégustation au lieu de la gêner. | Un samedi, trois questions aux visiteurs alémaniques : plus de la moitié des groupes disent oui, et le vigneron veut recommencer. | à tester |
| H-40 | Les caves partagent des chiffres anonymes si elles reçoivent un comparatif en retour. | Proposer aux 5 caves pilotes : 4 acceptent par écrit. | à tester |
| H-41 | Un agent qui conduit un navigateur remplit la fiche d'une offre sur un portail, sans connexion technique. | Avec la cave pilote, en brouillon, sans publier : 9 champs justes sur 10, et la cave n'a plus qu'à relire. Vérifier d'abord que les conditions du portail le permettent. | à tester |
| H-42 | Une cave valaisanne relie son WhatsApp Business à EnCave en moins de 5 minutes, garde son application, et Meta accepte un numéro suisse en coexistence. | Avec la cave pilote, depuis son téléphone : relier, recevoir un message de Sam, répondre depuis EnCave, puis depuis l'application. Si Meta refuse (erreur 3441042), numéro neuf sur l'API seule pour cette cave. | à tester |
| H-43 | La fiche Google amène des réservations, et Google accepte le lien « Réserver » d'EnCave sur la fiche d'une cave (catégorie « cave à vin »). | Avec la cave pilote : `placeActionTypeMetadata` propose `APPOINTMENT`, le bouton apparaît sur Maps, et les réservations marquées `google_fiche` au journal dépassent 10 % des réservations en ligne en 3 mois. | à tester |
| H-44 | Une cave remplit sa page (histoire, cépages, accès, 3 photos) en moins de 10 minutes depuis son téléphone, et la garde à jour. | Avec la cave pilote, chronométré ; puis compter les caves qui ont une histoire et au moins une photo un mois après leur inscription (D-116). Moins de la moitié : la remplir pour elle depuis son site, à faire relire. | à tester |
| H-45 | Une cave hors du Valais s'inscrit et paie sans visite de Sam (D-149). | Vaud, une fois sa porte ouverte : cinq caves payantes inscrites seules. Si chacune demande un déplacement, EnCave reste en Valais. | à tester |
| H-46 | Une cave germanophone ne demande pas plus de support qu'une cave francophone, une fois l'application en allemand. | Trois caves du Haut-Valais, temps de support comparé au journal (H-31). S'il double, Sam décide de garder ou non la Suisse alémanique. | à tester |
| H-47 | Une cave valaisanne que Sam ne connaît pas s'inscrit et publie seule. | Après les cinq premières caves payantes : une cave jamais appelée publie une offre et copie son lien sans aide (D-150). | à tester |
| H-48 | Aux Caves ouvertes, un visiteur laisse son adresse et le vin qu'il a aimé. | Un code QR sur la table de la première cave : un groupe sur quatre. | à tester |
| H-49 | Un visiteur rouvre ou transmet son souvenir de dégustation. | Un mois après l'envoi : un souvenir sur cinq. En dessous, pas de carnet du visiteur. | à tester |
| H-50 | Les outils d'EnCave (hébergement, e-mails, IA) coûtent moins de 5 % de son revenu à partir de 25 caves. | Relevé chaque mois dès la première cave payante ; jugé à 25 caves, car le coût fixe pèse plus au début. | à tester |
| H-51 | Hors du Valais, une cave rapporte en moyenne 157 CHF par mois. | Les cinq premières caves vaudoises. | à tester |
| H-52 | Un support par écrit, sans téléphone, convient aux caves. | Journal du support (H-31), et la question posée à chaque bilan. | à tester |
| H-53 | Pour une cave, l'e-mail d'alerte suffit : pas besoin d'alerte sur le téléphone tout de suite (D-152). | Trois semaines d'usage de la première cave, une fois la pastille « Nouvelle » en ligne (elle seule mesure les ouvertures) : huit réservations du site sur dix ouvertes le jour même. Sinon, on code l'alerte. | à tester |
| H-54 | Une question le lendemain, puis un seul rappel, font commander des bouteilles après une dégustation. | Essai à la main chez une cave, 30 visites avec accord : 3 commandes ou plus, à refaire chez une deuxième cave (D-187). Pour coder : une marge en plus d'au moins deux fois le prix d'EnCave (D-190). | à tester |
| H-55 | Des visiteurs qui ont aimé un vin réservent une cuve avant la mise en bouteille. | Une cuve difficile à vendre, message à la main aux visiteurs qui ont donné leur accord : 30 bouteilles promises ou plus, chez deux caves. | à tester |
| H-56 | L'IA lit les vraies pages d'un vigneron assez bien pour préparer son inventaire. | Trois photos chez une cave : neuf informations sur dix justes, et corriger prend moins de temps qu'écrire. Sur trois pages inventées : 106 sur 106 (29.12.2026). | à tester |
| H-57 | Un message fait recommander des clients qui n'ont rien pris depuis 12 mois. | Essai à la main chez une cave (D-208) : après le oui du juriste, 50 messages et 12 clients sans message ; 5 commandes ou plus en 30 jours, à refaire chez une deuxième cave. Les deux caves additionnées, les clients relancés commandent au moins deux fois plus souvent que les autres. | à tester |
| H-06 | Côté visiteurs, la demande en ligne est plus forte en Suisse alémanique : tout doit exister en allemand. | Volumes Google : « wein wallis » et proches 510 recherches par mois contre 260 pour « vin valais » ([[etude-marche-2026-12]]). Seuls 48 % des 224 sites ont une version allemande. À confirmer par la part des réservations faites en allemand. | en test |
| H-12 | Une cave qui paie reste. | **80 % des caves restent après 3 mois** (indicateur de la référence). | à tester |
| H-05 | Un atelier « IA pour vignerons » sert à la fois de revenu et de prospection. | Organiser 1 atelier avec 10 à 15 caves. | à tester |
| H-14 | Le même produit sert d'autres métiers qui accueillent des visiteurs (brasseries, distilleries). | Seulement après le rang 2, d'après la référence (« Plus tard »). | à tester |
| H-07 | Le travail des agents demandera l'abonnement Claude à 100. | Suivre la consommation pendant le développement de la livraison 1. | à tester |

## Fermées le 2.12.2026 (D-036)
Elles portaient sur les positionnements précédents (bureau du vigneron, fiches et newsletters). Le détail est dans l'historique git.
- **H-01** temps au bureau, problème n° 1 : abandonnée, remplacée par H-17.
- **H-02** vendre et fidéliser avant les réservations : abandonnée, la référence part des réservations.
- **H-03** piloter ses agents depuis le téléphone : abandonnée, remplacée par le principe « téléphone d'abord » et D-037.
- **H-04** payer pour des heures gagnées : remplacée par H-16.
- **H-08** les petites caves comme porte d'entrée : remplacée par H-18 (la cible est toutes les caves).
- **H-09** 90 à 190 CHF pour des fiches et newsletters : remplacée par H-16.
- **H-10** mini-audit gratuit : abandonnée (D-030).
- **H-11** usage d'un démonstrateur de fiches : remplacée par la porte du rang 1 (H-16).
- **H-13** manque n° 1 : newsletter et allemand : abandonnée ; newsletter au rang 3, allemand dans H-06.
- **H-15** pas de CRM ni de newsletter, publier sur les sites : abandonnée ; les connecteurs suivent la roadmap de la référence (section 10).

## Repères chiffrés (nov. 2026, avec sources)
- ~356 à 600+ vignerons-encaveurs en Valais selon les sources ; Provins ≈ 850 membres, ≈ 14 % de la récolte valaisanne. — vinici.ch, provins.ch
- Crise : consommation de vin −3,3 % en 2025 ; aucun prix indicatif fixé pour la vendange 2026 en Valais. — blw.admin.ch, rts.ch
- Caves Ouvertes du Valais 2026 : 241 caves ; jusqu'à 10 % des ventes directes annuelles et ~40 % des nouveaux clients. — swisswine.com
- Concurrents avec IA, vus le 28.12.2026 et absents de nos études : [anny](https://anny.co/fr/solutions/winery-booking-system) (Cologne, 2020 ; IA en juin 2026 ; gratuit puis dès 49 € par mois, 5 % + 0,40 € sur le paiement en ligne), [Wineriz](https://www.wineriz.com/tarifs/) (dès 89 €, engagement de 4 ans), [Lueira](https://lueira.com/en/pricing/) (99 €). Aucune cave suisse cliente trouvée. En Suisse romande, [Tastee](https://tastee.ch/vignerons), sans IA vue.
- Concurrence : Swiss Wine Tour (plateforme officielle nationale depuis 2026), Winalist (2 100+ activités) ; logiciels de cave suisses : Vinosoft, Cepaos, VINMA, vinoo, WineKit, [Valvin](https://valvin-app.ch) (Valais, fiches de cuve sur téléphone, vu le 29.12.2026).
- Repères US : capture d'email 50 % en moyenne (65–75 % pour les meilleurs) ; relance sous 48–72 h ≈ 7,5 % de conversion. — anyroad.com
