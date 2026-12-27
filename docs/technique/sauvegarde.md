---
type: infrastructure
maj: 2026-12-27
---

# Sauvegarde et restauration

> **État au 26.12.2026 : les deux secrets sont posés, première copie réussie le 25 (exécution 51776303571), premier passage de nuit complet le 26 (exécution 51914068058). Reste la restauration d'essai à la main.**
>
> **Depuis le 27.12.2026, la production a une base neuve (`encave-production`, D-167). Tant que `SAUVEGARDE_DATABASE_URL` n'a pas été remplacé, la copie de nuit est verte mais copie la base du dev.** Refaire les étapes 1 à 3 ci-dessous dans la base neuve ; la phrase secrète reste la même.
>
> Préalable à la première vraie cave ([[bascule-reel]]). **Tant que les deux secrets ne sont pas posés, AUCUNE sauvegarde n'est faite et personne n'est prévenu par e-mail** : le passage de nuit finit en vert avec un simple avertissement dans l'exécution. Sans aucun secret, seul un lancement à la main échoue ; avec un seul des deux posé, le passage de nuit échoue aussi.

## En bref

| Quoi | Réponse |
|---|---|
| Quand | chaque nuit, prévue à 2 h 17 l'hiver et 3 h 17 l'été, mais GitHub la lance parfois des heures plus tard (8 h 38 le 25.12.2026), et à la demande (Actions, « Sauvegarde », « Run workflow ») |
| Quoi | toute la base Neon de production : caves, offres, réservations, visiteurs, messages, paiements, journal |
| Où | en artefact du dépôt GitHub (public : tout compte GitHub peut télécharger le fichier chiffré), un fichier `encave.dump.gpg` par nuit |
| Combien de temps | 30 jours, puis GitHub l'efface |
| Chiffrement | AES-256 avec ta phrase secrète, **avant** de quitter la machine du job |
| Preuve | chaque nuit, la copie est déchiffrée et restaurée dans un Postgres jetable ; comparée à la base : nombre de tables, de politiques, de caves, de réservations, et sécurité des lignes (activée, forcée) table par table |

**Pas dans la copie :** les photos et logos (Vercel Blob), le code (il est dans GitHub), les variables de Vercel (dont `WHATSAPP_CLE`, sans laquelle les jetons WhatsApp restaurés sont illisibles), ce que gardent Stripe et Brevo.

## Limites à connaître

- **Hébergement :** l'artefact est chez GitHub, possiblement hors de Suisse et d'Europe. Il est chiffré avant l'envoi. La référence demande un hébergement en Suisse ou dans l'UE : à revoir si une cave l'exige.
- **Phrase perdue = copies illisibles.** Garde-la dans ton gestionnaire de mots de passe.
- Qui a accès au dépôt peut télécharger le fichier (pas le lire sans la phrase).
- Au pire, on perd les données depuis la nuit précédente.
- Un visiteur effacé reste dans les copies jusqu'à 30 jours.
- Neon garde peut-être en plus son propre historique de restauration : **non vérifié** (durée et plan à regarder dans Neon).
- Le stockage d'artefacts d'un dépôt privé gratuit est plafonné (**non vérifié**, https://docs.github.com/en/billing/concepts/product-billing/github-actions). 30 copies doivent y tenir : à surveiller quand la base grossit.

## Poser les deux secrets (toi, une fois)

### 1. Créer un accès en lecture seule dans Neon

1. https://vercel.com, projet `encave`, **Storage**, la base `encave-production`, **Open in Neon**.
2. Dans Neon : branche `main` (production), **SQL Editor**.
3. Colle ceci, avec un mot de passe long (40 lettres et chiffres, sans espace ni symbole), puis **Run** :

```sql
CREATE ROLE encave_sauvegarde LOGIN PASSWORD 'COLLE_ICI_LE_MOT_DE_PASSE' BYPASSRLS;
GRANT USAGE ON SCHEMA public, drizzle TO encave_sauvegarde;
GRANT SELECT ON ALL TABLES IN SCHEMA public, drizzle TO encave_sauvegarde;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA public, drizzle TO encave_sauvegarde;
ALTER DEFAULT PRIVILEGES IN SCHEMA public, drizzle GRANT SELECT ON TABLES TO encave_sauvegarde;
ALTER DEFAULT PRIVILEGES IN SCHEMA public, drizzle GRANT SELECT ON SEQUENCES TO encave_sauvegarde;
```

`BYPASSRLS` est nécessaire : sans lui, le cloisonnement entre caves empêche de tout copier.

4. Si Neon refuse `BYPASSRLS` : écris-le dans le fil. Se rabattre sur la connexion du propriétaire (`neondb_owner`) est **incertain** : la sécurité des lignes est forcée, et si ce rôle n'a pas `BYPASSRLS`, `pg_dump` échouera aussi. Si tu l'essaies (c'est en plus un accès en écriture), un échec se voit dans l'exécution : elle est rouge, et aucune copie n'est gardée.

### 2. Copier l'adresse de connexion

1. Dans Neon, **Connect** (en haut du tableau de bord).
2. Branche `main`, rôle `encave_sauvegarde`, **Connection pooling désactivé**.
3. Copie l'adresse (`postgresql://…`). L'hôte ne doit pas contenir `-pooler`. Remplace le mot de passe masqué par le tien si besoin.

### 3. Les poser dans GitHub

1. https://github.com/EnCave-organization/EnCave, **Settings**, **Secrets and variables**, **Actions** (plus simple en « version pour ordinateur » du navigateur).
2. **New repository secret**. Name : `SAUVEGARDE_DATABASE_URL`. Secret : l'adresse copiée. **Add secret**. S'il existe déjà : le crayon à côté de son nom, coller la nouvelle adresse, **Update secret**.
3. **New repository secret**. Name : `SAUVEGARDE_PHRASE`. Secret : une phrase de 20 caractères ou plus (six ou sept mots au hasard). **Enregistre-la d'abord dans ton gestionnaire de mots de passe.** **Add secret**.
4. Onglet **Actions**, **Sauvegarde**, **Run workflow**, branche `main`.
5. Résultat attendu : une coche verte, et un artefact `sauvegarde-…` en bas de la page de l'exécution.
6. Si c'est rouge : écris « sauvegarde rouge » dans le fil. Ne colle jamais l'adresse ni la phrase dans le fil.

## Restauration d'essai (chef de cave)

À faire une fois avant la cave pilote, puis après un changement important de la base. Il faut les outils PostgreSQL 18 (la version de la base Neon de production, relevée le 25.12.2026) et `gpg`.

**1. Récupérer et déchiffrer** (dans un dossier hors du dépôt) :

```bash
gh run list --workflow=sauvegarde.yml --limit 5
gh run download <id> -n sauvegarde-<id>
gpg --decrypt --output encave.dump encave.dump.gpg   # demande la phrase
```

**2. Préparer une base vide.** Dans Neon : **Branches**, **New branch** (`essai-restauration`), puis dans son SQL Editor `CREATE DATABASE essai_restauration;`. Prends son adresse directe (sans `-pooler`), rôle `neondb_owner`, et mets-la dans `ESSAI_URL`. Les rôles existent déjà dans une branche.

Hors de Neon (Postgres 18 vide), crée d'abord les rôles :

```bash
for r in encave_app encave_sauvegarde neondb_owner neon_superuser cloud_admin; do
  psql "$ADMIN_URL" -c "create role $r nologin nobypassrls"
done
psql "$ADMIN_URL" -c "create database essai_restauration"
```

**3. Restaurer :**

```bash
pg_restore --list encave.dump | grep -v "DEFAULT ACL" > liste.txt
pg_restore -d "$ESSAI_URL" --no-owner --exit-on-error --use-list=liste.txt encave.dump
```

**4. Contrôler :**

```bash
psql "$ESSAI_URL" -c "select count(*) as caves from caves"
psql "$ESSAI_URL" -c "select count(*) as reservations, max(creee_le) as derniere from reservations"
psql "$ESSAI_URL" -c "select count(*) as tables from pg_tables where schemaname = 'public'"
psql "$ESSAI_URL" -c "select rolname, rolbypassrls from pg_roles where rolname = 'encave_app'"   # false
psql "$ESSAI_URL" -c "select count(*) as politiques from pg_policies where schemaname = 'public'"
psql "$ESSAI_URL" -c "select relname from pg_class where relrowsecurity order by 1"
# Le cloisonnement tient : sans cave déclarée, le rôle applicatif ne voit aucune réservation (0).
psql "$ESSAI_URL" -c "begin; set local role encave_app; select count(*) from reservations; rollback;"
```

Si la dernière commande refuse le rôle : `GRANT encave_app TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;`

**5. Ranger :** supprimer la branche (ou la base) d'essai, puis `encave.dump` et `liste.txt`.

## ⚠️ Ne jamais rejouer les envois depuis une base restaurée

Une copie contient des messages encore « à envoyer ». **Ne branche jamais l'application, un aperçu ou la tâche du soir sur une base restaurée** avec une clé Brevo ou WhatsApp : des visiteurs recevraient des messages périmés ou en double.

Avant de remettre une base restaurée en service (vraie panne), bloquer la file :

```sql
UPDATE messages_visiteur SET etat = 'bloque' WHERE etat IN ('a_envoyer','en_cours','echec');
UPDATE messages_cave SET etat = 'bloque' WHERE etat IN ('a_envoyer','en_cours','echec');
UPDATE demandes SET envoi = 'bloque' WHERE envoi IN ('a_envoyer','en_cours','echec');
```

Puis **refaire les effacements de visiteurs demandés depuis la date de la copie** (la copie les a encore), **refermer chaque cave du tableau ci-dessous** fermée depuis (retrouver son adresse avec `SELECT slug FROM caves WHERE id = '<id>';`, puis `pnpm cave:fermer <slug> <dossier> --confirmer`), et rapprocher les paiements avec Stripe.

### Fermetures des 30 derniers jours
Une copie d'avant la fermeture ramène la cave entière. Le chef de cave note ici chaque fermeture (D-164) et retire la ligne après 30 jours.

| Date | Identifiant de la cave (`id`, jamais son nom) |
|---|---|
| aucune | |
