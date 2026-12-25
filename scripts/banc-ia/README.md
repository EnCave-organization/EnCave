# Comparer les modèles sur EnCave

La configuration européenne de l’application utilise Mistral 5 Flash par défaut et Claude Haiku 5.5 en repli. Lancer dans un processus où `OPENROUTER_API_KEY` est déjà définie. Aucune lecture de fichier d’environnement.

```powershell
pnpm ia:banc -- --modeles "mistralai/mistral-5-flash,mistralai/mistral-5-nano,anthropic/claude-haiku-5.5" --budget-usd 2
pnpm ia:banc -- --modeles "mistralai/mistral-5-flash,anthropic/claude-haiku-5.5" --taches traduction,analyse
pnpm ia:test
```

Le banc manuel interroge le catalogue public OpenRouter puis utilise le client, les consignes, les schémas et les délais du produit. Uniquement les textes fictifs du dossier cas. Aucun accès à la base, aucun envoi aux visiteurs. Les tests utilisent un faux transport et une configuration Vitest séparée. Ni le build ni la CI ne lancent le banc.

Par modèle, 42 appels hors réessais, soit traduction (16), presentation (2), dictee (8), analyse (12), reponse (2), intention (2). Mardi 8 décembre 2026, une seule dégustation à 25 CHF par adulte, enfants gratuits, samedi à 15 h, 8 places libres. Les brouillons sont composés localement par EnCave après analyse. Les attentes restent locales.

Le chemin du Markdown temporaire est affiché même en cas d’arrêt budgétaire. Comparer les sorties brutes, décisions et brouillons à la grille de chaque cas. Le taux combine contrat strict et validation Zod. Les alertes signalent des écarts possibles (dont longueur hors 55–165 % par champ, chiffres, prix CHF, durées, noms et créneaux). Elles peuvent manquer des promesses en toutes lettres ou signaler une reformulation correcte. Relire le sens, l’ordre des options, le naturel et le ton avec une personne ou un autre modèle. Ces résultats ne prouvent aucune localisation européenne.

## Dépense

Le banc consulte `https://eu.openrouter.ai/api/v1/endpoints/zdr`. Il refuse tout modèle sans route et retient les maxima séparés en entrée et en sortie pour le routage et le budget. Les appels texte passent par la même adresse européenne avec un effort de raisonnement faible. Avant chaque tentative, le banc réserve le coût des octets UTF-8 du corps comptés comme jetons d’entrée plus 2 048 pour le gabarit et 4 096 jetons de sortie, raisonnement compris. Il ajoute au client une limite de sortie, un prix maximal de routage et l’exigence de prise en charge des paramètres. Ces contraintes peuvent réduire les routes disponibles. Les tarifs non exploitables sont refusés. Chaque réponse libère sa réserve contre le plus élevé du coût estimé par les jetons et du coût déclaré. Sans décompte, la réserve reste bloquée. Le banc s’arrête avant une tentative qui ne tient plus dans le budget (2 USD par défaut). Cette borne dépend des tarifs, du gabarit et du respect des limites par le fournisseur. Pour une limite de facturation indépendante, utiliser une clé dédiée plafonnée chez OpenRouter.

## Voix à préparer (fichiers pas encore lus par le code)

Dans `cas/voix/` (ignoré par Git), prévoir par identifiant un enregistrement volontaire de texte fictif (.webm, .ogg, .m4a, .aac, .mp3 ou .wav, 180 s et 1 800 000 octets maximum) et un fichier homonyme .json avec les champs `langue` (fr pour la cave, chaîne vide pour la détection automatique), `reference` (transcription exacte) et `termes` (liste des cépages et noms à vérifier). Aucun vocal réel de visiteur. Le banc texte ne lit ni ne transmet ces fichiers.
