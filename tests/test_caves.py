"""scripts/caves.py : index des caves généré depuis les fiches (spec 001)."""
import contextlib
import csv
import io
import tempfile
import unittest
from pathlib import Path

from outils import RACINE, charger, ecrire

caves = charger("scripts/caves.py")

ENTETE = """# Les caves (CRM v0)

> Une ligne par cave.
> Tenu à jour par le script.

"""
TABLEAU_VIDE = "| Cave | Commune | Type | Statut | Avis Google | Œnotourisme | Webshop | Maj |\n|---|---|---|---|---|---|---|---|\n"


def fiche(nom="Cave Test", commune="Fully", type_="vigneron-seul", statut="a-contacter",
          oeno="non", webshop="non", avis="", maj="2026-11-30"):
    return f"""---
nom: {nom}
commune: {commune}
type: {type_}
statut: {statut}
dernier_contact:
oenotourisme: {oeno}
hebergement: non
webshop: {webshop}
avis_google: {avis}
sources_maj: {maj}
---

# {nom}
"""


def faux_repo(tmp, fiches=None, entete=ENTETE):
    """Crée un dossier caves/ avec un README et des fiches {fichier: texte}."""
    ecrire(tmp, "caves/README.md", entete + TABLEAU_VIDE)
    for fichier, texte in (fiches or {}).items():
        ecrire(tmp, f"caves/{fichier}", texte)
    return Path(tmp)


def lancer(racine, *args):
    sortie = io.StringIO()
    with contextlib.redirect_stdout(sortie):
        code = caves.main(list(args), racine)
    return code, sortie.getvalue()


def lignes_cave(racine):
    texte = (Path(racine) / "caves" / "README.md").read_text(encoding="utf-8")
    return [l for l in texte.splitlines() if l.startswith("| [")]


class TestCaves(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.tmp = self._tmp.name

    def test_c1_ligne_type(self):
        gilliard = (RACINE / "caves" / "maison-gilliard-sion.md").read_text(encoding="utf-8")
        racine = faux_repo(self.tmp, {"maison-gilliard-sion.md": gilliard})
        lancer(racine)
        self.assertEqual(lignes_cave(racine), [
            "| [Maison Gilliard](maison-gilliard-sion.md) | Sion | grande-structure (hors cible) "
            "| a-contacter | 4,8 (289) | oui | oui | 30.11.2026 |"])

    def test_c2_valeurs_vides(self):
        vide = fiche(commune="", type_="inconnu", webshop="inconnu", avis="", maj="")
        bof = fiche(nom="Bof", avis="bof")
        racine = faux_repo(self.tmp, {"vide.md": vide, "bof.md": bof})
        lancer(racine)
        l_bof, l_vide = lignes_cave(racine)
        self.assertEqual(l_vide, "| [Cave Test](vide.md) | inconnu | inconnu | a-contacter "
                                 "| inconnu | non | inconnu | inconnu |")
        self.assertIn("| inconnu | non | non | 30.11.2026 |", l_bof)

    def test_c3_type_sans_suffixe(self):
        racine = faux_repo(self.tmp, {
            "a.md": fiche(nom="A", type_="vigneron-seul"),
            "b.md": fiche(nom="B", type_="cave-moyenne")})
        lancer(racine)
        l_a, l_b = lignes_cave(racine)
        self.assertIn("| vigneron-seul |", l_a)
        self.assertIn("| cave-moyenne |", l_b)
        self.assertNotIn("hors cible", l_a + l_b)

    def test_c4_tri(self):
        racine = faux_repo(self.tmp, {
            "z.md": fiche(nom="Zufferey"),
            "d.md": fiche(nom="Domaine des Muses"),
            "e.md": fiche(nom="école de Fully")})
        lancer(racine)
        noms = [l.split("]")[0][3:] for l in lignes_cave(racine)]
        self.assertEqual(noms, ["Domaine des Muses", "école de Fully", "Zufferey"])

    def test_c5_entete_garde(self):
        entete = ENTETE + "Une phrase ajoutée à la main.\n\n"
        racine = faux_repo(self.tmp, {"nouvelle.md": fiche(nom="Nouvelle")}, entete)
        readme = racine / "caves" / "README.md"
        readme.write_text(entete + TABLEAU_VIDE + "| [Vieille](vieille.md) | x | x | x | x | x | x | x |\n",
                          encoding="utf-8")
        lancer(racine)
        texte = readme.read_text(encoding="utf-8")
        self.assertTrue(texte.startswith(entete + "| Cave |"))
        self.assertNotIn("Vieille", texte)
        self.assertIn("[Nouvelle](nouvelle.md)", texte)

    def test_c6_idempotence(self):
        racine = faux_repo(self.tmp, {"a.md": fiche()})
        lancer(racine)
        readme = racine / "caves" / "README.md"
        premier = readme.read_bytes()
        lancer(racine)
        self.assertEqual(readme.read_bytes(), premier)
        self.assertTrue(premier.endswith(b"|\n") and not premier.endswith(b"\n\n"))

    def test_c7_verifier(self):
        racine = faux_repo(self.tmp, {"a.md": fiche()})
        lancer(racine)
        self.assertEqual(lancer(racine, "--verifier")[0], 0)
        ecrire(racine, "caves/a.md", fiche(statut="contactee"))
        readme = racine / "caves" / "README.md"
        avant = readme.read_bytes()
        code, sortie = lancer(racine, "--verifier")
        self.assertEqual(code, 1)
        self.assertIn("pas à jour", sortie)
        self.assertEqual(readme.read_bytes(), avant)
        lancer(racine)
        self.assertEqual(lancer(racine, "--verifier")[0], 0)

    def test_c8_csv(self):
        gilliard = (RACINE / "caves" / "maison-gilliard-sion.md").read_text(encoding="utf-8")
        racine = faux_repo(self.tmp, {"maison-gilliard-sion.md": gilliard})
        readme = racine / "caves" / "README.md"
        avant = readme.read_bytes()
        lancer(racine, "--csv")
        with open(racine / "caves" / "caves.csv", encoding="utf-8", newline="") as f:
            lignes = f.read().splitlines()
        self.assertEqual(lignes[0], "fichier,nom,commune,type,statut,dernier_contact,"
                                    "oenotourisme,hebergement,webshop,avis_google,sources_maj")
        self.assertEqual(list(csv.reader([lignes[1]]))[0], [
            "maison-gilliard-sion.md", "Maison Gilliard", "Sion", "grande-structure", "a-contacter",
            "", "oui", "non", "oui", "4.8/5 (289 avis, 30.11.2026)", "2026-11-30"])
        self.assertEqual(readme.read_bytes(), avant)

    def test_c9_reutilisation_et_dependances(self):
        source = (RACINE / "scripts" / "caves.py").read_text(encoding="utf-8")
        self.assertIn("from verifier import frontmatter", source)
        self.assertNotIn("re.match", source)
        stdlib = {"argparse", "csv", "re", "sys", "unicodedata", "pathlib", "verifier", "__future__"}
        importes = {l.split()[1].split(".")[0] for l in source.splitlines()
                    if l.startswith(("import ", "from "))}
        self.assertLessEqual(importes, stdlib)


if __name__ == "__main__":
    unittest.main()
