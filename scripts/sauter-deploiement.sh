#!/bin/sh
# Vercel demande avant chaque déploiement (`ignoreCommand`, vercel.json) : code 0 = sauter, code 1 = construire.
# `production` se construit toujours. Ailleurs, on saute si rien d'utile à l'application n'a changé depuis le dernier
# déploiement réussi de la branche. Dans le doute (pas de commit connu, introuvable dans le clone), on construit.
cd "$(dirname "$0")/.." || exit 1
avant="$VERCEL_GIT_PREVIOUS_SHA"
[ "$VERCEL_GIT_COMMIT_REF" != production ] || exit 1
[ -n "$avant" ] || exit 1
# Le même commit : quelqu'un a demandé un redéploiement, par exemple après avoir changé un réglage.
[ "$avant" != "$(git rev-parse HEAD)" ] || exit 1
git diff --quiet "$avant" HEAD -- . ':(exclude)docs' ':(exclude)caves' ':(exclude).claude' ':(exclude).github' ':(exclude)factory' ':(exclude)*.md' || exit 1
