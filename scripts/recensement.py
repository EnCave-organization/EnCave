#!/usr/bin/env python3
"""Recensement des caves du Valais : relève l'annuaire de Swiss Wine Valais en caves/registre.csv.

Usage : python3 scripts/recensement.py [--pages DOSSIER] [--date AAAA-MM-JJ]
Le registre ne contient ni téléphone ni email (on ne les extrait pas).
"""
import argparse
import csv
import html as htmllib
import http.client
import re
import sys
import time
import urllib.request
from datetime import date
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
BASE = "https://swisswinevalais.ch"
URL_LISTE = BASE + "/deguster/caves/"
COLONNES = ["slug", "nom", "commune", "hectares", "nb_vins", "oenotourisme", "certifications",
            "associations", "capacite", "langues", "site", "facebook", "instagram", "source", "releve"]
PAUSE = 0.5  # secondes entre deux requêtes


def texte(brut):
    """Texte propre : balises retirées, entités décodées, espaces simplifiés."""
    sans_balises = re.sub(r"<[^>]+>", " ", brut)
    return " ".join(htmllib.unescape(sans_balises).split())


def lire_liste(contenu):
    """Page liste -> [{slug, nom, commune, nb_vins}] dans l'ordre de la page."""
    cartes = re.split(r'<div class="info-card info-card--is-cave', contenu)[1:]
    lignes = []
    for carte in cartes:
        lien = re.search(r'href="/deguster/caves/([^/"]+)/"', carte)
        if not lien:
            continue
        commune = re.search(r'icon__map-pin"[^>]*>\s*</span>(.*?)</p>', carte, re.S)
        nb = re.search(r'info-card__infos-read-time">\s*(\d+)', carte)
        nom = re.search(r'<h5 class="info-card__title">(.*?)</h5>', carte, re.S)
        lignes.append({
            "slug": lien.group(1),
            "nom": texte(nom.group(1)) if nom else "",
            "commune": texte(commune.group(1)) if commune else "",
            "nb_vins": nb.group(1) if nb else "",
        })
    return lignes


def _hectares(contenu):
    debut = contenu.find("<h4>À propos</h4>")
    if debut < 0:
        return ""
    section = contenu[debut:].split("</div>", 1)[0]
    trouve = re.search(r"(\d+(?:[.,]\d+)?)\s*(?:ha|hectares?)\b", texte(section))
    if not trouve:
        return ""
    nombre = float(trouve.group(1).replace(",", "."))
    return str(int(nombre)) if nombre == int(nombre) else str(nombre)


def _particularites(contenu):
    """Oenotourisme, certifications, associations (liste « Particularités »)."""
    resultat = {"oenotourisme": "", "certifications": "", "associations": ""}
    for item in contenu.split('<li class="list-with-icons__item">')[1:]:
        nom = re.search(r'list-with-icons__item-name">(.*?)</p>', item, re.S)
        if not nom:
            continue
        nom = texte(nom.group(1)).lower()
        if nom.startswith("association"):
            valeurs = re.findall(r"<p><a[^>]*>(.*?)</a></p>", item, re.S)
            cle = "associations"
        elif nom.startswith("oenotourisme"):
            valeurs, cle = re.findall(r"<li>(.*?)</li>", item, re.S), "oenotourisme"
        elif nom.startswith("certification"):
            valeurs, cle = re.findall(r"<li>(.*?)</li>", item, re.S), "certifications"
        else:
            continue
        resultat[cle] = " ; ".join(texte(v) for v in valeurs)
    return resultat


def _cartes(contenu):
    """Capacité d'accueil et langues (cartes icon-card)."""
    resultat = {"capacite": "", "langues": ""}
    cartes = re.findall(r'icon-card__name">(.*?)</p>\s*<div class="icon-card__text[^"]*">(.*?)</div>',
                        contenu, re.S)
    for nom, valeur in cartes:
        nom, valeur = texte(nom), texte(valeur)
        if nom.startswith("Capacité"):
            chiffres = re.search(r"\d+", valeur)
            resultat["capacite"] = chiffres.group(0) if chiffres else ""
        elif nom.startswith("Langue"):
            resultat["langues"] = valeur
    return resultat


def lire_page_cave(contenu):
    """Page d'une cave -> dict des champs de page (valeur vide si absent)."""
    page = {"hectares": _hectares(contenu), "site": "", "facebook": "", "instagram": ""}
    page.update(_particularites(contenu))
    page.update(_cartes(contenu))
    site = re.search(r'<a\s[^>]*href="([^"]+)"[^>]*>(?:(?!</a>).)*?<span class="btn__label">Visiter le site web',
                     contenu, re.S)
    if site:
        page["site"] = htmllib.unescape(site.group(1))
    for lien in re.findall(r'<a class="info-block__social-item"[^>]*href="([^"]+)"', contenu):
        lien = htmllib.unescape(lien)
        if "facebook.com" in lien:
            page["facebook"] = lien
        elif "instagram.com" in lien:
            page["instagram"] = lien
    return page


def ecrire_registre(lignes, racine, jour):
    """Écrit racine/caves/registre.csv (trié par slug) et renvoie son chemin."""
    chemin = Path(racine) / "caves" / "registre.csv"
    chemin.parent.mkdir(parents=True, exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="") as f:
        ecrivain = csv.DictWriter(f, fieldnames=COLONNES, lineterminator="\n")
        ecrivain.writeheader()
        for ligne in sorted(lignes, key=lambda l: l["slug"]):
            complete = {c: ligne.get(c, "") for c in COLONNES}
            complete["source"] = f"{URL_LISTE}{ligne['slug']}/"
            complete["releve"] = jour
            ecrivain.writerow(complete)
    return chemin


def telecharger(url):
    """Télécharge une page (30 s maximum)."""
    requete = urllib.request.Request(url, headers={"User-Agent": "EnCave-recensement"})
    with urllib.request.urlopen(requete, timeout=30) as reponse:
        return reponse.read().decode("utf-8")


def _obtenir(url, fichier):
    """Lit le fichier en cache s'il existe, sinon télécharge (et met en cache si un dossier est donné)."""
    if fichier is not None and fichier.exists():
        return fichier.read_text(encoding="utf-8")
    try:
        contenu = telecharger(url)
    finally:
        time.sleep(PAUSE)  # la pause vaut aussi après un échec
    if fichier is not None:
        fichier.write_text(contenu, encoding="utf-8")
    return contenu


def main(argv=None, racine=RACINE):
    parser = argparse.ArgumentParser(description="Relève l'annuaire des caves du Valais.")
    parser.add_argument("--pages", help="dossier de cache des pages HTML")
    parser.add_argument("--date", default=date.today().isoformat(), help="date du relevé AAAA-MM-JJ")
    args = parser.parse_args(argv)

    dossier = Path(args.pages) if args.pages else None
    if dossier:
        dossier.mkdir(parents=True, exist_ok=True)

    liste = lire_liste(_obtenir(URL_LISTE, dossier / "liste.html" if dossier else None))
    lignes = []
    for cave in liste:
        slug = cave["slug"]
        try:
            fichier = dossier / f"{slug}.html" if dossier else None
            cave.update(lire_page_cave(_obtenir(f"{URL_LISTE}{slug}/", fichier)))
        except (OSError, ValueError, http.client.HTTPException) as erreur:  # ValueError couvre UnicodeDecodeError
            print(f"Page non téléchargée pour {slug} : {erreur}", file=sys.stderr)
        lignes.append(cave)

    ecrire_registre(lignes, racine, args.date)
    print(f"{len(lignes)} caves écrites dans caves/registre.csv")
    return 0


if __name__ == "__main__":
    sys.exit(main())
