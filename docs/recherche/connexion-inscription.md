---
type: recherche
date: 2026-12-05
maj: 2026-12-25
---

# Connexion et inscription : ce qu'on a retenu

> Recherche du 5.12.2026, réduite le 25.12.2026 à ce qui sert encore. Ce qui était à construire est fait : code par e-mail (D-075), inscription en libre-service (D-099, D-102).
> La plupart des chiffres viennent de blogs d'éditeurs : des ordres de grandeur, pas des preuves.

## Ce qui a guidé nos choix

| Choix | Raison | Source |
|---|---|---|
| « Se connecter » en haut à droite, plus discret que l'inscription | Tous les outils regardés font ainsi | [bookingkit](https://www.bookingkit.com/), [FareHarbor](https://fareharbor.com/), [Calendly](https://calendly.com/) |
| Un code à 6 chiffres plutôt qu'un lien magique | Le lien casse quand le mail s'ouvre sur un autre appareil, et il inquiète plus la première fois (592 personnes) | [ACSAC 2025](https://reitermk.github.io/papers/2025/ACSAC.pdf) |
| Usage unique, validité courte, un champ qui accepte le collage et `one-time-code` | Bonne pratique. MDN conseille 5 minutes ou moins ; EnCave est à 10 | [MDN](https://developer.mozilla.org/en-US/docs/Web/Security/Authentication/OTP) |
| Moins de 5 étapes, une action par écran | Au-delà, 30 à 50 % des gens se perdent avant la première session (chiffre d'éditeur) | [Arcade](https://www.arcade.software/post/saas-onboarding-complete-playbook) |
| Premier résultat en moins de 5 minutes : une offre publiée et un lien copié | Même source ; mesuré par H-25 | |
| Pas de carte bancaire à l'inscription | Elle fait mieux convertir l'essai mais baisse le nombre d'inscrits ; nos caves sont peu nombreuses | [Userpilot](https://userpilot.com/blog/free-trial-conversion-rate/) |

## Ce qui reste possible
- **« Continuer avec Google » et « Continuer avec Microsoft »** au-dessus du code. Pas construit. À reprendre si des caves butent sur le code reçu par e-mail.
- **Connexion par l'empreinte ou le visage (passkey)**, proposée après une première connexion réussie, avec le code comme secours ([Google](https://developers.google.com/identity/passkeys/ux/user-journeys)). Pas pour le lancement.
- **Le libellé :** « Se connecter » ou « Accès à ma cave ». Aucune source ne tranche pour le français ; à demander à deux ou trois vignerons.
