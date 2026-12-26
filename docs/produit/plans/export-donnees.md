---
type: plan
epic: section 9
maj: 2026-12-26
statut: en cours
---

# Plan : télécharger ses réservations et ses visiteurs

> Première moitié du sujet 7 de [[produit/prochains-sujets]]. La fermeture d'un compte de cave est une autre PR.

**But :** le propriétaire télécharge depuis « Mon compte » deux fichiers qui s'ouvrent dans Excel, avec les accents et les numéros intacts.

## Choix

| Sujet | Choix | Raison |
|---|---|---|
| Format | CSV comme le relevé des paiements : UTF-8 avec BOM, point-virgule, fins de ligne `\r\n`, sans ligne `sep=` | Déjà en place, aucune dépendance |
| Téléphone | Écrit avec des espaces, le dernier groupe toujours de deux chiffres, sans apostrophe | Excel transforme `+41791234567` en nombre et retire le zéro de `0791234567` |
| Qui | Le propriétaire seul, par une nouvelle partie `donnees`, vérifiée sur le serveur | Un fichier complet des clients |
| Journal | Une ligne par téléchargement : quel fichier, combien de lignes, qui. Aucun nom de visiteur | Référence, section 12 |
| Annulées et note après la visite | Dans le fichier | Ce sont les données de la cave |
| Visiteurs effacés | Absents des visiteurs ; leurs réservations restent, sans contact ni texte libre | Numéros, dates et prix servent à la comptabilité |
| Accord pour les nouvelles | Oui ou non, date, canal et texte exact du dernier accord | La preuve demandée par la nLPD |
| Volume | Tout le fichier, sans la coupe à 200 lignes des écrans | Une cave fait quelques milliers de lignes par an |
| Texte libre | Passe par `texteCsv` (formules) et `sansSecrets` (lien personnel collé) | [[SECURITY]] |

## Colonnes
- **Réservations**, par date, heure puis numéro : N° ; Date ; Heure ; Offre ; Adultes ; Enfants ; Statut ; Motif d'annulation ; Reçue par ; Langue ; Visiteur ; E-mail ; Téléphone ; Options ; Prix total CHF ; Remarques ; Note après la visite ; Enregistrée le.
- **Visiteurs**, par nom : Nom ; E-mail ; Téléphone ; Langue ; Réservations ; Dernière ou prochaine visite ; D'accord pour recevoir des nouvelles ; Accord donné le ; Accord donné par ; Texte accepté ; Fiche créée le.

Dates `08.12.2026` et heures suisses. Prix `45.50`, vide si la demande n'est pas chiffrée. Aucun identifiant ni jeton.

## Fichiers
- `src/domaine/csv.ts` : `champCsv`, `texteCsv` (sortis de `paiement/regles.ts`, qui les importe) et `telephoneCsv`.
- `src/domaine/export/regles.ts` : `reservationsCsv`, `visiteursCsv`, `nomFichier`, fonctions pures.
- `src/db/export-donnees.ts` : `lireExportReservations`, `lireExportVisiteurs`. Une requête par table, lecture et ligne de journal dans le même `avecCave`.
- `src/app/cave/[slug]/compte/export/route.ts` : `GET ?fichier=reservations|visiteurs`.
- `src/app/cave/[slug]/compte/page.tsx` : la carte « Mes données », deux liens `<a download>` (un `Lien` préchargerait la route et écrirait au journal).

Pas de migration. Ne pas toucher aux fichiers de la PR 195.

## Tests
**Règles**
1. `+41791234567` donne `+41 79 123 45 67` ; `0791234567` donne `079 123 45 67` ; `+33612345678` donne `+33 6 12 34 56 78` : jamais d'apostrophe, tous les chiffres.
2. Un téléphone `=CMD()` reçoit l'apostrophe ; un téléphone vide donne une cellule vide.
3. Accents, point-virgule, guillemet et retour à la ligne : un seul champ, rien de perdu.
4. Un nom, une remarque ou une note qui commence par `=`, `@` ou `-` reçoit l'apostrophe.
5. Statut, canal et langue en mots ; motif d'annulation présent.
6. Prix `45.50` ; vide si pas chiffré. Options `2 × Planchette, 1 × Verre gravé`.
7. Une date enregistrée le 31.12 à 23:30 UTC sort le 01.01 à 00:30 ; heure d'été respectée.
8. Aucune ligne : les en-têtes seuls. Les en-têtes sont exactement ceux ci-dessus.
9. Le relevé des paiements ne change pas d'un octet.

**Droits et route**
10. Propriétaire : 200, BOM, nom de fichier daté, `no-store`. Bureau et accueil : 403. Propriétaire d'une autre cave : 403. Fichier inconnu : 400, rien au journal.

**Base, deux caves**
11. Rien de la cave B dans les fichiers de A.
12. Ordre, annulées, venues, remarques et notes présentes ; 250 lignes sortent toutes.
13. Un visiteur effacé disparaît, sa réservation reste sans donnée personnelle. Un vrai visiteur nommé « Visiteur effacé » reste.
14. Deux accords : le dernier sort. Aucun : « Non ».
15. Un jeton collé dans une remarque ne sort pas ; aucun jeton de la base n'est dans les fichiers.
16. Compte et dernière visite égaux à ceux de l'écran Visiteurs ; un visiteur sans réservation sort avec 0.
17. Une ligne de journal par téléchargement, sans nom ni e-mail.

**Parcours à 390 px**
18. Le propriétaire télécharge les deux fichiers. Bureau et accueil ne voient pas la carte. Rien ne déborde, 44 px au moins.

## Ce que les tests ne prouvent pas
Personne n'a ouvert le fichier dans un vrai Excel réglé en Suisse. À faire avec la première cave. Si un numéro s'abîme, `telephoneCsv` revient à l'apostrophe : numéro complet, moins joli.
