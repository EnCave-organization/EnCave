# Ce qu'une relecture cherche chez EnCave

Lu par les relecteurs automatiques de chaque PR (Claude sur GitHub ; Codex par `AGENTS.md`). Les règles du projet sont dans `CLAUDE.md` et `.claude/rules/` ; le modèle de menaces, dans `docs/SECURITY.md`.

## Toute la PR, à chaque fois
Relis tous les fichiers changés, avec le code qui les appelle. Dis combien de fichiers tu as relus sur combien.

## À chercher d'abord
1. **Argent :** montant, acompte ou remboursement faux ; prix affiché différent du prix calculé par le serveur ; double paiement.
2. **Réservations :** place vendue deux fois, réservation perdue ou confirmée à tort, deux visiteurs au même moment, retour du navigateur, écran périmé.
3. **Cloisonnement :** une cave qui voit ou change les données d'une autre. Tout passe par `avecCave`.
4. **Connexion et données des visiteurs :** accès sans session, secret dans le code, donnée personnelle dans une adresse, un journal ou un export.
5. **Messages :** un envoi réel à un visiteur ou à une cave hors du mode essai ; une promesse que l'application ne tient pas.
6. **Migrations :** perte de données, ancien code qui casse pendant le déploiement.
7. **Référence produit :** une règle de `docs/produit/reference-encave.md` non respectée.
8. **Tests :** un test qui passerait avec un code faux, un test supprimé ou affaibli.

Pour les documents : un fait faux ou sans source, une décision prêtée à Sam qu'il n'a pas prise, un lien cassé, deux documents qui se contredisent. Le registre des décisions se complète, il ne se réécrit pas.

## Comment noter une remarque
- **Important :** à corriger avant le merge. **Mineur :** cinq au plus par relecture. **Ancien :** le défaut existait avant la PR.
- Une remarque donne le fichier, la ligne, un cas concret qui échoue et la correction proposée.
- Pas de remarque de style ni de formatage : le lint s'en charge.
- Rien à signaler : le dire clairement.
