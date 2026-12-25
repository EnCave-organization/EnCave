# La vidéo du jour (D-155)

Une vidéo verticale d'une minute environ, pour Sam, qui explique ce qui a changé dans EnCave depuis la dernière. La routine « Vidéo du jour » la fait chaque soir (`.claude/routines.md`).

## Fabriquer une vidéo

Le dossier de travail est hors du dépôt, par exemple `/tmp/vdj/`. Dépendances installées : `pnpm install --frozen-lockfile`.

1. **Captures** dans `captures/`, au téléphone, avec un script jetable qui importe `ouvrir` de `telephone.mjs`. Il se connecte à la cave fictive de l'application en ligne. On regarde, on ne modifie rien : on n'enregistre, ne valide et n'envoie rien. Une ou deux questions à l'assistant sont permises : elles n'écrivent rien et coûtent une fraction de centime d'IA. Si la cave fictive n'existe plus en ligne : `scripts/terrain-essai.sh`, puis `ouvrir({ base: "http://localhost:3100", … })`.
2. **Scénario** dans `scenario.json` (exemple plus bas).
3. **Voix** dans `voix/1.mp3`, `voix/2.mp3`… une par scène, dans l'ordre. Outil Treg `minimax.voice-gen.speech-2-8-hd` :
   `{"model":"speech-2.8-hd","text":"…","stream":false,"output_format":"url","language_boost":"French","voice_setting":{"voice_id":"French_MaleNarrator","speed":1.08,"vol":1,"pitch":0},"audio_setting":{"sample_rate":44100,"bitrate":128000,"format":"mp3","channel":1}}`
   Télécharger chaque adresse rendue avec `curl` (valable 24 h). Prix : 1 $ pour 10 000 signes, soit 0,11 $ la première vidéo. Sans voix, la vidéo se monte quand même, avec ses sous-titres et la musique.
4. **Aperçu :** `node scripts/video-du-jour/monter.mjs /tmp/vdj --apercu`. Ouvrir la planche `contact-sheet.jpg` dont le chemin s'affiche : rien de coupé, rien qui déborde.
5. **Vidéo :** la même commande sans `--apercu`. Environ 2 minutes, `video.mp4` de 4 Mo.

## Le scénario

```json
{
  "jour": "Vendredi 25 décembre",
  "depuis": "2026-12-24T23:00:00+01:00",
  "jusqua": "2026-12-25T18:50:00+01:00",
  "cout_voix": 0.114,
  "scenes": [
    { "titre": "Le fait du jour, en grand", "voix": "Ce qui est lu, et sous-titré." },
    { "titre": "Un changement", "captures": [{ "image": "a.png", "haut": 140 }], "voix": "…" },
    { "titre": "Plusieurs petits points", "points": ["…", "…"], "voix": "…" },
    { "titre": "Ce qui t'attend", "points": ["…"], "voix": "…" }
  ]
}
```

- La première scène est l'ouverture (titre et date), la dernière la conclusion ; les deux sont sur fond sombre.
- `captures` : une ou plusieurs images, montrées à tour de rôle pendant la voix. On voit 485 px de haut sur les 844 de l'écran : `haut` dit où commencer, en px de l'écran.
- `points` : trois au plus, trois lignes chacun au plus. Un titre tient sur deux lignes.
- Dans `voix`, les heures et les nombres s'écrivent en lettres (« dix-sept heures quarante-cinq »).
- `depuis` et `jusqua` disent la période couverte : la vidéo suivante commence où celle-ci s'arrête. `cout_voix` est ce que Treg a facturé, en dollars.

La police, la musique et son crédit (obligatoire, CC BY 4.0, à l'écran dans la dernière scène) viennent du film de démo, `scripts/demo-video/`.
