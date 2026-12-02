Le bouton lance une action. Base shadcn/ui : `Button`.

- **Principal** (`brand` sur `on-brand`) : une seule fois par écran, pour l'action que la cave vient faire là (« Nouvelle offre », « Enregistrer et confirmer »).
- **Secondaire** (contour `line-strong`) : toutes les autres actions. C'est le bouton par défaut.
- **Discret** (texte `brand-text`, sans contour) : une action de repli à côté d'un bouton secondaire.
- **Danger** (`danger`) : uniquement ce qui ne se rattrape pas, et toujours dans une feuille de confirmation qui dit la conséquence.
- **Petit** (`control-sm`) : dans une ligne de liste. Sur téléphone, il prend toute la largeur et `touch-min` de haut.
- **Icône seule** : trois points pour le menu d'une ligne. Toujours avec un `aria-label` qui nomme l'objet.

Le libellé est un verbe et dit ce qui se passe : « Ajouter des créneaux », pas « OK ». Jamais de largeur fixe : l'allemand est jusqu'à 30 % plus long, le bouton s'élargit ou passe à la ligne.

Désactivé : dis pourquoi juste à côté (« Relis d'abord l'allemand »). Pendant un enregistrement, le libellé devient « Enregistrement… » et le bouton est désactivé ; pas de roue qui tourne.

Tu fournis : le libellé, la variante, une icône lucide au besoin.
