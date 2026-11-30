"""Outils partagés par les tests : charger un module par son chemin, créer un faux repo."""
import importlib.util
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent


def charger(chemin_relatif):
    """Charge un fichier Python du repo comme module (ex. « .claude/hooks/garde_tests.py »)."""
    chemin = RACINE / chemin_relatif
    spec = importlib.util.spec_from_file_location(chemin.stem, chemin)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def ecrire(racine, chemin_relatif, texte=""):
    """Écrit un fichier (et ses dossiers) dans un faux repo de test."""
    chemin = Path(racine) / chemin_relatif
    chemin.parent.mkdir(parents=True, exist_ok=True)
    chemin.write_text(texte, encoding="utf-8")
    return chemin
