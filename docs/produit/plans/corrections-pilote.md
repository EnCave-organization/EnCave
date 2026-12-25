---
type: plan
maj: 2026-12-25
---

# Plan : les six corrections avant la première cave pilote (D-141)

> Écrit par le `planificateur` le 25.12.2026, resserré par le chef de cave. Constats : [[pilote]].
> **But :** une cave note n'importe quelle visite sans la perdre, le visiteur lit l'offre dans sa langue, la cave sait quand un message n'est pas parti et qui appeler, et le jeton du flux est cloisonné.
> Une PR à la fois, dans l'ordre. Les PR 3, 4 et 5 touchent `reservations/saisie.tsx`. Chaque PR ajoute sa ligne à la référence.

| PR | Quoi | Taille |
|---|---|---|
| 1 | Langue ajoutée après la publication, réglage des langues | petit |
| 2 | Heure libre : règles et base | moyen |
| 3 | Heure libre : écran de saisie et agenda | moyen |
| 4 | Coupure de réseau à l'enregistrement | petit |
| 5 | E-mail contrôlé, téléphone et e-mail dans le champ unique | petit |
| 6 | « À faire » : messages non partis | petit |
| 7 | « Un souci ? » | petit |
| 8, 9 | `flux_jetons` : table et code, puis retrait de la colonne | petit |

## PR 1 : langues
**Règle, sans changement de schéma.** Pour une offre publiée, à chaque enregistrement et à chaque changement des langues de la cave, `languesPubliees` gagne toute langue de la cave dont le texte est « relu » avec un titre. Rien n'est jamais retiré. Un « Publier sans cette langue » n'est pas défait en silence : il ne retire que des langues vides ou à relire, et la langue ne revient que si la cave la relit ; le message d'après le dit.
- `src/domaine/offres/regles.ts` : `languesAPublier(offre, languesCave)`, pure. `src/db/offres.ts` : `enregistrerOffre` reçoit la cave, applique la règle si publiée, rend les langues ajoutées, note `langue_publiee`.
- `offres/actions.ts` : `?fait=enregistree&plus=de`, `revalidatePath` de `/r/<slug>`. `offres/page.tsx` : « Offre enregistrée. Elle est maintenant visible aussi en allemand. »
- `reglages/presentation` : champ « Langues de l'accueil » (puces, français coché et fixe), enregistré par `src/db/page-cave.ts`, qui applique la règle aux offres publiées dans la même transaction. Pas de nouvel onglet.
- **Tests, unité :** publiée `[fr]`, cave `[fr, de]`, allemand relu : `[fr, de]` ; allemand à relire, ou relu sans titre : `[fr]` ; anglais relu hors langues de la cave : pas ajouté ; `[fr, de]` dont l'allemand repasse à relire : inchangé.
- **Tests, base :** scénario du vigneron, `lireModule(cave, "de")` rend le titre allemand et `enFrancais: false` ; « Publier sans », puis changement de prix : l'allemand reste non publié ; « J'ai relu » puis enregistrer : publié et noté ; la cave ajoute l'allemand dans ses réglages, texte déjà relu : visible sans rouvrir l'offre, texte à relire : non ; français changé dans le même enregistrement : pas ajouté ; brouillon inchangé ; langues sans français refusées ; cave B intacte.
- **e2e 390 px :** offre publiée en français, titre allemand saisi, enregistré : le message nomme l'allemand, `/r/<slug>?lang=de` montre le titre sans « Auf Französisch ».

## PR 2 : heure libre, règles et base
1. La saisie de la cave peut porter `heureLibre`. Sans ce drapeau rien ne change (visiteur, lien personnel, assistant, demandes).
2. Avec lui, une heure hors de la grille donne un créneau calculé avec les règles ordinaires, marqué `horsGrille` : jamais visible en ligne.
3. Même « Forcer la saisie » qu'aujourd'hui pour : cave fermée, places dépassées (à cette heure exacte), offre incompatible, rendez-vous externe. Heure passée : la case existante. Le délai minimum ne vaut pas pour la cave.
4. Modifier sans changer la date ni l'heure : l'heure existante est toujours acceptée.
5. Glisser dans l'agenda : heure libre permise, jamais forcée.
6. Le plafond de 180 jours est levé pour la cave ; garde-fou contre la faute de frappe : `HORIZON_SAISIE_CAVE_JOURS` = 730. Les visiteurs gardent `horizonJours`.
- `src/domaine/calendrier/regles.ts` : `creneauAHeure(...)`, tiré de `creneauxDuJour`. `src/domaine/reservations/regles.ts` : la constante, `tropLoin` (« Cette date est à plus de deux ans : vérifie l'année. »), `refusDeplacement`. `src/db/reservations.ts` : `creneauVise`, `controlerPlace`, `modifierReservation`, `deplacerReservation`.
- **Tests** (offre le mardi, 10:00 et 15:00, 12 places, 60 min) : `creneauAHeure` à 14:30 ouvert et hors grille, fermé, occupé, externe, 10:00 dans la grille, 28.3.2027 à 02:30 absent. En base : 8 personnes à 14:30 avec le drapeau, refusé sans ; dimanche 15:00 ; invisible dans `lireModule` et refusé à `reserverEnLigne` ; places dépassées puis forcées ; jour fermé, incompatible, externe : refus puis forcé ; heures mal formées ; passé ; 300 jours accepté, 731 refusé ; de 8 à 10 sur place sans drapeau ; déplacer vers et depuis la grille ; `parVisiteur` toujours refusé ; deux saisies simultanées de 8 : une seule ; même `cleSoumission` : une seule ; offre d'une autre cave refusée ; drapeau à 10:00 compte dans la grille ; présent dans `lireJournee` et le flux iCal ; offre sur demande inchangée.

## PR 3 : heure libre, écran
- `reservations/saisie.tsx` : dernière puce « Autre heure », qui montre le champ d'heure des offres sur demande et poste `libre=oui`. Jour sans créneau : le champ s'affiche directement, « Pas de créneau ce jour-là pour cette offre. Indique l'heure. » L'heure tapée reste quand on change de jour ou d'offre. En modification, une heure hors grille ouvre « Autre heure » avec sa valeur. Si l'heure chevauche un créneau de l'offre : « Le créneau de 15:00 reste ouvert en ligne. Bloque-le dans l'agenda si tu n'as pas la place pour les deux. » `libre` rejoint le brouillon de reconnexion.
- `actions.ts`, `saisie-donnees.ts` (730 jours ; points du calendrier limités à `horizonJours`), `calendrier/grille.ts` et `selecteur-date.tsx` (option : les jours sans créneau restent actifs), agenda : pastille « Hors horaires », et `glisser.tsx` prévient « hors horaires ».
- **Tests, écran :** poste `heure=14:30` et `libre=oui` ; dimanche ; modification d'une heure libre sans saut ; nombre de personnes sans effet sur l'heure ; jour fermé et forcer ; ligne d'information à 14:30, pas à 17:30 ; sur demande inchangé.
- **e2e :** samedi 14:30 ; dimanche 15:00 ; date au-delà de 180 jours ; modifier de 8 à 10. Le test des jours grisés est réécrit ; aucun autre n'est assoupli.
- Mesurer « Nouvelle réservation » avant et après. Relecture `ux-ui` sur captures ; `secretaire-cave` et `vigneron-novice` rejouent.
- **Risque principal du lot :** une visite notée à la mauvaise heure sans que personne le voie.

## PR 4 : coupure de réseau
- Appel sans réponse : le formulaire reste, avec « Le réseau a coupé : la réservation n'est pas confirmée. Ta saisie reste ici. Réessaie quand le réseau revient : elle ne sera jamais enregistrée deux fois. » Erreur du serveur : « Un problème est survenu de notre côté. Ta saisie reste ici, réessaie. » Même `cleSoumission` à chaque essai. Si le premier envoi était arrivé, la fiche dit « Déjà enregistrée au premier envoi. Vérifie-la. »
- **Piège :** `redirect()` remonte comme une erreur dans le navigateur. Relancer d'abord les erreurs de Next (`unstable_rethrow`, lire sa page dans `node_modules/next/dist/docs/`).
- **Tests :** action qui rejette `TypeError`, une autre erreur, une redirection ; seconde saisie avec la même clé ; e2e hors ligne puis réseau remis ; e2e réponse perdue puis second essai : une seule réservation.

## PR 5 : e-mail contrôlé
- Le mot avec « @ » est l'e-mail, le reste le téléphone. Refus : « Cette adresse e-mail n'est pas complète (exemple : nom@domaine.ch). », « Indique un seul e-mail. », « Le téléphone semble incomplet. » La saisie reste. Visiteur connu : on complète ce qui manque, on n'écrase jamais. Même contrôle dans `modifierVisiteur`.
- `emailValide` importe `node:crypto` par son fichier : le sortir dans `src/domaine/connexion/email.ts` pour le navigateur.
- **Tests :** `jean.rey@gmial` refusé ; « 079 000 00 13 et luc@example.com » donne les deux ; `+41 (0)27…` ; deux e-mails ; vide accepté ; refus sans visiteur ni réservation créés ; autre e-mail connu non remplacé.

## PR 6 : messages non partis
- Dans « À faire », une ligne par message au visiteur en `echec` pour une visite à venir : « Confirmation non partie · Jean Rey », « Ouvrir », « C'est réglé ». Elle part quand le message part, quand la visite est passée, quand la cave corrige l'e-mail (tentatives remises à zéro), ou sur « C'est réglé » (état `bloque`, « Prévenu par la cave. »). Aucune migration.
- `src/db/jour.ts` (une requête de plus dans la même transaction), `aujourdhui/`, `src/db/notifications.ts`, `modifierVisiteur`.
- **Tests :** visite dans 5 jours présente, d'hier absente ; `simule`, `envoye`, `bloque` absents ; annulation en échec présente ; reprise après correction ; « C'est réglé » jamais repris ; cave B ; rôle accueil ne la voit pas. Mesurer « Aujourd'hui ».

## PR 7 : « Un souci ? »
- Contact lu dans la configuration (`ENCAVE_AIDE_TELEPHONE`, `ENCAVE_AIDE_WHATSAPP`, `NEXT_PUBLIC_CONTACT_EMAIL`, `ENCAVE_AIDE_DELAI`). Rien de configuré : aucun lien, page 404. Téléphone : ligne dans « Plus » ; ordinateur : bas du menu. Tous les rôles. Page `/cave/<slug>/aide`.
- **Tests :** rien, `tel:`, `wa.me`, valeur mal formée ignorée, aucun contact en dur, cible de 44 px.

## PR 8 et 9 : `flux_jetons`
- Le build migre pendant que l'ancien code sert encore, et `trouverCave` lit toutes les colonnes nommées : retirer la colonne dans la même PR ferait tomber l'application.
- **PR 8 :** table cloisonnée sur le modèle de `0019_whatsapp.sql`, copie des jetons, `caves.flux_jeton` gardée en base mais sortie de `schema.ts` (retirer à la main le `DROP COLUMN` proposé). `jetonFlux` crée la ligne si elle manque. `flux_jetons` dans `TABLES_EXCLUES`.
  - *Fait, avec un ajout :* deux déclencheurs gardent la colonne et la table égales. Sans eux, une cave créée ou un lien refait par l'ancien code pendant la mise en ligne casserait un abonnement ou laisserait l'ancien lien ouvert ; même chose après un retour à la version d'avant. Le code de la PR 8 ne lit pas la colonne : la PR 9 peut la retirer pendant qu'il sert.
- **PR 9 (accord de Sam, D-142) :** seulement après le déploiement vérifié de la 8 : retrait des déclencheurs `flux_jeton_vers_table` et `flux_jeton_vers_caves`, de leurs fonctions et de la colonne, puis fermeture du point dans `docs/SECURITY.md`. *Fait (migration 0026), accord de Sam le 25.12.2026. La migration s'annule si un jeton manque dans la table.*
- **Tests :** même jeton après migration ; l'ancien code passe encore ; cloisonnement ; cave neuve et deux appels simultanés ; 404 identique ; export sans jeton.

## Hors périmètre
Heure libre pour le visiteur ou l'assistant, mode hors ligne, autres formulaires en coupure, rebonds Brevo, alertes à la cave en échec, nom remplacé en silence, retirer une langue publiée, capacité partagée entre deux créneaux d'une offre.
**Maquette :** aucune. La saisie reprend des éléments d'un écran validé par Sam ; « Un souci ? » tient en trois lignes.
