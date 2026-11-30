"""scripts/depenses.py : journal des dépenses et contrôle du seuil de 10 $ (spec 002)."""
import contextlib
import io
import tempfile
import unittest
from decimal import Decimal
from pathlib import Path

from outils import RACINE, charger, ecrire

depenses = charger("scripts/depenses.py")

ENTETE_TABLEAU = "| Date | Tâche | Outil | Appels | Coût USD | Accord de Sam |"
DEBUT = (
    "---\ntype: registre\nmaj: 2026-11-30\n---\n\n"
    "Journal en ajout seulement.\n\n"
    + ENTETE_TABLEAU + "\n|---|---|---|---|---|---|\n"
)


def ligne(tache="T", cout="1", appels="1", date="30.11.2026", accord=""):
    return f"| {date} | {tache} | Treg | {appels} | {cout} | {accord} |"


def faire_repo(tmp, lignes, debut=DEBUT):
    ecrire(tmp, "docs/depenses.md", debut + "".join(l + "\n" for l in lignes))
    return Path(tmp)


def lancer(racine, *args):
    sortie = io.StringIO()
    with contextlib.redirect_stdout(sortie):
        code = depenses.main(list(args), racine)
    return code, sortie.getvalue()


def numero_ligne(racine, fragment):
    """Numéro (à partir de 1) de la première ligne du journal qui contient le fragment."""
    texte = (Path(racine) / "docs" / "depenses.md").read_text(encoding="utf-8")
    for n, l in enumerate(texte.splitlines(), 1):
        if fragment in l:
            return n
    raise AssertionError(fragment)


class TestDepenses(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name

    def test_c1_resume_trie(self):
        racine = faire_repo(self.tmp, [
            ligne("Fiche X", "0,003", "2"),
            ligne("Veille avis", "4,5", "1", date="01.12.2026"),
            ligne("Veille avis", "8", "2", date="02.12.2026"),
        ])
        code, sortie = lancer(racine)
        self.assertEqual(code, 0)
        positions = [sortie.index(t) for t in (
            "Total général : 12,503 USD",
            "- Veille avis : 12,5 USD (3 appels)",
            "- Fiche X : 0,003 USD (2 appels)")]
        self.assertEqual(positions, sorted(positions))

    def test_c2_virgule_ou_point(self):
        racine = faire_repo(self.tmp, [ligne("T", "0,003"), ligne("T", "0.002")])
        _, sortie = lancer(racine)
        self.assertIn("- T : 0,005 USD (2 appels)", sortie)
        for mauvais in ("1e1", "nan", "-1"):
            with self.subTest(mauvais=mauvais):
                r = faire_repo(self.tmp, [ligne("T", mauvais)])
                code, sortie = lancer(r, "--verifier")
                self.assertEqual(code, 1)
                self.assertIn(f"coût illisible « {mauvais} »", sortie)

    def test_c3_seuil_strict(self):
        racine = faire_repo(self.tmp, [ligne("T", "4,5"), ligne("T", "5.5")])
        code, sortie = lancer(racine, "--verifier")
        self.assertEqual((code, sortie.strip()), (0, "Dépenses : OK"))
        racine = faire_repo(self.tmp, [ligne("T", "4,5"), ligne("T", "5.5"), ligne("T", "0,01")])
        code, sortie = lancer(racine, "--verifier")
        self.assertEqual(code, 1)
        self.assertIn("Dépenses : ÉCHEC", sortie)
        self.assertIn("- Tâche « T » : 10,01 USD cumulés, au-dessus de 10 USD, sans accord de Sam "
                      "(remplir « Accord de Sam » sur une de ses lignes).", sortie)

    def test_c4_accord_sur_une_ligne_suffit(self):
        racine = faire_repo(self.tmp, [
            ligne("T", "4,5"), ligne("T", "5.5", accord="oui, PR #12"), ligne("T", "0,01")])
        code, sortie = lancer(racine, "--verifier")
        self.assertEqual((code, sortie.strip()), (0, "Dépenses : OK"))
        racine = faire_repo(self.tmp, [
            ligne("A", "11", accord="oui"), ligne("B", "12")])
        code, sortie = lancer(racine, "--verifier")
        self.assertEqual(code, 1)
        self.assertIn("Tâche « B »", sortie)
        self.assertNotIn("Tâche « A »", sortie)

    def test_c5_lignes_illisibles(self):
        cas = [
            ("date", ligne(date="31.02.2026"), "date"),
            ("appels texte", ligne(appels="deux"), "appels"),
            ("appels décimal", ligne(appels="1,5"), "appels"),
            ("appels négatif", ligne(appels="-1"), "appels"),
            ("coût texte", ligne(cout="abc"), "coût"),
            ("coût négatif", ligne(cout="-0,5"), "coût"),
            ("coût nan", ligne(cout="nan"), "coût"),
            ("coût scientifique", ligne(cout="1e1"), "coût"),
            ("tâche vide", ligne(tache=""), "tâche vide"),
            ("cellules", "| 30.11.2026 | T | Treg | 1 |", "nombre de cellules"),
        ]
        for nom, mauvaise, mot in cas:
            with self.subTest(nom):
                racine = faire_repo(self.tmp, [ligne("Bonne", "1"), mauvaise])
                attendu = numero_ligne(racine, mauvaise)
                code, sortie = lancer(racine, "--verifier")
                self.assertEqual(code, 1)
                self.assertIn("Dépenses : ÉCHEC", sortie)
                self.assertIn(f"- Ligne {attendu} : {mot}", sortie)
                # Sans option : avertissement, exclue des totaux, code 0.
                code, sortie = lancer(racine)
                self.assertEqual(code, 0)
                self.assertIn("Total général : 1 USD", sortie)
                self.assertIn(f"Ligne {attendu}", sortie)

    def test_c6_cas_limites_du_journal(self):
        racine = faire_repo(self.tmp, [])
        code, sortie = lancer(racine)
        self.assertEqual(code, 0)
        self.assertIn("Total général : 0 USD", sortie)
        self.assertIn("Aucune dépense.", sortie)
        self.assertEqual(lancer(racine, "--verifier")[0], 0)
        with tempfile.TemporaryDirectory() as vide:
            code, sortie = lancer(Path(vide), "--verifier")
            self.assertEqual(code, 1)
            self.assertIn("Dépenses : ÉCHEC", sortie)
            self.assertIn("- docs/depenses.md est manquant", sortie)

    def test_c7_journal_reel(self):
        texte = (RACINE / "docs" / "depenses.md").read_text(encoding="utf-8")
        self.assertIn("type: registre", texte)
        self.assertIn("maj:", texte)
        self.assertIn(ENTETE_TABLEAU, texte)
        self.assertIn("| 30.11.2026 | Fiche Maison Gilliard | Treg (google.serp.maps + "
                      "google.maps.reviews) | 2 | 0,003 | |", texte)
        code, sortie = lancer(RACINE)
        self.assertEqual(code, 0)
        # Le total attendu est recalculé depuis le fichier : il évolue avec le journal.
        lignes = [l for l in texte.splitlines() if l.startswith("|")]
        debut = next(i for i, l in enumerate(lignes) if l.startswith("| Date"))
        total = Decimal(0)
        for l in lignes[debut + 2:]:
            cellules = [c.strip() for c in l.strip("|").split("|")]
            total += Decimal(cellules[4].replace(",", "."))
        attendu = format(total.normalize(), "f").replace(".", ",")
        self.assertIn(f"Total général : {attendu} USD", sortie)
        self.assertIn("- Fiche Maison Gilliard : 0,003 USD (2 appels)", sortie)
        self.assertEqual(lancer(RACINE, "--verifier")[0], 0)

    def test_c8_constante_dependances_ci(self):
        self.assertEqual(depenses.SEUIL_USD, Decimal("10"))
        source = (RACINE / "scripts" / "depenses.py").read_text(encoding="utf-8")
        self.assertEqual(source.count("10"), source.count('Decimal("10")'))
        self.assertEqual(source.count('Decimal("10")'), 1)
        for l in source.splitlines():
            if l.startswith(("import ", "from ")):
                nom = l.split()[1].split(".")[0]
                self.assertIn(nom, {"decimal", "re", "sys", "datetime", "pathlib"}, l)
        ci = (RACINE / ".github" / "workflows" / "verifier.yml").read_text(encoding="utf-8")
        self.assertIn("python3 scripts/depenses.py --verifier", ci)

    def test_c9_agent_treg(self):
        treg = (RACINE / ".claude" / "agents" / "treg.md").read_text(encoding="utf-8")
        etapes = {l[:2]: l for l in treg.splitlines() if l[:2] in ("4.", "6.")}
        self.assertIn("python3 scripts/depenses.py", etapes["4."] + treg.split("4. ")[1].split("5. ")[0])
        self.assertIn("| Date (JJ.MM.AAAA) | Tâche | Outil | Appels | Coût USD | Accord de Sam |",
                      treg.split("6. ")[1].split("7. ")[0])


if __name__ == "__main__":
    unittest.main()
