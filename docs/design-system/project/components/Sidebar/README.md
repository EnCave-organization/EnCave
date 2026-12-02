Le menu de l'application : barre latérale sur ordinateur, barre d'onglets sur téléphone. Base shadcn/ui : `Sidebar`.

- Ordinateur : barre de `sidebar` de large sur `surface-side`. Dans l'ordre : Aujourd'hui, Agenda, Réservations, Demandes, Offres, Visiteurs ; Notifications et Réglages en bas.
- L'entrée courante est sur `surface`, en `brand-text`, avec `shadow-raised`.
- Un compteur `attention-tint` à droite d'une entrée dit combien d'éléments attendent la cave. Pas de compteur pour de l'information.
- Téléphone, sous 900 px : quatre onglets en bas, Aujourd'hui, Agenda, Réservations, Offres. Chaque onglet fait `touch-min` de haut ; la barre respecte la zone sûre du bas de l'écran.
- Le rôle accueil ne voit qu'Aujourd'hui.

Tu fournis : l'entrée courante et les compteurs.
