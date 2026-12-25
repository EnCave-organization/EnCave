La pastille dit l'état d'une réservation ou d'une offre ; l'étiquette marque une langue ou un texte de l'IA. Base shadcn/ui : `Badge`.

Une pastille porte toujours un mot : la couleur seule ne dit jamais l'état.

| État | Variante |
| --- | --- |
| Demandée, À chiffrer | attention (`attention-tint`, `attention-ink`) |
| Confirmée | ok (`ok-tint`, `ok-ink`) |
| Venue | info (`info-tint`, `info-ink`) |
| Absente, Non réservable | warn (`warn-tint`, `warn-ink`) |
| Annulée par le visiteur, Archivée | neutral (`surface-muted`, `ink-2`) |
| Annulée par la cave | cancel (`brand-tint`, `brand-text`) |
| Brouillon, Nouvelle (réservation du site pas encore ouverte) | draft (contour `line-strong`) |

- Une demande en attente affiche son délai restant dans la pastille (« Demandée · 31 h »).
- Une offre publiée et réservable n'a pas de pastille : c'est l'état normal.
- Étiquette de langue : `surface-muted`. En tirets `attention-mark` quand la traduction est à relire.
- Étiquette `ai-tint` : uniquement sur ce que l'IA a écrit ou déduit et que la cave n'a pas encore validé.

Tu fournis : l'état, et le délai s'il y en a un.
