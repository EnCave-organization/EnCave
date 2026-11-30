#!/usr/bin/env python3
"""Hook PreToolUse (Write|Edit) : « tests d'abord ».

Refuse d'écrire ou de modifier du code (`scripts/x.py`, `.claude/hooks/x.py`)
tant que son fichier de test `tests/test_x.py` n'existe pas.
Code de sortie 2 = refus ; Claude Code montre alors le message (stderr) à l'agent.
Toute erreur inattendue laisse passer (code 0) : un hook cassé ne doit pas bloquer le travail.
"""
import json
import os
import sys
from pathlib import Path

DOSSIERS_DE_CODE = ("scripts/", ".claude/hooks/")


def test_attendu(chemin_relatif):
    """Fichier de test exigé pour ce chemin, ou None si le fichier est libre."""
    chemin = chemin_relatif.replace("\\", "/")
    if not chemin.startswith(DOSSIERS_DE_CODE) or not chemin.endswith(".py"):
        return None
    dossier = next(d for d in DOSSIERS_DE_CODE if chemin.startswith(d))
    nom = chemin[len(dossier):]
    if "/" in nom or nom == "__init__.py":  # sous-dossiers et paquets : hors règle
        return None
    return f"tests/test_{nom}"


def decider(racine, chemin):
    """(autorisé, message) pour une écriture sur `chemin` (absolu ou relatif à `racine`)."""
    racine = Path(racine).resolve()
    cible = Path(chemin)
    if not cible.is_absolute():
        cible = racine / cible
    try:
        relatif = cible.resolve().relative_to(racine).as_posix()
    except ValueError:
        return True, ""
    attendu = test_attendu(relatif)
    if attendu is None or (racine / attendu).exists():
        return True, ""
    return False, (
        f"Tests d'abord : écris d'abord {attendu} (il doit échouer), puis seulement {relatif}. "
        "Règle du studio de dev, voir docs/studio.md."
    )


def main():
    try:
        entree = json.load(sys.stdin)
        chemin = entree.get("tool_input", {}).get("file_path", "")
        racine = os.environ.get("CLAUDE_PROJECT_DIR") or entree.get("cwd") or os.getcwd()
        if not chemin:
            return 0
        ok, message = decider(racine, chemin)
    except Exception:
        return 0
    if ok:
        return 0
    print(message, file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
