---
type: guide
maj: 2026-12-18
---

# Demander à Google l'accès à l'API Business Profile

> Pour Sam. C'est la porte qui permet à EnCave de tenir la fiche Google des caves (E9, [[produit/plans/e9-fiche-google]], D-114). **Gratuit.** La demande se dépose au nom d'EnCave, donc c'est toi qui la fais. Source : https://developers.google.com/my-business/content/prereqs (lue le 18.12.2026).

## Ce que Google demande
1. **Gérer une fiche Google vérifiée et active depuis au moins 60 jours.** Ce peut être la fiche d'EnCave ou celle d'un client dont tu es gestionnaire.
2. **Un site web** pour l'établissement de cette fiche, affiché sur la fiche.
3. **Un projet Google Cloud** (gratuit), dont on donne le numéro dans la demande.
4. **Déposer la demande avec une adresse qui gère la fiche** (propriétaire ou gestionnaire).

Délai de réponse : non précisé par Google (le formulaire parle de jusqu'à deux semaines, des intégrateurs de quelques jours à quelques semaines). Sans accord, l'API répond toujours « quota 0 ».

## Le chemin le plus court (recommandé)
**Te faire ajouter comme gestionnaire de la fiche d'une cave amie qui a un site**, et dont la fiche existe depuis plus de 60 jours (une cave de Chamoson, la cave pilote…). Ça marche tout de suite, sans attendre 60 jours. C'est un message de toi à la cave : je ne l'envoie pas.

**Plan B :** créer la fiche Google d'EnCave (Fully, zone desservie « Valais », sans adresse publique, avec le site où la landing est en ligne). Il faut alors attendre 60 jours après la vérification : à lancer aujourd'hui si tu préfères ne rien demander à une cave.

## Étapes (≈ 20 minutes ; tout se fait au téléphone sauf l'étape 3, sur ordinateur)

**1. Choisir le compte Google d'EnCave.** Le même pour tout : la fiche, le projet, la demande. Si tu as une adresse `@encave.ch` reliée à Google, prends-la ; sinon ton Gmail.

**2. Devenir gestionnaire de la fiche (chemin recommandé).**
La cave, depuis son téléphone : ouvrir Google Maps, toucher sa photo de profil, « Votre fiche d'établissement », les trois points, « Paramètres de la fiche », « Personnes et accès », « + », taper ton adresse, rôle « Gestionnaire », « Inviter ».
Toi : accepter l'invitation reçue par e-mail.
Les libellés peuvent changer un peu selon la version de Google Maps ; l'aide de Google : https://support.google.com/business/answer/3403100
*Résultat attendu :* la fiche de la cave apparaît sur https://business.google.com quand tu es connecté.

**3. Créer le projet Google Cloud.**
1. Ouvrir https://console.cloud.google.com avec ce compte, accepter les conditions.
2. En haut, « Sélectionner un projet », « Nouveau projet », nom : `encave`, « Créer ».
3. Sur l'accueil du projet, carte « Informations sur le projet » : **noter le numéro du projet** (une suite de chiffres, pas l'ID).
*Si ça bloque :* une carte bancaire n'est pas demandée pour ça ; si Google en demande une, arrête-toi et dis-le moi.

**4. Déposer la demande.**
1. Ouvrir https://support.google.com/business/contact/api_default
2. Choisir **« Application for Basic API Access »**.
3. Remplir (en anglais, à copier ; si le formulaire pose ses questions autrement, l'essentiel est le texte du cas d'usage) :
   - *Company name :* EnCave
   - *Company website :* https://encave-ashen.vercel.app (le 18.12.2026, `encave.ch` affiche encore « coming soon » : tant que c'est le cas, donne l'adresse où la landing est en ligne)
   - *Business email :* l'adresse du point 1
   - *Project number :* le numéro du point 3
   - *Use case / description :*
     > EnCave is a booking manager for small wineries in Valais, Switzerland. Each winery connects its own Business Profile with OAuth and reviews every change before it is published. We set its booking link (place action link to its EnCave booking page), opening hours and closures, description and photos, kept in sync with the winery's calendar. Later, we will prepare review replies that the winery validates. We never manage profiles without the owner's consent.
   - *Number of locations :* 1 to 10 for now
4. Envoyer.
*Résultat attendu :* un e-mail de Google, puis le quota passe de 0 à 300 requêtes par minute (je le vérifie).

**5. Me dire « demande Google envoyée »** dans le fil. Je m'occupe ensuite de tout le reste : activer les 7 API, l'écran de consentement OAuth, les clés dans Vercel.

## Ce qui viendra après l'accord (rien à faire pour toi aujourd'hui)
- **Écran de consentement OAuth.** Le scope `business.manage` est « sensible » : pour plus de 100 caves, Google vérifie l'application (page de confidentialité définitive sur `encave.ch`, vidéo de démonstration, domaine vérifié). Pour la cave pilote et les premières caves, l'application peut tourner sans cette vérification, avec un écran d'avertissement de Google. Les pages `/confidentialite` actuelles sont provisoires : elles devront être définitives avant la vérification.
- **Publication réelle** sur une vraie fiche : seulement avec ton feu vert (`GOOGLE_FICHE_MODE=reel`).
