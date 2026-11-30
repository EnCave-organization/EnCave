"""Hook « tests d'abord » : on n'écrit pas de code sans son fichier de test."""
import json
import subprocess
import sys
import tempfile
import unittest

from outils import RACINE, charger, ecrire

garde = charger(".claude/hooks/garde_tests.py")
HOOK = RACINE / ".claude/hooks/garde_tests.py"


class TestAttendu(unittest.TestCase):
    def test_script_demande_son_test(self):
        self.assertEqual(garde.test_attendu("scripts/caves.py"), "tests/test_caves.py")

    def test_hook_demande_son_test(self):
        self.assertEqual(garde.test_attendu(".claude/hooks/lance_tests.py"), "tests/test_lance_tests.py")

    def test_fichiers_libres(self):
        for chemin in ["tests/test_caves.py", "tests/outils.py", "docs/progression.md",
                       "caves/maison-gilliard-sion.md", "scripts/__init__.py", "scripts/notes.md"]:
            self.assertIsNone(garde.test_attendu(chemin), chemin)


class TestDecision(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.TemporaryDirectory()
        self.racine = self.dossier.name

    def tearDown(self):
        self.dossier.cleanup()

    def test_refuse_sans_test(self):
        ok, message = garde.decider(self.racine, f"{self.racine}/scripts/caves.py")
        self.assertFalse(ok)
        self.assertIn("tests/test_caves.py", message)

    def test_accepte_avec_test(self):
        ecrire(self.racine, "tests/test_caves.py", "import unittest\n")
        ok, _ = garde.decider(self.racine, f"{self.racine}/scripts/caves.py")
        self.assertTrue(ok)

    def test_chemin_relatif_accepte(self):
        ok, _ = garde.decider(self.racine, "scripts/caves.py")
        self.assertFalse(ok)

    def test_hors_du_repo_libre(self):
        ok, _ = garde.decider(self.racine, "/tmp/ailleurs/scripts/caves.py")
        self.assertTrue(ok)

    def test_markdown_libre(self):
        ok, _ = garde.decider(self.racine, f"{self.racine}/docs/specs/001-index.md")
        self.assertTrue(ok)


class TestCommeUnHook(unittest.TestCase):
    """Le hook tel que Claude Code l'appelle : JSON sur l'entrée standard, code 2 = refus."""

    def lancer(self, racine, chemin):
        entree = json.dumps({"tool_name": "Write", "tool_input": {"file_path": chemin}, "cwd": racine})
        return subprocess.run([sys.executable, str(HOOK)], input=entree, text=True,
                              capture_output=True, env={"CLAUDE_PROJECT_DIR": racine})

    def test_code_2_et_explication(self):
        with tempfile.TemporaryDirectory() as racine:
            res = self.lancer(racine, f"{racine}/scripts/caves.py")
            self.assertEqual(res.returncode, 2)
            self.assertIn("Tests d'abord", res.stderr)

    def test_code_0_si_test_present(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_caves.py")
            res = self.lancer(racine, f"{racine}/scripts/caves.py")
            self.assertEqual(res.returncode, 0)

    def test_entree_illisible_ne_bloque_pas(self):
        res = subprocess.run([sys.executable, str(HOOK)], input="pas du json", text=True, capture_output=True)
        self.assertEqual(res.returncode, 0)


if __name__ == "__main__":
    unittest.main()
