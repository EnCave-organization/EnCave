# Git, PR et relecture (D-039)

- **Un thread = une branche = une PR.** Titre en français, résumé en 3 lignes (fait, décidé, à trancher par Sam).
- **Avant chaque merge, le `verificateur` relit** à contexte vierge (il reçoit la PR et la commande `git diff origin/main...HEAD`).
- **Son verdict est posté sur la PR**, en commentaire, avant le merge : `gh api repos/EnCave-organization/EnCave/issues/<n>/comments -f body=@verdict.md`. Le commentaire commence par « Relecture du vérificateur » et finit par le pied de page Claude Code. Sam peut ainsi relire depuis GitHub quand il le veut.
- **Le chef de cave merge (D-124).** Trois conditions, toutes réunies : CI verte, verdict `OK pour merge` du `verificateur`, et ton propre jugement que le travail est bon. Il en manque une : pas de merge, et tu dis à Sam laquelle. Jamais de merge avec une CI rouge. Sur `BLOQUANT` : corriger, relancer le `verificateur`, poster le nouveau verdict. Après le merge, tu informes Sam en une ligne. Un merge sur `main` déploie en production (Vercel) : vérifie que le déploiement a réussi.
- **Séparation production et dev (D-167)** : dès la bascule, `main` déploie le dev et encave.ch suit la branche `production`. État et marche à suivre : `docs/technique/separation-prod-dev.md`.
- **Claude relit sur GitHub** (Sonnet 5.6, `.github/workflows/relecture-claude.yml`, D-138) : toute la PR, à l'ouverture et à chaque push. Il poste une vraie review, visible dans « Reviewers », avec ses remarques sur les lignes. Il répond aussi à « @claude ».
- **Codex relit aussi toute la PR**, et répond à « @codex review » (D-132, D-138). Les deux suivent `REVIEW.md`.
- **Ces deux avis ne bloquent pas le merge, mais aucune remarque ne reste sans suite** : elle est corrigée, ou reçoit une réponse qui dit pourquoi on ne la suit pas, avant le merge. Attends la relecture Claude du dernier commit, et vérifie qu'elle est bien postée : un job vert ne le prouve pas. Si Claude ne peut pas relire (PR qui change `relecture-claude.yml`, jeton expiré, panne), le verdict du `verificateur` suffit : dis-le dans la PR et merge.
- Jamais de force-push sur `main`. Pas de secret dans le repo : ils vivent dans les secrets GitHub.
- **Pas de mise en production le week-end (D-141)**, dès qu'une vraie cave est en service : aucun merge de code du vendredi midi au dimanche soir, sauf réparation urgente. Les routines aussi.
- **Pause des merges de code (D-166)** tant que la case « Séparer encave.ch et le dev » de `docs/progression.md` n'est pas cochée, sauf réparation urgente et PR de la séparation elle-même.
