# Git, PR et relecture (D-039)

- **Un thread = une branche = une PR.** Titre en français, résumé en 3 lignes (fait, décidé, à trancher par Sam).
- **Avant chaque merge, le `verificateur` relit** à contexte vierge (il reçoit la PR et la commande `git diff origin/main...HEAD`).
- **Son verdict est posté sur la PR**, en commentaire, avant le merge : `gh api repos/EnCave-organization/EnCave/issues/<n>/comments -f body=@verdict.md`. Le commentaire commence par « Relecture du vérificateur » et finit par le pied de page Claude Code. Sam peut ainsi relire depuis GitHub quand il le veut.
- **Le chef de cave merge (D-124).** Trois conditions, toutes réunies : CI verte, verdict `OK pour merge` du `verificateur`, et ton propre jugement que le travail est bon. Il en manque une : pas de merge, et tu dis à Sam laquelle. Jamais de merge avec une CI rouge. Sur `BLOQUANT` : corriger, relancer le `verificateur`, poster le nouveau verdict. Après le merge, tu informes Sam en une ligne. Un merge sur `main` déploie en production (Vercel) : vérifie que le déploiement a réussi.
- **Relecture Claude sur GitHub** (`.github/workflows/relecture-claude.yml`) : quand le secret est en place, Claude commente chaque PR ouverte, et répond à « @claude » dans les commentaires. C'est un second avis pour Sam : il ne bloque pas le merge. Si son commentaire arrive après le merge et signale un vrai problème, le thread suivant le corrige.
- **Branche `carnet`** : le carnet du chef de cave s'y écrit depuis une copie à part et se pousse tout de suite, sans PR ; il revient sur `main` par une PR « Carnet » (D-119, `docs/cerveau/README.md`).
- Jamais de force-push sur `main`. Pas de secret dans le repo : ils vivent dans les secrets GitHub.
