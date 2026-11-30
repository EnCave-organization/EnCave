#!/usr/bin/env python3
"""Hooks qui lancent la suite de tests (`python3 -m unittest discover -s tests`).

- `lance_tests.py apres-modif` (PostToolUse, Write|Edit) : après chaque modification de code
  ou de test, lance les tests. S'ils sont rouges, code 2 : l'agent voit l'échec tout de suite.
- `lance_tests.py avant-fin` (Stop) : si du code a changé sur la branche et que les tests
  sont rouges, empêche l'agent de terminer son tour (une seule fois, pour éviter une boucle).

Toute erreur inattendue laisse passer : un hook cassé ne doit pas bloquer le travail.
"""
import json
import os
import subprocess
import sys
from pathlib import Path

DOSSIERS = ("scripts/", "tests/", ".claude/hooks/")
DELAI = 120  # secondes


def concerne(chemin_relatif):
    chemin = chemin_relatif.replace("\\", "/")
    return chemin.endswith(".py") and chemin.startswith(DOSSIERS)


def relatif(racine, chemin):
    cible = Path(chemin)
    if not cible.is_absolute():
        return cible.as_posix()
    try:
        return cible.resolve().relative_to(Path(racine).resolve()).as_posix()
    except ValueError:
        return ""


def lancer_tests(racine):
    """(vert, sortie) de la suite de tests du repo."""
    if not (Path(racine) / "tests").is_dir():
        return True, ""
    res = subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests"],
                         cwd=racine, capture_output=True, text=True, timeout=DELAI)
    sortie = (res.stdout + res.stderr).strip()
    return res.returncode == 0, sortie


def resume(sortie, lignes=40):
    return "\n".join(sortie.splitlines()[-lignes:])


def apres_modif(racine, entree):
    """(code de sortie, message) après une écriture."""
    chemin = relatif(racine, entree.get("tool_input", {}).get("file_path", ""))
    if not concerne(chemin):
        return 0, ""
    vert, sortie = lancer_tests(racine)
    if vert:
        return 0, ""
    return 2, f"Tests rouges après la modification de {chemin} :\n{resume(sortie)}"


def fichiers_modifies_git(racine):
    """Fichiers changés sur la branche (commités ou non) par rapport à origin/main."""
    noms = set()
    for commande in (["git", "diff", "--name-only", "origin/main...HEAD"],
                     ["git", "status", "--porcelain", "--untracked-files=all"]):
        res = subprocess.run(commande, cwd=racine, capture_output=True, text=True)
        for ligne in res.stdout.splitlines():
            noms.add(ligne[3:] if commande[1] == "status" else ligne)
    return sorted(n.strip() for n in noms if n.strip())


def avant_fin(racine, entree, fichiers_modifies=None):
    """(bloquer, raison) au moment où l'agent veut finir son tour."""
    if entree.get("stop_hook_active"):
        return False, ""
    if fichiers_modifies is None:
        fichiers_modifies = fichiers_modifies_git(racine)
    if not any(concerne(f) for f in fichiers_modifies):
        return False, ""
    vert, sortie = lancer_tests(racine)
    if vert:
        return False, ""
    return True, f"Tests rouges : corrige avant de finir (studio de dev, docs/studio.md).\n{resume(sortie)}"


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "apres-modif"
    try:
        entree = json.load(sys.stdin)
        racine = os.environ.get("CLAUDE_PROJECT_DIR") or entree.get("cwd") or os.getcwd()
        if mode == "avant-fin":
            bloquer, raison = avant_fin(racine, entree)
            if bloquer:
                print(json.dumps({"decision": "block", "reason": raison}))
            return 0
        code, message = apres_modif(racine, entree)
    except Exception:
        return 0
    if message:
        print(message, file=sys.stderr)
    return code


if __name__ == "__main__":
    sys.exit(main())
