/* Socle de la maquette : petits outils, icônes, dates, calculs de places, navigation, feuilles, menus, messages.
   Tout est en JavaScript simple, sans bibliothèque. Le vrai produit sera en Next.js (D-040). */
(function () {
  var EC = window.EC = { act: {}, routes: [], ui: { device: 'desk' } };

  EC.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  EC.nl = function (s) { return EC.esc(s).replace(/\n/g, '<br>'); };
  EC.on = function (name, fn) { EC.act[name] = fn; };
  EC.$ = function (s, root) { return (root || document).querySelector(s); };
  EC.$$ = function (s, root) { return Array.prototype.slice.call((root || document).querySelectorAll(s)); };

  /* ---------- icônes (trait, façon lucide) ---------- */
  var I = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
    glass: '<path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3zM12 14v7M8 21h8"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5.5 6.5-5.5s5.500 2 6.500 5.500M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c1.800.700 3 2.400 3.500 5.200"/>',
    bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    chev: '<path d="M9 5l7 7-7 7"/>',
    chevl: '<path d="M15 5l-7 7 7 7"/>',
    chevd: '<path d="M5 9l7 7 7-7"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    pen: '<path d="M4 20l1-4L16 5l3 3L8 19l-4 1zM14 7l3 3"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    box: '<path d="M3 5h18v4H3zM5 9v10h14V9M10 13h4"/>',
    undo: '<path d="M4 9h11a5 5 0 0 1 0 10h-4M4 9l4-4M4 9l4 4"/>',
    cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
    dots: '<circle cx="5" cy="12" r="1.700"/><circle cx="12" cy="12" r="1.700"/><circle cx="19" cy="12" r="1.700"/>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    phone: '<path d="M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.500 3 14.500 0 18M12 3c-3 3.500-3 14.500 0 18"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
    coins: '<circle cx="9" cy="9" r="5.500"/><path d="M14.500 10.200a5.500 5.500 0 1 1-4.300 4.300"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>',
    spark: '<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM19 16l.700 2.300L22 19l-2.300.700L19 22l-.700-2.300L16 19l2.300-.700z"/>',
    alert: '<path d="M12 4l9.500 16h-19zM12 10v4.500M12 17.500h.01"/>',
    filter: '<path d="M4 5h16l-6 7.500V19l-4-2v-4.500z"/>',
    down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.700 5.700l12.600 12.600"/>',
    pin: '<path d="M12 21s7-6.200 7-11.500A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.500-4.300L4 8.500M4 4v4.500h4.500M4 13a8 8 0 0 0 14.500 4.300l1.500-1.800M20 20v-4.500h-4.500"/>',
    ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
    eye: '<path d="M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    star: '<path d="M12 3l2.700 5.600 6.100.900-4.400 4.300 1 6.100L12 17l-5.400 2.900 1-6.100L3.200 9.500l6.100-.900z"/>',
    more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    lang: '<path d="M3 6h10M8 4v2M5 6c.500 4 3 6.500 6 8M11 6c-.500 4-3 7-7 8.500M13 20l4-9 4 9M14.500 17h5"/>',
    note: '<path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8 9h8M8 13h4"/>',
    qr: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"/>',
    wallet: '<path d="M4 7a2 2 0 0 1 2-2h11v4M4 7v10a2 2 0 0 0 2 2h14V9H6a2 2 0 0 1-2-2zM16.500 14h.01"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.500M12 7.500h.01"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>',
    home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>'
  };
  EC.ico = function (n, cls) { return '<svg class="ec-icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[n] || '').replace(/(\d)\.(\d)00/g, '$1.$2') + '</svg>'; };
  EC.thumb = function (th, cls) {
    return th ? '<span class="ec-thumb ' + (cls || '') + '"><svg viewBox="0 0 56 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#' + th + '"/></svg></span>'
      : '<span class="ec-thumb ec-thumb--empty ' + (cls || '') + '" title="Pas encore de photo">' + EC.ico('cam') + '</span>';
  };

  /* ---------- dates, heures, montants ---------- */
  var DN = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'], DL = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MN = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'], ML = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  EC.DL = DL; EC.ML = ML; EC.DN = DN; EC.MN = MN;
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  EC.D = function (iso) { var p = iso.slice(0, 10).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
  EC.iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  EC.add = function (iso, n) { var d = EC.D(iso); d.setDate(d.getDate() + n); return EC.iso(d); };
  EC.diff = function (a, b) { return Math.round((EC.D(a) - EC.D(b)) / 864e5); };
  EC.monday = function (iso) { var d = EC.D(iso), w = (d.getDay() + 6) % 7; return EC.add(iso, -w); };
  EC.cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  /* « sam. 12 déc. » ; long : « samedi 12 décembre » ; rel : « Aujourd'hui », « Demain », « Hier » */
  EC.day = function (iso, o) {
    o = o || {}; var d = EC.D(iso), n = EC.diff(iso, EC.now.date);
    if (o.rel && n === 0) return "Aujourd'hui"; if (o.rel && n === 1) return 'Demain'; if (o.rel && n === -1) return 'Hier';
    var s = o.long ? DL[d.getDay()] + ' ' + d.getDate() + (d.getDate() === 1 ? 'er' : '') + ' ' + ML[d.getMonth()] : DN[d.getDay()] + ' ' + d.getDate() + ' ' + MN[d.getMonth()];
    if (d.getFullYear() !== 2026) s += ' ' + d.getFullYear();
    return o.cap || o.rel ? EC.cap(s) : s;
  };
  EC.stamp = function (dt) { var p = dt.split(' '); return EC.day(p[0], { rel: true }).replace(/^./, function (c) { return c; }) + (p[1] ? ', ' + p[1] : ''); };
  EC.chf = function (n, bare) {
    if (n == null) return ''; var neg = n < 0; n = Math.abs(n);
    var s = (Math.round(n * 100) % 100 === 0 ? String(Math.round(n)) : n.toFixed(2)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    return (neg ? '−' : '') + s + (bare ? '' : ' CHF');
  };
  EC.dur = function (m) { if (!m) return ''; var h = Math.floor(m / 60), r = m % 60; return h ? h + ' h' + (r ? ' ' + pad(r) : '') : r + ' min'; };
  EC.mins = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
  EC.plural = function (n, one, many) { return n + ' ' + (n > 1 ? (many || one + 's') : one); };

  /* ---------- libellés ---------- */
  EC.CH = { site: ['Site', 'globe'], email: ['E-mail', 'mail'], whatsapp: ['WhatsApp', 'chat'], telephone: ['Téléphone', 'phone'], surplace: ['Sur place', 'home'], portail: ['Portail', 'ext'] };
  EC.LG = { fr: 'Français', de: 'Allemand', en: 'Anglais' };
  EC.ST = {
    demandee: ['Demandée', 'attention'], confirmee: ['Confirmée', 'ok'], venue: ['Venue', 'neutral'], absente: ['Absente', 'warn'],
    annulee_visiteur: ['Annulée par le visiteur', 'cancel'], annulee_cave: ['Annulée par la cave', 'cancel']
  };
  EC.pill = function (kind, text) { return '<span class="ec-pill ec-pill--' + kind + '">' + EC.esc(text) + '</span>'; };
  EC.status = function (b) {
    if (b.quote && b.status === 'demandee') return b.quote.state === 'todo' ? EC.pill('attention', 'À chiffrer') : EC.pill('info', 'Prix envoyé');
    var s = EC.ST[b.status]; return EC.pill(s[1], s[0]);
  };
  EC.tag = function (t, kind) { return '<span class="ec-tag' + (kind ? ' ec-tag--' + kind : '') + '">' + EC.esc(t) + '</span>'; };
  EC.ai = function (t) { return '<span class="ec-tag ec-tag--ai">' + EC.ico('spark') + EC.esc(t || 'Proposé par l\'IA') + '</span>'; };
  EC.channel = function (c) { var x = EC.CH[c] || [c, 'globe']; return '<span class="chan">' + EC.ico(x[1]) + x[0] + '</span>'; };

  /* ---------- accès aux données et calculs ---------- */
  EC.offer = function (id) { return EC.db.byId(EC.db.offers, id); };
  EC.visitor = function (id) { return EC.db.byId(EC.db.visitors, id); };
  EC.booking = function (id) { return EC.db.byId(EC.db.bookings, id); };
  EC.user = function (id) { return EC.db.byId(EC.db.users, id || EC.db.me); };
  EC.people = function (b) { return b.adults + b.kids; };
  EC.holds = function (b) { return b.status === 'confirmee' || b.status === 'demandee' || b.status === 'venue' || b.status === 'absente'; };
  EC.amount = function (b) {
    var o = EC.offer(b.offer), t = 0;
    if (b.quote) return b.quote.price ? b.quote.price * EC.people(b) : null;
    if (o.priceMode === 'pers') t = b.adults * o.price + b.kids * (o.child == null ? o.price : o.child);
    else if (o.priceMode === 'groupe') t = o.price;
    o.options.forEach(function (op) { if (b.opts[op.id]) t += b.opts[op.id] * op.price; });
    return t;
  };
  EC.paid = function (b) { return EC.db.payments.reduce(function (s, p) { return p.booking === b.id ? s + (p.dir === 'in' ? p.amount : -p.amount) : s; }, 0); };
  EC.priceLabel = function (o) {
    if (o.priceMode === 'devis') return ['Sur devis', ''];
    if (o.priceMode === 'gratuit') return ['Gratuit', ''];
    return [EC.chf(o.price), o.priceMode === 'pers' ? '/ pers.' : '/ groupe'];
  };
  EC.facts = function (o) { return (o.dur ? EC.dur(o.dur) + ' · ' : '') + o.min + ' à ' + o.max + ' pers.'; };
  EC.closure = function (date) { for (var i = 0; i < EC.db.closures.length; i++) { var c = EC.db.closures[i]; if (date >= c.from && date <= c.to) return c; } return null; };
  EC.taken = function (offer, date, time) {
    return EC.db.bookings.reduce(function (s, b) { return b.offer === offer && b.date === date && b.time === time && EC.holds(b) ? s + EC.people(b) : s; }, 0);
  };
  EC.bookingsOf = function (offer, date, time) {
    return EC.db.bookings.filter(function (b) { return b.offer === offer && b.date === date && b.time === time && EC.holds(b); });
  };
  /* Les créneaux d'une date : état open, full, blocked, external, closed, request. */
  EC.slotsOn = function (date) {
    var out = [], wd = EC.D(date).getDay(), cl = EC.closure(date);
    Object.keys(EC.db.rules).forEach(function (oid) { (EC.db.rules[oid][wd] || []).forEach(function (t) { out.push({ offer: oid, date: date, time: t }); }); });
    EC.db.dated.forEach(function (d) { if (d.date === date) out.push({ offer: d.offer, date: date, time: d.time, request: d.request }); });
    out.forEach(function (s) {
      var o = EC.offer(s.offer); s.cap = o.max; s.taken = EC.taken(s.offer, date, s.time); s.left = Math.max(0, s.cap - s.taken); s.end = EC.mins(s.time) + (o.dur || 120);
      s.state = s.left === 0 ? 'full' : 'open';
      if (s.request) s.state = 'request';
      EC.db.blocks.forEach(function (b) { if (b.offer === s.offer && b.date === date && b.time === s.time) { s.state = 'blocked'; s.why = b.why; s.by = b.by; } });
      EC.db.external.forEach(function (e) { if (e.date === date && EC.mins(e.from) < s.end && EC.mins(e.to) > EC.mins(s.time) && s.state !== 'request') { s.state = 'external'; s.why = e.title; s.by = e.cal; } });
      if (cl) { s.state = 'closed'; s.why = cl.label; }
      if (o.state === 'arch' || o.state === 'draft') s.state = 'closed';
    });
    return out.filter(function (s) { return EC.offer(s.offer).state !== 'arch' && EC.offer(s.offer).state !== 'draft'; }).sort(function (a, b) { return EC.mins(a.time) - EC.mins(b.time); });
  };
  EC.slot = function (offer, date, time) { return EC.slotsOn(date).filter(function (s) { return s.offer === offer && s.time === time; })[0] || null; };
  EC.future = function (date, time) { return date > EC.now.date || (date === EC.now.date && (!time || time > EC.now.time)); };
  EC.nextSlots = function (offer, n, from) {
    var out = [], d = from || EC.now.date;
    for (var i = 0; i < 80 && out.length < n; i++, d = EC.add(d, 1)) EC.slotsOn(d).forEach(function (s) { if (s.offer === offer && EC.future(s.date, s.time) && s.state !== 'closed' && out.length < n) out.push(s); });
    return out;
  };
  EC.countSlots = function (offer) { var n = 0, d = EC.now.date; for (var i = 0; i < 42; i++, d = EC.add(d, 1)) EC.slotsOn(d).forEach(function (s) { if (s.offer === offer && EC.future(s.date, s.time) && s.state !== 'closed') n++; }); return n; };
  EC.meter = function (taken, cap) { var p = Math.round(100 * taken / cap); return '<span class="ec-fill"><span class="ec-meter' + (p >= 75 ? ' is-high' : '') + '"><span style="width:' + p + '%"></span></span>' + taken + ' / ' + cap + '</span>'; };
  EC.todo = function () {
    var r = EC.db.requests.filter(function (x) { return x.state === 'draft' || x.state === 'manual' || x.state === 'quote'; }).length;
    var b = EC.db.bookings.filter(function (x) { return x.status === 'demandee'; }).length;
    var o = EC.db.offers.filter(function (x) { return x.state === 'nores' || x.state === 'draft'; }).length;
    return { requests: r, bookings: b, offers: o };
  };
  EC.log = function (b, what, who) { b.extra.push({ at: EC.now.date + ' ' + EC.now.time, who: who || EC.user().name.split(' ')[0] + ' (' + EC.user().role.toLowerCase() + ')', what: what }); };

  /* ---------- navigation ---------- */
  EC.route = function (pattern, fn, meta) {
    var keys = [], rx = new RegExp('^' + pattern.replace(/:[a-z]+/g, function (k) { keys.push(k.slice(1)); return '([^/]+)'; }) + '$');
    EC.routes.push({ rx: rx, keys: keys, fn: fn, meta: meta || {} });
  };
  EC.parse = function () {
    var h = (location.hash || '#/aujourdhui').replace(/^#\/?/, ''), q = {}, i = h.indexOf('?');
    if (i >= 0) { h.slice(i + 1).split('&').forEach(function (kv) { var p = kv.split('='); q[p[0]] = decodeURIComponent(p[1] || ''); }); h = h.slice(0, i); }
    return { path: h || 'aujourdhui', q: q };
  };
  EC.go = function (hash) { if (location.hash === hash) EC.render(); else location.hash = hash; };
  EC.setQ = function (k, v) { var p = EC.parse(); if (v == null || v === '') delete p.q[k]; else p.q[k] = v; var s = Object.keys(p.q).map(function (x) { return x + '=' + encodeURIComponent(p.q[x]); }).join('&'); history.replaceState(null, '', '#/' + p.path + (s ? '?' + s : '')); EC.render(true); };

  var NAV = [['aujourdhui', "Aujourd'hui", 'sun'], ['demandes', 'Demandes', 'inbox', 'requests'], ['agenda', 'Agenda', 'cal'], ['reservations', 'Réservations', 'list', 'bookings'], ['offres', 'Offres', 'glass', 'offers'], ['visiteurs', 'Visiteurs', 'users'], ['paiements', 'Paiements', 'wallet']];
  var LOW = [['assistant', 'Assistant', 'spark'], ['reglages', 'Réglages', 'gear']];
  function navLink(n, cur, todo) {
    var c = n[3] && todo[n[3]] ? '<span class="ec-count">' + todo[n[3]] + '</span>' : '';
    return '<a href="#/' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : '') + '>' + EC.ico(n[2]) + '<span>' + n[1] + '</span>' + c + '</a>';
  }
  function shell(view, meta) {
    var todo = EC.todo(), cur = meta.nav, me = EC.user(), c = EC.db.cave;
    var tabs = [NAV[0], NAV[1], NAV[2], NAV[3]].map(function (n) { return navLink(n, cur, todo); }).join('') +
      '<a href="#/plus"' + (['offres', 'visiteurs', 'paiements', 'assistant', 'reglages', 'plus'].indexOf(cur) >= 0 ? ' aria-current="page"' : '') + '>' + EC.ico('more') + '<span>Plus</span>' + (todo.offers ? '<span class="ec-count">' + todo.offers + '</span>' : '') + '</a>';
    return '<div class="app">' +
      '<aside class="side ec-sidenav"><div class="mark">EnCave</div>' +
      '<a class="cave" href="#/reglages/cave"><span class="logo">' + c.short + '</span><span><b>' + EC.esc(c.name) + '</b><small>' + c.town + '</small></span></a>' +
      '<nav aria-label="Menu">' + NAV.map(function (n) { return navLink(n, cur, todo); }).join('') + '</nav>' +
      '<nav class="low" aria-label="Assistant et réglages">' + LOW.map(function (n) { return navLink(n, cur, todo); }).join('') + '</nav></aside>' +
      '<div class="main" id="main"><div class="in">' +
      '<div class="top"><a class="topcave" href="#/plus"><span class="logo">' + c.short + '</span>' + EC.esc(c.name) + '</a>' +
      '<form class="ec-search topsearch" data-submit="search" role="search">' + EC.ico('search') + '<input class="ec-input" name="q" type="search" placeholder="Chercher une réservation, un visiteur" aria-label="Chercher une réservation ou un visiteur"></form>' +
      '<button class="ec-btn ec-btn--icon topmic" type="button" data-act="dictate" aria-label="Dicter à l\'assistant">' + EC.ico('mic') + '</button>' +
      '<a class="who" href="#/reglages/equipe" title="' + EC.esc(me.name + ', ' + me.role.toLowerCase()) + '"><span>' + EC.esc(me.name) + '</span><i>' + me.ini + '</i></a></div>' +
      view.html + '</div></div>' +
      '<nav class="tabs ec-tabbar" aria-label="Menu">' + tabs + '</nav></div>';
  }
  EC.render = function (keep) {
    var p = EC.parse(), frame = EC.$('#frame'), view = null, meta = {};
    for (var i = 0; i < EC.routes.length; i++) { var r = EC.routes[i], m = p.path.match(r.rx); if (m) { var a = {}; r.keys.forEach(function (k, j) { a[k] = decodeURIComponent(m[j + 1]); }); view = r.fn(a, p.q); meta = r.meta; break; } }
    if (!view) { view = { title: 'Écran introuvable', html: '<h1 class="title-page">Écran introuvable</h1><p class="lede">Cet écran n\'existe pas dans la maquette. <a class="lnk" href="#/aujourdhui">Revenir à aujourd\'hui</a></p>' }; meta = { nav: '' }; }
    if (view.redirect) { location.replace(view.redirect); return; }
    var old = EC.$('#main') || EC.$('#vmain'), top = keep && old ? old.scrollTop : 0, surface = meta.surface || 'cave';
    EC.$('#view').innerHTML = surface === 'cave' ? shell(view, meta) : view.html;
    frame.dataset.surface = surface;
    document.title = view.title + ' · EnCave';
    var nu = EC.$('#main') || EC.$('#vmain'); if (nu) nu.scrollTop = top;
    EC.$$('.proto [data-surface]').forEach(function (b) { if (b.dataset.surface === surface) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    if (view.after) view.after();
  };

  /* ---------- feuilles, menus, messages ---------- */
  EC.sheet = function (html, o) {
    o = o || {}; EC.closeMenu();
    var ov = EC.$('#ov'); ov.innerHTML = '<div class="ov"><div class="ec-scrim ov-scrim" data-act="close"></div><div class="ec-sheet ov-sheet' + (o.wide ? ' is-wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + EC.esc(o.label || '') + '" tabindex="-1">' + html + '</div></div>';
    var s = EC.$('.ov-sheet', ov); s.focus({ preventScroll: true });
    if (o.after) o.after(s);
    return s;
  };
  EC.closeSheet = function () { var ov = EC.$('#ov .ov'); if (ov) ov.remove(); };
  EC.on('close', function () { EC.closeSheet(); });
  EC.sheetHead = function (title, sub) { return '<div class="sh-head"><div><h2 class="title-panel">' + EC.esc(title) + '</h2>' + (sub ? '<p class="sh-sub">' + sub + '</p>' : '') + '</div><button class="ec-btn ec-btn--icon" type="button" data-act="close" aria-label="Fermer">' + EC.ico('x') + '</button></div>'; };

  EC.menu = function (anchor, items) {
    EC.closeMenu();
    var frame = EC.$('#frame'), m = document.createElement('div'); m.className = 'ec-menu menu'; m.setAttribute('role', 'menu');
    m.innerHTML = items.map(function (it) {
      if (it === '-') return '<hr>';
      var data = Object.keys(it.data || {}).map(function (k) { return ' data-' + k + '="' + EC.esc(it.data[k]) + '"'; }).join('');
      return '<button type="button" role="menuitem"' + (it.act ? ' data-act="' + it.act + '"' : '') + (it.href ? ' data-href="' + it.href + '"' : '') + data + '>' + EC.ico(it.icon) + '<span>' + EC.esc(it.label) + (it.sub ? '<small>' + EC.esc(it.sub) + '</small>' : '') + '</span></button>';
    }).join('');
    frame.appendChild(m);
    var f = frame.getBoundingClientRect(), a = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    var left = Math.min(Math.max(8, a.right - f.left - w), f.width - w - 8), top = a.bottom - f.top + 6;
    if (top + h > f.height - 8) top = Math.max(8, a.top - f.top - h - 6);
    m.style.left = left + 'px'; m.style.top = top + 'px'; m.style.transformOrigin = (a.right - f.left - left - 16) + 'px ' + (top > a.top - f.top ? 'top' : 'bottom');
    anchor.setAttribute('aria-expanded', 'true'); EC._menuAnchor = anchor;
    var first = EC.$('button', m); if (first) first.focus({ preventScroll: true });
  };
  EC.closeMenu = function () { var m = EC.$('#frame > .menu'); if (m) m.remove(); if (EC._menuAnchor) { EC._menuAnchor.removeAttribute('aria-expanded'); EC._menuAnchor = null; } };

  var toastTimer;
  EC.toast = function (text, undo) {
    var t = EC.$('#toast'); clearTimeout(toastTimer);
    t.innerHTML = '<span>' + EC.esc(text) + '</span>' + (undo ? '<button type="button">Annuler</button>' : '');
    t.hidden = false; t.classList.remove('is-in'); void t.offsetWidth; t.classList.add('is-in');
    if (undo) EC.$('button', t).onclick = function () { t.hidden = true; undo(); EC.render(true); };
    toastTimer = setTimeout(function () { t.hidden = true; }, undo ? 7000 : 4200);
  };

  /* ---------- petits composants de formulaire ---------- */
  EC.field = function (label, control, help) { return '<label class="ec-field"><span class="ec-label">' + label + '</span>' + control + (help ? '<span class="ec-help">' + help + '</span>' : '') + '</label>'; };
  EC.input = function (name, value, attrs) { return '<input class="ec-input" name="' + name + '" value="' + EC.esc(value == null ? '' : value) + '" ' + (attrs || '') + '>'; };
  EC.area = function (name, value, rows, attrs) { return '<textarea class="ec-input" name="' + name + '" rows="' + (rows || 4) + '" ' + (attrs || '') + '>' + EC.esc(value || '') + '</textarea>'; };
  EC.select = function (name, opts, value, attrs) { return '<select class="ec-input" name="' + name + '" ' + (attrs || '') + '>' + opts.map(function (o) { var v = Array.isArray(o) ? o[0] : o, l = Array.isArray(o) ? o[1] : o; return '<option value="' + EC.esc(v) + '"' + (String(v) === String(value) ? ' selected' : '') + '>' + EC.esc(l) + '</option>'; }).join('') + '</select>'; };
  /* Choix unique en segments. data-seg porte le nom, la valeur courante est sur le conteneur. */
  EC.seg = function (name, opts, value, act) {
    return '<div class="ec-seg" role="radiogroup" data-seg="' + name + '" data-value="' + EC.esc(value) + '">' + opts.map(function (o) { return '<button type="button" role="radio" aria-checked="' + (o[0] === value) + '" data-act="' + (act || 'seg') + '" data-v="' + EC.esc(o[0]) + '">' + (o[2] ? EC.ico(o[2]) : '') + EC.esc(o[1]) + '</button>'; }).join('') + '</div>';
  };
  EC.on('seg', function (el) { var g = el.parentNode; g.dataset.value = el.dataset.v; EC.$$('button', g).forEach(function (b) { b.setAttribute('aria-checked', String(b === el)); }); g.dispatchEvent(new CustomEvent('ec-change', { bubbles: true })); });
  EC.chips = function (name, opts, values, multi) {
    return '<div class="chips" data-chips="' + name + '"' + (multi ? ' data-multi' : '') + '>' + opts.map(function (o) { return '<button type="button" class="ec-chip" aria-pressed="' + (values.indexOf(o[0]) >= 0) + '" data-act="chip" data-v="' + EC.esc(o[0]) + '"' + (o[2] ? ' disabled' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>';
  };
  EC.on('chip', function (el) {
    var g = el.parentNode;
    if (g.hasAttribute('data-multi')) el.setAttribute('aria-pressed', String(el.getAttribute('aria-pressed') !== 'true'));
    else EC.$$('button', g).forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
    g.dispatchEvent(new CustomEvent('ec-change', { bubbles: true }));
  });
  EC.chipVal = function (name, root) { var v = EC.$$('[data-chips="' + name + '"] [aria-pressed=true]', root).map(function (b) { return b.dataset.v; }); return EC.$('[data-chips="' + name + '"]', root).hasAttribute('data-multi') ? v : v[0]; };
  EC.segVal = function (name, root) { var g = EC.$('[data-seg="' + name + '"]', root); return g ? g.dataset.value : null; };
  EC.stepper = function (name, value, min, max) {
    return '<span class="ec-stepper" data-step="' + name + '" data-min="' + (min || 0) + '" data-max="' + (max == null ? 99 : max) + '"><button type="button" data-act="step" data-d="-1" aria-label="Moins"' + (value <= (min || 0) ? ' disabled' : '') + '>' + EC.ico('minus') + '</button><output>' + value + '</output><button type="button" data-act="step" data-d="1" aria-label="Plus">' + EC.ico('plus') + '</button></span>';
  };
  EC.on('step', function (el) {
    var g = el.parentNode, o = EC.$('output', g), v = Math.min(+g.dataset.max, Math.max(+g.dataset.min, +o.textContent + +el.dataset.d));
    o.textContent = v; EC.$$('button', g)[0].disabled = v <= +g.dataset.min; EC.$$('button', g)[1].disabled = v >= +g.dataset.max;
    g.dispatchEvent(new CustomEvent('ec-change', { bubbles: true }));
  });
  EC.stepVal = function (name, root) { var o = EC.$('[data-step="' + name + '"] output', root); return o ? +o.textContent : 0; };
  EC.sw = function (name, on, act, label) { return '<button type="button" class="ec-switch" role="switch" aria-checked="' + !!on + '" data-act="' + (act || 'sw') + '" data-name="' + name + '" aria-label="' + EC.esc(label || name) + '"></button>'; };
  EC.on('sw', function (el) { el.setAttribute('aria-checked', String(el.getAttribute('aria-checked') !== 'true')); el.dispatchEvent(new CustomEvent('ec-change', { bubbles: true })); });
  EC.back = function (href, label) { return '<a class="backlink" href="' + href + '">' + EC.ico('left') + EC.esc(label) + '</a>'; };
  EC.head = function (title, sub, actions) { return '<div class="head"><div><h1 class="title-page">' + EC.esc(title) + '</h1>' + (sub ? '<p class="sum">' + sub + '</p>' : '') + '</div>' + (actions ? '<div class="acts">' + actions + '</div>' : '') + '</div>'; };
  EC.btn = function (label, o) {
    o = o || {}; var cls = 'ec-btn' + (o.kind ? ' ec-btn--' + o.kind : '') + (o.sm ? ' ec-btn--sm' : '') + (o.block ? ' ec-btn--block' : '');
    var data = Object.keys(o.data || {}).map(function (k) { return ' data-' + k + '="' + EC.esc(o.data[k]) + '"'; }).join('');
    var inner = (o.icon ? EC.ico(o.icon) : '') + EC.esc(label);
    return o.href ? '<a class="' + cls + '" href="' + o.href + '"' + data + '>' + inner + '</a>' : '<button type="' + (o.submit ? 'submit' : 'button') + '" class="' + cls + '"' + (o.act ? ' data-act="' + o.act + '"' : '') + (o.say ? ' data-say="' + EC.esc(o.say) + '"' : '') + data + (o.disabled ? ' disabled' : '') + '>' + inner + '</button>';
  };
  EC.empty = function (icon, title, text, action) { return '<div class="empty">' + EC.ico(icon) + '<b>' + EC.esc(title) + '</b><p>' + text + '</p>' + (action || '') + '</div>'; };

  /* ---------- écoute ---------- */
  document.addEventListener('click', function (e) {
    var m = EC.$('#frame > .menu');
    var t = e.target.closest('[data-act],[data-say],[data-href]');
    if (m && !(t && m.contains(t)) && !(EC._menuAnchor && EC._menuAnchor.contains(e.target))) { EC.closeMenu(); }
    if (!t) return;
    if (t.dataset.href) { EC.closeMenu(); EC.go(t.dataset.href); return; }
    if (t.dataset.say) { EC.toast(t.dataset.say); return; }
    var fn = EC.act[t.dataset.act];
    if (m && m.contains(t)) EC.closeMenu();
    if (fn) { if (t.tagName === 'A') e.preventDefault(); fn(t, e); }
  });
  document.addEventListener('submit', function (e) { var f = e.target.closest('[data-submit]'); if (!f) return; e.preventDefault(); var fn = EC.act[f.dataset.submit]; if (fn) fn(f, e); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (EC.$('#frame > .menu')) { var a = EC._menuAnchor; EC.closeMenu(); if (a) a.focus(); } else EC.closeSheet(); }
  });
  window.addEventListener('hashchange', function () { EC.closeSheet(); EC.closeMenu(); EC.render(); });
  EC.on('search', function (f) { var q = f.q.value.trim(); EC.go('#/reservations' + (q ? '?q=' + encodeURIComponent(q) : '')); });
  EC.on('device', function (el) { EC.ui.device = el.dataset.v; EC.$('#frame').dataset.device = el.dataset.v; EC.$$('.proto [data-act=device]').forEach(function (b) { b.setAttribute('aria-checked', String(b === el)); }); EC.closeMenu(); });
  /* Le loader : le nom EnCave qui s'écrit (design system, composant Loader). */
  EC.loader = function (size, label) { return '<span class="ec-loader' + (size ? ' ec-loader--' + size : '') + '" role="status" aria-label="' + (label || 'Chargement') + '"><svg viewBox="0 0 126 34" aria-hidden="true"><text x="1" y="27">' + 'EnCave'.split('').map(function (c, i) { return '<tspan style="--i:' + i + '">' + c + '</tspan>'; }).join('') + '</text></svg>' + (label ? '<span>' + label + '</span>' : '') + '</span>'; };
  /* Attente simulée : montre le petit loader dans un bloc, puis affiche le résultat. */
  EC.wait = function (el, label, ms, then) { if (!el) { then(); return; } el.innerHTML = '<div class="ec-loading">' + EC.loader('sm', label) + '</div>'; setTimeout(then, ms || 1400); };
  EC.start = function () {
    var f = document.getElementById('frame'), boot = document.createElement('div');
    boot.className = 'ec-loading ec-loading--page'; boot.id = 'boot'; boot.innerHTML = EC.loader('lg'); f.appendChild(boot);
    EC.render();
    setTimeout(function () { boot.style.transition = 'opacity .25s'; boot.style.opacity = '0'; setTimeout(function () { boot.remove(); }, 260); }, /[?&]vite/.test(location.search) ? 0 : 1500);
  };
})();
window.EC.bname = function (b) { var v = window.EC.visitor(b.visitor); return v ? (v.org ? v.org : v.name) : (b.walkin || 'Visiteur'); };
