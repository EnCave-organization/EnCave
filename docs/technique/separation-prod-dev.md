---
type: infrastructure
maj: 2027-01-02
---

# Production et dev : deux environnements

> **Bascule faite le 27.12.2026 avec Sam (D-167).** encave.ch est la production, sur une base neuve ; dev.encave.ch est le dev. La sauvegarde de nuit copie la base neuve, restauration vérifiée le même jour.

## Ce qui change

| | Production | Dev et test |
|---|---|---|
| Adresse | encave.ch | dev.encave.ch, fermé par la connexion Vercel |
| Branche | `production` | `main` |
| Environnement Vercel | Production | Preview |
| Base | `encave-production`, étiquetée « production » | `neon-encave`, celle d'avant la bascule, étiquetée « dev » |
| Photos | `encave-photos-production` | `encave-photos` |
| Contenu | la démo privée de Sam, puis les vraies caves | Trois Murets et les caves d'essai |

Une seule application Vercel. Le code est le même ; les variables font la différence.

## Les variables

| Variable | Production | Preview (dev) |
|---|---|---|
| `ENCAVE_ENV` | `production` | `dev` |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | base neuve | base d'avant |
| `BLOB_READ_WRITE_TOKEN` | nouveau stockage | stockage d'avant |
| `ENCAVE_ADRESSE` | absente | `https://dev.encave.ch` |
| `ENCAVE_DEMO` | **absente** | `oui` |
| `ENCAVE_DEMO_SLUG`, `ENCAVE_DEMO_EMAIL` | les deux, posées par Sam, jamais écrites ici | absentes |
| `EMAILS_MODE` | `test`, puis `reel` sur décision de Sam. **Une seule variable pour les deux aujourd'hui** : la séparer avant de passer en réel, comme `EMAILS_ADRESSES_TEST` | `test` |
| `EMAILS_ADRESSES_TEST` | une seule valeur pour les deux aujourd'hui. Après séparation : l'adresse de la démo privée en premier, puis retirée de la production au passage en réel, sauf si Sam demande de la garder (voir « La démo privée ») | après séparation : adresse de test, à garder toujours |
| `BREVO_API_KEY` | sa clé | une autre clé |
| `EMAILS_EXPEDITEUR` | oui, sans elle aucun code ne part | la même, ce n'est pas un secret |
| `OPENROUTER_API_KEY` | sa variable | sa variable ; ne jamais la retirer, l'IA du dev s'arrêterait. Une clé propre au dev : plus tard |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | publique, la même jusqu'au passage en réel | clé de test |
| `STRIPE_SECRET_KEY` | absente (paiement simulé dans la démo) jusqu'au passage en réel | clé de test |
| `CRON_SECRET`, `ENCAVE_AIDE_*` | oui | absentes |
| `ENCAVE_EMAIL_ALERTES` | oui | oui, depuis le 28.12.2026 : `/valider` sert aussi sur le dev |

**Contrôlé à chaque build** (`src/lib/environnement.ts`, `src/db/migrer.ts`), avant toute migration. Le build s'arrête si l'étiquette de la base ne correspond pas à `ENCAVE_ENV`, si la base est étiquetée et que `ENCAVE_ENV` manque, si `ENCAVE_DEMO` est à `oui` en production, si un mode est à `reel` dans le dev, ou si les liens du dev mènent à encave.ch. Rien n'est contrôlé à l'exécution.

## La démo privée

- `ENCAVE_DEMO_SLUG` : 12 à 60 caractères, minuscules, chiffres et tirets, avec une suite au hasard. Qui a le lien peut ouvrir la page du visiteur : c'est voulu. Elle n'est ni dans Google ni dans une liste.
- `ENCAVE_DEMO_EMAIL` : la seule personne qui entre dans le bureau, avec un code reçu par e-mail.
- Changer l'une des deux puis redéployer déplace la démo, ou ferme l'ancien accès.
- En `EMAILS_MODE=reel`, ses confirmations partent seulement si `EMAILS_ADRESSES_TEST` contient cette adresse. L'étape 7 de [[bascule-reel]] retire cette variable de la production par défaut : les messages de la démo sont alors simulés. Sam peut demander de la garder.
- **Les comptes d'équipe fictifs n'entrent pas.** Réglages, Équipe y accepte des adresses en `.example`, mais aucune ne reçoit de code sur encave.ch (PR 214). Pour voir l'application comme le bureau ou l'accueil : Trois Murets, sur le dev.

## La bascule, dans cet ordre

Gardé pour mémoire : étapes 1 à 8 faites le 27.12.2026. Un déploiement garde les variables de son build. encave.ch continue donc avec l'ancienne base jusqu'à l'étape 7.

1. **Agent.** Aucune PR en cours de merge, routines prévenues. Dernière sauvegarde lancée à la main, verte. Branche `production` créée depuis `main`, **avant** le merge de la PR du code : son `vercel.json` ne la déploie pas.
2. **Sam, Vercel.** Environments, Production, Branch Tracking : couper « Auto-assign Custom Production Domains », puis choisir la branche `production`. À partir d'ici, `main` ne touche plus encave.ch.
3. **Sam, Vercel Storage.** Base actuelle : Preview seulement, sans copie par déploiement. **Ensuite** base neuve à Francfort, **PostgreSQL 18** (la sauvegarde refuse une autre version), Auth désactivé, reliée à Production seulement, même préfixe `DATABASE`. Pareil pour les photos. Jamais la base neuve en Preview.
4. **Agent et Sam, variables** du tableau. Contrôle : aucune variable secrète cochée à la fois en Production et en Preview (OpenRouter a déjà deux variables séparées).
5. **dev.encave.ch** ajouté sur la branche `main`, CNAME chez Infomaniak. Merge de la PR du code : le dev se construit. Contrôle : dans la base actuelle, `select nom from environnement;` répond « dev » (le journal du build ne le dit pas), page fermée sans connexion, Trois Murets présente, aucun lien vers encave.ch.
6. **PR « Mise en production »**, `main` vers `production`. Le build de production ne prend pas encore le domaine. Contrôle dans la base neuve : `select nom from environnement;` répond « production ». Réponse vide : `ENCAVE_ENV` manquait au build. L'ajouter, puis, dans la base neuve seulement, `insert into environnement (nom) values ('production');`, et redéployer. Contrôle à son adresse unique : démo privée, connexion, réservation, photo, Trois Murets introuvable. À cette adresse, les liens des e-mails mènent encore à l'ancien encave.ch et ne trouvent pas la réservation : normal jusqu'à l'étape 7.
7. **Promote** sur ce déploiement : encave.ch change. Refaire les contrôles, puis rebrancher « Auto-assign ».
8. **Sauvegarde** : rôle `encave_sauvegarde` dans la base neuve ([[sauvegarde]]), nouveau `SAUVEGARDE_DATABASE_URL`, lancement à la main. Sinon la copie de nuit reste verte en copiant le dev. Préalable à la première vraie cave.

**À ne pas faire entre 3 et 6 :** redéployer l'ancien déploiement d'encave.ch. L'ancien code prendrait la base neuve.

**Retour en arrière.** Avant l'étape 7, encave.ch n'a pas bougé. Après, Instant Rollback remet l'ancien déploiement, avec l'ancienne base : permis seulement tant qu'aucune vraie cave n'est inscrite. **Dès la première vraie cave, plus jamais vers un déploiement d'avant la bascule.** Ne supprimer ni l'ancienne base ni son mot de passe.

## Ensuite

- **Mettre en production :** PR « Mise en production » de `main` vers `production`, commit de merge, seulement quand Sam le demande. Pour le pack v1, suivre [la liste à cocher](https://claude.ai/artifact/7B9eaZ8z8gjhgfnTiJg43n). Aucun thread ni routine ne le lui propose (D-174). Une panne chez une cave se répare sans attendre. Rien du vendredi midi au dimanche soir dès qu'une vraie cave est en service.
- **Réparer une panne chez une cave :** branche depuis `production`, sans migration, puis retour dans `main` le jour même.
- **Le dev** n'a ni tâche du soir automatique ni avis Stripe : le paiement est relu quand le visiteur revient.
- **Une variable changée** ne vaut qu'après un nouveau build. « Redeploy » peut reprendre les anciennes valeurs : lancer un nouveau déploiement de la branche (constaté le 27.12.2026 avec `ENCAVE_DEMO_SLUG`).
