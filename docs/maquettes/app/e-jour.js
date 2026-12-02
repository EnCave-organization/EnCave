/* Aujourd'hui : ce qui attend la cave, puis la liste du jour (E7.1 à E7.3, E7.6, E4.5). Et la page « Plus » du téléphone. */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;

  /* Ce que la cave doit régler, tous écrans confondus. Sert aussi aux compteurs. */
  EC.todoItems = function () {
    var out = [];
    EC.db.bookings.forEach(function (b) {
      if (b.status !== 'demandee') return;
      var v = EC.visitor(b.visitor), o = EC.offer(b.offer), when = EC.day(b.date) + ', ' + b.time;
      if (b.quote) out.push({ icon: 'coins', title: (v.org || v.name) + ' · ' + EC.people(b) + ' pers.', why: b.quote.state === 'todo' ? 'Demande de groupe à chiffrer pour le ' + when + ', reçue ' + EC.stamp(b.created).toLowerCase() + '.' : 'Prix envoyé. En attente de la réponse du visiteur.', cta: b.quote.state === 'todo' ? 'Chiffrer' : 'Voir', href: '#/reservations/' + b.id });
      else out.push({ icon: 'hourglass', title: v.name + ' · ' + EC.people(b) + ' pers. · ' + o.name, why: 'À valider pour le ' + when + '. Les places sont tenues encore ' + EC.holdLeft(b) + '.', cta: 'Valider ou refuser', href: '#/reservations/' + b.id });
    });
    var dr = EC.db.requests.filter(function (r) { return r.state === 'draft'; }), mn = EC.db.requests.filter(function (r) { return r.state === 'manual'; });
    if (dr.length) out.push({ icon: 'spark', title: EC.plural(dr.length, 'réponse préparée', 'réponses préparées') + ' par l\'assistant', why: dr.map(function (r) { return EC.reqName(r) + ' (' + EC.CH[r.channel][0] + ')'; }).join(', ') + '. À relire avant envoi.', cta: 'Relire', href: '#/demandes/' + dr[0].id });
    if (mn.length) out.push({ icon: 'inbox', title: EC.plural(mn.length, 'demande') + ' à traiter à la main', why: EC.reqName(mn[0]) + ' : l\'assistant n\'a pas de réponse sûre.', cta: 'Ouvrir', href: '#/demandes/' + mn[0].id });
    EC.db.offers.forEach(function (o) { if (o.state === 'nores' || o.state === 'draft') out.push({ icon: 'glass', title: o.name, why: o.why, cta: o.cta, href: o.state === 'nores' ? '#/offres/' + o.id + '/disponibilites' : '#/offres/' + o.id }); });
    return out;
  };
  EC.holdLeft = function (b) {
    var p = b.created.split(' '), h = 48 - (EC.diff(EC.now.date, p[0]) * 24 + (EC.mins(EC.now.time) - EC.mins(p[1])) / 60);
    return h >= 1 ? Math.floor(h) + ' h' : 'moins d\'une heure';
  };
  EC.reqName = function (r) { return r.visitor ? EC.visitor(r.visitor).name : r.from; };
  EC.todoList = function (items) {
    return '<ul class="ec-list ec-list--attention">' + items.map(function (t) {
      return '<li class="ec-row todo-row">' + ico(t.icon) + '<span class="t"><b>' + esc(t.title) + '</b><span>' + esc(t.why) + '</span></span>' + EC.btn(t.cta, { href: t.href, sm: true }) + '</li>';
    }).join('') + '</ul>';
  };
  /* Ce qui reste à encaisser ou ce qui est déjà payé (E8.1). */
  EC.payInfo = function (b) {
    var o = EC.offer(b.offer), total = EC.amount(b), paid = EC.paid(b);
    if (b.status.indexOf('annulee') === 0) return { label: paid > 0 ? 'Reste à rembourser : ' + EC.chf(paid) : (EC.db.payments.some(function (p) { return p.booking === b.id; }) ? 'Remboursé' : ''), kind: 'neutral', total: total, paid: paid, due: 0 };
    if (total == null) return { label: 'Prix à fixer', kind: 'attention', total: null, paid: 0, due: 0 };
    if (!total) return { label: 'Gratuit', kind: 'neutral', total: 0, paid: 0, due: 0 };
    var due = Math.max(0, total - paid);
    if (o.pay === 'none' && !paid) return { label: b.quote ? 'Sur facture : ' + EC.chf(total) : EC.chf(total) + ', sans paiement en ligne', kind: 'neutral', total: total, paid: 0, due: total };
    if (!due) return { label: 'Payé en ligne', kind: 'ok', total: total, paid: paid, due: 0 };
    if (paid > 0) return { label: 'Acompte payé, solde de ' + EC.chf(due) + ' sur place', kind: 'info', total: total, paid: paid, due: due };
    if (o.pay === 'full' || o.pay === 'deposit') return { label: b.status === 'demandee' ? 'Paiement demandé après ta validation' : 'En attente de paiement', kind: 'attention', total: total, paid: 0, due: due };
    return { label: 'À encaisser sur place : ' + EC.chf(due), kind: 'neutral', total: total, paid: 0, due: due };
  };

  function guest(b) {
    var v = EC.visitor(b.visitor), pay = EC.payInfo(b), done = b.status === 'venue' || b.status === 'absente';
    var kids = b.kids ? ', dont ' + EC.plural(b.kids, 'enfant') : '';
    var opts = EC.offer(b.offer).options.filter(function (op) { return b.opts[op.id]; }).map(function (op) { return b.opts[op.id] + ' × ' + op.name.toLowerCase(); }).join(', ');
    return '<li class="ec-row guest' + (done ? ' is-done' : '') + '">' +
      '<div class="g-main"><div class="ec-row-title"><a href="#/reservations/' + b.id + '">' + esc(v ? v.name : b.walkin) + '</a>' + EC.tag((v ? v.lang : b.lang).toUpperCase()) + (b.status === 'demandee' ? EC.status(b) : '') + '</div>' +
      '<div class="ec-row-sub"><b class="num">' + EC.people(b) + ' pers.</b>' + kids + (opts ? ' · ' + esc(opts) : '') + (pay.label ? ' · ' + esc(pay.label) : '') + '</div>' +
      (b.note ? '<div class="g-note">' + ico('note') + esc(b.note) + '</div>' : '') +
      (b.after ? '<div class="g-note g-after">' + ico('pen') + esc(b.after) + '</div>' : '') + '</div>' +
      '<div class="g-act">' + (done
        ? EC.status(b) + EC.btn(b.after ? 'Modifier la note' : 'Ajouter une note', { sm: true, kind: 'quiet', act: 'visitNote', data: { id: b.id } })
        : '<button type="button" class="ec-btn g-yes" data-act="arrive" data-id="' + b.id + '" data-s="venue">' + ico('check') + 'Arrivé</button><button type="button" class="ec-btn g-no" data-act="arrive" data-id="' + b.id + '" data-s="absente">Absent</button>') + '</div></li>';
  }
  function slotBlock(s) {
    var o = EC.offer(s.offer), bs = EC.bookingsOf(s.offer, s.date, s.time);
    var head = '<h3 class="slot-h"><span class="num slot-time">' + s.time + '</span><span class="slot-name">' + esc(o.name) + '</span>' +
      (s.state === 'blocked' || s.state === 'external' ? EC.pill('neutral', s.state === 'blocked' ? 'Bloqué' : 'Occupé : ' + s.why) : EC.meter(s.taken, s.cap)) +
      (s.state === 'full' ? EC.pill('cancel', 'Complet') : '') + '</h3>';
    var body = bs.length ? '<ul class="ec-list guests">' + bs.map(guest).join('') + '</ul>' : '<p class="slot-none">Personne pour l\'instant. ' + EC.plural(s.left, 'place libre', 'places libres') + '.</p>';
    return '<section class="slot">' + head + body + '<button type="button" class="lnk slot-add" data-act="walkin" data-offer="' + s.offer + '" data-time="' + s.time + '">' + ico('plus') + 'Ajouter des visiteurs sans réservation</button></section>';
  }

  EC.route('aujourdhui', function () {
    var d = EC.now.date, slots = EC.slotsOn(d), todo = EC.todoItems();
    var people = slots.reduce(function (n, s) { return n + s.taken; }, 0), arrived = EC.db.bookings.filter(function (b) { return b.date === d && b.status === 'venue'; }).reduce(function (n, b) { return n + EC.people(b); }, 0);
    var nd = EC.add(d, 1), guard = 0; while (!EC.slotsOn(nd).some(function (s) { return s.state !== 'closed'; }) && guard++ < 30) nd = EC.add(nd, 1);
    var ns = EC.slotsOn(nd), np = ns.reduce(function (n, s) { return n + s.taken; }, 0);
    var next = '<div class="ec-card"><h2 class="ec-card-title">Ensuite</h2><div class="stack-sm">' +
      (EC.diff(nd, d) > 1 ? '<p class="muted">Demain, dimanche : le caveau est fermé.</p>' : '') +
      '<p><b>' + EC.day(nd, { long: true, cap: true }) + '</b><br><span class="muted">' + EC.plural(ns.length, 'créneau', 'créneaux') + ', ' + (np ? EC.plural(np, 'personne attendue', 'personnes attendues') : 'personne pour l\'instant') + '.</span></p>' +
      '<p><b>Vendredi 18 décembre</b><br><span class="muted">Soirée raclette et Cornalin : ' + EC.taken('raclette', '2026-12-18', '19:00') + ' personnes sur 40.</span></p>' +
      '<a class="lnk" href="#/agenda">Voir l\'agenda</a></div></div>' +
      '<div class="ec-card"><h2 class="ec-card-title">Résumé du soir</h2><p class="muted">Chaque soir à 18:30, tu reçois la liste du lendemain par e-mail et sur WhatsApp.</p><p style="margin-top:8px"><a class="lnk" href="#/reglages/messages">Régler les alertes</a></p></div>';
    var html = EC.head(EC.day(d, { long: true, cap: true }), '<b>' + EC.plural(people, 'personne attendue', 'personnes attendues') + '</b> sur ' + EC.plural(slots.length, 'créneau', 'créneaux') + (arrived ? ' · ' + arrived + ' déjà là' : '') + ' · il est ' + EC.now.time,
      EC.btn('Dicter', { icon: 'mic', act: 'dictate' }) + EC.btn('Nouvelle réservation', { icon: 'plus', kind: 'primary', act: 'newBooking', data: { date: d } })) +
      '<div class="detail"><div class="stack">' +
      (todo.length ? '<section><h2 class="ec-group-title"><span class="ec-dot ec-dot--attention"></span>À faire <span>' + todo.length + '</span></h2>' + EC.todoList(todo) + '</section>' : '') +
      '<section><h2 class="ec-group-title"><span class="ec-dot ec-dot--ok"></span>Liste du jour <span>' + people + ' pers.</span></h2><div class="slots">' + (slots.length ? slots.map(slotBlock).join('') : EC.empty('sun', 'Rien de prévu aujourd\'hui', 'Les réservations du jour apparaîtront ici, créneau par créneau.')) + '</div></section>' +
      '</div><aside class="stack">' + next + '</aside></div>';
    return { title: "Aujourd'hui", html: html };
  }, { nav: 'aujourdhui' });

  EC.on('arrive', function (el) {
    var b = EC.booking(el.dataset.id), prev = b.status, n = b.extra.length, s = el.dataset.s, v = EC.visitor(b.visitor);
    b.status = s; EC.log(b, s === 'venue' ? 'Arrivée cochée' : 'Marquée absente');
    EC.render(true);
    EC.toast((v ? v.name : b.walkin) + (s === 'venue' ? ' : arrivée cochée.' : ' : marquée absente. Aucun message de suivi ne lui sera envoyé.'), function () { b.status = prev; b.extra.length = n; });
  });
  EC.on('visitNote', function (el) {
    var b = EC.booking(el.dataset.id), v = EC.visitor(b.visitor);
    EC.sheet(EC.sheetHead('Note après la visite', esc((v ? v.name : b.walkin) + ' · ' + EC.offer(b.offer).name)) +
      '<form class="form" data-submit="saveNote" data-id="' + b.id + '">' + EC.field('Ce qu\'ils ont aimé, ce qu\'ils ont acheté', EC.area('after', b.after, 4, 'placeholder="Ex. : ont aimé la Petite Arvine, 6 bouteilles achetées"')) +
      '<div class="chips">' + ['A acheté du vin', 'Veut revenir', 'À inviter aux événements'].map(function (t) { return '<button type="button" class="ec-chip" data-act="noteChip">' + t + '</button>'; }).join('') + '</div>' +
      '<p class="quiet">La note reste dans la fiche du visiteur. Elle n\'est jamais envoyée.</p>' +
      '<div class="sh-foot">' + EC.btn('Fermer', { act: 'close' }) + EC.btn('Enregistrer la note', { kind: 'primary', submit: true }) + '</div></form>', { label: 'Note après la visite' });
  });
  EC.on('noteChip', function (el) { var t = EC.$('textarea[name=after]'); t.value = (t.value ? t.value.replace(/\s*$/, '') + ' ' : '') + el.textContent + '.'; t.focus(); });
  EC.on('saveNote', function (f) { var b = EC.booking(f.dataset.id); b.after = f.after.value.trim(); EC.closeSheet(); EC.render(true); EC.toast('Note enregistrée dans la fiche du visiteur.'); });

  EC.on('walkin', function (el) {
    var o = EC.offer(el.dataset.offer), s = EC.slot(o.id, EC.now.date, el.dataset.time);
    EC.sheet(EC.sheetHead('Visiteurs sans réservation', esc(o.name) + ' · ' + s.time + ' · ' + EC.plural(s.left, 'place libre', 'places libres')) +
      '<form class="form" data-submit="saveWalkin" data-offer="' + o.id + '" data-time="' + s.time + '">' +
      '<div class="line"><span class="t"><b>Combien de personnes</b></span>' + EC.stepper('n', 2, 1, 40) + '</div>' +
      EC.field('Nom (facultatif)', EC.input('name', '', 'placeholder="Ex. : couple de Berne" autocomplete="off"')) +
      '<div class="ec-field"><span class="ec-label">Langue</span>' + EC.seg('lang', [['fr', 'Français'], ['de', 'Allemand'], ['en', 'Anglais']], 'fr') + '</div>' +
      (s.left < 2 ? '<div class="banner banner--warn">' + ico('alert') + '<span class="t">Ce créneau est presque plein. Tu peux quand même les ajouter : c\'est toi qui accueilles.</span></div>' : '') +
      '<div class="sh-foot">' + EC.btn('Fermer', { act: 'close' }) + EC.btn('Ajouter et cocher l\'arrivée', { kind: 'primary', submit: true }) + '</div></form>', { label: 'Visiteurs sans réservation' });
  });
  EC.on('saveWalkin', function (f) {
    var n = EC.stepVal('n', f), id = 'b' + (100 + EC.db.bookings.length);
    var b = { id: id, ref: 'TM-' + (2401 + EC.db.bookings.length), offer: f.dataset.offer, date: EC.now.date, time: f.dataset.time, adults: n, kids: 0, visitor: null, walkin: f.name.value.trim() || 'Visiteurs de passage', lang: EC.segVal('lang', f), channel: 'surplace', status: 'venue', created: EC.now.date + ' ' + EC.now.time, note: '', opts: {}, after: '', reason: '', extra: [] };
    EC.db.bookings.push(b); EC.closeSheet(); EC.render(true);
    EC.toast(EC.plural(n, 'personne ajoutée', 'personnes ajoutées') + ' à ' + b.time + ', arrivée cochée.', function () { EC.db.bookings.splice(EC.db.bookings.indexOf(b), 1); });
  });

  /* Page « Plus » : le reste du menu, sur téléphone. */
  EC.route('plus', function () {
    var todo = EC.todo(), me = EC.user(), c = EC.db.cave;
    var items = [['offres', 'Offres', 'glass', 'Ce que tu vends, les prix, les créneaux', todo.offers], ['visiteurs', 'Visiteurs', 'users', 'Leurs coordonnées et leurs visites'], ['paiements', 'Paiements', 'wallet', 'Encaissements, remboursements, relevés'], ['assistant', 'Assistant', 'spark', 'Pose une question ou dicte une réservation'], ['reglages', 'Réglages', 'gear', 'La cave, l\'équipe, le site, les messages']];
    return { title: 'Plus', html: EC.head('Plus', esc(c.name) + ' · ' + esc(me.name) + ', ' + me.role.toLowerCase()) + '<ul class="ec-list morelist">' + items.map(function (i) {
      return '<li class="ec-row tr"><span class="more-ic">' + ico(i[2]) + '</span><span class="ec-row-main" style="display:block"><a class="ec-row-title cover" href="#/' + i[0] + '">' + i[1] + '</a><span class="ec-row-sub" style="display:block">' + i[3] + '</span></span>' + (i[4] ? '<span class="ec-count">' + i[4] + '</span>' : '') + ico('chev') + '</li>';
    }).join('') + '</ul>' };
  }, { nav: 'plus' });
})();
