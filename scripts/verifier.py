#!/usr/bin/env python3
"""Vérifications automatiques du repo EnCave (lancées par la CI sur chaque PR).

Contrôle :
- chaque fiche de `caves/` : frontmatter complet, valeurs autorisées, au moins une source (URL) ;
- l'index `caves/README.md` liste toutes les fiches ;
- `docs/decisions.md` : identifiants D-xxx uniques et qui se suivent.

Usage : python3 scripts/verifier.py   (code de sortie 1 s'il y a une erreur)
"""
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
CAVES = RACINE / "caves"

CHAMPS = ["nom", "commune", "type", "statut", "dernier_contact", "oenotourisme",
          "hebergement", "webshop", "avis_google", "sources_maj"]
VALEURS = {
    "type": {"inconnu", "vigneron-seul", "cave-moyenne", "grande-structure"},
    "statut": {"a-contacter", "contactee", "entretien-fait", "pilote", "cliente", "pas-interessee"},
    "oenotourisme": {"oui", "non", "inconnu"},
    "hebergement": {"oui", "non", "inconnu"},
    "webshop": {"oui", "non", "inconnu"},
}

erreurs = []


def frontmatter(texte):
    m = re.match(r"^---\n(.*?)\n---\n", texte, re.S)
    if not m:
        return None
    champs = {}
    for ligne in m.group(1).splitlines():
        if ":" in ligne:
            cle, val = ligne.split(":", 1)
            champs[cle.strip()] = val.split("#", 1)[0].strip()
    return champs


def verifier_fiches():
    fiches = sorted(p for p in CAVES.glob("*.md") if p.name != "README.md")
    index = (CAVES / "README.md").read_text(encoding="utf-8") if (CAVES / "README.md").exists() else ""
    if fiches and not index:
        erreurs.append("caves/README.md (l'index des fiches) est manquant")
    for fiche in fiches:
        nom = f"caves/{fiche.name}"
        if not re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*\.md", fiche.name):
            erreurs.append(f"{nom} : le nom de fichier doit être en kebab-case")
        texte = fiche.read_text(encoding="utf-8")
        fm = frontmatter(texte)
        if fm is None:
            erreurs.append(f"{nom} : frontmatter YAML manquant")
            continue
        for champ in CHAMPS:
            if champ not in fm:
                erreurs.append(f"{nom} : champ « {champ} » manquant")
        for champ, permis in VALEURS.items():
            if champ in fm and fm[champ] not in permis:
                erreurs.append(f"{nom} : « {champ}: {fm[champ]} » n'est pas une valeur autorisée ({', '.join(sorted(permis))})")
        if not fm.get("nom"):
            erreurs.append(f"{nom} : le champ « nom » est vide")
        sources = texte.split("## Sources", 1)
        if len(sources) < 2 or "http" not in sources[1]:
            erreurs.append(f"{nom} : section « ## Sources » sans aucune URL")
        if f"({fiche.name})" not in index:
            erreurs.append(f"{nom} : absente de l'index caves/README.md")


def verifier_decisions():
    texte = (RACINE / "docs" / "decisions.md").read_text(encoding="utf-8")
    ids = [int(n) for n in re.findall(r"^## D-(\d{3})", texte, re.M)]
    vus = set()
    for n in ids:
        if n in vus:
            erreurs.append(f"docs/decisions.md : D-{n:03d} est utilisé deux fois")
        vus.add(n)
    for attendu, n in zip(range(1, len(ids) + 1), ids):
        if n != attendu:
            erreurs.append(f"docs/decisions.md : D-{attendu:03d} attendu, D-{n:03d} trouvé (numérotation)")
            break


verifier_fiches()
verifier_decisions()

if erreurs:
    print("Vérification : ÉCHEC")
    for e in erreurs:
        print(f"- {e}")
    sys.exit(1)
print("Vérification : OK")
