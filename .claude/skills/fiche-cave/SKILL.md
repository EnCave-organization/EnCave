---
name: fiche-cave
description: Crée ou met à jour la fiche d'une cave valaisanne dans caves/ (le CRM v0) à partir d'une recherche web sourcée. À utiliser quand Sam donne le nom d'une cave, demande « fais la fiche de… », « ajoute la cave… » ou lance /fiche-cave.
---

# Fiche cave

Entrée : le nom de la cave, et si possible la commune.

## Étapes
1. **Vérifie si la fiche existe** dans `caves/` (nom de fichier en kebab-case, ex. `cave-exemple-fully.md`). Si oui, mets-la à jour au lieu d'en créer une nouvelle.
2. **Recherche** (WebSearch, WebFetch, Treg si connecté). Cherche dans cet ordre :
   - site officiel : outil du site (WordPress, Wix…), langues, webshop, newsletter ;
   - accueil et réservations (le cœur du produit, `docs/produit/reference-encave.md`) : dégustations, visites, événements, forfaits ; comment on réserve (outil en ligne, formulaire, e-mail, téléphone, « sur rendez-vous ») ; présence sur valais.ch, offices du tourisme, Caves ouvertes, Swiss Wine Tour, Winalist, GetYourGuide ;
   - réseaux sociaux : comptes et fréquence de publication approximative ;
   - avis Google : note, nombre d'avis, 2–3 thèmes qui reviennent. La recherche web ne les trouve pas : passe par Treg (`treg.google.serp.maps` avec « nom + adresse » pour la note et le `place_id`, puis `anyapi.google.maps.reviews` sur ce `place_id` pour les 40 derniers avis ; environ 0,003 $ par cave) ;
   - taille approximative (vigneron seul, cave moyenne, grande structure).
3. **Remplis la fiche** à partir de `modele.md` (dans ce dossier de skill).
4. **Mets à jour l'index** `caves/README.md` : ajoute ou corrige la ligne de la cave dans le tableau, par ordre alphabétique (le script qui le générait a été retiré, D-038).
5. **Déduis 1 à 3 besoins probables** (section « Besoins probables ») en les marquant clairement comme hypothèses.
6. **Résume en 3 lignes** à Sam : type de cave, comment elle gère ses réservations aujourd'hui, besoin probable n°1.

## Règles
- Chaque fait porte sa source (URL). Si tu ne trouves pas : écris `inconnu`. N'invente jamais.
- Données personnelles : uniquement des infos professionnelles et publiques (nom de la cave, nom du vigneron s'il est public sur le site). Pas de téléphone ou d'email privé.
- Statut par défaut : `a-contacter`. Ne change le statut que sur indication de Sam.
- Reste factuel et court : une fiche se lit en 1 minute.
