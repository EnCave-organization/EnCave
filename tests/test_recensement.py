"""scripts/recensement.py : registre léger des caves du Valais (spec 003). Aucun accès réseau."""
import contextlib
import csv
import io
import shutil
import tempfile
import unittest
from pathlib import Path

from outils import RACINE, charger

recensement = charger("scripts/recensement.py")
recensement.PAUSE = 0  # pas d'attente dans les tests

DONNEES = RACINE / "tests" / "donnees" / "swv"
COLONNES = ("slug,nom,commune,hectares,nb_vins,oenotourisme,certifications,associations,"
            "capacite,langues,site,facebook,instagram,source,releve").split(",")
SLUGS = ["2-rives", "balcon-de-la-lienne", "caroline-frey"]


def html(nom):
    return (DONNEES / f"{nom}.html").read_text(encoding="utf-8")


def page(slug):
    return recensement.lire_page_cave(html(slug))


def ne_pas_telecharger(url):
    raise AssertionError(f"téléchargement interdit : {url}")


class Cas(unittest.TestCase):
    def setUp(self):
        self._dossier = tempfile.TemporaryDirectory()
        self.addCleanup(self._dossier.cleanup)
        self.tmp = Path(self._dossier.name)
        self.pages = self.tmp / "pages"
        self.racine = self.tmp / "racine"
        self.pages.mkdir()
        self.racine.mkdir()
        self._ancien = recensement.telecharger
        self.addCleanup(setattr, recensement, "telecharger", self._ancien)

    def copier(self, noms):
        for nom in noms:
            shutil.copy(DONNEES / f"{nom}.html", self.pages / f"{nom}.html")

    def lancer(self):
        sortie, erreur = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(sortie), contextlib.redirect_stderr(erreur):
            code = recensement.main(["--pages", str(self.pages), "--date", "2026-11-30"], self.racine)
        return code, sortie.getvalue(), erreur.getvalue()

    def registre(self):
        with open(self.racine / "caves" / "registre.csv", encoding="utf-8", newline="") as f:
            return list(csv.DictReader(f))


class TestListe(Cas):
    def test_c1_liste(self):
        lignes = recensement.lire_liste(html("liste"))
        self.assertEqual(
            [(l["slug"], l["nom"], l["commune"], str(l["nb_vins"])) for l in lignes],
            [("2-rives", "Cave des 2 Rives", "Nendaz", "14"),
             ("balcon-de-la-lienne", "Cave Balcon de la Lienne", "Ayent", "5"),
             ("caroline-frey", "Domaine Caroline Frey", "Fully", "9")])

    def test_c2_entites(self):
        extrait = ('<div class="info-card info-card--is-cave ">'
                   '<p class="info-card__section-name x"><span data-name="icon__map-pin"></span> Sion </p>'
                   '<span class="info-card__infos-read-time">2 vins produits par cette cave</span>'
                   '<h5 class="info-card__title">Cave A &amp; B</h5>'
                   '<a href="/deguster/caves/a-b/">Voir</a></div>')
        self.assertEqual(recensement.lire_liste(extrait)[0]["nom"], "Cave A & B")


class TestPages(Cas):
    def test_c3_page_2_rives(self):
        self.assertEqual(page("2-rives"), {
            "hectares": "3", "oenotourisme": "Visite de la cave ; Forfait dégustation",
            "certifications": "", "associations": "", "capacite": "30", "langues": "FR",
            "site": "https://www.2Rives.ch", "facebook": "https://www.facebook.com/cave2rives/",
            "instagram": "https://www.instagram.com/cave2rives/?hl=fr"})

    def test_c4_page_balcon_de_la_lienne(self):
        p = page("balcon-de-la-lienne")
        self.assertEqual(p["hectares"], "")
        self.assertEqual(p["oenotourisme"], "Visite de cave ; Forfait dégustation")
        self.assertEqual(p["capacite"], "20")
        self.assertEqual(p["langues"], "FR / IT")
        self.assertEqual(p["site"], "")
        self.assertEqual(p["facebook"], "https://www.facebook.com/balcondelalienne/")
        self.assertEqual(p["instagram"], "")

    def test_c5_page_caroline_frey(self):
        self.assertEqual(page("caroline-frey"), {
            "hectares": "6", "oenotourisme": "Visite de cave", "certifications": "Bio Bourgeon",
            "associations": "Les Petites Arvines de Fully ; Mémoire des Vins suisses",
            "capacite": "15", "langues": "", "site": "http://www.carolinefrey.ch",
            "facebook": "",
            "instagram": "https://www.instagram.com/caroline__frey?igsh=Mnc2c3A0Zmh1aHVk"})

    def test_c6_hectares_decimaux(self):
        def ha(texte):
            return recensement.lire_page_cave(f"<h4>À propos</h4><p>{texte}</p>")["hectares"]
        self.assertEqual(ha("Un domaine de 5,2 ha au cœur du vignoble."), "5.2")
        self.assertEqual(ha("Un domaine de 12 hectares."), "12")
        self.assertEqual(ha("Un domaine sans surface."), "")

    def test_c7_ni_telephone_ni_email(self):
        interdits = ("@", "tel:", "mailto:")
        for slug in SLUGS:
            p = page(slug)
            self.assertLessEqual(set(p), set(COLONNES))
            for valeur in p.values():
                for mot in interdits:
                    self.assertNotIn(mot, valeur)
        self.copier(SLUGS + ["liste"])
        recensement.telecharger = ne_pas_telecharger
        self.lancer()
        for ligne in (self.racine / "caves" / "registre.csv").read_text(encoding="utf-8").splitlines():
            for mot in interdits:
                self.assertNotIn(mot, ligne)


class TestEcriture(Cas):
    def test_c8_ecriture(self):
        lignes = [{"slug": s, "nom": f"Cave {s}", "commune": "X", "nb_vins": 1} for s in
                  ("caroline-frey", "2-rives", "balcon-de-la-lienne")]
        lignes[0]["nom"] = 'Cave "X", Y'
        chemin = recensement.ecrire_registre(lignes, self.racine, "2026-11-30")
        self.assertEqual(Path(chemin), self.racine / "caves" / "registre.csv")
        texte = Path(chemin).read_text(encoding="utf-8")
        self.assertEqual(texte.splitlines()[0], ",".join(COLONNES))
        rows = self.registre()
        self.assertEqual([r["slug"] for r in rows], SLUGS)
        self.assertEqual(rows[0]["source"], "https://swisswinevalais.ch/deguster/caves/2-rives/")
        self.assertEqual(rows[0]["releve"], "2026-11-30")
        self.assertEqual(rows[2]["nom"], 'Cave "X", Y')
        with open(chemin, encoding="utf-8", newline="") as f:
            self.assertEqual(list(csv.reader(f))[3][1], 'Cave "X", Y')


class TestMain(Cas):
    def test_c9_main_hors_reseau(self):
        self.copier(SLUGS + ["liste"])
        recensement.telecharger = ne_pas_telecharger
        code, sortie, _ = self.lancer()
        self.assertFalse(code)
        self.assertIn("3 caves écrites dans caves/registre.csv", sortie)
        rows = self.registre()
        self.assertEqual(len(rows), 3)
        self.assertEqual(rows[0]["nom"], "Cave des 2 Rives")
        self.assertEqual(rows[0]["capacite"], "30")
        self.assertEqual(rows[0]["site"], "https://www.2Rives.ch")
        self.assertEqual(rows[1]["langues"], "FR / IT")
        self.assertEqual(rows[2]["associations"], "Les Petites Arvines de Fully ; Mémoire des Vins suisses")
        self.assertEqual(rows[2]["nb_vins"], "9")

    def test_c10_echec_de_telechargement_tolere(self):
        self.copier(["liste", "2-rives", "balcon-de-la-lienne"])

        def echoue(url):
            raise OSError("réseau coupé")
        recensement.telecharger = echoue
        code, _, erreur = self.lancer()
        self.assertFalse(code)
        self.assertIn("caroline-frey", erreur)
        rows = self.registre()
        self.assertEqual(len(rows), 3)
        r = rows[2]
        self.assertEqual((r["nom"], r["commune"], r["nb_vins"]), ("Domaine Caroline Frey", "Fully", "9"))
        for champ in ("hectares", "oenotourisme", "certifications", "associations", "capacite",
                      "langues", "site", "facebook", "instagram"):
            self.assertEqual(r[champ], "")

    def test_c11_cache(self):
        self.copier(["liste", "balcon-de-la-lienne", "caroline-frey"])
        appels = []

        def fixture(url):
            appels.append(url)
            return html("2-rives")
        recensement.telecharger = fixture
        self.lancer()
        self.assertEqual(len(appels), 1)
        self.assertEqual((self.pages / "2-rives.html").read_text(encoding="utf-8"), html("2-rives"))
        self.lancer()
        self.assertEqual(len(appels), 1)


class TestErreursTolerees(Cas):
    def test_c13_erreurs_de_page_tolerees(self):
        import http.client
        erreurs = [UnicodeDecodeError("utf-8", b"\xff", 0, 1, "octet invalide"),
                   http.client.IncompleteRead(b"abc"),
                   ValueError("page illisible")]
        for erreur in erreurs:
            with self.subTest(erreur=type(erreur).__name__):
                (self.pages / "caroline-frey.html").unlink(missing_ok=True)
                self.copier(["liste", "2-rives", "balcon-de-la-lienne"])

                def echoue(url, erreur=erreur):
                    raise erreur
                recensement.telecharger = echoue
                code, _, stderr = self.lancer()
                self.assertFalse(code)
                self.assertIn("caroline-frey", stderr)
                rows = self.registre()
                self.assertEqual(len(rows), 3)
                r = rows[2]
                self.assertEqual((r["nom"], r["commune"], r["nb_vins"]),
                                 ("Domaine Caroline Frey", "Fully", "9"))
                for champ in ("hectares", "oenotourisme", "certifications", "associations",
                              "capacite", "langues", "site", "facebook", "instagram"):
                    self.assertEqual(r[champ], "")

    def test_c13_pause_aussi_apres_un_echec(self):
        self.copier(["liste"])
        pauses = []
        ancien_sleep, ancienne_pause = recensement.time.sleep, recensement.PAUSE
        recensement.time.sleep = pauses.append
        recensement.PAUSE = 0.5
        self.addCleanup(setattr, recensement.time, "sleep", ancien_sleep)
        self.addCleanup(setattr, recensement, "PAUSE", ancienne_pause)

        def echoue(url):
            raise OSError("réseau coupé")
        recensement.telecharger = echoue
        self.lancer()
        self.assertEqual(pauses, [0.5, 0.5, 0.5])

    def test_c13_pas_de_code_mort(self):
        self.assertFalse(hasattr(recensement, "CHAMPS_PAGE"))


class TestDependances(Cas):
    def test_c12_bibliotheque_standard_seulement(self):
        import ast
        import sys
        arbre = ast.parse((RACINE / "scripts" / "recensement.py").read_text(encoding="utf-8"))
        modules = set()
        for noeud in ast.walk(arbre):
            if isinstance(noeud, ast.Import):
                modules.update(n.name.split(".")[0] for n in noeud.names)
            elif isinstance(noeud, ast.ImportFrom) and noeud.module:
                modules.add(noeud.module.split(".")[0])
        self.assertTrue(modules)
        self.assertLessEqual(modules, set(sys.stdlib_module_names))


if __name__ == "__main__":
    unittest.main()
