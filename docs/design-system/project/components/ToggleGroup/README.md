Le contrôle segmenté fait choisir une option parmi deux à quatre, toutes visibles. Base shadcn/ui : `ToggleGroup` (type single) ou `Tabs`.

- Pour changer de vue (Jour, Semaine, Mois) ou régler un mode (confirmation immédiate ou par la cave).
- L'option choisie est sur `surface` avec `shadow-raised`, les autres en `ink-2` sur `surface-muted`.
- Au-delà de quatre options, ou si les libellés sont longs en allemand, passe aux choix en pilule (`Chip`).
- Ne t'en sers pas pour filtrer une liste de moins de vingt lignes : range plutôt la liste en groupes.

Tu fournis : les options et celle qui est choisie.
