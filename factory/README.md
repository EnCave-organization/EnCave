# La factory en 3D

Un étage de bureaux où l'on voit les agents travailler : atelier, contrôle, salle de réunion, salle des machines, quai des livraisons et carnotzet. On suit le travail en direct (ou, sans direct, on rejoue une journée), on touche un personnage, on lit le journal.

Le dossier est autonome. Il ne dépend pas du code d'EnCave et se copie tel quel dans une autre app.

## Regarder

```
npm run servir      # puis http://localhost:4173
npm run collecter   # relit GitHub (3 jours), écrit page/donnees/activite.json
npm test
```

Ces commandes montrent le rejeu : pour le voir en local, mettre `direct` à `null` dans `page/projet.json`, le temps de l'essai.
Pour plus de jours : `npm run collecter -- --jours 7`. La commande `gh` doit être connectée au dépôt.
Pour héberger la page, publier le contenu de `page/` : c'est un site statique, sans compilation. Le fichier d'activité contient des titres de PR, donc l'accès doit rester privé.

## Reprendre pour une autre app

1. Copier `factory/` dans le nouveau dépôt.
2. Adapter `page/projet.json` :

| Champ | Rôle |
|---|---|
| `nom`, `titre`, `couleurs` | L'identité de l'app |
| `depot`, `fuseau` | Le dépôt GitHub à lire, l'heure affichée |
| `salles` | Le nom des sept salles (« Carnotzet » peut devenir « Cafétéria ») |
| `equipe` | Un agent par ligne : rôle, modèle prévu, couleur, poste, accessoire |
| `collecte` | Quelle trace GitHub revient à quel agent (`misAJour` : robot qui modifie son commentaire en finissant) |
| `exemples` | Journées inventées, présentées comme telles ; `[]` pour n'en avoir aucune |
| `direct` | `{ "dossier": "bureaux" }` : le dossier du Project que la page lit en direct, sans rien d'autre à l'écran ; `null` pour n'avoir que le rejeu |

   Postes : `direction` (1 place), `plateau` (10), `controle` (3), `machines` (1). Accessoires : `tablier`, `lunettes`, `casque`, `beret`, `chapeau`, `robot`, `aucun`.
3. Mettre `exemples` à `[]`, ou réécrire `page/donnees/mission-type.json` avec les `id` de la nouvelle équipe.
4. Dans `page/index.html`, changer le `<title>`, le `<h1>` et la description.
5. Lancer `npm run collecter`, puis `npm test`.

## Le direct

Chaque thread du Claude Project écrit dans le dossier partagé, la page regarde toutes les 15 secondes ce qui a changé et ne relit que ça. claude.ai limite le nombre de lectures : à l'ouverture, elle lit `threads.json`, qui réunit les journaux de tous les threads, et le relevé GitHub, relu au moins une fois par minute. Pas de serveur, pas de clé, pas d'abonnement.

```
node factory/direct/noter.mjs debut verificateur "Relit l'agenda" --pr 160
node factory/direct/noter.mjs fin verificateur "OK pour merge"
node factory/direct/noter.mjs relever      # relit seulement GitHub
```

- `debut` et `fin` relisent aussi GitHub en arrière-plan (tests, second avis, fusions), au plus une fois par minute. Entre deux signalements, ce que fait GitHub n'arrive pas à l'écran.
- `--etat reunion` envoie l'agent en salle de réunion.
- Une mission sans `fin` s'arrête d'elle-même au bout d'une heure, des tests jamais relus au bout de vingt minutes.
- Ce qu'un agent signale remplace ce que GitHub laisse estimer sur le même créneau et la même PR (ou sur toutes, sans `--pr`).

**Mise en ligne :** publier `page/` (sans les tests) comme artefact claude.ai, et y déclarer la capacité `files` avec l'identifiant du Project. Celui qui ouvre la page accorde l'accès une fois. Ouverte ailleurs, ou sans cet accord, la page dit pourquoi le direct manque. Le dossier `donnees/` ne sert qu'au rejeu : inutile de le publier avec le direct. Pour EnCave, la page est [Les bureaux d'EnCave](https://claude.ai/artifact/Av8GnHo4M4wYysS3rQooq9) : republier celle-là, ne pas en créer une autre.

## Le format d'une activité

Tout outil peut alimenter l'étage (GitHub, un thread cloud) s'il écrit ce format :

```json
{
  "releveLe": "2026-12-25T12:00:00Z",
  "source": "GitHub",
  "activites": [{
    "id": "codeur-138-1", "agent": "codeur", "etat": "travail",
    "debut": "2026-12-24T18:01:00Z", "fin": "2026-12-24T18:26:00Z",
    "court": "Écrit #138", "titre": "Titre de la PR", "detail": "Ce qui a été fait",
    "pr": 138, "lien": "https://…", "debutEstime": true
  }]
}
```

- `etat` : `travail` (à son poste), `reunion`, `livraison` (au quai). Sans activité, l'agent est en pause.
- `fin: null` : la tâche est en cours au moment du relevé.
- `livreeA` : ajoute une caisse au quai à cet instant.

## Ce que GitHub sait dire

- **Exact :** l'heure d'un commit, d'un verdict, d'une fusion ; le début et la fin des tests.
- **Estimé :** le début d'un travail. C'est la trace précédente sur la même PR, avec un plafond par rôle (`dureeMaxMinutes`).
- **Déduit :** l'auteur d'un commit, d'après sa signature `Co-Authored-By`. Sans signature connue, il revient au codeur.
- **Partiel :** Codex réutilise un seul commentaire par PR, on ne voit que sa dernière relecture.
- **Invisible :** les rôles qui n'écrivent pas sur GitHub (planificateur, UX, testeurs). Seul le direct les montre.

## Les fichiers

| Fichier | Contenu |
|---|---|
| `page/app.js` | Temps, listes, journal |
| `page/simulation.js` | Qui fait quoi à un instant donné, trajets |
| `page/plan.js` | Plan de l'étage, places |
| `page/scene.js`, `decor.js`, `personnage.js` | La 3D (three.js) |
| `page/direct.js` | Lit le dossier partagé et réunit threads et GitHub |
| `direct/noter.mjs`, `journal.mjs` | La commande par laquelle un thread signale son travail |
| `collecte/github.mjs`, `regles.mjs` | De GitHub au format ci-dessus |
