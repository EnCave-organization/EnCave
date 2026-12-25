# La factory en 3D

Un étage de bureaux où l'on voit les agents travailler : atelier, contrôle, salle de réunion, salle des machines, quai des livraisons et carnotzet. On rejoue une journée, on touche un personnage, on lit le journal.

Le dossier est autonome. Il ne dépend pas du code d'EnCave et se copie tel quel dans une autre app.

## Regarder

```
npm run servir      # puis http://localhost:4173
npm run collecter   # relit GitHub (3 jours), écrit page/donnees/activite.json
npm test
```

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
| `direct` | Adresse d'un flux d'activités ; `null` tant qu'il n'existe pas |

   Postes : `direction` (1 place), `plateau` (8), `controle` (3), `machines` (1). Accessoires : `tablier`, `lunettes`, `casque`, `beret`, `chapeau`, `robot`, `aucun`.
3. Mettre `exemples` à `[]`, ou réécrire `page/donnees/mission-type.json` avec les `id` de la nouvelle équipe.
4. Dans `page/index.html`, changer le `<title>`, le `<h1>` et la description.
5. Lancer `npm run collecter`, puis `npm test`.

## Le format d'une activité

Tout outil peut alimenter l'étage (GitHub, T3 Code, un thread cloud) s'il écrit ce format :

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
- **Invisible :** les rôles qui n'écrivent pas sur GitHub (planificateur, contradicteur, UX). Ils restent en pause.

## Les fichiers

| Fichier | Contenu |
|---|---|
| `page/app.js` | Temps, listes, journal |
| `page/simulation.js` | Qui fait quoi à un instant donné, trajets |
| `page/plan.js` | Plan de l'étage, places |
| `page/scene.js`, `decor.js`, `personnage.js` | La 3D (three.js) |
| `collecte/github.mjs`, `regles.mjs` | De GitHub au format ci-dessus |
