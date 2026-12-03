/* Agenda : vues jour, semaine et mois avec les places (E2.5), créneaux bloqués d'un geste (E2.7), rendez-vous de l'agenda relié (E2.6), fermetures (E2.4). */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;
  var SHORT = { cepages: 'Dégustation cépages', vignes: 'Visite des vignes', raclette: 'Soirée raclette', entreprise: 'Sortie d\'entreprise', journee: 'Journée découverte', apero: 'Apéro du vendredi', fetes: 'Vins de fête' };
  var short = function (o) { return SHORT[o.id] || o.name; };
  var phone = function () { return EC.$('#frame').clientWidth < 900; };

  function slotCls(s) {
    if (s.state === 'closed' || s.state === 'blocked') return ' ec-slot--closed';
    if (s.state === 'external') return ' ec-slot--external';
    if (s.state === 'request') return ' ec-slot--request';
    if (s.state === 'full') return ' ec-slot--full';
    return EC.offer(s.offer).type === 'Visite' ? ' ec-slot--visit' : '';
  }
  function slotLine(s) {
    if (s.state === 'blocked') return 'Bloqué';
    if (s.state === 'external') return 'Occupé : ' + esc(s.why);
    if (s.state === 'request') return 'Demande, ' + s.taken + ' pers.';
    if (s.state === 'full') return 'Complet · ' + s.taken + ' / ' + s.cap;
    return s.taken + ' / ' + s.cap;
  }
  function slotBtn(s) {
    var past = !EC.future(s.date, s.time);
    return '<button type="button" class="ec-slot ag-slot' + slotCls(s) + (past ? ' is-past' : '') + '" data-act="slotOpen" data-offer="' + s.offer + '" data-date="' + s.date + '" data-time="' + s.time + '"><b><span class="num">' + s.time + '</span> ' + esc(short(EC.offer(s.offer))) + '</b><span class="num">' + slotLine(s) + '</span></button>';
  }
  function dayItems(date) {
    var cl = EC.closure(date), slots = EC.slotsOn(date), ext = EC.db.external.filter(function (e) { return e.date === date; });
    if (cl) return '<span class="ec-slot ec-slot--closed ag-closed"><b>Fermé</b>' + esc(cl.label) + '</span>';
    var items = slots.map(function (s) { return [EC.mins(s.time), slotBtn(s)]; }).concat(ext.map(function (e) { return [EC.mins(e.from), '<span class="ec-slot ec-slot--external ag-ext"><b><span class="num">' + e.from + ' à ' + e.to + '</span></b>' + esc(e.title) + ' · Outlook</span>']; }));
    items.sort(function (a, b) { return a[0] - b[0]; });
    return items.length ? items.map(function (i) { return i[1]; }).join('') : '<span class="ag-none">Fermé</span>';
  }
  var dayPeople = function (date) { return EC.slotsOn(date).reduce(function (n, s) { return n + (s.state === 'closed' ? 0 : s.taken); }, 0); };

  function week(d) {
    var m = EC.monday(d), out = '';
    for (var i = 0; i < 7; i++) {
      var x = EC.add(m, i), dt = EC.D(x), p = dayPeople(x);
      out += '<section class="ag-day' + (x === EC.now.date ? ' is-today' : '') + (x < EC.now.date ? ' is-before' : '') + '"><h3><a href="#/agenda?v=jour&d=' + x + '"><span>' + EC.cap(EC.DN[dt.getDay()]) + '</span> <b class="num">' + dt.getDate() + '</b></a>' + (p ? '<span class="quiet num">' + p + ' pers.</span>' : '') + '</h3><div class="ag-items">' + dayItems(x) + '</div></section>';
    }
    return '<div class="ag-week">' + out + '</div>';
  }
  function dayView(d) {
    var slots = EC.slotsOn(d), cl = EC.closure(d), ext = EC.db.external.filter(function (e) { return e.date === d; });
    if (cl) return EC.empty('lock', 'Fermé : ' + cl.label, 'Du ' + EC.day(cl.from) + ' au ' + EC.day(cl.to) + '. Aucune offre n\'est proposée ces jours-là.', '<a class="lnk" href="#/reglages/agenda">Voir les fermetures</a>');
    if (!slots.length) return EC.empty('cal', 'Aucun créneau ce jour-là', 'Le caveau n\'a pas d\'offre le ' + EC.DL[EC.D(d).getDay()] + '. Tu peux ajouter des créneaux depuis les disponibilités d\'une offre.', EC.btn('Voir les offres', { href: '#/offres' }));
    return '<div class="ag-daylist">' + ext.map(function (e) { return '<div class="banner">' + ico('cal') + '<span class="t"><b>' + e.from + ' à ' + e.to + ' · ' + esc(e.title) + '</b>' + esc(e.cal) + '. Les créneaux à cette heure ne sont pas proposés.</span></div>'; }).join('') + slots.map(function (s) {
      var o = EC.offer(s.offer), bs = EC.bookingsOf(s.offer, s.date, s.time);
      return '<section class="ec-card ag-card"><h3 class="slot-h"><span class="num slot-time">' + s.time + '</span><span class="slot-name">' + esc(o.name) + '</span>' + (s.state === 'blocked' || s.state === 'external' ? EC.pill('neutral', s.state === 'blocked' ? 'Bloqué : ' + s.why : 'Occupé : ' + s.why) : EC.meter(s.taken, s.cap)) + (s.state === 'full' ? EC.pill('cancel', 'Complet') : '') + '</h3>' +
        (bs.length ? '<ul class="ec-list">' + bs.map(function (b) { return '<li class="ec-row tr"><span class="ec-row-main" style="display:block"><a class="cover c-strong" href="#/reservations/' + b.id + '">' + esc(EC.bname(b)) + '</a> <span class="muted num">· ' + EC.people(b) + ' pers.</span></span>' + EC.status(b) + '</li>'; }).join('') + '</ul>' : '<p class="slot-none">Personne pour l\'instant.</p>') +
        '<div class="ag-card-acts">' + EC.btn('Ajouter', { sm: true, icon: 'plus', act: 'newBooking', data: { offer: s.offer, date: s.date, time: s.time } }) + (s.state === 'external' ? '' : EC.btn(s.state === 'blocked' ? 'Débloquer' : 'Bloquer', { sm: true, icon: s.state === 'blocked' ? 'undo' : 'ban', act: s.state === 'blocked' ? 'slotUnblock' : 'slotBlock', data: { offer: s.offer, date: s.date, time: s.time } })) + '</div></section>';
    }).join('') + '</div>';
  }
  function month(d) {
    var dt = EC.D(d), first = EC.iso(new Date(dt.getFullYear(), dt.getMonth(), 1)), start = EC.monday(first), out = '<div class="ag-month"><div class="ag-mhead" aria-hidden="true">' + ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="ag-mgrid">';
    for (var i = 0; i < 42; i++) {
      var x = EC.add(start, i), xd = EC.D(x), inM = xd.getMonth() === dt.getMonth(); if (i >= 35 && !inM && xd.getDate() < 8 && i % 7 === 0) break;
      var slots = EC.slotsOn(x), open = slots.filter(function (s) { return s.state !== 'closed'; }), p = dayPeople(x), cl = EC.closure(x), cap = open.reduce(function (n, s) { return n + s.cap; }, 0), full = open.filter(function (s) { return s.state === 'full'; }).length;
      out += '<a class="ag-cell' + (inM ? '' : ' is-out') + (x === EC.now.date ? ' is-today' : '') + (cl || !open.length ? ' is-closed' : '') + '" href="#/agenda?v=jour&d=' + x + '" aria-label="' + EC.day(x, { long: true }) + (p ? ', ' + p + ' personnes' : '') + '"><b class="num">' + xd.getDate() + '</b>' +
        (cl ? '<span class="ag-cl">Fermé</span>' : open.length ? '<span class="num ag-p">' + (p ? p + '<span class="ag-u"> pers.</span>' : '') + '</span><span class="ec-meter' + (cap && p / cap >= .75 ? ' is-high' : '') + '"><span style="width:' + (cap ? Math.round(100 * p / cap) : 0) + '%"></span></span>' + (full ? '<span class="ag-full">' + EC.plural(full, 'complet', 'complets') + '</span>' : '') : '') + '</a>';
    }
    return out + '</div></div>';
  }

  EC.route('agenda', function (a, q) {
    var v = q.v || (phone() ? 'jour' : 'semaine'), d = q.d || EC.now.date, dt = EC.D(d), step = v === 'jour' ? 1 : v === 'semaine' ? 7 : 0, title, prev, next;
    if (v === 'mois') { title = EC.cap(EC.ML[dt.getMonth()]) + ' ' + dt.getFullYear(); prev = EC.iso(new Date(dt.getFullYear(), dt.getMonth() - 1, 1)); next = EC.iso(new Date(dt.getFullYear(), dt.getMonth() + 1, 1)); }
    else if (v === 'jour') { title = EC.day(d, { long: true, cap: true }); prev = EC.add(d, -1); next = EC.add(d, 1); }
    else { var m = EC.monday(d), e = EC.add(m, 6), md = EC.D(m), ed = EC.D(e); title = 'Semaine du ' + md.getDate() + (md.getMonth() !== ed.getMonth() ? ' ' + EC.ML[md.getMonth()] : '') + ' au ' + ed.getDate() + ' ' + EC.ML[ed.getMonth()]; prev = EC.add(d, -7); next = EC.add(d, 7); }
    var cal = EC.db.calendars[0], link = function (x) { return '#/agenda?v=' + v + '&d=' + x; };
    var html = EC.head('Agenda', (cal.on ? '<span class="sync">' + ico('sync') + esc(cal.name) + ' relié, à jour ' + cal.sync + '</span>' : '<a class="lnk" href="#/reglages/agenda">Relier ton agenda Outlook ou Google</a>'),
      EC.btn('Fermeture', { icon: 'lock', act: 'closureAdd' }) + EC.btn('Nouvelle réservation', { icon: 'plus', kind: 'primary', act: 'newBooking', data: { date: v === 'jour' ? d : '' } })) +
      '<div class="ag-bar"><div class="ag-nav"><a class="ec-btn ec-btn--icon" href="' + link(prev) + '" aria-label="Précédent">' + ico('chevl') + '</a><a class="ec-btn ec-btn--icon" href="' + link(next) + '" aria-label="Suivant">' + ico('chev') + '</a><h2 class="ag-title">' + title + '</h2>' + (d !== EC.now.date ? '<a class="ec-btn ec-btn--sm" href="' + link(EC.now.date) + '">Aujourd\'hui</a>' : '') + '</div>' +
      '<div class="ec-seg" role="radiogroup" aria-label="Vue">' + [['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois']].map(function (x) { return '<button type="button" role="radio" aria-checked="' + (x[0] === v) + '" data-href="#/agenda?v=' + x[0] + '&d=' + d + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
      (v === 'jour' ? dayView(d) : v === 'mois' ? month(d) : week(d)) +
      (v === 'jour' ? '' : '<div class="ag-legend" aria-label="Légende"><span><i class="ec-slot"></i>Dégustation, événement</span><span><i class="ec-slot ec-slot--visit"></i>Visite</span><span><i class="ec-slot ec-slot--full"></i>Complet</span><span><i class="ec-slot ec-slot--request"></i>Demande à traiter</span><span><i class="ec-slot ec-slot--external"></i>Occupé dans Outlook</span><span><i class="ec-slot ec-slot--closed"></i>Bloqué ou fermé</span></div>') +
      '<p class="foot">Toutes les heures sont en heure suisse. Touche un créneau pour voir qui vient, ajouter une réservation ou le bloquer.</p>';
    return { title: 'Agenda', html: html };
  }, { nav: 'agenda' });

  EC.on('slotOpen', function (el) {
    var s = EC.slot(el.dataset.offer, el.dataset.date, el.dataset.time), o = EC.offer(s.offer), bs = EC.bookingsOf(s.offer, s.date, s.time), d = { offer: s.offer, date: s.date, time: s.time }, past = !EC.future(s.date, s.time);
    var state = s.state === 'blocked' ? '<div class="banner">' + ico('ban') + '<span class="t"><b>Bloqué par ' + esc(s.by || 'la cave') + '</b>' + esc(s.why) + '. Personne ne peut réserver ce créneau.</span></div>'
      : s.state === 'external' ? '<div class="banner">' + ico('cal') + '<span class="t"><b>Occupé : ' + esc(s.why) + '</b>Rendez-vous de l\'' + esc(s.by) + '. Pour libérer le créneau, déplace le rendez-vous dans Outlook.</span></div>'
      : s.state === 'closed' ? '<div class="banner">' + ico('lock') + '<span class="t"><b>Fermé</b>' + esc(s.why || '') + '</span></div>' : '';
    EC.sheet(EC.sheetHead(EC.day(s.date, { rel: true }) + ', ' + s.time, esc(o.name) + ' · ' + EC.dur(o.dur)) +
      '<div class="stack-sm"><div class="line"><span class="t"><b>' + (s.left ? EC.plural(s.left, 'place libre', 'places libres') : 'Complet') + '</b><span>' + s.taken + ' sur ' + s.cap + ' prises</span></span>' + EC.meter(s.taken, s.cap) + '</div>' + state +
      (bs.length ? '<ul class="ec-list">' + bs.map(function (b) { return '<li class="ec-row tr"><span class="ec-row-main" style="display:block"><a class="cover c-strong" href="#/reservations/' + b.id + '">' + esc(EC.bname(b)) + '</a> <span class="muted num">· ' + EC.people(b) + ' pers.</span></span>' + EC.status(b) + '</li>'; }).join('') + '</ul>' : '<p class="quiet">Personne pour l\'instant.</p>') + '</div>' +
      '<div class="sh-foot">' + (past || s.state === 'external' || s.state === 'closed' ? '' : EC.btn(s.state === 'blocked' ? 'Débloquer' : 'Bloquer ce créneau', { icon: s.state === 'blocked' ? 'undo' : 'ban', act: s.state === 'blocked' ? 'slotUnblock' : 'slotBlock', data: d })) +
      (past ? '' : EC.btn('Ajouter une réservation', { kind: 'primary', icon: 'plus', act: 'newBooking', data: d })) + '</div>', { label: 'Créneau' });
  });
  EC.on('slotBlock', function (el) {
    var d = el.dataset, b = { offer: d.offer, date: d.date, time: d.time, why: 'Bloqué à la main', by: EC.user().name.split(' ')[0] }, n = EC.taken(d.offer, d.date, d.time);
    EC.db.blocks.push(b); EC.closeSheet(); EC.render(true);
    EC.toast('Créneau de ' + d.time + ' bloqué.' + (n ? ' Les ' + n + ' personnes déjà inscrites restent.' : ''), function () { EC.db.blocks.splice(EC.db.blocks.indexOf(b), 1); });
  });
  EC.on('slotUnblock', function (el) {
    var d = el.dataset, i = EC.db.blocks.findIndex(function (b) { return b.offer === d.offer && b.date === d.date && b.time === d.time; }), b = EC.db.blocks.splice(i, 1)[0];
    EC.closeSheet(); EC.render(true); EC.toast('Créneau de ' + d.time + ' de nouveau réservable.', function () { EC.db.blocks.splice(i, 0, b); });
  });
})();
