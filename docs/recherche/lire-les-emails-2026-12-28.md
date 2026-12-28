---
type: recherche
date: 2026-12-28
maj: 2026-12-28
sert: E6.1, D-178
---

# Faire entrer les e-mails d'une cave dans EnCave

> 1. **Relier Gmail demande un contrôle de sécurité à refaire chaque année.** Six semaines d'après Google, et sans doute 540 à 675 $ par an, prix non confirmé.
> 2. **Peu de caves sont chez Google.** Sur 324 domaines de caves, 8 y ont leur messagerie ; 126 sont chez Infomaniak et 45 chez Microsoft.
> 3. **Recommandation :** commencer par le transfert. La cave fait suivre ses demandes à une adresse EnCave. Aucun contrôle de Google. Chez Microsoft 365, un réglage d'administrateur est souvent nécessaire.
> 4. **Rien à coder ni à payer maintenant.** E6.1 attend toujours qu'une cave le demande.

La question vient de la référence, section 10, « Ce qu'il faut vérifier tôt ». Aujourd'hui, la cave colle le message reçu dans Demandes.

## Où les caves ont leurs e-mails
Compté le 28.12.2026 sur les 324 domaines du registre, avec l'adresse publique de leur serveur de messagerie.

| Messagerie du domaine | Caves |
|---|---|
| Infomaniak | 126 |
| Microsoft | 45 |
| Google | 8 |
| Hostpoint | 8 |
| Autres hébergeurs, ou serveur au nom de la cave (dont une lecture en erreur) | 97 |
| Aucune | 40 |

**Ce que ce compte ne voit pas :** une cave peut avoir un domaine et répondre depuis une autre adresse. Sur les 267 sites qui ont répondu (accueil et page de contact), au moins 20 affichent une adresse Gmail et 18 une adresse Bluewin. Google concerne donc environ une cave sur dix.

**Deux des trois caves pilotes** (D-148) font exception : la Cave du Portail affiche une adresse Gmail et le domaine de Pierre-Elie Carron est chez Google. Celui de l'Ardévaz (`boven.ch`) est chez Infomaniak. À leur demander : quelle boîte ouvrent-elles le matin ?

## Ce que Google exige
- **Lire une boîte Gmail est un accès « restreint »**, le niveau le plus surveillé ([Google](https://developers.google.com/workspace/gmail/api/auth/scopes)).
- **Un contrôle de sécurité par un tiers agréé**, dès que les données passent par un serveur, ce qui est le cas d'EnCave. À refaire au moins tous les 12 mois ([Google](https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification)).
- **Délai :** six semaines estimées par Google, sans garantie ([Google](https://support.google.com/cloud/answer/13463817)).
- **Prix :** Google ne facture rien, le contrôleur oui. TAC Security : 540 $ d'après sa [page de questions](https://tacsecurity.com/?p=18721), 675 $ au 20.12.2026 d'après un résumé de recherche. Nous n'avons pu ouvrir ni l'une ni l'autre page : demander un devis avant de décider. Google évoque aussi un contrôle gratuit, fait soi-même, pour certaines applications ([Google](https://support.google.com/cloud/answer/13463817)) ; nous ne savons pas si EnCave y aurait droit. Au niveau de contrôle supérieur, le même résumé donne 5 400 $. Le niveau est fixé par Google.
- **L'usage d'EnCave semble permis :** Google accepte les outils qui améliorent l'usage de l'e-mail, gestion de clients et résumés par IA compris. Interdits : entraîner une IA générale avec ces messages, et les laisser lire par un humain sans accord écrit de la cave. Une protection contre les messages piégés est exigée ([règles de Google](https://developers.google.com/workspace/workspace-api-user-data-developer-policy)).

**Sans contrôle, jusqu'à 100 comptes.** Google l'admet pour une application à public limité ([Google](https://support.google.com/cloud/answer/13464323)). Le compteur vaut pour toute la vie du projet et ne se remet pas à zéro ; en mode « test », la cave devrait se reconnecter tous les sept jours ([Google](https://support.google.com/cloud/answer/15549945)). La cave voit un écran « application non vérifiée ». Ça dépanne une cave avec Sam assis à côté, pas une inscription en libre-service.

## Ce que Microsoft exige
- **Se faire reconnaître comme éditeur est gratuit.** Il faut un compte partenaire vérifié et un compte professionnel Microsoft ([Microsoft](https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview)). Nous n'avons pas trouvé de contrôle annuel payant.
- **L'administrateur de la cave doit donner son accord.** Avec les réglages par défaut de Microsoft 365, un utilisateur ne peut plus autoriser seul une application à lire ses e-mails ([Microsoft](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-app-consent-policies)). Dans une petite cave, c'est souvent l'informaticien.

## Les autres voies

| Voie | Pour | Contre |
|---|---|---|
| **Transfert vers une adresse EnCave** | Aucun contrôle. Marche avec Gmail, Infomaniak et la plupart des hébergeurs. EnCave ne voit que ce que la cave envoie | Un réglage à faire une fois, sur ordinateur pour Gmail. La réponse part d'EnCave, elle n'apparaît pas dans les messages envoyés de la cave |
| **Lecture directe (IMAP)** avec un mot de passe | Marche chez Infomaniak et d'autres | EnCave garderait la clé de toute la boîte. Google [déconseille](https://support.google.com/accounts/answer/185833) ces mots de passe. Écarté |
| **Coller le message** (aujourd'hui) | Marche partout, rien à régler | Un geste par message |

**Le transfert, vérifié dans les aides officielles :**
- [Gmail](https://support.google.com/mail/answer/10957) transfère tout sauf ce qu'il classe en spam, ou seulement ce qu'un filtre choisit. Il envoie d'abord un lien de confirmation à l'adresse de destination : EnCave devra le montrer à la cave.
- [Infomaniak](https://www.infomaniak.com/fr/support/faq/2614) le fait dans « Redirections », sauf pour ses adresses gratuites, et ne transfère pas non plus les spams. Une demande classée en spam par erreur n'arriverait donc pas dans EnCave.
- [Microsoft 365](https://learn.microsoft.com/en-us/defender-office-365/outbound-spam-policies-external-email-forwarding) bloque souvent le transfert vers l'extérieur ; l'administrateur doit l'ouvrir.
- Pour recevoir, [Brevo](https://developers.brevo.com/docs/inbound-parse-webhooks), déjà en place pour les envois, transmet chaque e-mail à l'application. Il faut un sous-domaine réservé. Nous n'avons pas trouvé si c'est compris dans la formule gratuite.

## Recommandation
1. **D'abord le transfert (D-178)**, quand une cave le demande. Le mieux est une adresse à part, comme `visites@` : le courrier privé reste dehors. Sinon, un filtre.
2. **L'API de Gmail plus tard**, si des caves chez Google le demandent et que le transfert ne leur suffit pas. La dépense revient alors à Sam. Avant de payer, essayer avec une ou deux caves dans la limite des 100 comptes.
3. **Microsoft en même temps que Gmail**, pas avant : gratuit, mais un réglage d'administrateur dans les deux cas.

## À prévoir au moment de coder
- Une adresse par cave, impossible à deviner, que la cave peut changer.
- La porte d'entrée existe déjà, dormante (`/api/demandes/entrant`) : un message transféré entrerait dans la même file que WhatsApp et les messages collés. Reste à traduire ce que Brevo envoie, et à passer l'identifiant du message (`idExterne`) pour qu'un e-mail posté deux fois ne compte qu'une fois.
- Ce qui est hors sujet n'est pas gardé, sauf si l'assistant est coupé ou n'arrive pas à le lire : raison de plus pour ne pas transférer toute la boîte.
- Un visiteur peut écrire n'importe quoi à l'IA : elle lit et classe, EnCave décide par ses règles, la cave valide, sauf si elle a choisi « Il répond seul ». À décider avant de coder : ce mode vaut-il pour un e-mail transféré, dont l'expéditeur peut être faux ?
- Lire l'expéditeur d'un message transféré par Gmail, Infomaniak et Outlook avec de vrais exemples : non essayé.
- Une phrase dans la page de confidentialité de la cave.

## Comment le compte a été fait
Domaines tirés de `caves/registre.csv` (colonne `site`), requête DNS « MX » pour chacun, une lecture en erreur. Pour les adresses affichées, seuls les fournisseurs ont été comptés, aucune adresse gardée. Un domaine peut avoir une messagerie que personne n'ouvre.
