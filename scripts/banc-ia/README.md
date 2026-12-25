# Comparer les modèles sur EnCave

Dans un processus où `OPENROUTER_API_KEY` est déjà définie, remplacer les trois paramètres PowerShell par les identifiants exacts du catalogue. Aucune lecture de fichier d’environnement.

```powershell
pnpm ia:banc -- --modeles "anthropic/claude-haiku-5.5,$Flash,$Nano,$Nemo" --budget-usd 2
pnpm ia:banc -- --modeles "anthropic/claude-haiku-5.5,$Flash" --taches traduction,analyse
pnpm ia:test
```

Le banc manuel interroge le catalogue public OpenRouter puis utilise le client, les consignes, les schémas et les délais du produit. Uniquement les textes fictifs du dossier cas. Aucun accès à la base, aucun envoi aux visiteurs. Les tests utilisent un faux transport et une configuration Vitest séparée. Ni le build ni la CI ne lancent le banc.

Par modèle, 42 appels hors réessais, soit traduction (16), presentation (2), dictee (8), analyse (12), reponse (2), intention (2). Mardi 8 décembre 2026, une seule dégustation à 25 CHF par adulte, enfants gratuits, samedi à 15 h, 8 places libres. Les brouillons sont composés localement par EnCave après analyse. Les attentes restent locales.

Le chemin du Markdown temporaire est affiché même en cas d’arrêt budgétaire. Comparer les sorties brutes, décisions et brouillons à la grille de chaque cas. Le taux combine contrat strict et validation Zod. Les alertes signalent des écarts possibles (dont longueur hors 55–165 % par champ, chiffres, prix CHF, durées, noms et créneaux). Elles peuvent manquer des promesses en toutes lettres ou signaler une reformulation correcte. Relire le sens, l’ordre des options, le naturel et le ton avec une personne ou un autre modèle. Ces résultats ne prouvent aucune localisation européenne.

## Dépense

Avant chaque tentative, le banc réserve le tarif catalogue des octets UTF-8 du corps comptés comme jetons d’entrée plus 2 048 pour le gabarit et 1 500 jetons de sortie. Il ajoute au client une limite de sortie, un prix maximal de routage et l’exigence de prise en charge des paramètres. Ces contraintes peuvent réduire les routes disponibles. Les tarifs non exploitables sont refusés. Chaque réponse libère sa réserve contre le plus élevé du coût estimé par les jetons et du coût déclaré. Sans décompte, la réserve reste bloquée. Le banc s’arrête avant une tentative qui ne tient plus dans le budget (2 USD par défaut). Cette borne dépend des tarifs, du gabarit et du respect des limites par le fournisseur. Pour une limite de facturation indépendante, utiliser une clé dédiée plafonnée chez OpenRouter.

## Voix à préparer

Dans `cas/voix/` (ignoré par Git), prévoir par identifiant un enregistrement volontaire de texte fictif (.webm, .ogg, .m4a, .aac, .mp3 ou .wav, 180 s et 1 800 000 octets maximum) et un fichier homonyme .json avec les champs `langue` (fr pour la cave, chaîne vide pour la détection automatique), `reference` (transcription exacte) et `termes` (liste des cépages et noms à vérifier). Aucun vocal réel de visiteur. Le banc texte ne lit ni ne transmet ces fichiers.
