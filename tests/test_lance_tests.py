"""Hooks qui lancent les tests : après chaque modif de code, et avant de finir un tour."""
import tempfile
import unittest

from outils import charger, ecrire

lance = charger(".claude/hooks/lance_tests.py")

TEST_VERT = "import unittest\nclass T(unittest.TestCase):\n    def test_ok(self):\n        self.assertTrue(True)\n"
TEST_ROUGE = "import unittest\nclass T(unittest.TestCase):\n    def test_ko(self):\n        self.assertEqual(1, 2)\n"


class TestConcerne(unittest.TestCase):
    def test_code_concerne(self):
        for chemin in ["scripts/caves.py", "tests/test_caves.py", ".claude/hooks/garde_tests.py"]:
            self.assertTrue(lance.concerne(chemin), chemin)

    def test_reste_ignore(self):
        for chemin in ["docs/progression.md", "caves/README.md", "autre/x.py", ".claude/settings.json"]:
            self.assertFalse(lance.concerne(chemin), chemin)


class TestLancer(unittest.TestCase):
    def test_suite_verte(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_VERT)
            ok, _ = lance.lancer_tests(racine)
            self.assertTrue(ok)

    def test_suite_rouge(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            ok, sortie = lance.lancer_tests(racine)
            self.assertFalse(ok)
            self.assertIn("FAILED", sortie)

    def test_sans_dossier_tests(self):
        with tempfile.TemporaryDirectory() as racine:
            ok, _ = lance.lancer_tests(racine)
            self.assertTrue(ok)


class TestApresModif(unittest.TestCase):
    def test_rouge_apres_modif_de_code(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            code, message = lance.apres_modif(racine, {"tool_input": {"file_path": f"{racine}/scripts/a.py"}})
            self.assertEqual(code, 2)
            self.assertIn("Tests rouges", message)

    def test_vert_apres_modif_de_code(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_VERT)
            code, _ = lance.apres_modif(racine, {"tool_input": {"file_path": f"{racine}/scripts/a.py"}})
            self.assertEqual(code, 0)

    def test_modif_de_doc_ne_lance_rien(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            code, _ = lance.apres_modif(racine, {"tool_input": {"file_path": f"{racine}/docs/a.md"}})
            self.assertEqual(code, 0)


class TestAvantFin(unittest.TestCase):
    def test_bloque_si_rouge_et_code_modifie(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            bloque, raison = lance.avant_fin(racine, {"stop_hook_active": False}, fichiers_modifies=["scripts/a.py"])
            self.assertTrue(bloque)
            self.assertIn("Tests rouges", raison)

    def test_laisse_finir_si_deja_relance(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            bloque, _ = lance.avant_fin(racine, {"stop_hook_active": True}, fichiers_modifies=["scripts/a.py"])
            self.assertFalse(bloque)

    def test_laisse_finir_si_aucun_code_modifie(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_ROUGE)
            bloque, _ = lance.avant_fin(racine, {"stop_hook_active": False}, fichiers_modifies=["caves/x.md"])
            self.assertFalse(bloque)

    def test_laisse_finir_si_vert(self):
        with tempfile.TemporaryDirectory() as racine:
            ecrire(racine, "tests/test_a.py", TEST_VERT)
            bloque, _ = lance.avant_fin(racine, {"stop_hook_active": False}, fichiers_modifies=["scripts/a.py"])
            self.assertFalse(bloque)


if __name__ == "__main__":
    unittest.main()
