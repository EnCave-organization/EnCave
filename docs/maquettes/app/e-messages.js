/* Ce que reçoivent le visiteur et la cave : confirmation, rappel, annulation, remerciement, reçu (E4.1 à E4.5, E7.4, E7.5, E8.5), en français, allemand et anglais.
   Et la page « Tous les écrans » : chaque fonctionnalité de la référence, avec son écran. */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;
  var DAYS = { fr: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], de: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'], en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
  var MONTHS = { fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] };
  EC.vday = function (iso, l) { var d = EC.D(iso); return l === 'de' ? DAYS.de[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS.de[d.getMonth()] : l === 'en' ? DAYS.en[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS.en[d.getMonth()] : DAYS.fr[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS.fr[d.getMonth()]; };
  EC.vtime = function (t, l) { return l === 'de' ? t + ' Uhr' : t; };
  EC.VMONTHS = MONTHS; EC.VDAYS = DAYS;
  EC.oname = function (o, l) { return (o.t[l] || o.t.fr)[0]; };

  var L = {
    fr: { hello: 'Bonjour', bye: 'À bientôt au caveau,', what: 'Offre', when: 'Date', who: 'Personnes', where: 'Lieu', pay: 'Paiement', ref: 'Numéro', cal: 'Ajouter à mon agenda', manage: 'Modifier ou annuler', review: 'Laisser un avis sur Google', people: function (n) { return n + (n > 1 ? ' personnes' : ' personne'); }, foot: 'Vous recevez ce message parce que vous avez réservé à la Cave des Trois Murets. Aucune publicité ne vous sera envoyée sans votre accord.' },
    de: { hello: 'Guten Tag', bye: 'Bis bald im Weinkeller,', what: 'Angebot', when: 'Datum', who: 'Personen', where: 'Ort', pay: 'Zahlung', ref: 'Nummer', cal: 'In meinen Kalender eintragen', manage: 'Ändern oder stornieren', review: 'Bewertung auf Google schreiben', people: function (n) { return n + (n > 1 ? ' Personen' : ' Person'); }, foot: 'Sie erhalten diese Nachricht, weil Sie bei der Cave des Trois Murets gebucht haben. Ohne Ihre Zustimmung erhalten Sie keine Werbung.' },
    en: { hello: 'Hello', bye: 'See you soon at the cellar,', what: 'Experience', when: 'Date', who: 'Guests', where: 'Where', pay: 'Payment', ref: 'Reference', cal: 'Add to my calendar', manage: 'Change or cancel', review: 'Leave a review on Google', people: function (n) { return n + (n > 1 ? ' guests' : ' guest'); }, foot: 'You are receiving this message because you booked at Cave des Trois Murets. No advertising will be sent without your consent.' }
  };
  var TXT = {
    confirmation: {
      fr: ['Votre réservation est confirmée', 'Nous nous réjouissons de vous accueillir. Voici le détail de votre visite.'],
      de: ['Ihre Buchung ist bestätigt', 'Wir freuen uns auf Ihren Besuch. Hier sind die Einzelheiten.'],
      en: ['Your booking is confirmed', 'We look forward to welcoming you. Here are the details of your visit.']
    },
    demande: {
      fr: ['Nous avons bien reçu votre demande', 'La cave vous répond dans les 48 heures. Vos places sont tenues en attendant.'],
      de: ['Wir haben Ihre Anfrage erhalten', 'Der Weinkeller antwortet Ihnen innert 48 Stunden. Ihre Plätze bleiben so lange reserviert.'],
      en: ['We have received your request', 'The cellar will reply within 48 hours. Your places are held in the meantime.']
    },
    rappel: {
      fr: ['C\'est demain : votre visite au caveau', 'Petit rappel pour demain. Si vous avez un empêchement, prévenez-nous avec le lien ci-dessous.'],
      de: ['Morgen ist es so weit: Ihr Besuch im Weinkeller', 'Eine kurze Erinnerung für morgen. Falls Sie verhindert sind, nutzen Sie bitte den Link unten.'],
      en: ['Tomorrow: your visit to the cellar', 'A quick reminder for tomorrow. If you cannot make it, please let us know with the link below.']
    },
    annulation: {
      fr: ['Votre réservation est annulée', 'Votre réservation ci-dessous est annulée. Si un paiement a été fait, il est remboursé sur le même moyen de paiement sous 3 à 5 jours.'],
      de: ['Ihre Buchung wurde storniert', 'Die untenstehende Buchung wurde storniert. Eine bereits geleistete Zahlung wird innert 3 bis 5 Tagen auf dasselbe Zahlungsmittel zurückerstattet.'],
      en: ['Your booking is cancelled', 'The booking below has been cancelled. Any payment made is refunded to the same payment method within 3 to 5 days.']
    },
    merci: {
      fr: ['Merci pour votre visite', 'Merci d\'être venus hier. Si le moment vous a plu, un avis sur Google nous aide beaucoup : il suffit d\'une minute.'],
      de: ['Vielen Dank für Ihren Besuch', 'Danke, dass Sie gestern bei uns waren. Wenn es Ihnen gefallen hat, hilft uns eine Bewertung auf Google sehr. Es dauert nur eine Minute.'],
      en: ['Thank you for your visit', 'Thank you for coming yesterday. If you enjoyed it, a Google review helps us a lot. It only takes a minute.']
    },
    recu: {
      fr: ['Votre reçu', 'Nous avons bien reçu votre paiement. Ce message vaut reçu.'],
      de: ['Ihre Quittung', 'Wir haben Ihre Zahlung erhalten. Diese Nachricht gilt als Quittung.'],
      en: ['Your receipt', 'We have received your payment. This message is your receipt.']
    }
  };
  var PAYL = {
    fr: { onsite: function (a) { return a + ', à régler sur place'; }, paid: function (a) { return a + ', payé en ligne'; }, dep: function (p, d) { return 'Acompte de ' + p + ' payé, solde de ' + d + ' sur place'; }, free: 'Gratuit' },
    de: { onsite: function (a) { return a + ', vor Ort zu bezahlen'; }, paid: function (a) { return a + ', online bezahlt'; }, dep: function (p, d) { return 'Anzahlung von ' + p + ' bezahlt, Restbetrag von ' + d + ' vor Ort'; }, free: 'Kostenlos' },
    en: { onsite: function (a) { return a + ', to be paid at the cellar'; }, paid: function (a) { return a + ', paid online'; }, dep: function (p, d) { return 'Deposit of ' + p + ' paid, balance of ' + d + ' at the cellar'; }, free: 'Free' }
  };
  EC.mailSubject = function (kind, l) { return TXT[kind][l][0]; };
  EC.mail = function (kind, b, l) {
    var o = EC.offer(b.offer), v = EC.visitor(b.visitor), s = L[l], t = TXT[kind][l], c = EC.db.cave, tot = EC.amount(b), paid = EC.paid(b), P = PAYL[l];
    var pay = !tot ? P.free : paid >= tot ? P.paid(EC.chf(tot)) : paid > 0 ? P.dep(EC.chf(paid), EC.chf(tot - paid)) : P.onsite(EC.chf(tot));
    var name = v ? v.name.split(' ')[0] === 'Famille' ? v.name : v.name : '';
    var rows = [[s.what, esc(EC.oname(o, l))], [s.when, EC.cap(EC.vday(b.date, l)) + ', ' + EC.vtime(b.time, l)], [s.who, s.people(EC.people(b))], [s.where, esc(o.place)]];
    if (kind !== 'merci' && kind !== 'annulation') rows.push([s.pay, pay]); rows.push([s.ref, b.ref]);
    var btns = kind === 'merci' ? '<a class="m-btn" data-say="Ouvre la page d\'avis Google de la cave.">' + s.review + '</a>' : kind === 'annulation' || kind === 'recu' ? '' : '<a class="m-btn" data-say="Télécharge le fichier d\'agenda (.ics) de la visite.">' + s.cal + '</a><a class="m-btn m-btn--quiet" href="#/v/gerer?b=' + b.id + '">' + s.manage + '</a>';
    return '<article class="mail" lang="' + l + '" style="--mod:' + EC.db.widget.color + '"><header class="m-top"><span class="m-logo">' + c.short + '</span><span>' + esc(c.name) + '</span></header><div class="m-body"><h3>' + t[0] + '</h3><p>' + s.hello + ' ' + esc(name) + ',</p><p>' + t[1] + '</p>' +
      (kind === 'merci' ? '' : '<dl class="m-kv">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>') + (btns ? '<div class="m-acts">' + btns + '</div>' : '') +
      '<p>' + s.bye + '<br>Pierre et Claire<br>' + esc(c.name) + ' · ' + esc(c.phone) + '</p></div><footer class="m-foot">' + s.foot + '</footer></article>';
  };

  /* ---------- messages reçus ---------- */
  var KINDS = [['confirmation', 'Confirmation', 'Dès que la réservation est confirmée, avec le fichier d\'agenda', 'b1'], ['demande', 'Demande reçue', 'Pour une offre que la cave valide', 'b9'], ['rappel', 'Rappel de la veille', 'La veille à 18:00', 'b1'], ['annulation', 'Annulation', 'Quand le visiteur ou la cave annule', 'b30'], ['merci', 'Remerciement et avis', 'Le lendemain, sauf visiteur absent', 'b26'], ['recu', 'Reçu de paiement', 'À chaque encaissement', 'b16']];
  var CAVE = [['alerte', 'Alerte : nouvelle réservation', 'Par e-mail, et sur WhatsApp si la cave le veut'], ['resume', 'Résumé du soir', 'Chaque soir à 18:30 : qui vient demain']];
  function wa(kind) {
    var msgs = kind === 'alerte'
      ? ['<b>Nouvelle réservation</b><br>Dégustation des cépages autochtones<br>Sam. 19 déc., 15:00 · 4 pers. · allemand<br>Katrin Weber, par le site<br>Il reste 8 places.', '<b>Annulation</b><br>Soirée raclette et Cornalin, ven. 18 déc.<br>Laura Bianchi, 2 pers. Remboursée de 130 CHF.<br>Il reste 9 places.', '<b>Demande à valider</b><br>Visite des vignes, mer. 16 déc., 13:00 · 6 pers.<br>Peter Schmid. Places tenues 48 h.<br><u>Ouvrir dans EnCave</u>']
      : ['<b>Demain, mardi 15 décembre</b><br>10:00 Dégustation des cépages : Laura Bianchi, 2 pers., anglais<br>13:00 Visite des vignes : personne<br>15:00 Dégustation : bloqué (dentiste)<br><br>2 personnes en tout. Rien à valider.'];
    return '<div class="wa"><div class="wa-top"><span class="chat-av">' + ico('spark') + '</span><span><b>EnCave</b><small>Assistant de la Cave des Trois Murets</small></span></div><div class="wa-log">' + msgs.map(function (m, i) { return '<div class="wa-b">' + m + '<span class="wa-t num">' + (kind === 'alerte' ? ['16:48', '14:30', '18:10'][i] : '18:30') + '</span></div>'; }).join('') + '</div></div>';
  }
  EC.route('v/messages', function (a, q) {
    var k = q.k || 'confirmation', l = q.l || 'de', K = KINDS.filter(function (x) { return x[0] === k; })[0], C = CAVE.filter(function (x) { return x[0] === k; })[0], b = K ? EC.booking(q.b || K[3]) : null;
    var link = function (x) { return '<li><a href="#/v/messages?k=' + x[0] + '&l=' + l + '"' + (x[0] === k ? ' aria-current="page"' : '') + '><b>' + x[1] + '</b><span>' + x[2] + '</span></a></li>'; };
    var html = EC.vshell('messages', '<div class="vm"><aside class="vm-nav"><h2>Ce que reçoit le visiteur</h2><ul>' + KINDS.map(link).join('') + '</ul><h2>Ce que reçoit la cave</h2><ul>' + CAVE.map(link).join('') + '</ul></aside><div class="vm-main">' +
      (K ? '<div class="vm-bar">' + EC.seg('ml', [['fr', 'Français'], ['de', 'Deutsch'], ['en', 'English']], l, 'mailLang') + '<span class="quiet">De : ' + esc(EC.db.cave.name) + ' · Objet : ' + esc(EC.mailSubject(k, l)) + '</span></div>' + EC.mail(k, b, l) + '<p class="quiet vm-note">Le message part au nom de la cave, dans la langue mémorisée à la première réservation. Un visiteur germanophone ne lit aucun mot de français.</p>'
        : '<div class="vm-bar"><span class="quiet">' + (k === 'alerte' ? 'Sur le WhatsApp de Pierre, au moment où ça arrive.' : 'Sur le WhatsApp de Pierre, chaque soir à 18:30.') + '</span></div>' + wa(k) + '<p class="quiet vm-note">La cave choisit ses alertes dans <a class="lnk" href="#/reglages/messages">Réglages, Messages</a>.</p>') + '</div></div>');
    return { title: 'Messages reçus', html: html };
  }, { surface: 'visiteur' });
  EC.on('mailLang', function (el) { EC.setQ('l', el.dataset.v); });

  /* ---------- tous les écrans ---------- */
  var PLAN = [
    ['E1', 'Catalogue d\'offres', [['E1.1', 'Créer, modifier, dupliquer, archiver', 'offres'], ['E1.2 à E1.6', 'Type, prix, durée, options, photos, lieu', 'offres/cepages'], ['E1.7', 'Textes en français, l\'IA propose l\'allemand et l\'anglais', 'offres/apero?l=de'], ['E1.8', 'Dicter une offre', 'offres', 'Bouton « Dicter »'], ['E1.9, E1.10', 'Confirmation, délai, annulation', 'offres/vignes']]],
    ['E2', 'Calendrier et disponibilités', [['E2.1 à E2.3', 'Créneaux réguliers, dates, sur demande', 'offres/cepages/disponibilites'], ['E2.4', 'Fermetures', 'reglages/agenda'], ['E2.5', 'Vues jour, semaine, mois', 'agenda?v=semaine'], ['E2.6', 'Outlook et Google Agenda', 'reglages/agenda'], ['E2.7', 'Bloquer un créneau d\'un geste', 'agenda?v=jour&d=2026-12-16']]],
    ['E3', 'Réservations', [['E3.1, E3.2', 'Saisie en 30 secondes, places calculées', 'reservations', 'Bouton « Nouvelle réservation »'], ['E3.3 à E3.5', 'États, fiche, visiteur, historique', 'reservations/b19'], ['E3.6, E3.7', 'Modifier, annuler avec motif', 'reservations/b14'], ['E3.8', 'Demande de groupe à chiffrer', 'reservations/b10'], ['E3.9', 'Liste, recherche, filtres', 'reservations?f=toutes'], ['E3.5', 'Fiche du visiteur', 'visiteurs/v20']]],
    ['E4', 'Notifications', [['E4.1 à E4.3', 'Confirmation, rappel, lien personnel', 'v/messages?k=confirmation&l=de'], ['E4.3', 'Modifier ou annuler par le lien', 'v/gerer?b=b11'], ['E4.4, E4.5', 'Alertes et résumé du soir pour la cave', 'v/messages?k=resume'], ['E4.6', 'Modèles de messages', 'reglages/messages']]],
    ['E5', 'Module pour le site', [['E5.1, E5.2, E5.5', 'Code à coller, forme, couleurs', 'reglages/site'], ['E5.3, E5.4, E5.7, E5.8', 'Le visiteur réserve en quatre étapes, dans sa langue', 'v/site'], ['E5.6', 'Page de réservation hébergée', 'v/page']]],
    ['E6', 'Assistant e-mail et WhatsApp', [['E6.1', 'Relier la boîte e-mail et WhatsApp', 'reglages/assistant'], ['E6.2 à E6.6, E6.9', 'Boîte de réception, brouillons à valider', 'demandes/d1'], ['E6.5', 'Demande que l\'assistant ne sait pas traiter', 'demandes/d4'], ['E6.7, E6.8', 'Dicter et poser des questions', 'assistant'], ['Section 11', 'Niveaux d\'autonomie et garde-fous', 'reglages/assistant']]],
    ['E7', 'Jour J et suivi', [['E7.1, E7.2, E7.6', 'Liste du jour, arrivées, visiteurs de passage', 'aujourdhui'], ['E7.3', 'Note après la visite', 'reservations/b24'], ['E7.4, E7.5', 'Remerciement et avis Google', 'v/messages?k=merci&l=fr']]],
    ['E8', 'Paiement en ligne', [['E8.1', 'Réglage par offre', 'offres/raclette'], ['E8.2', 'Twint et cartes, côté visiteur', 'v/page?offre=raclette'], ['E8.3, E8.4', 'Remboursements', 'reservations/b19'], ['E8.5', 'Reçu et relevé mensuel', 'paiements?t=releves'], ['E8.6', 'Versement sur le compte de la cave', 'reglages/paiement']]]
  ];
  EC.route('plan', function () {
    var n = PLAN.reduce(function (s, e) { return s + e[2].length; }, 0);
    var html = '<div class="plan" id="vmain"><div class="plan-in"><h1 class="title-page">Tous les écrans</h1><p class="lede">La maquette couvre les huit epics du rang 1 de la référence produit, de l\'offre au paiement. Chaque ligne ouvre l\'écran qui montre la fonctionnalité. Les données sont inventées et rien n\'est enregistré : recharger la page remet tout à zéro.</p>' +
      '<div class="plan-grid">' + PLAN.map(function (e) { return '<section class="ec-card"><h2 class="ec-card-title"><span class="ec-tag">' + e[0] + '</span>' + e[1] + '</h2><div>' + e[2].map(function (f) { return '<a class="line plan-line" href="#/' + f[2] + '"><span class="t"><b>' + f[1] + '</b><span>' + f[0] + (f[3] ? ' · ' + f[3] : '') + '</span></span>' + ico('chev') + '</a>'; }).join('') + '</div></section>'; }).join('') + '</div>' +
      '<section class="ec-card plan-load"><h2 class="ec-card-title">Chargement</h2><p class="muted">Chaque attente de plus de 300 ms montre le nom EnCave qui s\'écrit. Trois tailles : à l\'ouverture, pour un écran, dans un bloc. Un bouton garde son libellé et montre trois points.</p><div class="plan-loaders">' + EC.loader('lg') + EC.loader('', 'On prépare ta journée') + EC.loader('sm') + '<button class="ec-btn ec-btn--primary is-busy" type="button" aria-busy="true">Envoi</button></div></section>' + '<p class="foot">' + n + ' entrées. « Maintenant » est figé au samedi 12 décembre 2026, 09:40. Le bouton « Téléphone », en haut à droite, montre chaque écran à 390 px.</p></div></div>';
    return { title: 'Tous les écrans', html: html };
  }, { surface: 'plan' });
})();
