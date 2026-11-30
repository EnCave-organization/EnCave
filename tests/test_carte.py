"""scripts/carte.py : carte des caves et de leurs besoins (spec 004)."""
import contextlib
import csv
import io
import tempfile
import unittest
from pathlib import Path

from outils import RACINE, charger

carte = charger("scripts/carte.py")

COLONNES = ["slug", "nom", "commune", "hectares", "nb_vins", "oenotourisme", "certifications",
            "associations", "capacite", "langues", "site", "facebook", "instagram", "source", "releve"]
URL = "https://swisswinevalais.ch/deguster/caves/"

# slug, nom, commune, hectares, site, facebook, instagram, langues, oenotourisme, releve
REGISTRE = [
    ("a", "Zufferey A", "Fully", "3", "http://a.ch", "", "", "FR", "Visite de cave", "2026-11-30"),
    ("b", "Domaine B", "Fully", "5.2", "", "http://fb/b", "", "FR / DE", "", "2026-11-29"),
    ("c", "Cave C", "Salquenen", "20", "http://c.ch", "http://fb/c", "", "FR / DE", "", "2026-11-29"),
    ("d", "école D", "Sion", "20.5", "", "", "", "", "Visite", "2026-11-29"),
    ("e", "Zèbre E", "Fully", "", "http://e.ch", "http://fb/e", "http://ig/e", "DE", "", "2026-11-29"),
    ("f", "Cave F", "Atlantide", "5", "http://f.ch", "", "", "FR", "", "2026-11-29"),
    ("g", "Écluse G", "Fully", "4.5", "http://g.ch", "http://fb/g", "", "FR / DE", "", "2026-11-29"),
    ("h", "Cave H", "Fully", "10", "http://h.ch", "http://fb/h", "http://ig/h", "FR / DE", "", "2026-11-29"),
]


def ligne_registre(slug, nom, commune, hectares, site, fb, ig, langues, oeno, releve):
    ligne = dict.fromkeys(COLONNES, "")
    ligne.update(slug=slug, nom=nom, commune=commune, hectares=hectares, site=site, facebook=fb,
                 instagram=ig, langues=langues, oenotourisme=oeno, releve=releve,
                 source=f"{URL}{slug}/")
    return ligne


def ecrire_registre(racine, lignes):
    chemin = Path(racine) / "caves" / "registre.csv"
    chemin.parent.mkdir(parents=True, exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLONNES)
        w.writeheader()
        w.writerows(lignes)
    return chemin


def registre_test(racine, lignes=None):
    lignes = REGISTRE if lignes is None else lignes
    ecrire_registre(racine, [ligne_registre(*l) for l in lignes])
    return Path(racine)


def lancer(racine, *args):
    sortie, erreur = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(sortie), contextlib.redirect_stderr(erreur):
        code = carte.main(list(args), racine)
    return code, sortie.getvalue(), erreur.getvalue()


def lignes_apres(texte, entete):
    """Lignes de tableau qui suivent la ligne d'en-tête donnée (et sa ligne |---|)."""
    lignes = texte.splitlines()
    debut = lignes.index(entete) + 2
    fin = debut
    while fin < len(lignes) and lignes[fin].startswith("|"):
        fin += 1
    return lignes[debut:fin]


class TestCarte(unittest.TestCase):
    def setUp(self):
        self._tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self._tmp.cleanup)
        self.racine = registre_test(self._tmp.name)

    def generer(self, racine=None):
        with contextlib.redirect_stderr(io.StringIO()):
            return carte.generer(racine or self.racine)

    def test_c1_region(self):
        self.assertEqual(carte.region("Fully"), "Bas-Valais")
        self.assertEqual(carte.region("Salquenen"), "Haut-Valais")
        self.assertEqual(carte.region("Sion"), "Valais central")
        self.assertEqual(carte.region("Ollon"), "Hors Valais")
        self.assertEqual(carte.region("Atlantide"), "Région inconnue")
        self.assertEqual(carte.region(""), "Région inconnue")
        self.assertEqual(carte.region(" Fully "), "Bas-Valais")

    def test_c2_taille(self):
        attendu = {"5": "petite", "5.2": "moyenne", "20": "moyenne", "20.5": "grande",
                   "": "inconnue", "abc": "inconnue"}
        for valeur, taille in attendu.items():
            self.assertEqual(carte.taille(valeur), taille, valeur)

    def test_c3_commune_inconnue(self):
        texte = self.generer()
        erreur = io.StringIO()
        with contextlib.redirect_stderr(erreur):
            carte.generer(self.racine)
        self.assertEqual(erreur.getvalue().count("Commune inconnue : Atlantide"), 1)
        self.assertEqual(erreur.getvalue().count("Commune inconnue"), 1)
        lignes = lignes_apres(texte, "| Région | Caves | Petites | Moyennes | Grandes | Taille inconnue "
                                     "| Sans site | Sans réseaux | Sans allemand | Œnotourisme |")
        self.assertTrue(any(l.startswith("| Région inconnue | 1 |") for l in lignes))

    def test_c4_signaux(self):
        par_slug = {l[0]: ligne_registre(*l) for l in REGISTRE}
        self.assertEqual(carte.signaux(par_slug["a"]), ["sans réseaux", "sans allemand", "œnotourisme"])
        self.assertEqual(carte.signaux(par_slug["b"]), ["sans site"])
        self.assertEqual(carte.signaux(par_slug["d"]),
                         ["sans site", "sans réseaux", "sans allemand", "œnotourisme"])
        self.assertEqual(carte.signaux(par_slug["h"]), [])

    def test_c5_entete(self):
        texte = self.generer()
        self.assertTrue(texte.startswith(
            "---\ntype: carte\nsource: caves/registre.csv\nreleve: 2026-11-30\n---\n\n"
            "# Carte des caves du Valais\n"))
        self.assertIn("python3 scripts/carte.py", texte)
        self.assertIn("https://swisswinevalais.ch/deguster/caves/", texte)
        positions = [texte.index(t) for t in ("## Vue d'ensemble", "## Communes",
                                              "## Besoins probables (hypothèses)", "## Premières cibles")]
        self.assertEqual(positions, sorted(positions))

    def test_c6_vue_d_ensemble(self):
        lignes = lignes_apres(self.generer(),
                              "| Région | Caves | Petites | Moyennes | Grandes | Taille inconnue "
                              "| Sans site | Sans réseaux | Sans allemand | Œnotourisme |")
        self.assertEqual(lignes, [
            "| Bas-Valais | 5 | 2 | 2 | 0 | 1 | 1 | 1 | 1 | 1 |",
            "| Valais central | 1 | 0 | 0 | 1 | 0 | 1 | 1 | 1 | 1 |",
            "| Haut-Valais | 1 | 0 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |",
            "| Région inconnue | 1 | 1 | 0 | 0 | 0 | 0 | 1 | 1 | 0 |",
            "| **Total** | **8** | **3** | **3** | **1** | **1** | **2** | **3** | **3** | **2** |"])

    def test_c7_communes(self):
        lignes = lignes_apres(self.generer(), "| Commune | Région | Caves |")
        self.assertEqual(lignes, ["| Fully | Bas-Valais | 5 |", "| Autres communes (3) | | 3 |"])
        # Égalité à 5 caves : ordre par nom, Fully avant Sion.
        with tempfile.TemporaryDirectory() as tmp:
            sion = [(f"s{i}", f"S{i}", "Sion", "3", "", "", "", "FR", "", "2026-11-30") for i in range(5)]
            fully = [(f"f{i}", f"F{i}", "Fully", "3", "", "", "", "FR", "", "2026-11-30") for i in range(5)]
            racine = registre_test(tmp, sion + fully)
            with contextlib.redirect_stderr(io.StringIO()):
                texte = carte.generer(racine)
            lignes = lignes_apres(texte, "| Commune | Région | Caves |")
            self.assertEqual(lignes[:2], ["| Fully | Bas-Valais | 5 |", "| Sion | Valais central | 5 |"])
            self.assertTrue(lignes[2].startswith("| Autres communes (0)"))
            self.assertEqual(len(lignes), 3)

    def test_c8_besoins(self):
        texte = self.generer()
        debut = texte.index("## Besoins probables (hypothèses)")
        fin = texte.index("## Premières cibles")
        lignes = [l for l in texte[debut:fin].splitlines() if l.startswith("- ")]
        self.assertEqual(lignes, [
            "- sans site : 2 caves sur 8 (25 %) → présence en ligne de base",
            "- sans réseaux : 3 caves sur 8 (38 %) → réseaux sociaux",
            "- sans allemand : 3 caves sur 8 (38 %) → contenu et accueil en allemand",
            "- œnotourisme : 2 caves sur 8 (25 %) → réservations et suivi des visiteurs"])

    def test_c9_cibles_et_tri(self):
        lignes = lignes_apres(self.generer(), "| Cave | Commune | Ha | Signaux |")
        self.assertEqual(lignes, [
            f"| [Écluse G]({URL}g/) | Fully | 4,5 | — |",
            f"| [Zufferey A]({URL}a/) | Fully | 3 | sans réseaux, sans allemand, œnotourisme |",
            f"| [Cave F]({URL}f/) | Atlantide | 5 | sans réseaux, sans allemand |"])

    def test_c10_idempotence_et_fin_de_fichier(self):
        premier = self.generer()
        self.assertEqual(self.generer(), premier)
        self.assertTrue(premier.endswith("\n") and not premier.endswith("\n\n"))
        with tempfile.TemporaryDirectory() as tmp:
            racine = registre_test(tmp, list(reversed(REGISTRE)))
            self.assertEqual(self.generer(racine), premier)

    def test_c11_ecriture(self):
        code, sortie, _ = lancer(self.racine)
        self.assertEqual(code, 0)
        self.assertIn("Carte : 8 caves, 3 premières cibles", sortie)
        fichier = self.racine / "docs" / "carte-caves.md"
        self.assertEqual(fichier.read_text(encoding="utf-8"), self.generer())

    def test_c12_verifier(self):
        fichier = self.racine / "docs" / "carte-caves.md"
        code, _, _ = lancer(self.racine, "--verifier")
        self.assertEqual(code, 1)
        self.assertFalse(fichier.exists())
        lancer(self.racine)
        code, sortie, _ = lancer(self.racine, "--verifier")
        self.assertEqual((code, "Carte : OK" in sortie), (0, True))
        modifie = [("a", "Zufferey A", "Fully", "8") + REGISTRE[0][4:]] + REGISTRE[1:]
        registre_test(self.racine, modifie)
        avant = fichier.read_bytes()
        code, sortie, _ = lancer(self.racine, "--verifier")
        self.assertEqual(code, 1)
        self.assertIn("Carte : pas à jour", sortie)
        self.assertIn("python3 scripts/carte.py", sortie)
        self.assertEqual(fichier.read_bytes(), avant)
        lancer(self.racine)
        code, sortie, _ = lancer(self.racine, "--verifier")
        self.assertEqual((code, "Carte : OK" in sortie), (0, True))

    def test_c13_registre_absent(self):
        with tempfile.TemporaryDirectory() as tmp:
            for args in ([], ["--verifier"]):
                code, sortie, erreur = lancer(Path(tmp), *args)
                self.assertEqual(code, 1)
                self.assertIn("caves/registre.csv", sortie + erreur)
                self.assertFalse((Path(tmp) / "docs" / "carte-caves.md").exists())

    def test_c14_vrai_registre(self):
        with open(RACINE / "caves" / "registre.csv", encoding="utf-8", newline="") as f:
            nb = len(list(csv.DictReader(f)))
        with contextlib.redirect_stderr(io.StringIO()):
            texte = carte.generer(RACINE)
        total = [l for l in texte.splitlines() if l.startswith("| **Total** |")]
        self.assertEqual(len(total), 1)
        self.assertEqual(total[0].split("|")[2].strip(), f"**{nb}**")
        code, _, _ = lancer(RACINE, "--verifier")
        self.assertEqual(code, 0)

    def test_c15_ci_et_dependances(self):
        ci = (RACINE / ".github" / "workflows" / "verifier.yml").read_text(encoding="utf-8")
        a = ci.index("python3 scripts/caves.py --verifier")
        b = ci.index("python3 scripts/carte.py --verifier")
        self.assertGreater(b, a)
        entre = ci[a:b].splitlines()
        # « juste après » : une seule étape (name + run) entre les deux commandes de la même série.
        self.assertEqual(sum(1 for l in entre if l.strip().startswith("- name:")), 1)
        source = (RACINE / "scripts" / "carte.py").read_text(encoding="utf-8")
        stdlib = {"argparse", "csv", "sys", "unicodedata", "pathlib", "__future__", "re", "math"}
        importes = {l.split()[1].split(".")[0] for l in source.splitlines()
                    if l.startswith(("import ", "from "))}
        self.assertLessEqual(importes, stdlib)


if __name__ == "__main__":
    unittest.main()
