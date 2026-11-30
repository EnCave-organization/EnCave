#!/usr/bin/env python3
"""Lance le codeur du studio de dev sur une spec, dans une session Claude Code où les hooks sont actifs.

Pourquoi ce lanceur : dans les threads cloud, les hooks de `.claude/settings.json` ne sont pas
chargés (constaté le 30.11.2026, voir D-021). On lance donc le codeur en session non interactive
(`claude -p`) en lui passant explicitement ces réglages avec `--settings` : les hooks
« tests d'abord » s'appliquent alors à coup sûr.

Usage : python3 scripts/studio.py docs/specs/001-nom.md [--modele sonnet]
"""
import argparse
import subprocess
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

# Le codeur écrit par Write/Edit (contrôlés par les hooks) ; le shell ne sert qu'à lancer les tests et à lire git.
OUTILS = " ".join([
    "Read", "Glob", "Grep", "Write", "Edit",
    "Bash(python3 -m unittest:*)", "Bash(python3 scripts/verifier.py)",
    "Bash(git status:*)", "Bash(git diff:*)", "Bash(git log:*)", "Bash(ls:*)",
])

CONSIGNE = (
    "Implémente la spec {spec} en suivant ta méthode : tests d'abord (rouges), puis le code minimal "
    "(vert), puis relecture. Termine par la liste des fichiers changés et la sortie finale de "
    "`python3 -m unittest discover -s tests`."
)


def commande(racine, spec, modele="sonnet"):
    """Liste d'arguments de la commande `claude` qui lance le codeur sur `spec`."""
    racine = Path(racine)
    chemin = (racine / spec).resolve()
    specs = (racine / "docs" / "specs").resolve()
    if specs not in chemin.parents:
        raise ValueError(f"La spec doit être dans docs/specs/ : {spec}")
    if not chemin.is_file():
        raise ValueError(f"Spec introuvable : {spec}")
    relatif = chemin.relative_to(racine.resolve()).as_posix()
    return [
        "claude", "-p", CONSIGNE.format(spec=relatif),
        "--agent", "codeur",
        "--settings", str(racine / ".claude" / "settings.json"),
        "--model", modele,
        "--permission-mode", "acceptEdits",
        "--allowedTools", OUTILS,
        "--output-format", "text",
    ]


def main():
    parser = argparse.ArgumentParser(description="Lance le codeur du studio de dev sur une spec.")
    parser.add_argument("spec", help="chemin de la spec, ex. docs/specs/001-index-caves.md")
    parser.add_argument("--modele", default="sonnet", help="modèle du codeur (sonnet par défaut)")
    args = parser.parse_args()
    try:
        cmd = commande(RACINE, args.spec, args.modele)
    except ValueError as e:
        print(e, file=sys.stderr)
        return 1
    return subprocess.run(cmd, cwd=RACINE).returncode


if __name__ == "__main__":
    sys.exit(main())
