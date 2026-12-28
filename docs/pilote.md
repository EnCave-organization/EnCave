---
type: suivi
maj: 2026-12-27
---

# Ce qui manque avant la première cave pilote

> Table ronde du 25.12.2026, demandée par Sam : `vigneron-novice` et `secretaire-cave` ont joué une semaine de cave sur le terrain local, `tech-lead` a lu le code et la mise en service, le chef de cave a vérifié et tranché. Rien n'est basculé en réel.
> Rapports complets et captures : fichiers du projet, dossier `pilote/`. Réglages du passage en réel : [[technique/bascule-reel]].

## Verdict
Le cœur tient : noter un appel, passer de 12 à 15, annuler, voir la liste du jour, répondre en allemand. Il manquait **six corrections dans l'application** ; il reste **quatre points autour, les ajouts de D-146, et quatre réponses de Sam**. Les corrections sont faites (D-141).

**Rejoué le 25.12.2026 après les corrections**, chaque testeur dans une cave neuve inscrite pour l'essai : samedi 14 h 30, dimanche 15 h, mariage en septembre 2027, coupure de réseau, e-mail incomplet. Rien de cassé. Consigne pour l'installation : **recopier le carnet avant d'activer les vrais envois**, sinon chaque client repris avec un e-mail reçoit une confirmation. **Puis une semaine entière dans une cave ordinaire, le même jour** (D-146) : un écart bloquait, le mot de refus perdu pour un client allemand ; il est corrigé (D-156). Les gênes qui restent sont dans [[tests-metier/points-ouverts]].

Le tech lead disait « aucun changement de l'application ne bloque ». Les deux testeurs montrent le contraire : une réservation prise au téléphone peut être impossible à noter ou se perdre. Le chef de cave retient l'avis des testeurs.

## Avant la première cave

### Dans l'application (agents)

| # | Manque | Ce qui a été vu | Taille |
|---|---|---|---|
| 1 | **Corrigé (PR 168).** Noter une réservation à n'importe quelle heure. La saisie de la cave n'offre que les heures de l'offre. | Les deux testeurs : « samedi 15 h » ou « 14 h 30 » impossible. `creneauVise` refuse une heure hors de la grille, sauf pour une offre sur demande. Rien après 180 jours (réglage de départ, absent des écrans). Les visiteurs en ligne, eux, restent sur les heures de l'offre | Moyen |
| 2 | **Corrigé (PR 162).** Une langue ajoutée après la publication n'apparaissait pas sur l'offre. | Offre des premiers pas publiée en français seul, allemand écrit ensuite : la page garde « Auf Französisch ». `enregistrerOffre` ne touche pas aux langues publiées, et une offre publiée n'a pas de bouton « Publier ». Aucun réglage ne change les langues de la cave, sauf à retrouver le premier pas de l'inscription | Petit |
| 3 | **Corrigé (PR 168).** Une coupure de réseau effaçait la saisie. | « Enregistrer » sans réseau : « Cet écran n'a pas pu s'afficher », puis formulaire vide, sans dire que rien n'est enregistré | Moyen |
| 4 | **Corrigé en partie.** La cave ne savait pas qu'un client n'avait rien reçu. Reste ouvert : une adresse bien formée mais fausse, qui rebondit après l'envoi, n'est pas signalée. | `jean.rey@gmial` accepté sans rien dire (`normaliserContact` ne cherche qu'un « @ »). Un envoi refusé se voit sur la fiche et, comme simple nombre, dans Réglages, Messages. Au moins : contrôler l'adresse, et une ligne dans « À faire » | Petit à moyen |
| 5 | **Corrigé.** Personne à qui demander de l'aide. | « Un souci ? » dans « Plus » montre l'e-mail de contact du site (`NEXT_PUBLIC_CONTACT_EMAIL`). Le téléphone, WhatsApp et le délai s'ajoutent quand Sam les donne (`ENCAVE_AIDE_TELEPHONE`, `ENCAVE_AIDE_WHATSAPP`, `ENCAVE_AIDE_DELAI`). La cave de démonstration ne montre que l'e-mail | Petit |
| 6 | **Mettre `flux_jeton` dans une table à part.** Table faite (`flux_jetons`, cloisonnée). Ancienne colonne retirée, avec l'accord de Sam (25.12.2026) | Échéance de `docs/SECURITY.md` gardée. Le tech lead n'a trouvé aucun chemin de fuite aujourd'hui et proposait la deuxième cave ; c'est petit, donc on le fait avant | Petit |

### Autour de l'application

| # | Manque | Qui |
|---|---|---|
| 7 | **Être prévenu avant la cave quand le site tombe.** Aujourd'hui, un seul contrôle, à 18 h 55. **Préparé le 27.12.2026** : une adresse dit si le site et la base répondent, un service gratuit la regarde toutes les 5 minutes et écrit à Sam. Étapes : [[technique/alerte-panne]] | Sam ouvre le compte (10 min), une fois la correction de `/api/etat` en production |
| 8 | **Ne plus mettre en production la veille d'un samedi.** Chaque mise en production rejoue les migrations. Décidé pour le jour où la première cave est en service (D-141) : rien du vendredi midi au dimanche soir, sauf réparation urgente. Les routines ne mettent jamais en production (D-167) | Chef de cave |
| 9 | **Restauration d'essai** de la sauvegarde (S2). Le tech lead la jugeait reportable, car la machine la refait chaque nuit. Gardée : elle prouve aussi que la phrase secrète est bonne | Agent. La phrase de Sam ne se colle jamais dans le fil : elle passe par un secret de l'environnement, retiré après l'essai |
| 10 | **Relevé de départ**, au début du rendez-vous, avant l'inscription : demandes par mois, heures passées, absents, outil actuel. Sans lui, le bilan ne compare rien | Sam avec la cave |

**Ajouté par le cadrage du MVP (D-146, [[produit/mvp]]), aussi avant la première cave :**
- ~~une semaine jouée par les testeurs dans une cave ordinaire, recopier le carnet sans écrire aux clients, cacher ce qui ne marche pas chez une vraie cave~~ : fait le 25.12.2026 ;
- ~~les mesures du premier jour, une démo qui n'envoie jamais de vrai e-mail (D-152)~~ : fait le 25.12.2026 ;
- ~~le domaine `encave.ch`, avant d'imprimer un code QR~~ : fait le 26.12.2026 ;
- ~~un essai réel de chaque usage de l'IA : traduction, dictée, assistant~~ : fait le 27.12.2026 avec des voix de synthèse (D-175). Reste une vraie voix, à la vigne ;
- les corrections du pack validé par Sam le 27.12.2026 (D-166) : file « pack premières caves » de [[produit/prochains-sujets]].

La première cave s'inscrit elle-même, Sam à côté d'elle (D-147).

À régler le jour de la mise en service, sans code : un **délai minimum de réservation** plus long que les 2 heures de départ si la cave lit peu ses e-mails, et la **confirmation immédiate**, parce qu'un visiteur n'est pas prévenu quand sa demande reste sans réponse.

### Ce que Sam doit donner
1. ~~La première cave~~ : **réglé, Sam a validé l'ordre le 25.12.2026** (D-148). Aucune n'est encore contactée. Faits relevés sur leurs sites le même jour :
   - **Ardévaz, famille Boven (Chamoson) :** une personne à l'administration ([la cave](https://boven.ch/cave-ardevaz/)), sept [expériences](https://boven.ch/experiences/), trois langues. Un outil de réservation a été repéré sur le site (relevé du 2.12.2026) : lui demander s'il sert vraiment.
   - **Cave du Portail, Samuel Luisier (Fully) :** soirées dans les vignes, contact par e-mail et téléphone, aucun outil de réservation vu sur [le site](https://www.cave-du-portail.ch/) ; taille de l'équipe inconnue. Première si Ardévaz est déjà bien servie.
   - **Pierre-Elie Carron (Fully et Saint-Pierre-de-Clages) :** 10 personnes au plus et des visites d'après le registre, mais aucune offre vue sur [son site](https://www.pec-vins.ch/).
   - Leur nombre de demandes par mois n'est pas connu : première question à poser. Gilliard, avec Julien, reste possible ensuite.
2. ~~Nom, adresse et e-mail~~ : **donnés le 25.12.2026**, conditions et confidentialité écrites (D-159). Restent la localité et l'IDE à confirmer, l'autorisation d'activité accessoire avant de signer, et l'accord de pilote à compléter avec les mêmes délais (remise des données en 10 jours, effacement sous 30 jours).
3. **Vercel Pro** (20 $ par mois, déjà accepté, D-041) **et Neon Launch** (à l'usage, 0,106 $ par CU-heure, sans minimum). La base gratuite s'arrête après 100 « CU-heures » dans le mois, soit environ 400 heures allumée à la plus petite taille. Dans Neon, régler ensuite le retour en arrière sur 7 jours : 1 jour par défaut ([Neon](https://neon.com/docs/introduction/plans)).
4. ~~Un contact pour les caves~~ : **numéro donné le 25.12.2026**, réglé dans Vercel. Reste le délai de réponse le samedi (`ENCAVE_AIDE_DELAI`).
5. **Une question à poser à la cave avant de publier une offre payante :** « avez-vous l'autorisation de la commune pour servir contre paiement ? » La loi valaisanne semble l'exiger ; seule la dégustation gratuite y échappe ([[produit/preparer-la-suisse]], « L'autorisation »).
6. **Le feu vert pour les e-mails en réel**, une fois le reste prêt.

## Pendant le premier mois
- ~~Export des réservations et des clients à l'écran~~ : fait le 26.12.2026, dans « Mon compte » (D-163).
- ~~Une fermeture nomme les réservations touchées, le nom remplacé en silence, l'alerte du soir qui compte les vieux échecs~~ : fait le 26.12.2026.
- Reprise des envois plus d'une fois par jour : avec Vercel Pro.
- ~~Fermeture d'un compte de cave~~ : écrite et essayée en local le 27.12.2026 (D-164). Reste un essai sur une branche Neon, jamais avec le jeton des photos de production, avant qu'une cave ne parte.
- Relire les demandes lues par l'assistant et les brouillons corrigés, jusqu'à 100 (H-21) : le journal les compte depuis le 25.12.2026, `pnpm cave:bilan` les sort. La cave a l'assistant dès la première semaine, en brouillon seulement (D-147).

**La démo publique n'est plus sur encave.ch** depuis le 27.12.2026 : elle vit sur dev.encave.ch (D-167). En production, seule reste la démo privée de Sam.

## Peut attendre
« Payé sur place » et la liste du jour imprimable : quand une cave les demande (D-152).

Paiement en ligne réel et TWINT, WhatsApp relié, Gmail et Outlook, fiche Google, portails, factures d'entreprise, bouton « Rechercher » en trop sur ordinateur.

**À ne pas construire avant le pilote :** SMS, tableau de bord, caisse, import savant, facturation automatique, robot d'aide.

## Comment savoir que le pilote a réussi (proposé, à valider par Sam)
- La cave s'en sert 10 semaines sur 12, et 8 réservations sur 10 passent par EnCave.
- Zéro réservation perdue, zéro double réservation.
- Au bilan, un oui écrit à 45 ou 95 CHF, puis une première facture payée.
- Sous 30 réservations en trois mois, on prolonge au lieu de conclure. Risque réel si le pilote démarre en janvier, en basse saison (hypothèse à vérifier avec la cave).
- On s'arrête tout de suite sur une fuite, une réservation perdue ou un message parti à tort.

## Pas testé
L'IA, Stripe et TWINT, les photos, les vrais e-mails et leurs rebonds, les agendas Google et Outlook, un vrai téléphone, un vrai vigneron.
