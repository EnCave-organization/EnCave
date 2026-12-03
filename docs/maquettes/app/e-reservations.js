/* Réservations : liste et recherche (E3.9), fiche et historique (E3.3 à E3.5), saisie rapide (E3.1, E3.2), modifier (E3.6), annuler (E3.7),
   demande à chiffrer (E3.8), remboursement manuel (E8.4), messages envoyés (E4.1 à E4.3). */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;
  var CANCEL_AT = { b27: '2026-12-08 09:02', b28: '2026-12-08 14:30', b30: '2026-12-03 07:45' };
  var METHOD = { twint: 'Twint', carte: 'carte' };
  var first = function () { return EC.user().name.split(' ')[0]; };

  EC.history = function (b) {
    var o = EC.offer(b.offer), v = EC.visitor(b.visitor), h = [], lang = EC.LG[v ? v.lang : b.lang || 'fr'].toLowerCase();
    var who = { site: 'Le visiteur, sur le site', telephone: 'Claire (bureau), après un appel', surplace: 'À l\'accueil', email: b.via ? 'L\'assistant, réponse validée par Claire' : 'Claire (bureau), depuis un e-mail', whatsapp: b.via ? 'L\'assistant, réponse validée par Claire' : 'Claire (bureau), depuis WhatsApp' }[b.channel];
    var asked = o.confirm === 'cave' && b.channel === 'site';
    h.push({ at: b.created, who: b.quote ? 'Le visiteur, par e-mail' : who, what: asked || b.quote ? 'Demande reçue, places tenues 48 h' : 'Réservation créée' });
    if (asked && b.status !== 'demandee' && !b.confirmedNow) h.push({ at: b.created.slice(0, 11) + '20:40', who: 'Pierre (propriétaire)', what: 'Demande validée' });
    EC.db.payments.forEach(function (p) { if (p.booking === b.id) h.push({ at: p.date + (p.dir === 'in' ? ' ' + b.created.slice(11) : ' 10:14'), who: p.dir === 'in' ? 'Le visiteur' : (p.label.indexOf('Claire') >= 0 ? 'Claire (bureau)' : 'Automatique'), what: (p.dir === 'in' ? 'Paiement de ' : 'Remboursement de ') + EC.chf(p.amount) + ' par ' + METHOD[p.method] + (p.label && p.dir === 'in' ? ' (' + p.label.toLowerCase() + ')' : '') }); });
    if (b.status !== 'demandee' && v && (v.email || v.phone) && b.channel !== 'surplace') h.push({ at: b.created.slice(0, 11) + (asked ? '20:41' : b.created.slice(11)), who: 'Automatique', what: 'Confirmation envoyée en ' + lang + (v.email ? ', par e-mail' : ', par WhatsApp') });
    if (CANCEL_AT[b.id]) h.push({ at: CANCEL_AT[b.id], who: b.status === 'annulee_cave' ? 'Pierre (propriétaire)' : 'Le visiteur, par son lien', what: 'Annulée. Motif : ' + b.reason.toLowerCase() });
    var eve = EC.add(b.date, -1);
    if (b.status.indexOf('annulee') < 0 && b.status !== 'demandee' && v && b.created.slice(0, 10) < eve && (eve < EC.now.date || (eve === EC.now.date && EC.now.time >= '18:00'))) h.push({ at: eve + ' 18:00', who: 'Automatique', what: 'Rappel de la veille envoyé' });
    if ((b.status === 'venue' || b.status === 'absente') && !b.extra.length) h.push({ at: b.date + ' ' + b.time, who: 'Lucie (accueil)', what: b.status === 'venue' ? 'Arrivée cochée' : 'Marquée absente' });
    if (b.status === 'venue' && v && EC.add(b.date, 1) <= EC.now.date && !b.walkin) h.push({ at: EC.add(b.date, 1) + ' 10:00', who: 'Automatique', what: 'Remerciement et invitation à laisser un avis envoyés' });
    return h.concat(b.extra).sort(function (x, y) { return x.at < y.at ? -1 : x.at > y.at ? 1 : 0; });
  };

  /* ---------- liste ---------- */
  var FILTERS = [['traiter', 'À traiter'], ['avenir', 'À venir'], ['passees', 'Passées'], ['annulees', 'Annulées'], ['toutes', 'Toutes']];
  function match(b, f) {
    var fut = EC.future(b.date, b.time), can = b.status.indexOf('annulee') === 0;
    if (f === 'traiter') return b.status === 'demandee';
    if (f === 'avenir') return fut && !can;
    if (f === 'passees') return !fut && !can;
    if (f === 'annulees') return can;
    return true;
  }
  function brow(b) {
    var v = EC.visitor(b.visitor), o = EC.offer(b.offer), amt = EC.amount(b), l = (v ? v.lang : b.lang || 'fr').toUpperCase();
    return '<li class="ec-row tr tr--b" style="--cols:var(--bcols)"><div class="num c-strong b-time">' + b.time + '</div>' +
      '<div class="c-main"><a class="cover ec-row-title" href="#/reservations/' + b.id + '">' + esc(EC.bname(b)) + '</a><div class="ec-row-sub"><span class="num">' + EC.people(b) + ' pers.</span> · ' + l + (b.note ? ' · ' + esc(b.note.length > 34 ? b.note.slice(0, 32) + '…' : b.note) : '') + '</div></div>' +
      '<div class="b-offer">' + esc(o.name) + '</div><div class="c-hide">' + EC.channel(b.channel) + '</div><div>' + EC.status(b) + '</div><div class="num c-end c-strong">' + (amt == null ? '<span class="muted">à fixer</span>' : amt ? EC.chf(amt) : '<span class="muted">gratuit</span>') + '</div></li>';
  }
  EC.route('reservations', function (a, q) {
    var f = q.f || (q.q ? 'toutes' : 'avenir'), s = (q.q || '').toLowerCase(), oid = q.o || '';
    var list = EC.db.bookings.filter(function (b) {
      if (!match(b, f)) return false; if (oid && b.offer !== oid) return false; if (!s) return true;
      var v = EC.visitor(b.visitor) || {}; return [EC.bname(b), v.name, v.email, v.phone, b.ref, EC.offer(b.offer).name, b.note].join(' ').toLowerCase().indexOf(s) >= 0;
    });
    var desc = f === 'passees' || f === 'annulees' || f === 'toutes';
    list.sort(function (x, y) { var k = (x.date + x.time < y.date + y.time ? -1 : 1); return desc ? -k : k; });
    var days = [], by = {}; list.forEach(function (b) { if (!by[b.date]) { by[b.date] = []; days.push(b.date); } by[b.date].push(b); });
    var count = function (k) { return EC.db.bookings.filter(function (b) { return match(b, k); }).length; };
    var html = EC.head('Réservations', '<b>' + EC.plural(count('avenir'), 'réservation') + ' à venir</b>' + (count('traiter') ? ' · ' + count('traiter') + ' à traiter' : ''), EC.btn('Nouvelle réservation', { icon: 'plus', kind: 'primary', act: 'newBooking' })) +
      '<div class="filters"><form class="ec-search" data-submit="bSearch" role="search">' + ico('search') + '<input class="ec-input" name="q" type="search" value="' + esc(q.q || '') + '" placeholder="Nom, téléphone, numéro" aria-label="Chercher dans les réservations"></form>' +
      '<div class="chips" role="group" aria-label="Filtrer par état">' + FILTERS.map(function (x) { return '<button type="button" class="ec-chip" aria-pressed="' + (x[0] === f) + '" data-act="bFilter" data-k="f" data-v="' + x[0] + '">' + x[1] + (x[0] === 'traiter' && count('traiter') ? ' <span class="num">' + count('traiter') + '</span>' : '') + '</button>'; }).join('') + '</div>' +
      EC.select('o', [['', 'Toutes les offres']].concat(EC.db.offers.map(function (o) { return [o.id, o.name]; })), oid, 'data-change="bOffer" aria-label="Filtrer par offre"') + '</div>' +
      (list.length ? '<div class="cols" style="--cols:var(--bcols)" aria-hidden="true"><span>Heure</span><span>Visiteur</span><span>Offre</span><span>Canal</span><span>État</span><span class="c-end">Montant</span></div>' +
        days.map(function (d) { var n = by[d].reduce(function (t, b) { return t + (EC.holds(b) ? EC.people(b) : 0); }, 0); return '<section class="grp"><h2 class="ec-group-title">' + EC.day(d, { rel: true, long: true }) + (EC.diff(d, EC.now.date) >= -1 && EC.diff(d, EC.now.date) <= 1 ? ' <span>' + EC.day(d) + '</span>' : '') + ' <span>· ' + n + ' pers.</span></h2><ul class="ec-list cards">' + by[d].map(brow).join('') + '</ul></section>'; }).join('')
        : EC.empty('search', s ? 'Aucune réservation pour « ' + q.q + ' »' : 'Rien ici pour l\'instant', s ? 'Essaie un autre nom, un numéro de téléphone ou le numéro de réservation.' : f === 'traiter' ? 'Les demandes à valider ou à chiffrer apparaîtront ici.' : 'Les réservations de ce filtre apparaîtront ici.', s || f !== 'toutes' ? '<a class="lnk" href="#/reservations?f=toutes">Voir toutes les réservations</a>' : ''));
    return { title: 'Réservations', html: html };
  }, { nav: 'reservations' });
  EC.on('bFilter', function (el) { EC.setQ(el.dataset.k, el.dataset.v); });
  EC.on('bSearch', function (f) { EC.setQ('q', f.q.value.trim()); });
  document.addEventListener('change', function (e) { var t = e.target.closest('[data-change]'); if (t && EC.act[t.dataset.change]) EC.act[t.dataset.change](t); });
  EC.on('bOffer', function (el) { EC.setQ('o', el.value); });

  /* ---------- fiche ---------- */
  EC.route('reservations/:id', function (a) {
    var b = EC.booking(a.id); if (!b) return { redirect: '#/reservations' };
    var o = EC.offer(b.offer), v = EC.visitor(b.visitor), pay = EC.payInfo(b), fut = EC.future(b.date, b.time), can = b.status.indexOf('annulee') === 0, today = b.date === EC.now.date, d = { id: b.id };
    var lang = v ? v.lang : b.lang || 'fr', acts = '', top = '';
    if (b.status === 'demandee' && !b.quote) {
      acts = EC.btn('Refuser', { act: 'bCancel', data: { id: b.id, refuse: 1 } }) + EC.btn('Confirmer la réservation', { kind: 'primary', icon: 'check', act: 'bConfirm', data: d });
      top = '<div class="banner banner--attention">' + ico('hourglass') + '<span class="t"><b>À valider : les places sont tenues encore ' + EC.holdLeft(b) + '</b>Sans réponse de ta part, tu reçois un rappel. Rien n\'est annulé sans que tu le saches.' + (o.pay === 'deposit' || o.pay === 'full' ? ' Dès ta validation, le visiteur reçoit le lien pour payer ' + (o.pay === 'deposit' ? 'l\'acompte de ' + EC.chf(Math.round(pay.total * o.deposit) / 100) : EC.chf(pay.total)) + '.' : '') + '</span></div>';
    } else if (b.quote && b.status === 'demandee') {
      if (b.quote.state === 'sent') { acts = EC.btn('Refuser', { act: 'bCancel', data: { id: b.id, refuse: 1 } }); top = '<div class="banner banner--info">' + ico('send') + '<span class="t"><b>Prix envoyé : ' + EC.chf(b.quote.price) + ' par personne, ' + EC.chf(pay.total) + ' en tout</b>En attente de la réponse du visiteur. Les places restent tenues.</span>' + EC.btn('Maquette : le visiteur accepte', { sm: true, act: 'quoteAccept', data: d }) + '</div>'; }
      else acts = EC.btn('Refuser', { act: 'bCancel', data: { id: b.id, refuse: 1 } });
    } else if (b.status === 'confirmee') {
      acts = (fut ? EC.btn('Annuler', { act: 'bCancel', data: d }) + EC.btn('Modifier', { icon: 'pen', act: 'bEdit', data: d }) : '') + (today ? EC.btn('Cocher l\'arrivée', { kind: 'primary', icon: 'check', act: 'arrive', data: { id: b.id, s: 'venue' } }) : '');
    } else if (b.status === 'venue' || b.status === 'absente') acts = EC.btn(b.after ? 'Modifier la note' : 'Ajouter une note', { icon: 'note', act: 'visitNote', data: d });
    var quote = b.quote && b.quote.state === 'todo' && b.status === 'demandee' ? '<section class="ec-card ec-card--attention"><h2 class="ec-card-title">Chiffrer la demande</h2><form class="form" data-submit="quoteSend" data-id="' + b.id + '">' +
      '<div class="row2">' + EC.field('Prix par personne, en CHF', EC.input('price', 58, 'inputmode="decimal" data-input="quoteCalc"'), 'Le visiteur a indiqué un budget d\'environ 60 CHF.') + '<div class="ec-field"><span class="ec-label">Total pour ' + EC.people(b) + ' personnes</span><output class="quote-total num" id="quoteTotal">' + EC.chf(58 * EC.people(b)) + '</output></div></div>' +
      EC.field('Message au visiteur ' + EC.ai('Proposé par l\'IA'), EC.area('msg', 'Bonjour Madame Morand,\n\nMerci pour votre demande. Nous vous proposons, le jeudi 17 décembre à 16:00 : la visite de la cave, une dégustation de cinq vins et un apéritif dînatoire valaisan, pour 14 personnes.\n\nPrix : 58 CHF par personne, TVA incluse, soit 812 CHF. Règlement sur facture.\n\nUn mot de votre part suffit pour confirmer.\n\nCordialement,\nClaire Roduit', 9)) +
      '<div class="sh-foot" style="margin-top:0">' + EC.btn('Envoyer le prix au visiteur', { kind: 'primary', icon: 'send', submit: true }) + '</div></form></section>' : '';
    var opts = o.options.filter(function (op) { return b.opts[op.id]; }).map(function (op) { return b.opts[op.id] + ' × ' + op.name + ' (' + EC.chf(op.price * b.opts[op.id]) + ')'; }).join(', ');
    var moves = EC.db.payments.filter(function (p) { return p.booking === b.id; });
    var msgs = [];
    if (v && b.channel !== 'surplace') {
      if (b.status === 'demandee') msgs.push(['demande', 'Demande bien reçue', 'Envoyé ' + EC.stamp(b.created).toLowerCase()]);
      else msgs.push(['confirmation', 'Confirmation', 'Envoyée ' + EC.stamp(b.created.slice(0, 10)).toLowerCase() + ', avec le fichier d\'agenda']);
      if (can) msgs.push(['annulation', 'Annulation', 'Envoyée ' + (CANCEL_AT[b.id] ? EC.stamp(CANCEL_AT[b.id]).toLowerCase() : 'à l\'instant')]);
      else if (b.status !== 'demandee') {
        var eve = EC.add(b.date, -1), late = b.created.slice(0, 10) >= eve;
        msgs.push(['rappel', 'Rappel de la veille', late ? 'Pas de rappel : réservation prise moins de 24 h avant' : (eve < EC.now.date || (eve === EC.now.date && EC.now.time >= '18:00')) ? 'Envoyé ' + EC.day(eve) + ' à 18:00' : 'Partira ' + EC.day(eve) + ' à 18:00', late]);
        msgs.push(['merci', 'Remerciement et avis', b.status === 'absente' ? 'Pas de message : visiteur absent' : b.status === 'venue' && EC.add(b.date, 1) <= EC.now.date ? 'Envoyé ' + EC.day(EC.add(b.date, 1)) + ' à 10:00' : 'Partira le lendemain à 10:00, si le visiteur est venu', b.status === 'absente']);
      }
      if (moves.length) msgs.push(['recu', 'Reçu de paiement', 'Envoyé à chaque mouvement']);
    }
    var html = EC.back('#/reservations', 'Réservations') +
      '<div class="head"><div><h1 class="title-page">' + esc(EC.bname(b)) + '</h1><p class="sum">' + EC.status(b) + ' <span style="margin-left:8px">' + esc(o.name) + ' · ' + EC.day(b.date, { rel: true }) + (EC.diff(b.date, EC.now.date) >= -1 && EC.diff(b.date, EC.now.date) <= 1 ? ' ' + EC.day(b.date) : '') + ', ' + b.time + ' · <span class="num">' + b.ref + '</span></span></p></div><div class="acts">' + acts + '</div></div>' + top +
      '<div class="detail"><div class="stack">' + quote +
      '<section class="ec-card"><h2 class="ec-card-title">La réservation</h2><dl class="ec-kv"><dt>Offre</dt><dd><a class="lnk" href="#/offres/' + o.id + '">' + esc(o.name) + '</a></dd><dt>Quand</dt><dd>' + EC.day(b.date, { long: true, cap: true }) + ', ' + b.time + (o.dur ? ' (' + EC.dur(o.dur) + ')' : '') + '</dd><dt>Personnes</dt><dd>' + EC.plural(b.adults, 'adulte') + (b.kids ? ', ' + EC.plural(b.kids, 'enfant') : '') + '</dd><dt>Langue</dt><dd>' + EC.LG[lang] + '</dd>' +
      (opts ? '<dt>Options</dt><dd>' + esc(opts) + '</dd>' : '') + '<dt>Remarques</dt><dd>' + (b.note ? esc(b.note) : '<span class="muted">Aucune</span>') + '</dd><dt>Canal</dt><dd>' + EC.channel(b.channel) + (b.via ? ' ' + EC.ai('Saisie par l\'assistant') : '') + '</dd>' +
      (b.reason ? '<dt>Motif d\'annulation</dt><dd>' + esc(b.reason) + '</dd>' : '') + (b.after ? '<dt>Note de visite</dt><dd>' + esc(b.after) + '</dd>' : '') + '<dt>Lieu</dt><dd>' + esc(o.place) + '</dd></dl></section>' +
      '<section class="ec-card"><h2 class="ec-card-title">Historique</h2><ol class="timeline">' + EC.history(b).map(function (h) { return '<li><div><b>' + esc(h.what) + '</b><span>' + EC.stamp(h.at) + ' · ' + esc(h.who) + '</span></div></li>'; }).join('') + '</ol></section></div>' +
      '<aside class="stack">' +
      '<section class="ec-card"><h2 class="ec-card-title">Visiteur</h2>' + (v ? '<dl class="ec-kv"><dt>Nom</dt><dd><a class="lnk" href="#/visiteurs/' + v.id + '">' + esc(v.name) + '</a>' + (v.org ? '<br>' + esc(v.org) : '') + '</dd>' + (v.email ? '<dt>E-mail</dt><dd>' + esc(v.email) + '</dd>' : '') + (v.phone ? '<dt>Téléphone</dt><dd class="num">' + esc(v.phone) + '</dd>' : '') + '<dt>Visites</dt><dd>' + EC.db.bookings.filter(function (x) { return x.visitor === v.id; }).length + '</dd></dl>' : '<p class="muted">Visiteurs de passage, sans coordonnées.</p>') + '</section>' +
      '<section class="ec-card"><h2 class="ec-card-title">Paiement' + (pay.label ? '<span class="end">' + EC.pill(pay.kind, pay.kind === 'ok' ? 'Payé' : pay.kind === 'info' ? 'Acompte payé' : pay.kind === 'attention' ? 'En attente' : can ? 'Annulée' : 'Sur place') + '</span>' : '') + '</h2><dl class="ec-kv"><dt>Total</dt><dd class="num">' + (pay.total == null ? 'À fixer' : EC.chf(pay.total)) + '</dd>' + (pay.paid ? '<dt>Payé en ligne</dt><dd class="num">' + EC.chf(pay.paid) + '</dd>' : '') + (pay.due && !can ? '<dt>Reste à encaisser</dt><dd class="num">' + EC.chf(pay.due) + '</dd>' : '') + '</dl>' +
      (moves.length ? '<div style="margin-top:12px">' + moves.map(function (p) { return '<div class="line"><span class="t"><b class="num">' + (p.dir === 'in' ? '' : '−') + EC.chf(p.amount) + ' · ' + EC.cap(METHOD[p.method]) + '</b><span>' + EC.day(p.date) + (p.label ? ' · ' + esc(p.label) : '') + '</span></span></div>'; }).join('') + '</div>' : '') +
      '<p class="quiet" style="margin-top:12px">' + esc(pay.label || '') + '</p>' + (EC.paid(b) > 0 ? '<p style="margin-top:12px">' + EC.btn('Rembourser', { sm: true, icon: 'undo', act: 'bRefund', data: d }) + '</p>' : '') + '</section>' +
      (msgs.length ? '<section class="ec-card"><h2 class="ec-card-title">Messages au visiteur</h2><div>' + msgs.map(function (m) { return '<div class="line"><span class="t"><b' + (m[3] ? ' class="muted"' : '') + '>' + m[1] + '</b><span>' + m[2] + '</span></span>' + (m[3] ? '' : '<button type="button" class="lnk" data-act="mailPreview" data-kind="' + m[0] + '" data-id="' + b.id + '">Voir</button>') + '</div>'; }).join('') + '</div><p class="quiet" style="margin-top:12px">En ' + EC.LG[lang].toLowerCase() + ', au nom de la cave. Le visiteur a un lien personnel pour modifier ou annuler.</p></section>' : '') +
      '</aside></div>';
    return { title: EC.bname(b), html: html };
  }, { nav: 'reservations' });

  document.addEventListener('input', function (e) { var t = e.target.closest('[data-input]'); if (t && EC.act[t.dataset.input]) EC.act[t.dataset.input](t); });
  EC.on('quoteCalc', function (el) { var b = EC.booking(el.form.dataset.id), p = +el.value.replace(',', '.') || 0; EC.$('#quoteTotal').textContent = EC.chf(p * EC.people(b)); });
  EC.on('quoteSend', function (f) { var b = EC.booking(f.dataset.id), p = +f.price.value.replace(',', '.'); if (!p) { EC.toast('Indique un prix par personne.'); return; } b.quote = { state: 'sent', price: p }; EC.log(b, 'Prix envoyé : ' + EC.chf(p) + ' par personne'); var r = EC.db.requests.filter(function (x) { return x.booking === b.id; })[0]; if (r) { r.state = 'done'; r.by = first() + ', à l\'instant'; r.sent = f.msg.value; } EC.render(); EC.toast('Prix envoyé à ' + EC.visitor(b.visitor).name + '.'); });
  EC.on('quoteAccept', function (el) { var b = EC.booking(el.dataset.id); b.status = 'confirmee'; b.confirmedNow = true; EC.log(b, 'Prix accepté, réservation confirmée', 'Le visiteur, par e-mail'); EC.render(); EC.toast('Le visiteur a accepté. La réservation est confirmée.'); });
  EC.on('bConfirm', function (el) {
    var b = EC.booking(el.dataset.id), n = b.extra.length; b.status = 'confirmee'; b.confirmedNow = true; EC.log(b, 'Demande validée'); EC.render(true);
    EC.toast('Confirmée. ' + EC.visitor(b.visitor).name + ' reçoit la confirmation en ' + EC.LG[EC.visitor(b.visitor).lang].toLowerCase() + '.', function () { b.status = 'demandee'; b.confirmedNow = false; b.extra.length = n; });
  });

  /* ---------- annuler (E3.7) ---------- */
  EC.on('bCancel', function (el) {
    var b = EC.booking(el.dataset.id), v = EC.visitor(b.visitor), paid = EC.paid(b), refuse = !!el.dataset.refuse;
    EC.sheet(EC.sheetHead(refuse ? 'Refuser la demande' : 'Annuler la réservation', esc(EC.bname(b)) + ' · ' + EC.day(b.date) + ', ' + b.time + ' · ' + EC.people(b) + ' pers.') +
      '<form class="form" data-submit="bCancelDo" data-id="' + b.id + '"><div class="ec-field"><span class="ec-label">Motif</span>' + EC.chips('reason', (refuse ? ['Plus de place ce jour-là', 'Caveau fermé', 'Demande hors de nos offres'] : ['Météo', 'Imprévu à la cave', 'À la demande du visiteur']).map(function (x) { return [x, x]; }), [], false) + '</div>' +
      EC.field('Un mot pour le visiteur (facultatif)', EC.area('msg', '', 3, 'placeholder="Il sera ajouté au message d\'annulation, traduit dans sa langue."')) +
      (paid > 0 ? '<div class="banner banner--info">' + ico('undo') + '<span class="t"><b>Remboursement intégral de ' + EC.chf(paid) + '</b>Quand c\'est la cave qui annule, le visiteur est toujours remboursé en entier, automatiquement.</span></div>' : '') +
      '<p class="quiet">' + (v ? esc(v.name) + ' est prévenu tout de suite, en ' + EC.LG[v.lang].toLowerCase() + '. ' : '') + 'Les places sont libérées. Cette action ne se rattrape pas.</p>' +
      '<div class="sh-foot">' + EC.btn('Garder la réservation', { act: 'close' }) + EC.btn(refuse ? 'Refuser et prévenir le visiteur' : 'Annuler et prévenir le visiteur', { kind: 'danger', submit: true }) + '</div></form>', { label: 'Annuler la réservation' });
  });
  EC.on('bCancelDo', function (f) {
    var b = EC.booking(f.dataset.id), r = EC.chipVal('reason', f); if (!r) { EC.toast('Choisis un motif : il est noté dans l\'historique.'); return; }
    var paid = EC.paid(b); b.status = r === 'À la demande du visiteur' ? 'annulee_visiteur' : 'annulee_cave'; b.reason = r; EC.log(b, 'Annulée. Motif : ' + r.toLowerCase());
    if (paid > 0) { EC.db.payments.push({ id: 'p' + (EC.db.payments.length + 1), date: EC.now.date, booking: b.id, dir: 'out', amount: paid, method: EC.db.payments.filter(function (p) { return p.booking === b.id; })[0].method, label: 'Annulée par la cave : remboursement intégral, automatique' }); EC.log(b, 'Remboursement de ' + EC.chf(paid), 'Automatique'); }
    EC.closeSheet(); EC.render(); EC.toast('Réservation annulée. Le visiteur est prévenu' + (paid > 0 ? ' et remboursé de ' + EC.chf(paid) : '') + '.');
  });

  /* ---------- rembourser à la main (E8.4) ---------- */
  EC.on('bRefund', function (el) {
    var b = EC.booking(el.dataset.id), paid = EC.paid(b);
    EC.sheet(EC.sheetHead('Rembourser', esc(EC.bname(b)) + ' · ' + EC.chf(paid) + ' payés en ligne') + '<form class="form" data-submit="bRefundDo" data-id="' + b.id + '">' +
      '<div class="ec-field"><span class="ec-label">Montant</span>' + EC.seg('kind', [['total', 'Tout : ' + EC.chf(paid)], ['partiel', 'Une partie']], 'total', 'refundKind') + '</div>' +
      '<div class="refund-part" hidden>' + EC.field('Montant à rembourser, en CHF', EC.input('amount', '', 'inputmode="decimal" placeholder="Jusqu\'à ' + paid + '"')) + '</div>' +
      EC.field('Motif', EC.input('why', '', 'placeholder="Ex. : une personne en moins"')) +
      '<p class="quiet">L\'argent repart sur le moyen de paiement du visiteur, sous 3 à 5 jours. Il reçoit un reçu. La réservation n\'est pas annulée.</p>' +
      '<div class="sh-foot">' + EC.btn('Fermer', { act: 'close' }) + EC.btn('Rembourser', { kind: 'primary', submit: true }) + '</div></form>', { label: 'Rembourser' });
  });
  EC.on('refundKind', function (el) { EC.act.seg(el); EC.$('.refund-part').hidden = el.dataset.v !== 'partiel'; });
  EC.on('bRefundDo', function (f) {
    var b = EC.booking(f.dataset.id), paid = EC.paid(b), amt = EC.segVal('kind', f) === 'total' ? paid : +f.amount.value.replace(',', '.');
    if (!amt || amt <= 0 || amt > paid) { EC.toast('Le montant doit être entre 1 et ' + EC.chf(paid) + '.'); return; }
    var p = { id: 'p' + (EC.db.payments.length + 1), date: EC.now.date, booking: b.id, dir: 'out', amount: amt, method: EC.db.payments.filter(function (x) { return x.booking === b.id; })[0].method, label: 'Remboursement par ' + first() + (f.why.value ? ' : ' + f.why.value.trim() : '') };
    EC.db.payments.push(p); EC.log(b, 'Remboursement de ' + EC.chf(amt) + (f.why.value ? ' : ' + f.why.value.trim() : '')); EC.closeSheet(); EC.render(true); EC.toast('Remboursement de ' + EC.chf(amt) + ' lancé. Le visiteur reçoit un reçu.');
  });

  /* ---------- saisie rapide et modification (E3.1, E3.2, E3.6) ---------- */
  var S = null;
  function openDays(offer) { var out = [], d = EC.now.date; for (var i = 0; i < 60 && out.length < 7; i++, d = EC.add(d, 1)) if (EC.slotsOn(d).some(function (s) { return s.offer === offer && EC.future(s.date, s.time) && s.state !== 'closed' && s.state !== 'request'; })) out.push(d); return out; }
  function freeFor(s) { return s.left + (S.edit && S.edit.offer === s.offer && S.edit.date === s.date && S.edit.time === s.time ? EC.people(S.edit) : 0); }
  function nbBody() {
    var offers = EC.db.offers.filter(function (o) { return o.state === 'live' && !o.onDemand; }), o = EC.offer(S.offer), days = openDays(S.offer);
    if (S.date && days.indexOf(S.date) < 0) days.push(S.date); days.sort();
    var slots = S.date ? EC.slotsOn(S.date).filter(function (s) { return s.offer === S.offer && s.state !== 'closed' && s.state !== 'request' && (EC.future(s.date, s.time) || (S.edit && s.time === S.edit.time)); }) : [];
    if (slots.length && !slots.some(function (s) { return s.time === S.time; })) S.time = (slots.filter(function (s) { return freeFor(s) >= S.adults + S.kids && s.state === 'open'; })[0] || slots[0]).time;
    var cur = slots.filter(function (s) { return s.time === S.time; })[0], n = S.adults + S.kids, over = cur && n > freeFor(cur), busy = cur && (cur.state === 'blocked' || cur.state === 'external');
    var price = o.priceMode === 'pers' ? S.adults * o.price + S.kids * (o.child == null ? o.price : o.child) : o.priceMode === 'groupe' ? o.price : 0;
    return EC.sheetHead(S.edit ? 'Modifier la réservation' : 'Nouvelle réservation', S.edit ? esc(EC.bname(S.edit)) + ' · ' + S.edit.ref : 'Après un appel ou une visite. Trente secondes.') + '<form class="form" data-submit="nbSave">' +
      (S.edit ? '' : '<div class="ec-field"><span class="ec-label">Offre</span>' + EC.chips('nb-offer', offers.map(function (x) { return [x.id, esc(x.name)]; }), [S.offer]) + '</div>') +
      '<div class="ec-field"><span class="ec-label">Jour</span>' + EC.chips('nb-date', days.map(function (d) { return [d, EC.day(d, { rel: true })]; }), [S.date]) + '</div>' +
      '<div class="ec-field"><span class="ec-label">Heure</span>' + (slots.length ? EC.chips('nb-time', slots.map(function (s) { var f = freeFor(s); return [s.time, '<span class="num">' + s.time + '</span> <small>' + (s.state === 'blocked' ? 'bloqué' : s.state === 'external' ? 'occupé' : f ? f + ' libres' : 'complet') + '</small>']; }), [S.time]) : '<p class="quiet">Aucun créneau ce jour-là.</p>') + '</div>' +
      '<div class="row2 keep"><div class="line"><span class="t"><b>Adultes</b></span>' + EC.stepper('nb-adults', S.adults, 1, 60) + '</div><div class="line" style="border-top:0;padding-top:0"><span class="t"><b>Enfants</b></span>' + EC.stepper('nb-kids', S.kids, 0, 30) + '</div></div>' +
      (over || busy ? '<div class="banner banner--warn">' + ico('alert') + '<span class="t"><b>' + (busy ? 'Ce créneau est ' + (cur.state === 'blocked' ? 'bloqué' : 'occupé dans Outlook') : 'Il reste ' + EC.plural(freeFor(cur), 'place') + ' à ' + cur.time + ', pas ' + n) + '</b>Tu peux forcer : c\'est toi qui connais ton caveau. Les visiteurs en ligne, eux, ne peuvent jamais dépasser.</span><label class="force">' + EC.sw('force', S.force, 'nbForce', 'Forcer la saisie') + 'Forcer</label></div>' : '') +
      (S.edit ? '' : '<div class="row2">' + EC.field('Nom', EC.input('name', S.name, 'autocomplete="off" placeholder="Nom du visiteur" required data-input="nbIn"')) + EC.field('Téléphone ou e-mail', EC.input('contact', S.contact, 'autocomplete="off" placeholder="Pour la confirmation et le rappel" data-input="nbIn"')) + '</div>' +
        '<div class="nb-segs"><div class="ec-field"><span class="ec-label">Langue</span>' + EC.seg('nb-lang', [['fr', 'FR'], ['de', 'DE'], ['en', 'EN']], S.lang, 'nbSeg') + '</div><div class="ec-field"><span class="ec-label">Venue par</span>' + EC.seg('nb-channel', [['telephone', 'Téléphone'], ['surplace', 'Sur place'], ['email', 'E-mail'], ['whatsapp', 'WhatsApp']], S.channel, 'nbSeg') + '</div></div>') +
      EC.field('Remarque (facultatif)', EC.input('note', S.note, 'autocomplete="off" placeholder="Allergie, anniversaire, poussette" data-input="nbIn"')) +
      '<div class="sh-foot nb-foot"><span class="nb-total">' + (o.priceMode === 'devis' ? 'Sur devis' : price ? '<b class="num">' + EC.chf(price) + '</b> ' + ({ onsite: 'à encaisser sur place', none: '', deposit: 'dont ' + EC.chf(Math.round(price * o.deposit) / 100) + ' d\'acompte', full: 'à payer en ligne' }[o.pay]) : 'Gratuit') + '</span>' + EC.btn(S.edit ? 'Enregistrer' : 'Enregistrer et confirmer', { kind: 'primary', submit: true, disabled: !cur || ((over || busy) && !S.force) }) + '</div></form>';
  }
  function nbDraw(keepFocus) { var act = document.activeElement && document.activeElement.name; var s = EC.$('.ov-sheet'); s.innerHTML = nbBody(); if (keepFocus && act && s.querySelector('[name="' + act + '"]')) { var i = s.querySelector('[name="' + act + '"]'); i.focus(); try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} } }
  EC.on('newBooking', function (el) {
    var d = el.dataset, offer = d.offer || 'cepages';
    S = { offer: offer, date: d.date || openDays(offer)[0], time: d.time || '', adults: 2, kids: 0, name: '', contact: '', lang: 'fr', channel: 'telephone', note: '', force: false, edit: null };
    var sh = EC.sheet('', { label: 'Nouvelle réservation' }); sh.addEventListener('ec-change', nbChange); nbDraw(); var n = EC.$('[name=name]', sh); if (n && !('ontouchstart' in window)) n.focus();
  });
  EC.on('bEdit', function (el) {
    var b = EC.booking(el.dataset.id); S = { offer: b.offer, date: b.date, time: b.time, adults: b.adults, kids: b.kids, note: b.note, force: false, edit: b };
    var sh = EC.sheet('', { label: 'Modifier la réservation' }); sh.addEventListener('ec-change', nbChange); nbDraw();
  });
  function nbChange(e) {
    var s = e.currentTarget, g = e.target;
    if (g.dataset.chips === 'nb-offer') { S.offer = EC.chipVal('nb-offer', s); S.date = openDays(S.offer)[0]; S.time = ''; }
    if (g.dataset.chips === 'nb-date') { S.date = EC.chipVal('nb-date', s); S.time = ''; }
    if (g.dataset.chips === 'nb-time') S.time = EC.chipVal('nb-time', s);
    if (g.dataset.step) { S.adults = EC.stepVal('nb-adults', s); S.kids = EC.stepVal('nb-kids', s); }
    S.force = false; nbDraw();
  }
  EC.on('nbIn', function (el) { S[el.name] = el.value; });
  EC.on('nbSeg', function (el) { S[el.parentNode.dataset.seg.slice(3)] = el.dataset.v; nbDraw(); });
  EC.on('nbForce', function (el) { S.force = el.getAttribute('aria-checked') !== 'true'; nbDraw(); });
  EC.on('nbSave', function () {
    var o = EC.offer(S.offer);
    if (S.edit) {
      var b = S.edit, prev = { date: b.date, time: b.time, adults: b.adults, kids: b.kids, note: b.note }, n = b.extra.length, ch = [];
      if (prev.date !== S.date || prev.time !== S.time) ch.push('déplacée au ' + EC.day(S.date) + ', ' + S.time); if (prev.adults + prev.kids !== S.adults + S.kids) ch.push('passée de ' + (prev.adults + prev.kids) + ' à ' + (S.adults + S.kids) + ' personnes');
      b.date = S.date; b.time = S.time; b.adults = S.adults; b.kids = S.kids; b.note = S.note; if (ch.length) EC.log(b, EC.cap(ch.join(', ')) + (S.force ? ' (saisie forcée)' : ''));
      EC.closeSheet(); EC.render(true); EC.toast(ch.length ? 'Réservation modifiée. Le visiteur reçoit la nouvelle confirmation.' : 'Réservation enregistrée.', function () { b.date = prev.date; b.time = prev.time; b.adults = prev.adults; b.kids = prev.kids; b.note = prev.note; b.extra.length = n; });
      return;
    }
    var name = S.name.trim(); if (!name) { EC.toast('Indique au moins le nom du visiteur.'); return; }
    var v = EC.db.visitors.filter(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })[0], madeV = !v, c = S.contact.trim();
    if (!v) { v = { id: 'v' + (EC.db.visitors.length + 1), name: name, lang: S.lang, email: c.indexOf('@') > 0 ? c : '', phone: c.indexOf('@') > 0 ? '' : c, optin: false, org: '' }; EC.db.visitors.push(v); }
    var nb = { id: 'b' + (100 + EC.db.bookings.length), ref: 'TM-' + (2401 + EC.db.bookings.length), offer: S.offer, date: S.date, time: S.time, adults: S.adults, kids: S.kids, visitor: v.id, channel: S.channel, status: 'confirmee', created: EC.now.date + ' ' + EC.now.time, note: S.note, opts: {}, after: '', reason: '', extra: S.force ? [{ at: EC.now.date + ' ' + EC.now.time, who: first() + ' (bureau)', what: 'Saisie forcée au-delà de la capacité' }] : [], manual: true };
    EC.db.bookings.push(nb); EC.closeSheet(); EC.render(true);
    EC.toast(name + ', ' + EC.plural(S.adults + S.kids, 'personne') + ', ' + EC.day(S.date, { rel: true }).toLowerCase() + ' à ' + S.time + ' : enregistré.' + (c ? ' La confirmation part en ' + EC.LG[S.lang].toLowerCase() + '.' : ''), function () { EC.db.bookings.splice(EC.db.bookings.indexOf(nb), 1); if (madeV) EC.db.visitors.splice(EC.db.visitors.indexOf(v), 1); });
  });

  EC.on('mailPreview', function (el) {
    var b = EC.booking(el.dataset.id), v = EC.visitor(b.visitor);
    EC.sheet(EC.sheetHead('Ce que reçoit le visiteur', 'En ' + EC.LG[v.lang].toLowerCase() + ', au nom de la cave') + '<div class="mail-wrap">' + EC.mail(el.dataset.kind, b, v.lang) + '</div><div class="sh-foot">' + EC.btn('Modifier le modèle', { href: '#/reglages/messages' }) + EC.btn('Fermer', { kind: 'primary', act: 'close' }) + '</div>', { label: 'Aperçu du message', wide: true });
  });
})();
