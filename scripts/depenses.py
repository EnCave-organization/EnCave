#!/usr/bin/env python3
"""Journal des dépenses (docs/depenses.md) : totaux et contrôle du seuil (D-012).

Usage :
  python3 scripts/depenses.py              affiche le total général et le total par tâche
  python3 scripts/depenses.py --verifier   n'écrit rien ; code 1 si une tâche dépasse le seuil
                                           sans accord de Sam, ou si une ligne est illisible
"""
import re
import sys
from datetime import date
from decimal import Decimal
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
SEUIL_USD = Decimal("10")
DEBUT_ENTETE = "| Date"
NB_CELLULES = 6
NOMBRE = re.compile(r"\d+([.,]\d+)?", re.ASCII)
ENTIER = re.compile(r"\d+", re.ASCII)
DATE = re.compile(r"(\d{2})\.(\d{2})\.(\d{4})", re.ASCII)


def lire_cellules(ligne):
    return [c.strip() for c in ligne.strip().strip("|").split("|")]


def date_valide(texte):
    m = DATE.fullmatch(texte)
    if not m:
        return False
    try:
        date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    except ValueError:
        return False
    return True


def lire_ligne(numero, ligne):
    """Retourne ((tâche, appels, coût, accord), None) ou (None, message d'erreur)."""
    cellules = lire_cellules(ligne)
    if len(cellules) != NB_CELLULES:
        return None, (f"Ligne {numero} : nombre de cellules illisible "
                      f"({NB_CELLULES} attendues, {len(cellules)} trouvées).")
    jour, tache, _outil, appels, cout, accord = cellules
    if not date_valide(jour):
        return None, f"Ligne {numero} : date illisible « {jour} » (JJ.MM.AAAA attendu)."
    if not tache:
        return None, f"Ligne {numero} : tâche vide (texte attendu)."
    if not ENTIER.fullmatch(appels):
        return None, f"Ligne {numero} : appels illisible « {appels} » (entier ≥ 0 attendu)."
    if not NOMBRE.fullmatch(cout):
        return None, f"Ligne {numero} : coût illisible « {cout} » (nombre ≥ 0 attendu)."
    return (tache, int(appels), Decimal(cout.replace(",", ".")), accord), None


def lire_journal(chemin):
    """Retourne (lignes lues, erreurs). Les lignes illisibles ne sont que dans les erreurs."""
    lignes = Path(chemin).read_text(encoding="utf-8").splitlines()
    debut = next((i for i, l in enumerate(lignes) if l.startswith(DEBUT_ENTETE)), None)
    if debut is None:
        return [], ["Le tableau (en-tête « | Date … ») est introuvable."]
    lues, erreurs = [], []
    for i in range(debut + 1, len(lignes)):
        ligne = lignes[i]
        if not ligne.startswith("|"):
            break
        if re.fullmatch(r"[|\-:\s]+", ligne):
            continue
        lue, erreur = lire_ligne(i + 1, ligne)
        if erreur:
            erreurs.append(erreur)
        else:
            lues.append(lue)
    return lues, erreurs


def totaux_par_tache(lues):
    """{tâche: [coût total, nombre d'appels, accord donné ?]}"""
    taches = {}
    for tache, appels, cout, accord in lues:
        t = taches.setdefault(tache, [Decimal(0), 0, False])
        t[0] += cout
        t[1] += appels
        t[2] = t[2] or bool(accord)
    return taches


def nombre(valeur):
    """Virgule décimale, zéros inutiles supprimés (« 12,5 », « 0,003 », « 0 »)."""
    return format(valeur.normalize(), "f").replace(".", ",")


def resume(lues):
    taches = totaux_par_tache(lues)
    lignes = [f"Total général : {nombre(sum((t[0] for t in taches.values()), Decimal(0)))} USD"]
    if not taches:
        return lignes + ["Aucune dépense."]
    lignes.append("Par tâche (du plus cher au moins cher) :")
    for nom, (cout, appels, _) in sorted(taches.items(), key=lambda x: (-x[1][0], x[0])):
        lignes.append(f"- {nom} : {nombre(cout)} USD ({appels} appels)")
    return lignes


def problemes(lues, erreurs):
    """Les erreurs de lecture, puis les tâches au-dessus du seuil sans accord."""
    resultat = [f"- {e}" for e in erreurs]
    for nom, (cout, _, accord) in sorted(totaux_par_tache(lues).items()):
        if cout > SEUIL_USD and not accord:
            resultat.append(
                f"- Tâche « {nom} » : {nombre(cout)} USD cumulés, au-dessus de {nombre(SEUIL_USD)} USD, "
                "sans accord de Sam (remplir « Accord de Sam » sur une de ses lignes).")
    return resultat


def main(argv=None, racine=RACINE):
    args = sys.argv[1:] if argv is None else argv
    verifier = "--verifier" in args
    chemin = Path(racine) / "docs" / "depenses.md"
    if not chemin.exists():
        print("Dépenses : ÉCHEC" if verifier else "Dépenses :")
        print("- docs/depenses.md est manquant")
        return 1
    lues, erreurs = lire_journal(chemin)
    if verifier:
        liste = problemes(lues, erreurs)
        if not liste:
            print("Dépenses : OK")
            return 0
        print("Dépenses : ÉCHEC")
        print("\n".join(liste))
        return 1
    for e in erreurs:
        print(f"Avertissement : {e} (ligne ignorée)")
    print("\n".join(resume(lues)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
