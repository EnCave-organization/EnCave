# Campagne connexion des caves (D-075) : vue par la secrétaire

Date : 3.12.2026. Application en ligne, cave fictive Trois Murets, comptes `claire@` (propriétaire), `pierre@` (bureau), `lea@` (accueil). Parcours joués à 390 px (un parcours à 1280 px). Captures `sec-*.png` dans `/mnt/project-files/connexion/` (les `vig-*` viennent d'une autre campagne, menée en parallèle sur la même cave).

## En bref

- **Ça colle.** Se connecter prend environ 6 s, deux champs et deux touches. L'adresse tapée en majuscules et avec un espace passe. Mauvais code, 5 essais, code expiré (testé à 11 min) : refusés avec un message clair. L'accueil ne voit ni saisie, ni offres, ni visiteurs, ni équipe, et les adresses tapées à la main le renvoient à l'agenda. Ajouter, changer et retirer une saisonnière marche et prend effet tout de suite sur ses deux appareils. Déconnexion propre, le retour arrière ne rouvre rien.
- **Écart grave : le journal ne dit pas qui a agi.** Toute action de Pierre ou de Léa est affichée « La cave » dans l'historique de la fiche. La décision D-075 (4) annonce l'inverse.
- **Écart : la page profonde est perdue.** Un lien `/reservations` ou `/agenda` ouvert sans être connecté ramène à la page d'accueil de la cave après la connexion.
- **Ça coince :** pages interdites sans explication (retour silencieux à l'agenda), « Retirer » sans confirmation, l'accueil voit montants, e-mails et un lien mort vers la fiche visiteur, et peut « Marquer absent ».
- **À trancher par Sam :** voir section 5.

## 1. Garde-fou

Réservation de test N° 1039 (`test.pierre@example.com`) : message « Confirmation » à l'état « Mode essai : rien n'est parti ». Aucun message « envoyé » ni « en cours » vu. La cave de démo affiche le code à l'écran, comme prévu. Aucune autre cave touchée.

## 2. Tableau des scénarios

| # | Scénario | Réf. | Verdict | Ce qui s'est passé |
|---|---|---|---|---|
| 1 | Claire se connecte le matin au bureau (1280 px) | D-075 (1), §9 | **colle** | Adresse, « Recevoir un code », code lu à l'écran, « Entrer » : 6 s, arrive sur Réservations. Le code n'est pas pré-rempli : il se retape. |
| 2 | Adresse avec majuscules et espace (`Claire@Trois-Murets.Example `) | D-075 | **colle** | Acceptée, même compte. |
| 3 | Adresse inconnue, adresse sans « @ » | D-075 (même écran) | **colle** | Inconnue : même écran « Si … a un accès, un code vient de partir ». Sans « @ » : le champ refuse. Voir écart 8 pour la phrase « vient de partir ». |
| 4 | Mauvais code, puis 5 essais | D-075 (5 essais) | **coince** | « Ce n'est pas le bon code. Encore 4 essais. » puis 3, 2, 1. Au 5e : retour à la page de départ, adresse vidée, « Ce code n'est plus valable. Demande-en un nouveau. » On ne dit pas que c'est à cause des essais. `sec-36-5-essais.png` |
| 5 | Code expiré (11 min d'attente) | D-075 (10 min) | **colle** | Même message « n'est plus valable ». |
| 6 | Page profonde avant connexion (`/reservations`, `/agenda`, `/visiteurs`) | D-075, « reprendre une adresse » | **écart** | Redirigé vers `/connexion?suite=/cave/trois-murets` : la suite est tronquée à l'accueil. Après le code : on arrive sur la cave, pas sur la page demandée. En revanche `/connexion?suite=<adresse complète>` est bien reprise. Écart 2. |
| 7 | Ajouter une saisonnière (accueil) pour les vendanges | §9 rôles, D-075 (6) | **colle** | Nom, e-mail, rôle, « Ajouter » : 3 s, 4 gestes. Elle se connecte avec son adresse en majuscules et arrive sur l'agenda, menu Agenda et Réservations seulement. Même adresse ajoutée deux fois : « déjà partie de l'équipe ». |
| 8 | La même, deux appareils ; Claire la passe en bureau puis la retire | D-075 | **colle** | Passée en bureau : effet immédiat (Offres, Visiteurs, Réglages > Messages ouverts, Équipe et Module du site fermés). Retirée : ses deux appareils sont renvoyés à la connexion au clic suivant. Redemander un code donne l'écran neutre, pas d'accès. Mais « Retirer » n'a pas de confirmation (écart 6). |
| 9 | Léa ouvre l'agenda du jour et coche une arrivée | §9 accueil | **colle** | Arrive sur l'agenda, ouvre la réservation (1 touche), « Cocher l'arrivée ». Marche. Pas de case dans l'agenda lui-même : 2 touches. |
| 10 | Léa tente saisie, annulation, modification, offres, visiteurs, équipe, site (adresses tapées) | §9, D-075 (3) | **colle** | Aucun bouton « Nouvelle réservation », « Annuler », « Modifier ». Chaque adresse tapée renvoie à l'agenda (le serveur refuse). Mais sans un mot d'explication (écart 4). |
| 11 | Pierre (bureau) saisit une réservation, puis l'annule | E3, D-075 | **colle** pour les droits, **écart** pour le journal | Saisie en 3 s côté serveur, annulation « Doublon » sans prévenir le visiteur. Équipe et Module du site fermés pour lui. Mais l'historique dit « La cave » (écart 1). `sec-35-pierre-annulee-historique.png` |
| 12 | Léa marque absente puis recoche une arrivée | §9, D-075 (4) | **écart** | « Marquer absent » est offert à l'accueil, qui devrait seulement cocher. Les deux actions sont notées « La cave », pas « Léa ». `sec-19-lea-historique.png` |
| 13 | Mon compte et déconnexion | D-075 | **colle** | Toucher le nom de la cave ouvre la page : nom, adresse, rôle en une phrase, « Se déconnecter ». « Tu es déconnecté. » Retour arrière : renvoyé à la connexion. L'autre appareil reste connecté (déconnexion par appareil). |
| 14 | Déjà connecté et ouvre `/connexion` | D-075 | **colle** | Renvoyé tout de suite dans la cave. |
| 15 | Le visiteur ouvre son lien `/v/…` et le module `/r/…` sans connexion | §12 | **colle** | Les deux restent publics (200). |

## 3. Écarts avec la référence

### Grave

1. **L'historique ne dit pas qui a agi** (§9 traçabilité ; D-075 (4) « le journal … note la personne connectée »).
   Attendu : « Annulée · Pierre » ou « Arrivée cochée · Léa », pour savoir à qui demander quand un visiteur proteste. Vu : Réservation créée par Pierre, annulée par Pierre, arrivée cochée et absente marquée par Léa : tout dit « La cave ». Dans le code, la fiche ne distingue que « Le visiteur », « L'assistant » et « La cave » (`src/app/cave/[slug]/reservations/[id]/page.tsx`, ligne 232) : la personne est peut-être gardée en base, elle n'est pas affichée. Avec l'équipe qui s'agrandit (saisonniers), c'est le trou qui compte. `sec-35-pierre-annulee-historique.png`, `sec-19-lea-historique.png`.

### Moyen

2. **Une page profonde est perdue à la connexion** (D-075, « reprendre une adresse »).
   Attendu : ouvrir `/cave/trois-murets/reservations` depuis un favori, se connecter, arriver sur les réservations. Vu : le lien sans session est redirigé vers `/connexion?suite=/cave/trois-murets` (la fin disparaît) pour `/reservations`, `/agenda` et `/visiteurs`. On arrive sur la page d'accueil de la cave. Le passage `?suite=` marche s'il est complet, donc le défaut est dans la redirection. `sec-01-connexion-ecran1.png`.

3. **L'accueil voit plus que « la liste du jour et les arrivées »** (§9 rôles).
   Attendu : nom, heure, offre, personnes, remarque utile à l'accueil. Vu : montants (« 490 CHF », « Prix envoyé »), e-mail et téléphone du visiteur, nombre de réservations, lien « Page du visiteur », « Voir » les messages. Le lien du nom du visiteur mène à une page interdite à l'accueil : renvoi muet à l'agenda (lien mort). Et « Marquer absent » est offert (voir scénario 12). `sec-13-lea-fiche-confirmee.png`.

4. **Page interdite : retour muet.** Un bureau qui tape `/reglages/equipe` ou une accueil qui tape `/offres` est renvoyé à une autre page sans rien dire. Une personne qui croit qu'un lien est cassé appelle la patronne. Une phrase « Cette page est réservée à la propriétaire » suffirait.

### Mineur

5. **Après 5 mauvais codes, la page repart de zéro** : adresse vidée, message « n'est plus valable » alors que le code était valable mais épuisé. On retape l'adresse.

6. **« Retirer » une personne sans confirmation** : un doigt qui glisse au téléphone supprime l'accès d'une collègue. L'action est annoncée sans retour possible, hors ajouter à nouveau. Même chose pour le changement de rôle : un select et un bouton « Changer » par ligne, facile à rater.

7. **Pas de « rester connecté / quelle durée »** : la session dure 60 jours, rien ne le dit. Sur le téléphone d'un vigneron, c'est bien. Sur l'ordinateur partagé de l'accueil, personne n'est prévenu qu'il faut « Se déconnecter ».

8. **« Un code de 6 chiffres vient de partir » en mode essai** pour une vraie cave : aucun code ne part tant que Brevo n'est pas ouvert (progression : annoncé). La phrase serait fausse ce jour-là.

9. **Retour sur Réservations pour la propriétaire, Agenda pour l'accueil** : bien. Mais un bureau qui tape une adresse d'équipe arrive sur Réservations, pas sur l'adresse de départ : c'est cohérent avec l'écart 2.

## 4. Trous dans la référence

- **Ce que voit l'accueil au juste** : la référence dit « liste du jour, cocher les arrivées ». Montants, coordonnées, remarques, messages : à lister. « Marquer absent » est-il un geste d'accueil ?
- **Qui peut cocher une arrivée et quand** : tout jour, y compris demain ? Un jour passé ? Léa n'a le bouton que pour un créneau du jour.
- **Durée de session et appareil partagé** : 60 jours est choisi par D-075 ; la référence ne dit rien pour un ordinateur d'accueil.
- **Que montre l'historique** : « personne connectée » ou « rôle » ? À écrire une fois pour toutes (écart 1).
- **Qui remplace une propriétaire absente** : il reste toujours au moins un propriétaire, mais rien sur un compte propriétaire dont l'e-mail est perdu.
- **Fusion de deux adresses d'une même personne** (adresse perso, adresse du bureau).

## 5. À trancher par Sam

- **Brevo et le premier vrai code** : tant que Brevo n'est pas ouvert, une vraie cave ne peut pas se connecter par e-mail seul. Action externe (ouvrir un compte d'envoi) : c'est à Sam.
- **L'accueil peut-il « Marquer absent » et voir les montants ?** C'est une question de confiance dans le métier, pas de technique : à confirmer ou à retirer.
- **Garder la cave de démo avec code à l'écran après la première vraie cave** (`ENCAVE_DEMO`) : déjà dans « Attend Sam ».

## 6. Données de test créées et nettoyées

- **Réservation N° 1039** `TEST secrétaire Connexion Pierre` (4 déc. 10:00) : annulée par Pierre, motif « doublon ou erreur de saisie » (pas de motif « test » dans la liste).
- **Équipe** : `TEST secrétaire Saisonnière` (`test.saison@example.com`) ajoutée puis retirée. Une première tentative a visé la mauvaise ligne : j'ai changé par erreur le rôle de `TEST vigneron Epouse` (venue d'une campagne parallèle) en « Bureau ». Quand j'ai rouvert la page, elle n'était plus dans l'équipe : je n'ai retiré qu'une personne (la saisonnière), l'autre campagne l'a sans doute retirée. À savoir si ce rôle était important pour son parcours.
- **Réservation `TEST secrétaire Keller` (N° 1010)** : marquée absente par Léa puis recochée arrivée. Son historique garde ces deux lignes.
- **Rien d'autre** : aucune offre créée, aucun réglage modifié.
- Le 5e mauvais code a consommé un code de `pierre@` : aucune conséquence.
- Non testé : 1280 px pour l'accueil et le bureau (un seul passage à 1280 px, sans anomalie), code qui part vraiment par e-mail (mode essai).
