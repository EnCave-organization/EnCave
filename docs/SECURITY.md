---
type: principes
maj: 2026-12-25
---

# Sécurité d'EnCave : ce qu'on protège, contre qui, et ce qui ne nous inquiète pas

> Le modèle de menaces. À lire avant de toucher aux données, aux accès, à l'argent, aux envois ou à un appel vers l'extérieur.
> Il sert dans les deux sens : ne laisse pas passer ce qui compte, n'ajoute pas de protection contre ce qui ne compte pas.

## L'échelle
Quelques caves pilotes, quelques dizaines de réservations par jour, un seul développeur humain. L'application est publique sur Internet et garde des données de visiteurs. On vise solide et simple, pas une sécurité de banque.

## Ce qu'on protège, dans l'ordre
1. **Les données d'une cave face à une autre cave.** Une fuite ici tue la confiance de tout un village.
2. **Les données des visiteurs :** nom, contact, langue, réservations, messages. La nLPD s'applique, et le RGPD pour les visiteurs de l'Union européenne. La cave est responsable, EnCave est son sous-traitant.
3. **La parole de la cave.** Un message faux ou envoyé sans accord part en son nom.
4. **L'argent :** montants justes, remboursé une seule fois, versé au bon compte.
5. **Les places :** aucune double réservation.
6. **Les secrets :** clés, jetons, liens personnels, adresses iCal.

## Contre qui

| Menace | Ce qu'on craint | Parade en place |
|---|---|---|
| Une erreur dans notre code | Une requête qui oublie la cave | Sécurité des lignes de Postgres, rôle `encave_app`, `avecCave()` comme seule entrée (D-049), tests de cloisonnement |
| Un curieux qui change une adresse ou un identifiant | Voir la réservation d'un autre | `exigerAcces` et `exigerAccesAction` sur chaque page et chaque action ; liens visiteur à jeton aléatoire |
| Un membre de l'équipe au rôle limité | L'accueil qui rembourse ou change les réglages | Rôles vérifiés sur le serveur (`src/domaine/connexion/choix.ts`), nom noté au journal |
| Quelqu'un qui se fait passer pour une cave | Ouvrir la fiche d'une vraie cave et écrire en son nom | Publication seulement si le domaine de l'e-mail est celui du registre, sinon vérification à la main (D-125) |
| Un robot | Fausses réservations, codes en rafale | Champ piège, jeton signé, limites par e-mail, IP et domaine (D-072, D-099, D-125) |
| Un faux avis de Stripe ou de Meta | Marquer « payé » sans argent, injecter un message | Avis Stripe signé ou relu chez Stripe ; signature Meta exigée |
| Un message de visiteur qui donne des ordres à l'IA | Un faux prix, un envoi non voulu | L'IA rend seulement des champs vérifiés par schéma ; EnCave décide et rédige (D-076) |
| Une adresse iCal piégée | Lire notre réseau interne | `src/connecteurs/agendas/lire.ts` : https seulement, adresse contrôlée, redirections revérifiées, 2 Mo au plus |
| La perte de la base | Tout perdre | Copie chiffrée chaque nuit, restaurée à l'essai ([[sauvegarde]]) |

## Les règles quand tu codes
- **Données d'une cave :** toujours par `avecCave(caveId, …)`. Une nouvelle table de cave porte `cave_id`, la sécurité des lignes activée **et forcée**, une règle, et un test qui prouve qu'une autre cave ne la voit pas.
- **Accès :** chaque page appelle `exigerAcces` (ou `caveOu404`, qui l'appelle), chaque action `exigerAccesAction`. Cacher un bouton ne protège rien. `src/proxy.ts` regarde seulement si le cookie existe : ce n'est pas un contrôle.
- **Entrées :** tout ce qui vient d'un formulaire, d'une adresse, d'un webhook ou de l'IA est vérifié par schéma (Zod) avant usage. Un message d'erreur passe par une clé, jamais par le texte de l'adresse.
- **Secrets :** dans Vercel ou les secrets GitHub, jamais dans le repo, un journal ou une erreur. En base, on garde l'empreinte d'un code ou d'un jeton de session, et on chiffre un jeton d'accès à un service (WhatsApp). Le lien personnel d'un visiteur et l'adresse iCal d'un agenda restent en clair derrière la sécurité des lignes : jamais dans un journal ni dans un composant du navigateur. Comparer un secret passe par `memeTexte` (`src/app/api/secret.ts`).
- **Envois :** toujours derrière `EMAILS_MODE` et `WHATSAPP_MODE`, en essai par défaut. Passer en réel appartient à Sam (D-064).
- **Argent :** montants en centimes entiers, appel au prestataire hors transaction, chaque avis traité une seule fois. Aucune donnée de carte ne passe par EnCave.
- **IA :** adresse européenne d'OpenRouter, sans conservation (D-129). Envoie seulement le texte utile à la tâche.
- **Journaux de Vercel :** pas de nom, d'adresse ni de contenu de message d'un visiteur.
- **Appel vers une adresse donnée par quelqu'un :** reprends les protections de `lire.ts`, n'écris pas un `fetch` direct.
- **Cadres :** seul `/r/` s'affiche dans le site d'un autre.
- **Essais :** adresses en `@example.com`, jamais les données d'une vraie cave ou d'un vrai visiteur.

## Ce qui ne nous inquiète pas
Ne bloque pas un travail et n'ajoute pas de complexité pour ces points :
- **Offres, prix, horaires et créneaux libres** d'une cave publiée : ils sont faits pour être lus, y compris par les robots des moteurs et des assistants IA (D-112).
- **Les photos des offres** ont une adresse publique : elles sont faites pour être vues.
- **La cave de démonstration** « Trois Murets » : tout y est fictif, son code de connexion s'affiche à l'écran exprès.
- **L'accueil voit les montants et les contacts** d'une réservation : il encaisse sur place (D-077).
- **La session de 60 jours** : le vigneron reste connecté sur son téléphone (D-075). L'écran rappelle de se déconnecter sur un poste partagé.
- **Pas de captcha :** il ferait fuir plus de visiteurs que de robots (D-072, H-22).
- **Un attaquant très organisé ou un employé de Vercel, Neon ou GitHub :** hors de portée à notre taille.
- **Des fournisseurs américains avec des données en Europe :** accepté et documenté ([[architecture]]).

## Ouvert
- La table `caves` est lisible en entier par le rôle applicatif. Aucune fuite active, mais n'y ajoute pas de secret.
- Avis Stripe relus chez Stripe quand `STRIPE_WEBHOOK_SECRET` manque : le champ `account` reste à éprouver par un essai.
- Un domaine du registre peut expirer et être racheté : contrôle mensuel `pnpm registre:domaines --reseau` (D-125).
- La fermeture d'un compte de cave n'existe pas encore. L'export et l'effacement d'un visiteur se font en commande ([[infrastructure]]).
- Restauration à la main de la sauvegarde encore à faire ; les photos ne sont pas copiées.

## Quand s'arrêter et demander à Sam
Passer un envoi ou un paiement en réel, supprimer des données de production, donner des données à un nouveau fournisseur, ou soupçonner une fuite. Pour une fuite : dis-le-lui tout de suite, coupe l'accès touché si c'est réversible, et garde les traces.
