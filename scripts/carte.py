#!/usr/bin/env python3
"""Carte des caves et de leurs besoins, générée depuis caves/registre.csv (spec 004).

Usage :
  python3 scripts/carte.py              écrit docs/carte-caves.md
  python3 scripts/carte.py --verifier   n'écrit rien ; code 1 si la carte n'est pas à jour
"""
import argparse
import csv
import math
import re
import sys
import unicodedata
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

REGIONS = ["Bas-Valais", "Valais central", "Haut-Valais", "Hors Valais", "Région inconnue"]

COMMUNES = {
    "Haut-Valais": ["Salquenen", "Varen", "Loèche-Souste", "Loèche-Ville", "Viège", "Tourtemagne",
                    "Brigue", "St. German", "Visperterminen", "Rarogne", "Lalden", "Naters",
                    "Stalden", "Gampel", "Termen", "Unterbäch"],
    "Valais central": ["Sierre", "Savièse", "Sion", "Flanthey", "Ayent", "Vétroz", "Conthey",
                       "Venthône", "Miège", "Corin", "St-Léonard", "Ardon", "Champlan", "Chippis",
                       "Bramois", "Grimisuat", "Grimentz", "Veyras", "Chalais", "Pont-de-la-Morge",
                       "Crans-Montana", "Loc", "Muraz-Sierre", "Nendaz", "Anzère", "Nax", "Uvrier",
                       "Granges", "Aven", "Cries", "Chamoson", "St-Pierre-de-Clages"],
    "Bas-Valais": ["Fully", "Martigny", "Saillon", "Leytron", "Charrat", "Riddes", "La Tzoumaz",
                   "Bovernier", "Saxon", "Collombey-Muraz", "Vionnaz", "Vouvry", "Monthey-Choëx",
                   "Morgins"],
    "Hors Valais": ["Ollon", "Villeneuve", "Magliaso"],
}
REGION_PAR_COMMUNE = {c: r for r, communes in COMMUNES.items() for c in communes}

# (signal, besoin probable)
SIGNAUX = [
    ("sans site", "présence en ligne de base"),
    ("sans réseaux", "réseaux sociaux"),
    ("sans allemand", "contenu et accueil en allemand"),
    ("œnotourisme", "réservations et suivi des visiteurs"),
]

ENTETE_VUE = ("| Région | Caves | Petites | Moyennes | Grandes | Taille inconnue | Sans site "
              "| Sans réseaux | Sans allemand | Œnotourisme |")


def region(commune):
    return REGION_PAR_COMMUNE.get((commune or "").strip(), "Région inconnue")


def taille(hectares):
    try:
        ha = float(hectares)
    except (TypeError, ValueError):
        return "inconnue"
    if not math.isfinite(ha):
        return "inconnue"
    if ha <= 5:
        return "petite"
    return "moyenne" if ha <= 20 else "grande"


def signaux(ligne):
    """Liste des signaux de besoin d'une ligne du registre, dans l'ordre fixe."""
    langues = set(re.split(r"[^A-Za-z]+", ligne.get("langues", "")))
    presents = {
        "sans site": not ligne.get("site", "").strip(),
        "sans réseaux": not ligne.get("facebook", "").strip() and not ligne.get("instagram", "").strip(),
        "sans allemand": "DE" not in langues,
        "œnotourisme": bool(ligne.get("oenotourisme", "").strip()),
    }
    return [nom for nom, _ in SIGNAUX if presents[nom]]


def lire_registre(racine):
    with open(Path(racine) / "caves" / "registre.csv", encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def cle_nom(nom):
    """Clé de tri : sans accents ni casse."""
    decompose = unicodedata.normalize("NFD", nom)
    return "".join(c for c in decompose if not unicodedata.combining(c)).casefold()


def pourcent(x, n):
    return (200 * x + n) // (2 * n) if n else 0


def premieres_cibles(lignes):
    """Caves de taille petite, triées par région puis par nom."""
    cibles = [l for l in lignes if taille(l["hectares"]) == "petite"]
    return sorted(cibles, key=lambda l: (REGIONS.index(region(l["commune"])), cle_nom(l["nom"])))


def generer(racine):
    """Retourne le texte de docs/carte-caves.md ; signale les communes inconnues sur stderr."""
    lignes = lire_registre(racine)
    regions = [region(l["commune"]) for l in lignes]
    tailles = [taille(l["hectares"]) for l in lignes]
    sigs = [signaux(l) for l in lignes]

    inconnues = sorted({l["commune"].strip() for l, r in zip(lignes, regions) if r == "Région inconnue"})
    for commune in inconnues:
        print(f"Commune inconnue : {commune}", file=sys.stderr)

    releve = max((l["releve"] for l in lignes), default="")
    out = ["---", "type: carte", "source: caves/registre.csv", f"releve: {releve}", "---", "",
           "# Carte des caves du Valais", "",
           "Fichier généré par `python3 scripts/carte.py` (ne pas éditer à la main). Les besoins sont "
           "des hypothèses déduites de signaux publics, à valider en entretien. "
           "Source : annuaire Swiss Wine Valais, https://swisswinevalais.ch/deguster/caves/.", ""]

    # Vue d'ensemble
    out += ["## Vue d'ensemble", "", ENTETE_VUE, "|" + "---|" * 10]
    total = [0] * 9
    for reg in REGIONS:
        idx = [i for i, r in enumerate(regions) if r == reg]
        if not idx:
            continue
        cellules = [len(idx)] + [sum(tailles[i] == t for i in idx) for t in ("petite", "moyenne", "grande", "inconnue")]
        cellules += [sum(nom in sigs[i] for i in idx) for nom, _ in SIGNAUX]
        total = [a + b for a, b in zip(total, cellules)]
        out.append("| " + " | ".join([reg] + [str(c) for c in cellules]) + " |")
    out.append("| " + " | ".join(f"**{c}**" for c in ["Total"] + total) + " |")
    out.append("")

    # Communes
    compte = {}
    for l in lignes:
        commune = l["commune"].strip()
        compte[commune] = compte.get(commune, 0) + 1
    grandes = sorted((c for c, n in compte.items() if n >= 5), key=lambda c: (-compte[c], c))
    autres = [c for c in compte if compte[c] < 5]
    out += ["## Communes", "", "| Commune | Région | Caves |", "|---|---|---|"]
    out += [f"| {c} | {region(c)} | {compte[c]} |" for c in grandes]
    out.append(f"| Autres communes ({len(autres)}) | | {sum(compte[c] for c in autres)} |")
    out.append("")

    # Besoins
    n = len(lignes)
    out += ["## Besoins probables (hypothèses)", ""]
    for nom, besoin in SIGNAUX:
        x = sum(nom in s for s in sigs)
        out.append(f"- {nom} : {x} caves sur {n} ({pourcent(x, n)} %) → {besoin}")
    out.append("")

    # Premières cibles
    out += ["## Premières cibles", "", "| Cave | Commune | Ha | Signaux |", "|---|---|---|---|"]
    for l in premieres_cibles(lignes):
        s = ", ".join(signaux(l)) or "—"
        out.append(f"| [{l['nom']}]({l['source']}) | {l['commune']} | {l['hectares'].replace('.', ',')} | {s} |")

    return "\n".join(out) + "\n"


def main(argv=None, racine=RACINE):
    parser = argparse.ArgumentParser(description="Carte des caves du Valais")
    parser.add_argument("--verifier", action="store_true", help="n'écrit rien, vérifie que la carte est à jour")
    args = parser.parse_args(argv)
    racine = Path(racine)

    if not (racine / "caves" / "registre.csv").exists():
        print("Registre introuvable : caves/registre.csv. Lance d'abord scripts/recensement.py.")
        return 1

    texte = generer(racine)
    fichier = racine / "docs" / "carte-caves.md"
    if args.verifier:
        if fichier.exists() and fichier.read_text(encoding="utf-8") == texte:
            print("Carte : OK")
            return 0
        print("Carte : pas à jour. Lance : python3 scripts/carte.py")
        return 1

    fichier.parent.mkdir(exist_ok=True)
    fichier.write_text(texte, encoding="utf-8", newline="\n")
    lignes = lire_registre(racine)
    print(f"Carte : {len(lignes)} caves, {len(premieres_cibles(lignes))} premières cibles")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
