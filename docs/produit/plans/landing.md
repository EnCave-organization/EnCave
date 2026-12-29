---
type: plan
epic: landing
maj: 2026-12-04
---

# Plan : coder la landing à « / » (PR #98, D-095)

> Plan de la première page (4.12.2026). Elle a été remplacée le 29.12.2026 : voir D-193.

**But :** remplacer la page « EnCave » de `src/app/page.tsx` par la landing validée par Sam (`docs/maquettes/landing/index.html`), en rendu statique, prix lus dans une source unique, animations GSAP isolées dans un composant client.

## Constats
1. Le layout racine charge Archivo, Geist et `globals.css`. Les retirer de « / » demanderait de déplacer toutes les routes de l'app : pas maintenant. Coût mesuré dans la PR.
2. `globals.css` définit déjà `--ink`, `--line`… : les tokens de la vitrine vivent sur `.vitrine` (conteneur du layout `(vitrine)`), jamais sur `:root`. Toute règle globale de la maquette est préfixée `.vitrine`. Défilement doux et `scroll-padding-top` sur `html:has(.vitrine)`.
3. CSS normal `src/app/(vitrine)/vitrine.css` (copie préfixée de la maquette), ni module CSS ni Tailwind.
4. `page.tsx` est déplacé dans `(vitrine)` (`git mv`), pas dupliqué.

## Étapes
1. **Source et squelette statique** : `src/lib/offre-commerciale.ts` (formules, `REDUCTION_FONDATEUR = 0.5`, `prixFondateur()`, places fondatrices total et restantes), `src/app/(vitrine)/layout.tsx` (Fraunces + Hanken Grotesk via `next/font`), `vitrine.css`, `page.tsx` et une section par composant serveur, `liens.ts` (`LIEN_OUVRIR_CAVE = "/connexion"` en attendant `/inscription`, `LIEN_DEMO = "/r/trois-murets"`, « Déjà client ? Se connecter », contact par `NEXT_PUBLIC_CONTACT_EMAIL`, masqué si absente), images dans `public/vitrine/` via `next/image`.
2. **Couche client** : `gsap` en dépendance, `animations.tsx` seul importeur de gsap/ScrollTrigger, `interrupteur-prix.tsx` en état React. États cachés seulement sous `html.js-anim`. Rien en mouvement réduit. Pas d'épinglage (téléphone sticky), séquences démo et assistant par `IntersectionObserver`. Pas de curseur ni de bandeau rouge.
3. **Tests, mesure, docs** : `tests/e2e/vitrine.spec.ts`, mesures (First Load JS de « / » avant/après, polices, images, `/connexion` sans gsap, `scripts/mesurer-navigation.mjs`), progression et décision.

## Tests
- Vitest source : prix 90/190/390 ; fondateur 45/95/195 calculés (suivent la constante) ; Domaine « bientôt » ; places restantes entre 0 et le total.
- Vitest rendu : un seul `h1` ; formules et prix dans le HTML ; « soit 45, 95 ou 195 CHF » ; liens « Ouvrir ma cave » = constante ; démo relative ; « Déjà client » → `/connexion` ; contact masqué sans variable, `mailto:` avec ; aucune chaîne `vercel.app` ni adresse réelle ; aucun accès base ; chaque ancre de la barre a sa section.
- Playwright 390 px : 200 et `h1` visible ; pas de défilement horizontal (haut et bas) ; aucune erreur console ; CTA et démo mènent aux bonnes adresses ; interrupteur 45/95/195 et retour, `aria-pressed` ; tout visible en mouvement réduit et sans animation en cours ; lisible sans JS ; FAQ qui s'ouvre ; aucune requête vers Google Fonts ou jsdelivr ; `/connexion` ne charge pas gsap.
- Non-régression : `pnpm test`, `typecheck`, `lint`, `test:e2e`.

## Hors périmètre
`/inscription` et places restantes en base (autre thread) ; landing en allemand et anglais ; retirer Archivo/Geist de « / » ; vraies photos du Valais et auteurs ; mentions légales et cookies (aucun lien mort) ; mesure d'audience.

## Risque principal
Collision entre la vitrine et `globals.css` : tout préfixer `.vitrine`, lancer tous les e2e de l'app. Poids JS de gsap + ScrollTrigger (≈ 46 Ko compressés) à mesurer.
