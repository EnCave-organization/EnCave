---
name: verify
description: Vérifie un changement d'EnCave en lançant l'application construite et en essayant de la casser, comme une vraie cave et un vrai visiteur. À utiliser avant d'ouvrir ou de merger une PR qui change ce que fait ou montre l'application (écran, réservation, message, paiement, base), et quand Sam dit « vérifie », « teste en vrai », « est-ce que ça marche ? ». Pas pour de la doc, un skill ou des tests seuls.
---

# Vérifier en vrai

Les tests disent que le code fait ce qu'on a écrit. Ici, on regarde si l'application fait ce qu'il faut. Tout se passe en local : base jetable, cave fictive « Trois Murets », et rien ne part vers l'extérieur (e-mails et paiements simulés ; ni IA ni photos).

1. **Lance :** `scripts/terrain-essai.sh` (dépendances installées avant : `pnpm install --frozen-lockfile`). L'application construite tourne sur http://localhost:3100, avec une base remise à neuf. Relance-le après chaque changement de code, et entre deux essais qui réservent : les places prises le restent. Si ton changement touche une vraie cave (inscription, code, e-mails qui partent), lance plutôt `scripts/terrain-essai.sh ordinaire` : sans démonstration, chaque e-mail devient un fichier. Là, `ouvrir` s'utilise sans `compte` : ouvre ta cave par `/inscription` et lis le code dans `/tmp/encave-terrain/courriels/`. Comptes, adresses des écrans et garde-fous : `docs/tests-metier/terrain.md` (ses consignes de rapport ne concernent que les deux testeurs).

2. **Dis ce que tu vérifies**, en une phrase, du point de vue de la personne : « un visiteur qui revient en arrière ne réserve pas deux fois ».

3. **Joue le parcours en entier**, avec un script posé dans `/tmp`, lancé depuis la racine du dépôt par `timeout 60 node /tmp/essai.mjs` :
   ```js
   const { ouvrir, ADRESSE, CAVE } = await import(`${process.cwd()}/.claude/skills/verify/navigateur.mjs`);
   const { page, capture, erreurs, navigateur } = await ouvrir({ surface: "telephone", compte: "proprietaire" });
   await page.goto(`${CAVE}/reservations`);
   await capture("reservations");
   console.log(erreurs); await navigateur.close();
   ```
   Sans `compte`, tu es un visiteur : `${ADRESSE}/r/trois-murets`. Va jusqu'au bout des deux côtés : ce que le visiteur fait doit se voir chez la cave. Les parcours de `tests/e2e/` montrent les bons sélecteurs. La session de chaque compte est gardée jusqu'au prochain démarrage du terrain. Sur le terrain, une adresse en `.example` liée à aucune cave, ou seulement à la démo, n'a pas de limite de codes : ce n'est pas un défaut. Un visiteur qui réserve beaucoup change d'adresse IP avec l'en-tête `x-forwarded-for`.

4. **Essaie de casser ton changement.** Prends les cas qui le touchent, et ajoutes-en :
   - appuyer deux fois, revenir en arrière, recharger au milieu, garder deux onglets ouverts ;
   - deux personnes sur la dernière place, un groupe trop grand, un créneau fermé entre-temps ;
   - un nom très long, un emoji, un champ vide, une date passée ;
   - en allemand et en anglais, à 390 px et à 1280 px ;
   - avec le compte `accueil`, qui a moins de droits, et sur l'adresse d'une autre cave : une cave qui existe, créée par `/inscription` avec une adresse en `.example` (`tests/e2e/inscription.spec.ts`). Une adresse inventée ne prouve pas le cloisonnement.

5. **Un raté se comprend avant de se relancer.** Il vient de l'application, du terrain ou de ton script : trouve lequel.

6. **Regarde chaque capture** (`/tmp/encave-verify/`). Texte coupé, bouton mal placé, page qui déborde : un script qui passe ne les voit pas. Lis aussi `erreurs` et `/tmp/encave-terrain/app.log`.

7. **Si la navigation ou les données d'une page changent**, mesure avant et après, et mets les chiffres dans la PR : `node scripts/mesurer-navigation.mjs http://localhost:3100/cave/trois-murets/offres`. Budgets dans `.claude/rules/performance.md`.

8. **Corrige et recommence** jusqu'à ce que ça tienne. Un défaut trouvé devient un test. S'il existait avant ton changement, signale-le sans le corriger.

9. **Arrête :** `scripts/terrain-essai.sh stop`. Puis dis ce que tu as essayé, ce que tu as vu, et ce que tu n'as pas pu vérifier. Si l'application n'a pas démarré, donne l'erreur : ne dis jamais que c'est vérifié.

**Ce que le local ne prouve pas :** la livraison réelle d'un e-mail, un paiement Stripe, l'IA (elle répond par une erreur, ce n'est pas une régression), les photos, WhatsApp. Dis-le quand ton changement y touche.
