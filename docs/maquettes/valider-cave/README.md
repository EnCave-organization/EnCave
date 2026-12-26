# Valider une cave (D-125)

Maquette : `index.html`, [visible en ligne](https://claude.ai/artifact/FAEnxuLSngfebcgeCfRhK6). **Validée par Sam le 26.12.2026 (D-161), codée le même jour** (`src/app/valider/`). Écarts : le site du registre est un lien ; l'e-mail nomme l'adresse à utiliser ; une validation retirée s'affiche sous « Attention » ; une autre adresse connectée voit « Page réservée à EnCave ». Caves fictives.

- **Une page, `/valider`**, ouverte depuis l'e-mail d'alerte d'une inscription. Seule la boîte `ENCAVE_EMAIL_ALERTES` y entre, avec le code habituel.
- **Une carte par cave en attente** : la personne et l'e-mail confirmés à l'ouverture, la fiche du registre, et un refus passé s'il y en a un.
- **« Valider la cave »** agit tout de suite, puis « Annuler » remet la cave en attente.
- Refuser et suspendre restent des commandes (`pnpm cave:valider`) : refuser libère la fiche et ne se rattrape pas.
