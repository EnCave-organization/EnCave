#!/usr/bin/env bash
# Terrain d'essai (D-135) : l'application complète et la cave fictive « trois-murets » sur la machine,
# avec une base jetable. Aucune clé ni variable de production n'est transmise : rien ne part à l'extérieur.
# `scripts/terrain-essai.sh` démarre (données neuves à chaque fois), `scripts/terrain-essai.sh stop` arrête.
set -euo pipefail
cd "$(dirname "$0")/.."

DOSSIER=/tmp/encave-terrain
PORT_BASE=55432
PORT_APP=3100
BIN=$(ls -d /usr/lib/postgresql/*/bin | sort -V | tail -1)

# PostgreSQL refuse de tourner en root : dans un thread cloud, on passe par l'utilisateur postgres.
pg() { if [ "$(id -u)" = 0 ]; then (cd /tmp && runuser -u postgres -- "$@"); else "$@"; fi; }

arreter() {
  if [ -f "$DOSSIER/app.pid" ]; then kill -- "-$(cat "$DOSSIER/app.pid")" 2>/dev/null || true; fi
  if [ -d "$DOSSIER/base" ]; then pg "$BIN/pg_ctl" -D "$DOSSIER/base" -m immediate stop >/dev/null 2>&1 || true; fi
  rm -rf "$DOSSIER"
}

arreter
[ "${1:-}" = stop ] && { echo "Terrain d'essai arrêté."; exit 0; }

# Next.js lit les fichiers .env : une clé réelle pourrait y être.
if compgen -G ".env*" >/dev/null; then echo "Arrêt : retire d'abord les fichiers .env du dossier."; exit 1; fi

rm -f /tmp/encave-verify/*.png # captures de l'essai précédent (skill verify)
mkdir -p "$DOSSIER"
[ "$(id -u)" = 0 ] && chown postgres "$DOSSIER"
pg "$BIN/initdb" -D "$DOSSIER/base" -U postgres -A trust -E UTF8 --locale=C.UTF-8 >/dev/null
pg "$BIN/pg_ctl" -D "$DOSSIER/base" -o "-p $PORT_BASE -k $DOSSIER -c listen_addresses=127.0.0.1" -l "$DOSSIER/base.log" -w start >/dev/null

# env -i : l'application ne voit que ces variables.
propre=(env -i PATH="$PATH" HOME="$HOME" ENCAVE_DEMO=oui DATABASE_URL="postgres://postgres@127.0.0.1:$PORT_BASE/postgres")
"${propre[@]}" pnpm build >"$DOSSIER/build.log" 2>&1 || { tail -40 "$DOSSIER/build.log"; arreter; exit 1; }
setsid "${propre[@]}" pnpm start -p "$PORT_APP" >"$DOSSIER/app.log" 2>&1 &
echo $! >"$DOSSIER/app.pid"

for _ in $(seq 60); do
  if curl -fs -o /dev/null "http://localhost:$PORT_APP/connexion"; then
    echo "Terrain prêt : http://localhost:$PORT_APP/connexion"
    exit 0
  fi
  sleep 1
done
tail -40 "$DOSSIER/app.log"; arreter; exit 1
