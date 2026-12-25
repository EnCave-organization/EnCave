---
type: principes
maj: 2026-12-25
---

# Principes produit d'EnCave

> Comment on décide ce qu'on construit. À lire avant de proposer ou de coder une fonctionnalité.
> Le détail des epics et des règles de gestion est dans [reference-encave.md](produit/reference-encave.md). Si les deux se contredisent, signale-le au lieu de choisir en silence.

## Ce qu'est EnCave
Le gestionnaire de réservations des caves du Valais : dégustations, visites, événements, forfaits. La promesse : « Toi à la vigne, tes agents au bureau. »

**Pour qui**

| Personne | Ce qui compte pour elle |
|---|---|
| Le vigneron seul | Trente secondes sur son téléphone, entre deux rangs de vigne, avec peu de réseau |
| Le bureau de la cave | Traiter la matinée vite, sur ordinateur, sans rien ressaisir |
| L'accueil | Savoir qui arrive, à quelle heure, et cocher |
| Le visiteur | Réserver seul, dans sa langue, sans compte ni appel |

## Les sept principes
Quand deux principes tirent dans des sens opposés, le numéro 6 et la vérité des places passent d'abord.

1. **Un espace par cave.** Chaque cave a son agenda, ses offres et ses contacts. Rien n'est partagé entre caves, même pour aller plus vite ou faire des statistiques.
2. **Saisir une fois.** Une offre ou une disponibilité saisie dans EnCave ne se ressaisit nulle part. Avant d'ajouter un champ, cherche si EnCave connaît déjà la réponse.
3. **Se brancher sur l'existant.** La cave garde son site, son agenda, sa boîte e-mail et son WhatsApp. On ne lui demande pas de changer d'outil.
4. **Français, allemand, anglais partout** côté visiteur. Le back-office est prévu en français et en allemand. Un texte visible du visiteur se livre dans les trois langues, sinon il n'est pas fini.
5. **Le téléphone d'abord.** Tout ce que fait un vigneron seul marche au pouce. Le bureau, lui, vise d'abord l'ordinateur (D-086).
6. **L'IA propose, la cave décide.** Rien ne part vers un visiteur sans validation, tant que la cave n'a pas choisi le mode automatique pour ce type de message. L'IA ne donne jamais un prix, un rabais ou un créneau : EnCave les lit en base (D-076).
7. **Simple avant complet.** Une cave prend sa première réservation le jour de son inscription. Un réglage de plus se justifie par une vraie cave qui le demande.

## Les règles qui ne plient pas
- **Une seule vérité pour les places.** Tous les canaux lisent et écrivent le même compteur, sous verrou. Pas de double réservation, quel que soit le canal.
- **Dire vrai.** L'écran ne dit pas « envoyé », « payé » ou « prévenu » si ce n'est pas arrivé. En cas d'échec, il dit ce qui s'est passé et quoi faire.
- **Ne rien faire perdre.** Une saisie refusée revient dans le formulaire. Une fermeture n'efface aucune réservation, elle prévient.
- **Aucune valeur en dur.** Une valeur vient de la base ou d'une règle écrite dans `src/domaine/` avec sa source (D-049).
- **L'argent va directement à la cave.** EnCave ne l'encaisse pas et ne prend pas de commission (D-066, D-092).

## Ce qu'EnCave ne fait pas
- Pas de portail pour les touristes au départ.
- Pas de chambres ni de nuitées au rang 1.
- Pas de registre de cave, de traçabilité ni de comptabilité.
- Pas de site ni de boutique à la place de ceux de la cave.

Une idée qui touche à cette liste revient à Sam.

## Avant de construire
1. **Est-ce pour une vraie cave ?** Nomme la personne et le moment. Sans réponse, note l'idée dans [hypotheses.md](hypotheses.md).
2. **Est-ce le plus simple qui marche ?** Essaie d'abord sans nouvel écran, sans nouveau réglage, sans nouvelle dépendance.
3. **Est-ce du rang en cours ?** On ne passe au rang suivant que si la porte est franchie (référence, section 5).
4. **La maquette est-elle validée par Sam ?** Pas de code d'écran avant.
5. **Comment saura-t-on que ça marche ?** Un critère qu'on peut vérifier, dans le plan.

## Les mots
Offre, créneau, réservation, visiteur, caveau, cave. On tutoie la cave dans l'application, on la vouvoie sur la vitrine, on vouvoie toujours le visiteur.
