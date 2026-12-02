Le menu d'actions d'une ligne, ouvert par les trois points. Base shadcn/ui : `DropdownMenu`.

- Pour les actions rares. L'action attendue reste un bouton visible dans la ligne.
- Il sort du bouton qui l'ouvre (origine de l'animation sur le bouton, 140 ms) et se ferme d'un clic ailleurs ou avec Échap.
- Une action qui a une conséquence la dit en petit dessous, avant le clic : « Ses 6 réservations à venir sont gardées ».
- Une action qui se rattrape (archiver, dupliquer) s'exécute tout de suite, suivie d'un message avec « Annuler ». Seul ce qui ne se rattrape pas ouvre une confirmation.
- Sur téléphone, le même contenu s'ouvre en feuille depuis le bas.

Tu fournis : les actions, leur icône lucide, leur conséquence.
