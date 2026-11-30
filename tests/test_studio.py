"""scripts/studio.py : lance le codeur dans une session Claude Code où les hooks sont actifs."""
import tempfile
import unittest
from pathlib import Path

from outils import charger, ecrire

studio = charger("scripts/studio.py")


class TestCommande(unittest.TestCase):
    def setUp(self):
        self.dossier = tempfile.TemporaryDirectory()
        self.r = self.dossier.name
        ecrire(self.r, "docs/specs/001-essai.md", "# 001 · Essai\n")
        ecrire(self.r, ".claude/settings.json", "{}")

    def tearDown(self):
        self.dossier.cleanup()

    def cmd(self, **kw):
        return studio.commande(self.r, "docs/specs/001-essai.md", **kw)

    def test_lance_claude_en_mode_non_interactif_avec_l_agent_codeur(self):
        c = self.cmd()
        self.assertEqual(c[0], "claude")
        self.assertIn("-p", c)
        self.assertEqual(c[c.index("--agent") + 1], "codeur")

    def test_impose_les_hooks_du_repo(self):
        c = self.cmd()
        self.assertEqual(Path(c[c.index("--settings") + 1]), Path(self.r) / ".claude/settings.json")

    def test_consigne_cite_la_spec(self):
        c = self.cmd()
        self.assertIn("docs/specs/001-essai.md", c[c.index("-p") + 1])

    def test_modele_sonnet_par_defaut_et_reglable(self):
        self.assertEqual(self.cmd()[self.cmd().index("--model") + 1], "sonnet")
        c = self.cmd(modele="haiku")
        self.assertEqual(c[c.index("--model") + 1], "haiku")

    def test_shell_limite_aux_tests_et_a_git_en_lecture(self):
        c = self.cmd()
        outils = c[c.index("--allowedTools") + 1]
        self.assertIn("Bash(python3 -m unittest:*)", outils)
        self.assertIn("Bash(python3 scripts/*)", outils)  # forme « :* » refusée en essai réel (30.11.2026)
        self.assertNotIn("Bash(cat", outils)
        self.assertNotIn("Bash(git push", outils)

    def test_spec_absente_refusee(self):
        with self.assertRaises(ValueError):
            studio.commande(self.r, "docs/specs/999-absente.md")

    def test_spec_hors_du_dossier_specs_refusee(self):
        ecrire(self.r, "docs/autre.md", "x")
        with self.assertRaises(ValueError):
            studio.commande(self.r, "docs/autre.md")


if __name__ == "__main__":
    unittest.main()
