---
type: infrastructure
maj: 2026-12-28
---

# Être prévenu quand le site tombe

> **Préparé, pas encore branché** ([[pilote]], point 7). Il reste un compte gratuit à ouvrir par Sam, environ 10 minutes. L'adresse à surveiller répond sur encave.ch depuis le 28.12.2026. **À attendre avant d'ouvrir le compte :** la mise en production d'une correction faite le 28.12.2026, pour que cette adresse ne gêne pas les réservations quand la base se fige.

## En bref

| Quoi | Réponse |
|---|---|
| Service | [UptimeRobot](https://uptimerobot.com/pricing/), formule gratuite : un passage toutes les 5 minutes. Ses [conditions](https://uptimerobot.com/terms/) permettent l'usage professionnel (lues le 27.12.2026) |
| Adresse surveillée | `https://encave.ch/api/etat` |
| Tout va bien | la page dit « EnCave va bien. » (code 200) |
| Panne | la page dit « La base ne répond pas. » (code 503), ou ne répond pas du tout |
| Qui est prévenu | Sam, par e-mail |
| Délai | le site tombe : environ 5 minutes. La base seule tombe : 35 minutes au plus |
| Prix | 0 CHF |

**Pourquoi la base n'est pas regardée à chaque passage :** la base gratuite de Neon s'endort après 5 minutes et a droit à 100 heures de calcul par mois ([Neon](https://neon.com/docs/introduction/plans)). Un passage toutes les 5 minutes la garderait éveillée et épuiserait ces heures en 17 jours environ. La page l'interroge donc une fois par demi-heure, ce qui coûte environ 30 de ces 100 heures (calcul, à contrôler dans Neon une fois l'alerte branchée). Quand elle est en panne, elle est redemandée à chaque passage, et l'alerte se lève dès qu'elle revient.

**Si la base se fige :** la question passe par une connexion à part, coupée après 8 secondes, une seule à la fois par serveur. Elle ne prend jamais une connexion des réservations (`src/db/etat.ts`).

**Ce que ça ne voit pas :** un écran cassé, un e-mail qui ne part pas, un paiement bloqué, les connexions des réservations toutes occupées alors que la base répond. Pour ça, il y a la « Garde du soir » (`.claude/routines.md`).

## À faire par Sam, une fois
Les noms des boutons peuvent changer un peu ; le service est en anglais.

1. Ouvre [encave.ch/api/etat](https://encave.ch/api/etat). Résultat attendu : « EnCave va bien. » Si la page est introuvable, l'adresse n'est pas encore en ligne : arrête-toi ici.
2. Va sur [uptimerobot.com](https://uptimerobot.com/), crée un compte gratuit avec l'adresse e-mail que tu lis sur ton téléphone, puis confirme l'e-mail reçu.
3. Touche « New monitor » et choisis le type « Keyword ».
4. Adresse : `https://encave.ch/api/etat`. Mot à chercher : `EnCave va bien`. Alerte quand le mot est **absent** (« not exists »).
5. Intervalle : 5 minutes. Coche ton e-mail pour les alertes, puis enregistre.
6. Résultat attendu après quelques minutes : le moniteur est vert (« Up »).
7. Dans les réglages d'alerte, envoie une notification d'essai et vérifie qu'elle arrive, hors des indésirables.

Si ça bloque, fais une capture d'écran et envoie-la dans le fil.

## Quand une alerte arrive
1. Ouvre [encave.ch/api/etat](https://encave.ch/api/etat), pas la page d'accueil : elle peut s'afficher normalement alors que plus personne ne peut réserver. Si la page dit « EnCave va bien. », la coupure est finie. Si une cave te dit le contraire, écris quand même dans le projet.
2. Sinon, attends cinq minutes et recharge. Si elle ne dit toujours pas « EnCave va bien. », écris « le site est tombé » dans le projet, avec l'heure. Le chef de cave regarde les journaux et répare.
3. Regarde [l'état de Vercel](https://www.vercel-status.com/) et [celui de Neon](https://neonstatus.com/) : si la panne vient d'eux, il n'y a qu'à attendre.
4. Un samedi, préviens les caves par téléphone si ça dure plus de 15 minutes. Les réservations déjà prises ne sont pas perdues.
