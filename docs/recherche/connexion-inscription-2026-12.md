---
type: recherche
date: 2026-12-05
---

# Connexion, accès client et inscription : bonnes pratiques (déc. 2026)

> Recherche web gratuite uniquement (aucun appel Treg, coût 0 $). Les pages de produits ont été lues le 5.12.2026.
> Limite : la plupart des chiffres viennent de blogs d'éditeurs. Ce sont des ordres de grandeur, pas des vérités. Je n'ai trouvé aucune étude récente de Nielsen Norman Group ni de Baymard sur le code par e-mail ; Baymard est cité pour un point voisin (l'option « invité »).

## Constats

### 1. Le lien d'accès client

1. **Chez les outils de réservation, le lien s'appelle « Log in », en haut à droite, à côté du bouton principal.** Regiondo (page bloquée à la lecture, non vérifié), bookingkit : « Log in » à côté de « Book a demo », aussi dans le menu mobile. FareHarbor : « Log In » tout à droite, suivi de « Get a demo ». Source : [bookingkit.com](https://www.bookingkit.com/) et [fareharbor.com](https://fareharbor.com/), lus le 5.12.2026.
2. **Chez les SaaS de petites entreprises, même schéma : un lien discret « Log in » et un bouton d'inscription plus visible.** Calendly : « Log In » puis « Get started for free ». Notion : « Log in » et « Try Notion ». Shopify : « Log in » et « Start for free ». Sources : [calendly.com](https://calendly.com/), [notion.com](https://www.notion.com/), [shopify.com](https://www.shopify.com/), lus le 5.12.2026.
3. **Aucun de ces sites n'utilise « Espace client » ou « Accès pro ».** Ce sont des libellés courants en français, mais je n'ai pas de source récente qui les compare. Je ne tire donc pas de règle sur ce point.
4. **« Log in » ou « Sign in » : pas de consensus, la cohérence compte plus que le mot.** Un sondage sur 100 pages de SaaS trouve « Log in » plus fréquent ; certains guides de rédaction préfèrent « Sign in ». Source : [Reproof, enquête de microcopie (2022)](https://reproof.app/blog/ux-copy-survey).
5. **Règle d'un guide public : la connexion est un bouton en haut à droite ; sur téléphone, il va en bas du menu replié, et l'inscription ne doit pas lui ressembler.** Source : [Gouvernement de Colombie-Britannique, bonnes pratiques d'en-têtes](https://www2.gov.bc.ca/gov/content/governments/services-for-government/information-management-technology/identity-services-program/login-best-practices/government-website-headers) (date non indiquée).

### 2. L'écran de connexion

6. **Les passkeys sont le plus sûr, mais il faut garder un moyen de secours.** Google conseille de proposer la création d'un passkey après une connexion réussie, dans les réglages de sécurité et après une récupération de compte, et de toujours garder une récupération par e-mail ou téléphone. Source : [Google, Passkeys user journeys](https://developers.google.com/identity/passkeys/ux/user-journeys) (sans date visible).
7. **Les comparatifs rangent le code par e-mail comme « moyen » en sécurité, mais simple, avec des défauts connus : mails en spam, appareil différent.** Les déploiements réels combinent une méthode principale et un ou deux secours. Sources : [LoginRadius](https://www.loginradius.com/blog/identity/passwordless-authentication-methods-compared), [Clerk](https://clerk.com/blog/passwordless-authentication.md) (blogs d'éditeurs).
8. **Le lien magique est un mauvais choix si la personne ouvre le mail sur un autre appareil que celui où elle se connecte.** Un code évite ce problème. Une étude sur 592 personnes trouve que les liens magiques rendent les gens plus anxieux, la première fois, que les codes. Source : [fiche SecureAuth](https://docs.secureauth.com/iam/magic-link-authentication) et [article ACSAC 2025](https://reitermk.github.io/papers/2025/ACSAC.pdf).
9. **Réglages techniques du code par e-mail : validité courte (MDN : 5 minutes ou moins), usage unique, champ avec `autocomplete="one-time-code"`, collage possible dans un seul champ, délai avant renvoi.** Sources : [MDN, OTP](https://developer.mozilla.org/en-US/docs/Web/Security/Authentication/OTP) et un [guide UX des OTP](https://ux-good-patterns.netlify.app/article/otp-ux-guide).
10. **Les passkeys parlent aux personnes peu à l'aise (empreinte, visage), mais la vraie crainte est « et si je perds mon téléphone ? ».** Source : [Corbado](https://www.corbado.com/blog/passkey-creation-best-practices/passkey-user-experience-benefits-non-technical-audience) (éditeur) ; une [étude de laboratoire de 2026 sur 50 personnes](https://arxiv.org/abs/2603.25290) les trouve plus utilisables que les mots de passe, sans écart statistiquement fiable.

### 3. Inscription et premiers pas

11. **Un assistant de moins de 5 étapes, une action par écran ; au-delà, 30 à 50 % des gens se perdent entre l'inscription et la première session.** Source : [Arcade, SaaS Onboarding Playbook](https://www.arcade.software/post/saas-onboarding-complete-playbook) (publié le 15.6.2026, mis à jour le 4.11.2026 ; chiffres internes d'un éditeur).
12. **Le premier résultat utile (« activation ») doit arriver dans les 5 minutes.** Même source. D'autres guides donnent 1 à 3 jours comme médiane. Les définitions varient. Source complémentaire : [Arcade, bonnes pratiques d'accueil 2026](https://www.arcade.software/post/customer-onboarding-best-practices).
13. **Mieux vaut un écran avec des données d'exemple qu'un tableau vide, et une checklist courte (2 à 3 choses).** Sources : Arcade (ci-dessus) et [Jotform, checklist d'onboarding](https://jotform.com/blog/saas-onboarding-checklist).
14. **Carte bancaire : l'essai avec carte convertit bien plus, mais produit moins d'inscrits.** Chiffres cités : 48,8 % contre 18,2 % d'essais payants (First Page Sage, via Userpilot) ; d'autres rapports de 2026 donnent des taux plus bas. L'essai avec carte peut aussi gonfler le taux avec des gens qui oublient de résilier. Sources : [Userpilot](https://userpilot.com/blog/free-trial-conversion-rate/), [Klipfolio](https://www.klipfolio.com/kpis/saas/trial-conversion-rate).
15. **Imposer un compte fait fuir ; Baymard (e-commerce) montre que 44 % des sites cachent l'option « invité » et recommande un bouton, pas un lien texte.** Source : [Baymard, état du checkout 2025](https://baymard.com/blog/current-state-of-checkout-UX) (mis à jour le 25.11.2025). Transposition : ne pas cacher le chemin le plus simple.

## Ce qu'on en retient pour EnCave

1. **Lien « Se connecter » en haut à droite de la landing, simple bouton secondaire.** Le bouton principal à côté est « Essayer 30 jours gratuitement » (inscription). Sur téléphone, « Se connecter » reste visible dans l'en-tête ou en bas du menu replié. Raison : tous les exemples relevés font ainsi (constats 1, 2, 5).
2. **Garder le libellé « Se connecter », et ne pas y mettre « caves » ni « espace client ».** Le mot est celui des gens (équivalent de « Log in »), identique sur la page, l'écran et les e-mails (constat 4). L'adresse peut être `/connexion`.
3. **Garder le code à 6 chiffres par e-mail comme méthode principale.** Il marche sur le téléphone sans changer d'appareil, sans mot de passe, et n'inquiète pas comme un lien (constats 7, 8). On règle : validité courte (10 minutes au plus, 5 si possible), usage unique, un seul champ qui accepte le collage, `autocomplete="one-time-code"`, renvoi après un court délai, message « pense à regarder les indésirables » (constat 9).
4. **Ajouter « Continuer avec Google » et « Continuer avec Microsoft » sur l'écran de connexion.** Les vignerons qui ont un compte pro Gmail ou Outlook entrent en deux touches, et cela rejoint le chantier de connexion Google/Outlook déjà prévu. Le code par e-mail reste en dessous comme solution de repli.
5. **Proposer les passkeys plus tard, pas au départ :** une invitation « Se connecter avec l'empreinte ou le visage » après une première connexion réussie, dans les réglages (constat 6). Le code reste toujours possible comme secours, car la peur de perdre son téléphone est le vrai frein (constat 10). Rang suivant, pas pour le lancement.
6. **Inscription en 3 écrans au plus :** (1) e-mail (ou Google/Microsoft), (2) code, (3) nom de la cave et commune, avec pré-remplissage depuis la fiche cave si elle existe dans notre registre des 343 caves. Rien d'autre (constat 11). Le reste (horaires, offres) se fait après, depuis l'application.
7. **Pas de carte pendant l'essai de 30 jours, ni pour les 5 premières caves du pilote.** Le gain de conversion de la carte est réel mais vient de blogs d'éditeurs, et nos caves sont peu nombreuses et méfiantes (constat 14). On demandera le moyen de paiement dans l'application, après le premier résultat, vers le jour 20 à 25, jamais avant. À mesurer sur les premières caves.
8. **Mesurer le « premier résultat » : une première offre publiée et un lien de réservation copié, en moins de 5 minutes.** Écran d'accueil avec une offre d'exemple déjà remplie plutôt qu'un tableau vide, et une checklist de 3 lignes : publier une offre, ajouter le lien sur son site ou sur WhatsApp, faire une réservation d'essai (constats 12, 13).

## À vérifier plus tard
- Regiondo bloque la lecture automatique : sa page est à regarder à la main.
- Test du libellé en conditions réelles avec 2 ou 3 vignerons (« Se connecter » contre « Accès à ma cave ») : aucune source ne tranche pour le français.
