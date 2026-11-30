#!/usr/bin/env python3
"""Index des caves généré depuis les fiches (les fiches sont la source de vérité).

Usage :
  python3 scripts/caves.py              réécrit le tableau de caves/README.md
  python3 scripts/caves.py --verifier   n'écrit rien ; code 1 si l'index n'est pas à jour
  python3 scripts/caves.py --csv        écrit caves/caves.csv (pas l'index)
"""
import csv
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from verifier import frontmatter, CHAMPS  # noqa: E402

RACINE = Path(__file__).resolve().parent.parent
ENTETE_TABLEAU = "| Cave | Commune | Type | Statut | Avis Google | Œnotourisme | Webshop | Maj |"
SEPARATEUR = "|---|---|---|---|---|---|---|---|"


def lire_fiches(racine):
    """Retourne [(nom_de_fichier, frontmatter)] triée par nom de fichier."""
    fiches = []
    for chemin in sorted((Path(racine) / "caves").glob("*.md")):
        if chemin.name == "README.md":
            continue
        fm = frontmatter(chemin.read_text(encoding="utf-8"))
        if fm is not None:
            fiches.append((chemin.name, fm))
    return fiches


def ou_inconnu(valeur):
    return valeur if valeur else "inconnu"


def afficher_type(valeur):
    if valeur == "grande-structure":
        return "grande-structure (hors cible)"
    return ou_inconnu(valeur)


def afficher_avis(valeur):
    m = re.search(r"^(\d+(?:\.\d+)?)/5 \((\d+) avis", valeur or "")
    if not m:
        return "inconnu"
    return f"{m.group(1).replace('.', ',')} ({m.group(2)})"


def afficher_date(valeur):
    m = re.fullmatch(r"(\d{4})-(\d{2})-(\d{2})", valeur or "")
    if not m:
        return "inconnu"
    return f"{m.group(3)}.{m.group(2)}.{m.group(1)}"


def cle_tri(nom):
    """Sans casse ni accents."""
    sans_accents = unicodedata.normalize("NFD", nom)
    return "".join(c for c in sans_accents if not unicodedata.combining(c)).casefold()


def ligne_cave(fichier, fm):
    cellules = [
        f"[{fm.get('nom', '')}]({fichier})",
        ou_inconnu(fm.get("commune")),
        afficher_type(fm.get("type")),
        ou_inconnu(fm.get("statut")),
        afficher_avis(fm.get("avis_google")),
        ou_inconnu(fm.get("oenotourisme")),
        ou_inconnu(fm.get("webshop")),
        afficher_date(fm.get("sources_maj")),
    ]
    return "| " + " | ".join(cellules) + " |"


def index_attendu(racine):
    """Le contenu que doit avoir caves/README.md : en-tête gardé, tableau régénéré."""
    readme = Path(racine) / "caves" / "README.md"
    actuel = readme.read_text(encoding="utf-8") if readme.exists() else ""
    debut = actuel.find(ENTETE_TABLEAU)
    avant = actuel if debut < 0 else actuel[:debut]
    if avant and not avant.endswith("\n"):
        avant += "\n"
    fiches = sorted(lire_fiches(racine), key=lambda f: cle_tri(f[1].get("nom", "")))
    lignes = [ENTETE_TABLEAU, SEPARATEUR] + [ligne_cave(f, fm) for f, fm in fiches]
    return avant + "\n".join(lignes) + "\n"


def ecrire_index(racine=RACINE):
    (Path(racine) / "caves" / "README.md").write_text(index_attendu(racine), encoding="utf-8")


def index_a_jour(racine=RACINE):
    readme = Path(racine) / "caves" / "README.md"
    return readme.exists() and readme.read_text(encoding="utf-8") == index_attendu(racine)


def ecrire_csv(racine=RACINE):
    fiches = lire_fiches(racine)
    en_plus = sorted({c for _, fm in fiches for c in fm} - set(CHAMPS))
    colonnes = list(CHAMPS) + en_plus
    with open(Path(racine) / "caves" / "caves.csv", "w", encoding="utf-8", newline="") as f:
        ecrivain = csv.writer(f)
        ecrivain.writerow(["fichier"] + colonnes)
        for fichier, fm in fiches:
            ecrivain.writerow([fichier] + [fm.get(c, "") for c in colonnes])


def main(argv=None, racine=RACINE):
    args = sys.argv[1:] if argv is None else argv
    if "--verifier" in args:
        if index_a_jour(racine):
            print("Index : OK")
            return 0
        print("Index : pas à jour. Lance : python3 scripts/caves.py")
        return 1
    if "--csv" in args:
        ecrire_csv(racine)
        return 0
    ecrire_index(racine)
    return 0


if __name__ == "__main__":
    sys.exit(main())
