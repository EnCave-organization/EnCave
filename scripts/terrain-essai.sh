#!/usr/bin/env bash
# Terrain d'essai (D-135) : l'application complète et la cave fictive « trois-murets » sur la machine,
# avec une base jetable. Aucune clé ni variable de production n'est transmise : rien ne part à l'extérieur.
#   scripts/terrain-essai.sh                  démarre la démonstration (données neuves à chaque fois)
#   scripts/terrain-essai.sh ordinaire        démarre sans démonstration : chaque e-mail devient un fichier (D-146)
#   scripts/terrain-essai.sh valider <slug>   publie une cave en attente, sur le terrain qui tourne
#   scripts/terrain-essai.sh fermer <slug> <dossier> [--confirmer]   ferme une cave, sur le terrain qui tourne
#   scripts/terrain-essai.sh soir             lance la tâche du soir (rappels, résumé), sur le terrain ordinaire
#   scripts/terrain-essai.sh stop             arrête tout
set -euo pipefail
cd "$(dirname "$0")/.."

DOSSIER=/tmp/encave-terrain
PORT_BASE=55432
PORT_APP=3100
ADRESSE="http://localhost:$PORT_APP"
URL_BASE="postgres://postgres@127.0.0.1:$PORT_BASE/postgres"
COURRIELS="$DOSSIER/courriels"
SECRET_SOIR=terrain
BIN=$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)

# PostgreSQL refuse de tourner en root : dans un thread cloud, on passe par l'utilisateur postgres.
pg() { if [ "$(id -u)" = 0 ]; then (cd /tmp && runuser -u postgres -- "$@"); else "$@"; fi; }

arreter() {
  if [ -f "$DOSSIER/app.pid" ]; then kill -- "-$(cat "$DOSSIER/app.pid")" 2>/dev/null || true; fi
  if [ -d "$DOSSIER/base" ]; then pg "$BIN/pg_ctl" -D "$DOSSIER/base" -m immediate stop >/dev/null 2>&1 || true; fi
  rm -rf "$DOSSIER"
}

# Avant tout effacement : ces commandes servent sur un terrain qui tourne, et une faute de frappe ne perd pas les données.
MODE="${1:-demonstration}"
case "$MODE" in
  valider | fermer | soir)
    [ -f "$DOSSIER/mode" ] || { echo "Aucun terrain ne tourne : lance d'abord scripts/terrain-essai.sh ordinaire."; exit 1; }
    if [ "$MODE" != soir ]; then
      shift
      exec env -i PATH="$PATH" HOME="$HOME" DATABASE_URL="$URL_BASE" pnpm --silent "cave:$MODE" "$@"
    fi
    [ "$(cat "$DOSSIER/mode")" = ordinaire ] || { echo "La tâche du soir se joue seulement sur le terrain ordinaire."; exit 1; }
    curl -sS --fail-with-body -H "Authorization: Bearer $SECRET_SOIR" "$ADRESSE/api/cron/soir"
    echo
    exit 0
    ;;
  stop) arreter; echo "Terrain d'essai arrêté."; exit 0 ;;
  demonstration | ordinaire) ;;
  *) echo "Usage : scripts/terrain-essai.sh [ordinaire | valider <slug> | fermer <slug> <dossier> [--confirmer] | soir | stop]"; exit 1 ;;
esac

arreter

# Next.js lit les fichiers .env : une clé réelle pourrait y être.
if compgen -G ".env*" >/dev/null; then echo "Arrêt : retire d'abord les fichiers .env du dossier."; exit 1; fi

rm -f /tmp/encave-verify/*.png # captures de l'essai précédent (skill verify)
mkdir -p "$DOSSIER"
[ "$(id -u)" = 0 ] && chown postgres "$DOSSIER"
pg "$BIN/initdb" -D "$DOSSIER/base" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
pg "$BIN/pg_ctl" -D "$DOSSIER/base" -o "-p $PORT_BASE -k $DOSSIER -c listen_addresses=127.0.0.1" -l "$DOSSIER/base.log" -w start >/dev/null

# env -i : l'application ne voit que ces variables.
propre=(env -i PATH="$PATH" HOME="$HOME" DATABASE_URL="$URL_BASE")
if [ "$MODE" = ordinaire ]; then
  # Les envois sont « réels » pour l'application, mais la clé est fausse et courriels.mjs garde tout sur la machine.
  propre+=(EMAILS_MODE=reel BREVO_API_KEY=factice EMAILS_EXPEDITEUR=reservations@example.com ENCAVE_EMAIL_ALERTES=alertes@example.com
    ENCAVE_ADRESSE="$ADRESSE" CRON_SECRET="$SECRET_SOIR")
  # `next` directement : NODE_OPTIONS vaudrait aussi pour pnpm.
  lancer=(NODE_OPTIONS="--import=./scripts/terrain/courriels.mjs" TERRAIN_COURRIELS="$COURRIELS" node_modules/.bin/next start -p "$PORT_APP")
else
  propre+=(ENCAVE_DEMO=oui)
  lancer=(pnpm start -p "$PORT_APP")
fi
"${propre[@]}" pnpm build >"$DOSSIER/build.log" 2>&1 || { tail -40 "$DOSSIER/build.log"; arreter; exit 1; }
if [ "$MODE" = ordinaire ]; then
  mkdir -p "$COURRIELS"
  # Une fiche fictive, dans la base jetable seulement : jamais dans caves/registre.csv, que la production importe.
  "$BIN/psql" -q -v ON_ERROR_STOP=1 "$URL_BASE" -c "insert into registre_caves (slug, nom, commune, site, langues, recherche)
    values ('cave-des-essais', 'Cave des Essais', 'Fully', 'https://example.org', '{fr,de}', 'cave des essais fully')"
fi
setsid "${propre[@]}" "${lancer[@]}" >"$DOSSIER/app.log" 2>&1 &
echo $! >"$DOSSIER/app.pid"

for _ in $(seq 60); do
  if curl -fs -o /dev/null "$ADRESSE/connexion"; then
    if [ "$MODE" = ordinaire ]; then
      node scripts/terrain/sonde.mjs "$ADRESSE" "$COURRIELS" || { tail -40 "$DOSSIER/app.log"; arreter; exit 1; }
      echo "Terrain ordinaire : les e-mails arrivent dans $COURRIELS"
    fi
    echo "$MODE" >"$DOSSIER/mode"
    echo "Terrain prêt : $ADRESSE/connexion"
    exit 0
  fi
  sleep 1
done
tail -40 "$DOSSIER/app.log"; arreter; exit 1
