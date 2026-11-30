"""scripts/verifier.py : les contrôles lancés par la CI."""
import tempfile
import unittest

from outils import RACINE, charger, ecrire

verifier = charger("scripts/verifier.py")

FICHE_OK = """---
nom: Cave Test
commune: Fully
type: vigneron-seul
statut: a-contacter
dernier_contact:
oenotourisme: inconnu
hebergement: inconnu
webshop: non
avis_google: inconnu
sources_maj: 2026-11-30
---

# Cave Test

## Sources
- https://exemple.ch
"""
INDEX_OK = "| [Cave Test](cave-test-fully.md) |\n"
DECISIONS_OK = "## D-001 · a\n## D-002 · b\n"


class TestFiches(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.TemporaryDirectory()
        self.r = self.dossier.name

    def tearDown(self):
        self.dossier.cleanup()

    def test_fiche_valide(self):
        ecrire(self.r, "caves/cave-test-fully.md", FICHE_OK)
        ecrire(self.r, "caves/README.md", INDEX_OK)
        self.assertEqual(verifier.verifier_fiches(self.r), [])

    def test_fiche_absente_de_l_index(self):
        ecrire(self.r, "caves/cave-test-fully.md", FICHE_OK)
        ecrire(self.r, "caves/README.md", "vide\n")
        self.assertTrue(any("absente de l'index" in e for e in verifier.verifier_fiches(self.r)))

    def test_valeur_interdite(self):
        ecrire(self.r, "caves/cave-test-fully.md", FICHE_OK.replace("webshop: non", "webshop: peut-etre"))
        ecrire(self.r, "caves/README.md", INDEX_OK)
        self.assertTrue(any("webshop" in e for e in verifier.verifier_fiches(self.r)))

    def test_fiche_sans_source(self):
        ecrire(self.r, "caves/cave-test-fully.md", FICHE_OK.replace("- https://exemple.ch", "- rien"))
        ecrire(self.r, "caves/README.md", INDEX_OK)
        self.assertTrue(any("Sources" in e for e in verifier.verifier_fiches(self.r)))


class TestDecisions(unittest.TestCase):
    def test_suite_correcte(self):
        with tempfile.TemporaryDirectory() as r:
            ecrire(r, "docs/decisions.md", DECISIONS_OK)
            self.assertEqual(verifier.verifier_decisions(r), [])

    def test_doublon(self):
        with tempfile.TemporaryDirectory() as r:
            ecrire(r, "docs/decisions.md", DECISIONS_OK + "## D-002 · c\n")
            self.assertTrue(any("deux fois" in e for e in verifier.verifier_decisions(r)))


class TestScriptsTestes(unittest.TestCase):
    """Filet de la CI derrière le hook « tests d'abord » : chaque script a son test."""

    def test_script_sans_test(self):
        with tempfile.TemporaryDirectory() as r:
            ecrire(r, "scripts/outil.py", "print(1)\n")
            erreurs = verifier.verifier_tests_presents(r)
            self.assertEqual(len(erreurs), 1)
            self.assertIn("tests/test_outil.py", erreurs[0])

    def test_script_et_hook_avec_tests(self):
        with tempfile.TemporaryDirectory() as r:
            ecrire(r, "scripts/outil.py")
            ecrire(r, "tests/test_outil.py")
            ecrire(r, ".claude/hooks/garde.py")
            ecrire(r, "tests/test_garde.py")
            self.assertEqual(verifier.verifier_tests_presents(r), [])

    def test_hook_sans_test(self):
        with tempfile.TemporaryDirectory() as r:
            ecrire(r, ".claude/hooks/garde.py")
            self.assertEqual(len(verifier.verifier_tests_presents(r)), 1)


class TestLeVraiRepo(unittest.TestCase):
    """Le repo lui-même doit passer tous les contrôles."""

    def test_repo_propre(self):
        self.assertEqual(verifier.tout_verifier(RACINE), [])


if __name__ == "__main__":
    unittest.main()
