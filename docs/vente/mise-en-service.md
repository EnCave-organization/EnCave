---
type: vente
maj: 2026-12-25
---

# Mise en service d'une cave

Compte une heure sur place, sur le téléphone de la cave. La préparation se fait avant.

## Avant de venir

Sans les cinq premiers points, ne prends pas de rendez-vous de mise en service.

- [ ] Les e-mails sont en réel (ta décision, [passage en réel](../bascule-reel.md)). En mode test, ils arrivent tous chez toi : la cave ne reçoit pas son code de connexion et les visiteurs ne reçoivent rien.
- [ ] L'accord est signé ([accord](accord-pilote.md)).
- [ ] Les pages conditions et confidentialité d'EnCave ne sont plus provisoires.
- [ ] `CRON_SECRET` (la tâche du soir) est posé et la tâche tourne : sans elle, pas de rappel ni de résumé, alors que l'offre les promet.
- [ ] La base est copiée chaque nuit, chiffrée, et une restauration a été essayée. Construit, première copie restaurée à l'essai le 25.12.2026 ([sauvegarde](../sauvegarde.md)) ; restent à constater un passage de nuit et à faire une restauration à la main.
- [ ] Vercel Pro et Neon payant sont activés ([passage en réel](../bascule-reel.md)).
- [ ] La signature DKIM d'`encave.ch` est posée chez Brevo (elle prouve que l'e-mail vient bien de toi et lui évite les indésirables).
- [ ] La cave est ouverte dans EnCave par l'agent, offres saisies.

Retirer `ENCAVE_DEMO` (la cave de démonstration) coupe aussi ta connexion à son espace de cave. Prévois comment tu feras les démos suivantes avant de le demander.

## Sur place

### Connexion et équipe

- [ ] La personne propriétaire se connecte avec son e-mail et le code reçu.
- [ ] La page est ajoutée à l'écran d'accueil du téléphone.
- [ ] Les autres personnes sont ajoutées, avec leur rôle.

### Offres et horaires

- [ ] Pour chaque offre : prix, durée, minimum et maximum de personnes, lieu de rendez-vous, options.
- [ ] Confirmation immédiate ou validée par la cave, délai minimum, conditions d'annulation.
- [ ] Paiement réglé sur « sans paiement » ou « sur place ». Le paiement en ligne n'encaisse rien de réel aujourd'hui.
- [ ] Textes allemands et anglais relus.
- [ ] Créneaux, fermetures, offres qui ne peuvent pas avoir lieu en même temps.
- [ ] Agenda Google ou Outlook relié, si la cave le veut. Ajoute un rendez-vous d'essai et vérifie que le créneau se ferme.

### Page et messages

- [ ] Nom, adresse, téléphone, mentions légales et conditions de la cave (Réglages, Paiement, même sans paiement en ligne).
- [ ] Confirmation, rappel, modification, annulation et merci relus ensemble.
- [ ] Alertes choisies, dont le résumé du soir.
- [ ] Lien de l'avis Google, si la cave le veut.
- [ ] Réservations déjà prises pour les semaines à venir inscrites dans l'agenda.

## Une réservation d'essai, du début à la fin

Avec un autre téléphone et ta propre adresse.

1. [ ] Ouvre le lien de la cave et réserve.
2. [ ] La confirmation arrive (regarde aussi les indésirables).
3. [ ] La cave reçoit son alerte et voit la réservation dans l'agenda.
4. [ ] La cave change l'heure ; le message de modification arrive.
5. [ ] Annule avec le lien reçu ; la place redevient libre.
6. [ ] La cave note elle-même une réservation « par téléphone », puis l'annule.
7. [ ] Avant 18 h, réserve pour demain, à une heure plus tard que maintenant. Le soir, vérifie que le rappel et le résumé sont arrivés, puis annule. Le rappel ne part que pour une réservation prise au moins 24 h avant la visite, et la tâche du soir passe vers 18 h (19 h en été).

## Seulement quand l'essai est réussi

- [ ] Lien ou bouton posé sur le site, lien copié pour Instagram et WhatsApp.
- [ ] Code QR téléchargé.

## Avant de partir

- [ ] La cave a ton numéro : [téléphone]. Tu dis quand tu réponds : [à trancher par Sam : délai de réponse, surtout le samedi].
- [ ] La cave a lu [sa page en cas de panne](samedi-en-panne.md).
- [ ] Date du bilan, avant la fin des trois mois gratuits : [date].
- [ ] Toi, deux jours après : vérifie la première vraie réservation et ses e-mails.
- [ ] Toi, sept jours après : dix minutes au téléphone.
