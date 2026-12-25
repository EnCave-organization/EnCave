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
| Une erreur dans notre code | Une requête qui oublie la cave | Sécurité des lignes de Postgres, rôle `encave_app`, `avecCave()` pour tout ce qui touche une cave (D-049), tests de cloisonnement |
| Un curieux qui change une adresse ou un identifiant | Voir la réservation d'un autre | `exigerAcces` et `exigerAccesAction` sur chaque page et chaque action ; liens visiteur à jeton aléatoire |
| Quelqu'un qui devine un code de connexion | Entrer dans une cave | Code de 10 minutes, 5 essais, limites par heure (adresse, IP, domaine), empreinte seule en base (D-075) |
| Une adresse de flux d'agenda qui fuite | Lire les noms et les dates des visiteurs d'une cave | Jeton aléatoire dans l'adresse, que la cave peut refaire (D-100) |
| Un texte piégé écrit par une cave ou un visiteur | Du code dans la page publique, une formule dans l'export CSV | `jsonLdSur` pour la page, `texteCsv` pour l'export |
| Un membre de l'équipe au rôle limité | L'accueil qui rembourse ou change les réglages | Rôles vérifiés sur le serveur (`src/domaine/connexion/choix.ts`), nom noté au journal |
| Quelqu'un qui se fait passer pour une cave | Ouvrir la fiche d'une vraie cave et écrire en son nom | Publication seulement si le domaine de l'e-mail est celui du registre, sinon vérification à la main (D-125) |
| Un robot | Fausses réservations, codes en rafale | Champ piège, jeton signé, limites par e-mail, IP et domaine (D-072, D-099, D-125) |
| Un faux avis de Stripe ou de Meta | Marquer « payé » sans argent, injecter un message | Avis Stripe signé ou relu chez Stripe ; signature Meta exigée |
| Un message de visiteur qui donne des ordres à l'IA | Un faux prix, un envoi non voulu | L'IA rend seulement des champs vérifiés par schéma ; EnCave décide et rédige (D-076). L'assistant de la cave lit ces messages mais n'a aucun outil qui écrit : la cave valide chaque fiche (D-143) |
| Une adresse iCal piégée | Lire notre réseau interne | `src/connecteurs/agendas/lire.ts` : https seulement, adresse contrôlée, redirections revérifiées, 2 Mo au plus |
| La perte de la base | Tout perdre | Copie chiffrée chaque nuit, restaurée à l'essai ([[sauvegarde]]) |

## Les règles quand tu codes
- **Données d'une cave :** toujours par `avecCave(caveId, …)`. Une nouvelle table de cave porte `cave_id`, la sécurité des lignes activée **et forcée**, une règle, et un test qui prouve qu'une autre cave ne la voit pas. Une seule exception voulue : `membres` n'est pas forcée, parce que la connexion la lit avant de savoir de quelle cave il s'agit (migration 0010). Ne la « corrige » pas.
- **Accès :** chaque page appelle `exigerAcces` (ou `caveOu404`, qui l'appelle), chaque action `exigerAccesAction`. Cacher un bouton ne protège rien. `src/proxy.ts` regarde seulement si le cookie existe : ce n'est pas un contrôle.
- **Entrées :** tout ce qui vient d'un formulaire, d'une adresse, d'un webhook ou de l'IA est vérifié sur le serveur avant usage : par schéma (Zod) pour l'IA, ailleurs par Zod ou par les règles de `src/domaine/`. Un message d'erreur passe par une clé, jamais par le texte de l'adresse.
- **Secrets :** dans Vercel ou les secrets GitHub, jamais dans le repo, un journal ou une erreur. En base, on garde l'empreinte d'un code ou d'un jeton de session, et on chiffre un jeton d'accès à un service (WhatsApp). Le lien personnel d'un visiteur et l'adresse iCal d'un agenda restent en clair derrière la sécurité des lignes : jamais dans un journal ni dans un composant du navigateur. Comparer un secret passe par `memeTexte` (`src/app/api/secret.ts`).
- **Envois :** toujours derrière `EMAILS_MODE` et `WHATSAPP_MODE`, en essai par défaut. Passer en réel appartient à Sam (D-064).
- **Argent :** montants en centimes entiers, appel au prestataire hors transaction, chaque avis traité une seule fois. Aucune donnée de carte ne passe par EnCave.
- **IA :** adresse européenne d'OpenRouter, sans conservation (D-129). Envoie seulement le texte utile à la tâche.
- **Journaux de Vercel :** n'y écris ni nom, ni adresse, ni contenu de message d'un visiteur. Journalise un code ou un identifiant plutôt que l'erreur entière.
- **Appel vers une adresse donnée par quelqu'un :** reprends les protections de `lire.ts`, n'écris pas un `fetch` direct.
- **Cadres :** seul `/r/` s'affiche dans le site d'un autre.
- **Essais :** adresses en `@example.com`, jamais les données d'une vraie cave ou d'un vrai visiteur.

## Ce qui ne nous inquiète pas
Ne bloque pas un travail et n'ajoute pas de complexité pour ces points :
- **Offres, prix, horaires et créneaux libres** d'une cave publiée : ils sont faits pour être lus, y compris par les robots des moteurs et des assistants IA (D-112).
- **Les photos des offres** ont une adresse publique : elles sont faites pour être vues.
- **La cave de démonstration** « Trois Murets » : tout y est fictif, son code de connexion s'affiche à l'écran exprès.
- **L'accueil voit les montants et les contacts** d'une réservation : il encaisse sur place (D-077).
- **La session de 60 jours** : le vigneron reste connecté sur son téléphone (D-075).
- **Pas de captcha :** il ferait fuir plus de visiteurs que de robots (D-072, H-22).
- **Un attaquant très organisé ou un employé de Vercel, Neon ou GitHub :** hors de portée à notre taille.
- **Des fournisseurs américains avec des données en Europe :** accepté et documenté ([[architecture]]).

## Ouvert
- **L'ancienne colonne `caves.flux_jeton` existe encore.** Le jeton du flux d'agenda vit maintenant dans `flux_jetons`, cloisonnée comme `whatsapp_jetons`, et l'application ne lit plus la colonne. Mais la base la garde égale à la table (deux déclencheurs, migration 0025), et `caves` est lisible en entier par le rôle applicatif : le point se ferme au retrait de la colonne, qui **attend l'accord de Sam** (D-142 ; PR 9 de [[produit/plans/corrections-pilote]]). N'ajoute aucun secret dans `caves`.
- Avis Stripe relus chez Stripe quand `STRIPE_WEBHOOK_SECRET` manque : le champ `account` reste à éprouver par un essai.
- Un domaine du registre peut expirer et être racheté : contrôle mensuel `pnpm registre:domaines --reseau` (D-125).
- Des journaux écrivent encore une erreur entière (tâche du soir) ou le début d'une réponse d'OpenRouter (`src/connecteurs/openrouter/client.ts`). À resserrer.
- L'écran de connexion dit que la session dure 60 jours, mais ne rappelle plus de se déconnecter sur un poste partagé (D-077, point 5).
- Coût de l'IA si une cave reçoit des messages en rafale : à vérifier avant d'ouvrir WhatsApp.
- Tout repose sur les comptes GitHub, Vercel et Neon de Sam : la double authentification y est à contrôler.
- La fermeture d'un compte de cave n'existe pas encore. L'export et l'effacement d'un visiteur se font en commande ([[infrastructure]]).
- Restauration à la main de la sauvegarde encore à faire ; les photos ne sont pas copiées.

## Quand s'arrêter et demander à Sam
Passer un envoi ou un paiement en réel, supprimer des données de production, donner des données à un nouveau fournisseur, ou soupçonner une fuite. Pour une fuite : dis-le-lui tout de suite, coupe l'accès touché si c'est réversible, et garde les traces.
