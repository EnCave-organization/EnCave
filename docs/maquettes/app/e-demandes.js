/* Demandes : la boîte de réception unique (E6.2 à E6.6, E6.9) et l'assistant du vigneron, à l'écrit ou à la voix (E6.7, E6.8). */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;
  var first = function () { return EC.user().name.split(' ')[0]; };
  var open = function (r) { return r.state === 'draft' || r.state === 'manual' || r.state === 'quote' || r.state === 'sent'; };
  function pill(r) {
    return { draft: EC.pill('attention', 'Réponse à relire'), manual: EC.pill('attention', 'À traiter à la main'), quote: EC.pill('attention', 'À chiffrer'), sent: EC.pill('info', 'En attente du visiteur'), done: EC.pill('ok', r.booking ? 'Réservation inscrite' : 'Répondu'), auto: EC.pill('neutral', 'Répondu en automatique') }[r.state];
  }
  function item(r, cur) {
    return '<li class="ec-row tr ib-item' + (cur === r.id ? ' is-cur' : '') + '"><span class="ib-ch" title="' + EC.CH[r.channel][0] + '">' + ico(EC.CH[r.channel][1]) + '</span><div class="ib-main"><div class="ib-top"><a class="cover ec-row-title" href="#/demandes/' + r.id + '">' + esc(EC.reqName(r)) + '</a><span class="quiet num">' + EC.stamp(r.at).replace("Aujourd'hui, ", '') + '</span></div>' +
      '<div class="ec-row-sub ib-text">' + esc((r.subject ? r.subject + ' · ' : '') + r.text.replace(/\n+/g, ' ')) + '</div><div class="ib-pill">' + pill(r) + ' ' + EC.tag(r.lang.toUpperCase()) + '</div></div></li>';
  }
  function got(r) {
    var g = r.got, o = g.offer ? EC.offer(g.offer) : null, unsure = r.state === 'manual';
    var dd = function (v) { return v ? esc(v) : '<span class="ec-tag ec-tag--todo">Pas trouvé</span>'; };
    return '<section class="ec-card ib-got"><h2 class="ec-card-title">Ce que l\'assistant a compris ' + EC.ai('IA') + '</h2><dl class="ec-kv"><dt>Offre</dt><dd>' + dd(o && o.name) + '</dd><dt>Date</dt><dd>' + (g.date ? EC.day(g.date, { long: true, cap: true }) + (g.time ? ', ' + g.time : '') : (unsure ? 'Dimanche 13 décembre <span class="ec-tag ec-tag--todo">Caveau fermé</span>' : dd(''))) + '</dd><dt>Personnes</dt><dd>' + dd(g.people) + '</dd><dt>Langue</dt><dd>' + esc(g.lang) + '</dd>' + (g.special ? '<dt>À noter</dt><dd>' + esc(g.special) + '</dd>' : '') + '</dl>' +
      (r.check ? '<p class="ib-check">' + ico('check') + esc(r.check) + '</p>' : '') + '</section>';
  }
  function detail(r) {
    var v = r.visitor ? EC.visitor(r.visitor) : null, b = r.booking ? EC.booking(r.booking) : null, act = '';
    if (r.state === 'draft') {
      act = '<section class="ec-card"><h2 class="ec-card-title">Réponse proposée ' + EC.ai('Brouillon de l\'IA') + '</h2><form class="form" data-submit="reqSend" data-id="' + r.id + '">' + EC.area('reply', r.draft, r.draft.length > 300 ? 11 : 4, 'aria-label="Réponse au visiteur"') +
        (r.draftFr ? '<details class="ib-fr"><summary>Lire la réponse en français</summary><p>' + esc(r.draftFr) + '</p></details>' : '') +
        '<p class="quiet">Rien ne part sans ta validation. Tu peux corriger le texte avant d\'envoyer : l\'assistant ne promet que ce qui est dans EnCave.</p>' +
        '<div class="sh-foot" style="margin-top:0">' + EC.btn('Écrire moi-même', { act: 'reqOwn', data: { id: r.id } }) + EC.btn('Envoyer la réponse', { kind: 'primary', icon: 'send', submit: true }) + '</div></form></section>';
    } else if (r.state === 'manual') {
      act = '<div class="banner banner--attention" style="margin-top:0">' + ico('alert') + '<span class="t"><b>À traiter à la main</b>' + esc(r.why) + '</span></div><section class="ec-card"><h2 class="ec-card-title">Ta réponse</h2><form class="form" data-submit="reqSend" data-id="' + r.id + '">' + EC.area('reply', r.own || '', 5, 'placeholder="Écris en français : l\'assistant traduit en ' + EC.LG[r.lang].toLowerCase() + ' et te montre le résultat avant l\'envoi." aria-label="Ta réponse"') +
        '<div class="chips">' + ['Proposer mardi 15 à 10:00', 'Dire que le caveau est fermé le dimanche'].map(function (t) { return '<button type="button" class="ec-chip" data-act="reqHint">' + t + '</button>'; }).join('') + '</div>' +
        '<div class="sh-foot" style="margin-top:0">' + EC.btn('Classer sans répondre', { act: 'reqArchive', data: { id: r.id } }) + EC.btn('Envoyer la réponse', { kind: 'primary', icon: 'send', submit: true }) + '</div></form></section>';
    } else if (r.state === 'quote') {
      act = '<div class="banner banner--attention" style="margin-top:0">' + ico('coins') + '<span class="t"><b>Demande de groupe : à chiffrer</b>Pour les groupes et les devis, l\'assistant ne propose jamais de réponse. La demande est inscrite, les places sont tenues.</span>' + EC.btn('Chiffrer', { sm: true, href: '#/reservations/' + r.booking }) + '</div>';
    } else if (r.state === 'sent') {
      act = '<div class="banner banner--info" style="margin-top:0">' + ico('send') + '<span class="t"><b>Réponse envoyée, validée par ' + esc(r.by) + '</b>Dès que le visiteur confirme, la réservation s\'inscrit toute seule.</span>' + EC.btn('Maquette : le visiteur confirme', { sm: true, act: 'reqConfirm', data: { id: r.id } }) + '</div>';
    } else if (b) {
      act = '<div class="banner banner--ok" style="margin-top:0">' + ico('check') + '<span class="t"><b>Réservation inscrite</b>' + esc(EC.offer(b.offer).name) + ', ' + EC.day(b.date) + ' à ' + b.time + ', ' + EC.people(b) + ' pers.</span>' + EC.btn('Voir la réservation', { sm: true, href: '#/reservations/' + b.id }) + '</div>';
    }
    var sent = r.sent ? '<div class="bubble bubble--out"><div class="bubble-meta">' + (r.state === 'auto' ? EC.ai('Envoyé en automatique') + ' ' : '') + esc(r.state === 'auto' ? r.by : 'Validée par ' + r.by) + '</div>' + EC.nl(r.sent) + '</div>' : '';
    return '<div class="ib-head"><a class="backlink ib-back" href="#/demandes">' + ico('left') + 'Demandes</a><h2 class="title-panel">' + esc(EC.reqName(r)) + '</h2><p class="muted">' + EC.channel(r.channel) + ' · ' + esc(r.mail || (v && (r.channel === 'whatsapp' ? v.phone : v.email)) || '') + ' · reçu ' + EC.stamp(r.at).toLowerCase() + (v ? ' · <a class="lnk" href="#/visiteurs/' + v.id + '">Fiche du visiteur</a>' : '') + '</p></div>' +
      '<div class="stack ib-body"><div class="bubble">' + (r.subject ? '<b>' + esc(r.subject) + '</b>' : '') + EC.nl(r.text) + (r.fr ? '<details class="ib-fr"><summary>Lire en français</summary><p>' + esc(r.fr) + '</p></details>' : '') + '</div>' + sent + got(r) + act + '</div>';
  }
  function inbox(a, q) {
    var f = q.f || 'traiter', list = EC.db.requests.filter(function (r) { return f === 'traiter' ? open(r) : !open(r); }).sort(function (x, y) { return x.at < y.at ? 1 : -1; });
    var cur = a.id ? EC.db.byId(EC.db.requests, a.id) : list[0], n = EC.db.requests.filter(function (r) { return open(r) && r.state !== 'sent'; }).length;
    var html = EC.head('Demandes', '<b>' + (n ? EC.plural(n, 'demande') + ' à traiter' : 'Tout est traité') + '</b> · e-mail et WhatsApp au même endroit', EC.seg('f', [['traiter', 'À traiter'], ['traitees', 'Traitées']], f, 'reqFilter')) +
      (EC.db.assistantOn ? '' : '<div class="banner banner--warn">' + ico('stop') + '<span class="t"><b>L\'assistant est coupé</b>Les demandes arrivent toujours ici, sans brouillon de réponse. Les réservations continuent de fonctionner.</span>' + EC.btn('Réglages', { sm: true, href: '#/reglages/assistant' }) + '</div>') +
      '<div class="inbox"' + (a.id ? ' data-open' : '') + '><div class="ib-list">' + (list.length ? '<ul class="ec-list">' + list.map(function (r) { return item(r, cur && cur.id); }).join('') + '</ul>' : EC.empty('inbox', 'Rien à traiter', 'Les nouvelles demandes par e-mail et WhatsApp arriveront ici, avec une réponse préparée.')) +
      '<p class="quiet ib-foot">' + ico('shield') + EC.db.ignored + ' messages sans rapport avec une réservation cette semaine : ni lus en détail, ni conservés.</p></div>' +
      '<div class="ib-detail">' + (cur ? detail(cur) : '') + '</div></div>';
    return { title: 'Demandes', html: html };
  }
  EC.route('demandes', inbox, { nav: 'demandes' });
  EC.route('demandes/:id', inbox, { nav: 'demandes' });
  EC.on('reqFilter', function (el) { EC.go('#/demandes' + (el.dataset.v === 'traitees' ? '?f=traitees' : '')); });
  EC.on('reqOwn', function (el) { var t = EC.$('textarea[name=reply]'); t.value = ''; t.placeholder = 'Écris ta réponse. Le brouillon de l\'assistant est écarté.'; t.focus(); });
  EC.on('reqHint', function (el) { var t = EC.$('textarea[name=reply]'); t.value = el.textContent.indexOf('mardi') >= 0 ? 'Bonjour, le caveau est fermé le dimanche. Nous pouvons vous accueillir mardi 15 décembre à 10:00 pour une dégustation à six. Nous ne servons pas de repas, mais une planchette valaisanne est possible.' : 'Bonjour, merci pour votre message. Le caveau est fermé le dimanche. Nous sommes ouverts du mardi au samedi.'; t.focus(); });
  EC.on('reqSend', function (f) {
    var r = EC.db.byId(EC.db.requests, f.dataset.id), txt = f.reply.value.trim(); if (!txt) { EC.toast('La réponse est vide.'); return; }
    var was = r.state; r.sent = txt; r.by = first() + ', à ' + EC.now.time; r.state = r.got.offer && r.got.date ? 'sent' : 'done';
    EC.render(true); EC.toast('Réponse envoyée à ' + EC.reqName(r) + (was === 'manual' ? ', traduite en ' + EC.LG[r.lang].toLowerCase() + '.' : '.'));
  });
  EC.on('reqArchive', function (el) { var r = EC.db.byId(EC.db.requests, el.dataset.id), was = r.state; r.state = 'done'; r.by = first(); EC.go('#/demandes'); EC.toast('Demande classée sans réponse.', function () { r.state = was; }); });
  EC.on('reqConfirm', function (el) {
    var r = EC.db.byId(EC.db.requests, el.dataset.id), g = r.got, v = EC.visitor(r.visitor), s = EC.slot(g.offer, g.date, g.time);
    if (!s || s.left < g.people) { EC.toast('Le créneau s\'est rempli entre-temps : l\'assistant ne confirme pas et te repasse la main.'); r.state = 'manual'; r.why = 'Le créneau proposé n\'a plus assez de places.'; EC.render(true); return; }
    var b = { id: 'b' + (100 + EC.db.bookings.length), ref: 'TM-' + (2401 + EC.db.bookings.length), offer: g.offer, date: g.date, time: g.time, adults: g.people, kids: 0, visitor: v.id, channel: r.channel, status: 'confirmee', created: EC.now.date + ' ' + EC.now.time, note: g.special || '', opts: {}, after: '', reason: '', extra: [], via: 'assistant' };
    EC.db.bookings.push(b); r.booking = b.id; r.state = 'done'; EC.render(true); EC.toast(v.name + ' a confirmé. La réservation est inscrite, les places ont été revérifiées.');
  });

  /* ---------- l'assistant du vigneron ---------- */
  var chat = EC.chat = [{ who: 'ai', html: 'Bonjour ' + 'Claire' + '. Pose-moi une question ou dicte-moi une réservation. Je ne fais rien sans ton accord.' }];
  function people(date) {
    var slots = EC.slotsOn(date).filter(function (s) { return s.taken && s.state !== 'closed'; });
    if (!slots.length) return 'Personne n\'est inscrit pour l\'instant.';
    return '<ul class="chat-list">' + slots.map(function (s) { return '<li><b class="num">' + s.time + '</b> ' + esc(EC.offer(s.offer).name) + ' : ' + EC.bookingsOf(s.offer, s.date, s.time).map(function (b) { return esc(EC.bname(b)) + ' (' + EC.people(b) + ')'; }).join(', ') + '</li>'; }).join('') + '</ul>';
  }
  function answer(t) {
    var s = t.toLowerCase();
    if (/ajoute|inscri|réserve/.test(s)) {
      var n = (s.match(/(\d+)\s*(pers|adul)/) || [0, 6])[1], sl = EC.slot('cepages', '2026-12-19', '15:00');
      return { html: 'J\'ai compris ceci. Il reste <b>' + sl.left + ' places</b> à ce créneau.', card: { offer: 'cepages', date: '2026-12-19', time: '15:00', people: +n, name: 'Groupe Müller' } };
    }
    if (/bloque/.test(s)) return { html: 'Je peux bloquer <b>mardi 15 déc. à 10:00</b>, dégustation des cépages autochtones. 2 personnes y sont déjà inscrites : elles restent.', block: { offer: 'cepages', date: '2026-12-15', time: '10:00' } };
    if (/place|combien|libre/.test(s)) { var d = '2026-12-19'; return { html: 'Samedi 19 décembre :<ul class="chat-list">' + EC.slotsOn(d).map(function (x) { return '<li><b class="num">' + x.time + '</b> ' + esc(EC.offer(x.offer).name) + ' : ' + (x.left ? x.left + ' places libres sur ' + x.cap : 'complet') + '</li>'; }).join('') + '</ul>' }; }
    if (/demain/.test(s)) return { html: 'Demain, dimanche 13, le caveau est fermé. Le prochain jour ouvert est <b>mardi 15 décembre</b> :' + people('2026-12-15') };
    if (/aujourd|ce soir|vient|qui/.test(s)) return { html: 'Aujourd\'hui, 26 personnes sur 4 créneaux :' + people(EC.now.date) };
    return { html: 'Je n\'ai pas compris. Je sais dire qui vient, combien de places il reste, inscrire une réservation ou bloquer un créneau. Pour le reste, passe par le menu.' };
  }
  function msg(m, i) {
    if (m.who === 'me') return '<div class="chat-me">' + (m.voice ? ico('mic') : '') + esc(m.text) + '</div>';
    var extra = '';
    if (m.card) { var c = m.card, o = EC.offer(c.offer); extra = '<div class="chat-card"><dl class="ec-kv"><dt>Offre</dt><dd>' + esc(o.name) + '</dd><dt>Quand</dt><dd>' + EC.day(c.date, { long: true, cap: true }) + ', ' + c.time + '</dd><dt>Personnes</dt><dd>' + c.people + '</dd><dt>Nom</dt><dd>' + esc(c.name) + '</dd><dt>Prix</dt><dd>' + EC.chf(c.people * o.price) + ', sur place</dd></dl>' + (m.done ? '<p class="ib-check">' + ico('check') + 'Inscrite. <a class="lnk" href="#/reservations/' + m.done + '">Voir la réservation</a></p>' : m.dropped ? '<p class="quiet">Écartée.</p>' : '<div class="chat-acts">' + EC.btn('Écarter', { sm: true, act: 'chatDrop', data: { i: i } }) + EC.btn('Inscrire la réservation', { sm: true, kind: 'primary', act: 'chatBook', data: { i: i } }) + '</div>') + '</div>'; }
    if (m.block) extra = m.done ? '<p class="ib-check">' + ico('check') + 'Créneau bloqué.</p>' : m.dropped ? '<p class="quiet">Écarté.</p>' : '<div class="chat-acts">' + EC.btn('Non', { sm: true, act: 'chatDrop', data: { i: i } }) + EC.btn('Bloquer le créneau', { sm: true, kind: 'primary', act: 'chatBlock', data: { i: i } }) + '</div>';
    return '<div class="chat-ai"><span class="chat-av">' + ico('spark') + '</span><div class="chat-b">' + m.html + extra + '</div></div>';
  }
  EC.route('assistant', function (a, q) {
    var tips = ['Qui vient demain ?', 'Combien de places samedi ?', 'Ajoute 6 personnes samedi 15h, groupe Müller', 'Bloque mardi 10h'];
    var html = '<div class="chat"><div class="chat-head">' + EC.head('Assistant', 'Écris ou parle comme à un collègue. Tu peux aussi lui écrire sur WhatsApp, au ' + EC.db.cave.phone + '.') + '</div>' +
      '<div class="chat-log" id="chatlog">' + chat.map(msg).join('') + (q.mic ? '<div class="chat-me chat-live"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>Je t\'écoute</div>' : '') + '</div>' +
      '<div class="chat-foot"><div class="chips chat-tips">' + tips.map(function (t) { return '<button type="button" class="ec-chip" data-act="chatTip">' + t + '</button>'; }).join('') + '</div>' +
      '<form class="chat-form" data-submit="chatSend"><input class="ec-input" name="t" autocomplete="off" placeholder="Qui vient demain ?" aria-label="Message à l\'assistant"><button type="button" class="ec-btn ec-btn--icon chat-mic" data-act="dictate" aria-label="Dicter">' + ico('mic') + '</button><button type="submit" class="ec-btn ec-btn--primary" aria-label="Envoyer">' + ico('send') + '</button></form></div></div>';
    return { title: 'Assistant', html: html, after: function () {
      var l = EC.$('#chatlog'), m = EC.$('#main'); if (m) m.scrollTop = m.scrollHeight; if (l) l.scrollTop = l.scrollHeight;
      if (q.mic) setTimeout(function () { if (EC.parse().q.mic) { history.replaceState(null, '', '#/assistant'); say('Ajoute 6 personnes samedi 15h, groupe Müller', true); } }, 1700);
    } };
  }, { nav: 'assistant' });
  var busy = false;
  function say(t, voice) {
    if (busy) return; chat.push({ who: 'me', text: t, voice: voice }); var r = answer(t); r.who = 'ai'; EC.render();
    var log = EC.$('.chat-log'); if (!log) { chat.push(r); EC.render(); return; }
    busy = true; log.insertAdjacentHTML('beforeend', '<div class="chat-wait">' + EC.loader('sm', 'L\'assistant cherche') + '</div>'); var m = EC.$('#main'); if (m) m.scrollTop = m.scrollHeight;
    setTimeout(function () { busy = false; chat.push(r); if (/^#\/assistant/.test(location.hash)) EC.render(); }, 1300);
  }
  EC.on('chatSend', function (f) { var t = f.t.value.trim(); if (t) say(t); });
  EC.on('chatTip', function (el) { say(el.textContent); });
  EC.on('dictate', function () { EC.go('#/assistant?mic=1'); });
  EC.on('chatDrop', function (el) { chat[+el.dataset.i].dropped = true; EC.render(true); });
  EC.on('chatBook', function (el) {
    var m = chat[+el.dataset.i], c = m.card, v = { id: 'v' + (EC.db.visitors.length + 1), name: c.name, lang: 'de', email: '', phone: '', optin: false, org: '' }; EC.db.visitors.push(v);
    var b = { id: 'b' + (100 + EC.db.bookings.length), ref: 'TM-' + (2401 + EC.db.bookings.length), offer: c.offer, date: c.date, time: c.time, adults: c.people, kids: 0, visitor: v.id, channel: 'telephone', status: 'confirmee', created: EC.now.date + ' ' + EC.now.time, note: 'Dictée à l\'assistant.', opts: {}, after: '', reason: '', extra: [], via: 'assistant' };
    EC.db.bookings.push(b); m.done = b.id; chat.push({ who: 'ai', html: 'C\'est inscrit. Il reste ' + EC.slot(c.offer, c.date, c.time).left + ' places samedi à 15:00.' }); EC.render();
  });
  EC.on('chatBlock', function (el) { var m = chat[+el.dataset.i]; EC.db.blocks.push({ offer: m.block.offer, date: m.block.date, time: m.block.time, why: 'Bloqué par l\'assistant, à ta demande', by: first() }); m.done = true; chat.push({ who: 'ai', html: 'C\'est bloqué. Plus personne ne peut réserver ce créneau.' }); EC.render(); });
})();
