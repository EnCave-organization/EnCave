/* Offres : le catalogue (E1.1), la fiche d'une offre (E1.2 à E1.10, E8.1), la dictée (E1.8), les disponibilités d'une offre (E2.1 à E2.4). */
(function () {
  var EC = window.EC, esc = EC.esc, ico = EC.ico;
  var TYPES = ['Dégustation', 'Visite', 'Événement daté', 'Groupe sur mesure', 'Forfait'];
  var CONF = { immediate: 'immédiate', cave: 'par la cave' };
  var grp = function (o) { return o.state === 'arch' ? 'arch' : o.state === 'live' ? 'live' : 'todo'; };
  var langTags = function (o) { return o.langs.map(function (l) { return l !== 'fr' && o.tr[l] === 'ai' ? EC.tag(l.toUpperCase() + ' ?', 'todo') : EC.tag(l.toUpperCase()); }).join(' '); };

  function row(o) {
    var pr = EC.priceLabel(o), g = grp(o), when = '', end;
    if (g === 'todo') when = '<span class="ec-reason">' + esc(o.why) + '</span>';
    else if (g === 'arch') when = '<span class="muted">' + esc(o.past || 'Archivée') + '</span>';
    else if (o.onDemand) { var q = EC.db.bookings.filter(function (b) { return b.offer === o.id && b.status === 'demandee'; }).length; when = '<b class="c-strong">Sur demande</b>' + (q ? '<div class="c-sub"><a class="lnk lift" href="#/reservations?f=traiter">' + EC.plural(q, 'demande') + ' à chiffrer</a></div>' : ''); }
    else { var s = EC.nextSlots(o.id, 1)[0], n = EC.countSlots(o.id); when = s ? '<b class="c-strong">' + EC.day(s.date, { rel: true }) + ', ' + s.time + '</b> ' + EC.meter(s.taken, s.cap) + '<div class="c-sub">' + EC.plural(n, 'créneau', 'créneaux') + ' dans les 6 semaines</div>' : ''; }
    end = g === 'todo' ? EC.btn(o.cta, { sm: true, href: o.state === 'nores' ? '#/offres/' + o.id + '/disponibilites' : '#/offres/' + o.id }) : '<span class="muted">' + CONF[o.confirm] + '</span>';
    return '<li class="ec-row tr" style="--cols:var(--ocols)" data-vt="o-' + o.id + '">' +
      '<div class="c-main ec-row-main">' + EC.thumb(o.th) + '<div><div class="ec-row-title"><a class="cover" href="#/offres/' + o.id + '">' + esc(o.name) + '</a>' + (o.state === 'draft' ? EC.pill('draft', 'Brouillon') : '') + '</div><div class="ec-row-sub">' + o.type + ' · ' + EC.facts(o) + '</div></div></div>' +
      '<div class="num"><b class="c-strong">' + pr[0] + '</b> <span class="c-sub">' + pr[1] + '</span>' + (o.child === 0 ? '<div class="c-sub">enfant gratuit</div>' : '') + '</div>' +
      '<div class="c-langs">' + langTags(o) + '</div>' +
      '<div class="c-when' + (g === 'todo' ? ' is-wide' : '') + '">' + when + '</div>' +
      '<div class="c-conf lift' + (g === 'todo' ? '' : ' c-hide') + '">' + end + '</div>' +
      '<button type="button" class="ec-btn ec-btn--icon lift c-end" data-act="offerMenu" data-id="' + o.id + '" aria-label="Actions pour ' + esc(o.name) + '" aria-haspopup="menu">' + ico('dots') + '</button></li>';
  }
  EC.route('offres', function () {
    var os = EC.db.offers, t = os.filter(function (o) { return grp(o) === 'todo'; }), l = os.filter(function (o) { return grp(o) === 'live'; }), a = os.filter(function (o) { return grp(o) === 'arch'; });
    var html = EC.head('Offres', '<b>' + EC.plural(l.length, 'offre réservable', 'offres réservables') + '</b>' + (t.length ? ' · ' + t.length + ' à régler' : ''),
      EC.btn('Dicter', { icon: 'mic', act: 'dictateOffer' }) + EC.btn('Nouvelle offre', { icon: 'plus', kind: 'primary', href: '#/offres/nouvelle' })) +
      '<div class="cols" style="--cols:var(--ocols)" aria-hidden="true"><span>Offre</span><span>Prix</span><span>Langues</span><span>Prochain créneau</span><span>Confirmation</span><span></span></div>' +
      (t.length ? '<section class="grp"><h2 class="ec-group-title"><span class="ec-dot ec-dot--attention"></span>À régler <span>' + t.length + '</span></h2><ul class="ec-list ec-list--attention cards">' + t.map(row).join('') + '</ul></section>' : '') +
      '<section class="grp"><h2 class="ec-group-title"><span class="ec-dot ec-dot--ok"></span>Réservables <span>' + l.length + '</span></h2><ul class="ec-list cards">' + l.map(row).join('') + '</ul></section>' +
      (a.length ? '<details class="grp"><summary class="ec-group-title">' + ico('chev') + 'Archivées <span>' + a.length + '</span></summary><ul class="ec-list cards">' + a.map(row).join('') + '</ul></details>' : '') +
      '<p class="foot">Prix en CHF, TVA incluse. Une offre est réservable quand elle est publiée et qu\'elle a au moins un créneau à venir. Les vignettes sont dessinées en attendant de vraies photos.</p>';
    return { title: 'Offres', html: html };
  }, { nav: 'offres' });

  EC.on('offerMenu', function (el) {
    var o = EC.offer(el.dataset.id), d = { id: o.id };
    EC.menu(el, o.state === 'arch'
      ? [{ icon: 'undo', label: 'Remettre en service', sub: 'Elle revient dans les offres', act: 'offerRestore', data: d }, { icon: 'copy', label: 'Dupliquer', sub: 'Crée un brouillon à partir de celle-ci', act: 'offerDup', data: d }]
      : [{ icon: 'pen', label: 'Modifier', href: '#/offres/' + o.id }, { icon: 'cal', label: 'Disponibilités', sub: 'Créneaux, dates, fermetures', href: '#/offres/' + o.id + '/disponibilites' }, { icon: 'copy', label: 'Dupliquer', sub: 'Crée un brouillon à partir de celle-ci', act: 'offerDup', data: d }, '-', { icon: 'box', label: 'Archiver', sub: 'Ses réservations sont conservées', act: 'offerArch', data: d }]);
  });
  function vt(fn) { if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(fn); else fn(); }
  EC.on('offerArch', function (el) {
    var o = EC.offer(el.dataset.id), prev = o.state, n = EC.db.bookings.filter(function (b) { return b.offer === o.id && EC.future(b.date, b.time) && EC.holds(b); }).length;
    vt(function () { o.prev = prev; o.state = 'arch'; o.past = 'Archivée aujourd\'hui' + (n ? ' · ' + EC.plural(n, 'réservation à venir conservée', 'réservations à venir conservées') : ''); EC.render(true); var d = EC.$('details.grp'); if (d) d.open = true; });
    EC.toast('« ' + o.name + ' » est archivée.' + (n ? ' Ses ' + n + ' réservations à venir sont conservées.' : ''), function () { o.state = prev; });
  });
  EC.on('offerRestore', function (el) { var o = EC.offer(el.dataset.id); vt(function () { o.state = o.prev || 'nores'; if (o.state === 'live' && !EC.countSlots(o.id) && !o.onDemand) { o.state = 'nores'; o.why = 'Remise en service, mais aucun créneau à venir.'; o.cta = 'Ajouter des créneaux'; } EC.render(true); }); EC.toast('« ' + o.name + ' » est de nouveau dans tes offres.'); });
  EC.on('offerDup', function (el) {
    var o = EC.offer(el.dataset.id), c = JSON.parse(JSON.stringify(o)); c.id = o.id + '-copie' + EC.db.offers.length; c.name = o.name + ' (copie)'; c.t = JSON.parse(JSON.stringify(o.t)); c.t.fr[0] = c.name; c.state = 'draft'; c.why = 'Copie de « ' + o.name + ' ». À relire avant de publier.'; c.cta = 'Relire le brouillon'; c.sched = null; c.onDemand = false; c.dictated = false;
    vt(function () { EC.db.offers.unshift(c); EC.render(true); });
    EC.toast('Copie créée en brouillon.', function () { EC.db.offers.splice(EC.db.offers.indexOf(c), 1); });
  });

  /* ---------- fiche d'une offre ---------- */
  function blank() {
    return { id: 'nouvelle', isNew: true, type: 'Dégustation', state: 'draft', th: null, dur: 60, min: 2, max: 12, priceMode: 'pers', price: null, child: null, langs: ['fr', 'de', 'en'], tr: { de: 'none', en: 'none' }, options: [],
      confirm: 'immediate', lead: 2, cancel: 24, pay: 'onsite', deposit: 30, sched: null, t: { fr: ['', ''], de: null, en: null }, name: '', place: 'Au caveau, Chemin des Murets 3, 1926 Fully', practical: '' };
  }
  var card = function (id, title, body, extra) { return '<section class="ec-card" id="s-' + id + '"><h2 class="ec-card-title">' + title + (extra || '') + '</h2><div class="form">' + body + '</div></section>'; };
  var aiIf = function (c) { return c ? ' ' + EC.ai('À relire') : ''; };

  function langPanel(o, l) {
    var st = l === 'fr' ? 'ok' : o.tr[l], t = o.t[l];
    if (l !== 'fr' && st === 'none') {
      return '<div class="banner"><span class="t"><b>Pas de texte en ' + EC.LG[l].toLowerCase() + '</b>L\'IA peut le proposer à partir du français. Tu relis avant de publier. Sans texte, l\'offre ne sera pas montrée aux visiteurs dans cette langue.</span>' + EC.btn('Proposer le texte', { icon: 'spark', sm: true, act: 'trMake', data: { id: o.id, l: l } }) + '</div>';
    }
    return (st === 'ai' ? '<div class="banner banner--ai">' + ico('spark') + '<span class="t"><b>Proposé par l\'IA à partir du français</b>Relis le texte, corrige-le si besoin, puis valide. Rien n\'est publié en ' + EC.LG[l].toLowerCase() + ' avant.</span>' + EC.btn('J\'ai relu, c\'est bon', { sm: true, act: 'trOk', data: { id: o.id, l: l } }) + '</div>' : '') +
      EC.field('Titre', EC.input('title-' + l, t ? t[0] : '', l === 'fr' ? 'placeholder="Ex. : Dégustation des cépages autochtones"' : '')) +
      EC.field('Description', EC.area('desc-' + l, t ? t[1] : '', 4), l === 'fr' ? 'Deux ou trois phrases. C\'est ce que lit le visiteur avant de réserver.' : '');
  }
  EC.offerEdit = { lang: 'fr' };
  EC.route('offres/:id', function (a, q) {
    var o = a.id === 'nouvelle' ? (EC.offerEdit.draft = EC.offerEdit.draft || blank()) : EC.offer(a.id);
    if (!o) return { redirect: '#/offres' };
    var l = q.l || 'fr', pr = EC.priceLabel(o), needs = o.langs.filter(function (x) { return x !== 'fr' && o.tr[x] === 'ai'; });
    var n = o.isNew ? 0 : EC.countSlots(o.id);
    var nav = [['essentiel', 'L\'essentiel'], ['textes', 'Textes'], ['prix', 'Prix'], ['deroulement', 'Déroulement'], ['lieu', 'Lieu et photos'], ['reservation', 'Réservation'], ['paiement', 'Paiement']];
    var status = o.state === 'live' ? EC.pill('ok', 'Réservable') : o.state === 'nores' ? EC.pill('attention', 'Publiée, sans créneau') : o.state === 'arch' ? EC.pill('neutral', 'Archivée') : EC.pill('draft', 'Brouillon');
    var html = EC.back('#/offres', 'Offres') +
      '<div class="head"><div><h1 class="title-page">' + esc(o.name || 'Nouvelle offre') + '</h1><p class="sum">' + status + ' <span style="margin-left:8px">' + (o.isNew ? 'Cinq minutes suffisent. Tu peux aussi la dicter.' : o.type + ' · ' + EC.facts(o) + ' · ' + pr[0] + ' ' + pr[1]) + '</span></p></div>' +
      '<div class="acts">' + (o.isNew ? EC.btn('Dicter plutôt', { icon: 'mic', act: 'dictateOffer' }) : EC.btn('Disponibilités', { icon: 'cal', href: '#/offres/' + o.id + '/disponibilites' }) + EC.btn('Voir comme un visiteur', { icon: 'eye', href: '#/v/page?offre=' + o.id })) + '</div></div>' +
      (o.dictated ? '<div class="banner banner--ai">' + ico('mic') + '<span class="t"><b>Dictée par Pierre hier à 17:42, remplie par l\'IA</b>« Alors, un apéro le vendredi au caveau, vers dix-huit heures, une heure et demie à peu près, trente-cinq francs par tête avec trois vins, entre six et seize personnes. On peut ajouter une planchette. » Vérifie les champs marqués.</span></div>' : '') +
      (o.state === 'nores' ? '<div class="banner banner--attention">' + ico('alert') + '<span class="t"><b>Personne ne peut la réserver</b>Elle est publiée, mais elle n\'a aucun créneau à venir.</span>' + EC.btn('Ajouter des créneaux', { sm: true, href: '#/offres/' + o.id + '/disponibilites' }) + '</div>' : '') +
      '<nav class="anchors" aria-label="Parties de la fiche">' + nav.map(function (x) { return '<a href="#s-' + x[0] + '" data-act="anchor" data-to="s-' + x[0] + '">' + x[1] + '</a>'; }).join('') + '</nav>' +
      '<form class="offer-form stack" data-submit="offerSave" data-id="' + o.id + '">' +
      card('essentiel', 'L\'essentiel',
        '<div class="ec-field"><span class="ec-label">Type d\'offre</span>' + EC.chips('type', TYPES.map(function (t) { return [t, t]; }), [o.type]) + '<span class="ec-help">Une dégustation ou une visite a des créneaux réguliers. Un événement a des dates. Un groupe sur mesure se chiffre à la demande.</span></div>') +
      card('textes', 'Textes', '<div class="langbar">' + EC.seg('lang', [['fr', 'Français'], ['de', 'Allemand' + (o.tr.de === 'ai' ? ' · à relire' : o.tr.de === 'none' ? ' · vide' : '')], ['en', 'Anglais' + (o.tr.en === 'ai' ? ' · à relire' : o.tr.en === 'none' ? ' · vide' : '')]], l, 'offerLang') + '</div>' + langPanel(o, l) +
        (l === 'fr' ? '<p class="quiet">Tu écris en français. L\'IA propose l\'allemand et l\'anglais, tu relis. Avant de publier, chaque langue est relue ou retirée.</p>' : '')) +
      card('prix', 'Prix', '<div class="ec-field"><span class="ec-label">Comment se calcule le prix</span>' + EC.seg('priceMode', [['pers', 'Par personne'], ['groupe', 'Forfait par groupe'], ['gratuit', 'Gratuit'], ['devis', 'Sur devis']], o.priceMode) + '</div>' +
        '<div class="row3">' + EC.field('Prix en CHF, TVA incluse' + aiIf(o.dictated), EC.input('price', o.price == null ? '' : o.price, 'inputmode="decimal" placeholder="25"')) + EC.field('Tarif enfant (facultatif)', EC.input('child', o.child == null ? '' : o.child, 'inputmode="decimal" placeholder="0 pour gratuit"'), 'Jusqu\'à 15 ans.') + '<span></span></div>' +
        '<div class="ec-field"><span class="ec-label">Options payantes</span><div class="optlist">' + (o.options.length ? o.options.map(function (op, i) { return '<div class="line"><span class="t"><b>' + esc(op.name) + '</b><span>' + EC.chf(op.price) + ' par ' + op.per + '</span></span><button type="button" class="ec-btn ec-btn--icon" data-act="optDel" data-id="' + o.id + '" data-i="' + i + '" aria-label="Retirer ' + esc(op.name) + '">' + ico('trash') + '</button></div>'; }).join('') : '<p class="quiet">Aucune option. Exemples : planchette, raclette, bouteille offerte.</p>') + '</div>' +
        '<div class="optadd">' + EC.input('optName', '', 'placeholder="Nom de l\'option" aria-label="Nom de l\'option"') + EC.input('optPrice', '', 'placeholder="Prix" inputmode="decimal" aria-label="Prix de l\'option"') + EC.btn('Ajouter', { act: 'optAdd', data: { id: o.id } }) + '</div></div>') +
      card('deroulement', 'Déroulement', '<div class="row3">' + EC.field('Durée' + aiIf(o.dictated), EC.select('dur', [[30, '30 min'], [45, '45 min'], [60, '1 h'], [90, '1 h 30'], [120, '2 h'], [180, '3 h'], [240, '4 h'], [360, '6 h'], ['', 'Variable']], o.dur || '')) + EC.field('Personnes au minimum', EC.input('min', o.min, 'inputmode="numeric"')) + EC.field('Personnes au maximum', EC.input('max', o.max, 'inputmode="numeric"'), 'C\'est la capacité de chaque créneau.') + '</div>' +
        '<div class="ec-field"><span class="ec-label">Langues parlées pendant la visite</span>' + EC.chips('spoken', [['fr', 'Français'], ['de', 'Allemand'], ['en', 'Anglais']], o.langs, true) + '</div>') +
      card('lieu', 'Lieu et photos', EC.field('Lieu de rendez-vous', EC.input('place', o.place)) + EC.field('Informations pratiques', EC.area('practical', o.practical, 3, 'placeholder="Accès, parking, accessibilité"')) +
        '<div class="ec-field"><span class="ec-label">Photos</span><div class="photos">' + (o.th ? '<span class="photo"><svg viewBox="0 0 56 56" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><use href="#' + o.th + '"/></svg><span class="quiet">Photo principale</span></span>' : '') + '<button type="button" class="photo photo--add" data-say="Ouvre l\'appareil photo ou la galerie du téléphone.">' + ico('cam') + 'Ajouter une photo</button></div>' + (o.th ? '' : '<span class="ec-help">Une offre avec photo est réservée plus souvent. Une seule suffit pour commencer.</span>') + '</div>') +
      card('reservation', 'Réservation', '<div class="ec-field"><span class="ec-label">Confirmation</span>' + EC.seg('confirm', [['immediate', 'Immédiate'], ['cave', 'Je valide chaque demande']], o.confirm) + '<span class="ec-help">Immédiate : le visiteur est confirmé tout de suite si des places sont libres. Sinon, les places sont tenues 48 h en attendant ta réponse.</span></div>' +
        '<div class="row2">' + EC.field('Délai minimum avant la visite', EC.select('lead', [[0, 'Aucun'], [2, '2 heures'], [4, '4 heures'], [24, '24 heures'], [48, '48 heures'], [72, '3 jours']], o.lead)) + EC.field('Annulation gratuite jusqu\'à', EC.select('cancel', [[0, 'La dernière minute'], [24, '24 heures avant'], [48, '48 heures avant'], [72, '3 jours avant'], [168, '7 jours avant']], o.cancel), 'Passé ce délai, le visiteur ne peut plus annuler seul.') + '</div>') +
      card('paiement', 'Paiement', '<div class="ec-field"><span class="ec-label">À la réservation, le visiteur</span>' + EC.seg('pay', [['none', 'Ne paie rien'], ['onsite', 'Paie sur place'], ['deposit', 'Verse un acompte'], ['full', 'Paie tout en ligne']], o.pay, 'offerPay') + '</div>' +
        '<div class="pay-more" data-pay="' + o.pay + '"><div class="row3 only-deposit">' + EC.field('Acompte', EC.select('deposit', [[20, '20 %'], [30, '30 %'], [50, '50 %']], o.deposit), 'Le solde se règle sur place.') + '</div>' +
        '<p class="quiet only-online">Twint et cartes. L\'argent arrive sur le compte de la cave. La réservation n\'est confirmée qu\'une fois le paiement reçu ; les places sont tenues 15 minutes pendant le paiement. Si le visiteur annule dans le délai, il est remboursé sans que tu fasses rien.</p>' +
        '<p class="quiet only-offline">Aucun paiement en ligne pour cette offre. Le prix est affiché, tu encaisses au caveau.</p></div>') +
      '<div class="savebar"><span class="t">' + (o.isNew || o.state === 'draft' ? 'Un brouillon n\'est visible que par la cave.' : n ? EC.plural(n, 'créneau', 'créneaux') + ' à venir. Les changements s\'appliquent aux prochaines réservations.' : 'Publiée.') + '</span>' +
      (o.state === 'draft' ? EC.btn('Enregistrer le brouillon', { submit: true }) + EC.btn('Publier', { kind: 'primary', act: 'offerPublish', data: { id: o.id } }) : EC.btn('Enregistrer', { kind: 'primary', submit: true })) + '</div></form>';
    return { title: o.name || 'Nouvelle offre', html: html };
  }, { nav: 'offres' });

  function read(o, f) {
    if (!f) return o;
    var l = EC.parse().q.l || 'fr';
    if (f['title-' + l]) { o.t[l] = [f['title-' + l].value.trim(), f['desc-' + l].value.trim()]; }
    o.name = o.t.fr[0]; o.type = EC.chipVal('type', f) || o.type; o.priceMode = EC.segVal('priceMode', f);
    o.price = f.price.value === '' ? null : +f.price.value.replace(',', '.'); o.child = f.child.value === '' ? null : +f.child.value.replace(',', '.');
    o.dur = +f.dur.value || null; o.min = +f.min.value || 1; o.max = +f.max.value || o.min; o.place = f.place.value; o.practical = f.practical.value;
    o.confirm = EC.segVal('confirm', f); o.lead = +f.lead.value; o.cancel = +f.cancel.value; o.pay = EC.segVal('pay', f); o.deposit = +f.deposit.value;
    var sp = EC.chipVal('spoken', f); if (sp.length) o.langs = sp;
    return o;
  }
  var form = function () { return EC.$('.offer-form'); };
  var cur = function (id) { return id === 'nouvelle' ? EC.offerEdit.draft : EC.offer(id); };
  EC.on('anchor', function (el) { var t = document.getElementById(el.dataset.to); if (t) t.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  EC.on('offerLang', function (el) { var f = form(); read(cur(f.dataset.id), f); EC.setQ('l', el.dataset.v === 'fr' ? '' : el.dataset.v); });
  EC.on('offerPay', function (el) { EC.act.seg(el); EC.$('.pay-more').dataset.pay = el.dataset.v; });
  EC.on('trMake', function (el) {
    var o = read(cur(el.dataset.id), form()), l = el.dataset.l, stub = { de: ['[Deutsch] ', 'Vorschlag der KI auf Grundlage des französischen Textes: '], en: ['[English] ', 'AI proposal based on the French text: '] }[l];
    o.t[l] = o.t[l] || [stub[0] + (o.t.fr[0] || ''), stub[1] + (o.t.fr[1] || '')]; o.tr[l] = 'ai'; if (o.langs.indexOf(l) < 0) o.langs.push(l);
    var done = function () { EC.render(true); EC.toast('Texte ' + EC.LG[l].toLowerCase() + ' proposé. Relis-le avant de publier.'); };
    if (el.classList) { el.classList.add('is-busy'); el.setAttribute('aria-busy', 'true'); setTimeout(done, 1200); } else done();
  });
  EC.on('trOk', function (el) { var o = read(cur(el.dataset.id), form()); o.tr[el.dataset.l] = 'ok'; if (o.dictated && o.tr.de === 'ok') o.why = 'Dictée par Pierre hier. La durée est à relire.'; EC.render(true); EC.toast('Texte ' + EC.LG[el.dataset.l].toLowerCase() + ' validé.'); });
  EC.on('optAdd', function (el) { var f = form(), o = read(cur(el.dataset.id), f), n = f.optName.value.trim(), p = +f.optPrice.value.replace(',', '.'); if (!n || !p) { EC.toast('Donne un nom et un prix à l\'option.'); return; } o.options.push({ id: 'opt' + o.options.length + Date.now() % 1000, name: n, price: p, per: 'unité' }); EC.render(true); });
  EC.on('optDel', function (el) { var o = read(cur(el.dataset.id), form()), i = +el.dataset.i, op = o.options.splice(i, 1)[0]; EC.render(true); EC.toast('Option « ' + op.name + ' » retirée.', function () { o.options.splice(i, 0, op); }); });
  function commit(o) { if (o.isNew) { if (!o.name) { EC.toast('Donne au moins un titre en français.'); return false; } delete o.isNew; o.id = 'offre' + EC.db.offers.length; o.why = 'Brouillon créé aujourd\'hui.'; o.cta = 'Relire le brouillon'; EC.db.offers.unshift(o); EC.offerEdit.draft = null; } return true; }
  EC.on('offerSave', function (f) { var o = read(cur(f.dataset.id), f); if (!commit(o)) return; EC.go('#/offres/' + o.id); EC.toast(o.state === 'draft' ? 'Brouillon enregistré.' : 'Offre enregistrée.'); });
  EC.on('offerPublish', function (el) {
    var o = read(cur(el.dataset.id), form()), miss = o.langs.filter(function (l) { return l !== 'fr' && o.tr[l] !== 'ok'; });
    if (!o.name) { EC.toast('Donne au moins un titre en français.'); return; }
    if (o.priceMode !== 'gratuit' && o.priceMode !== 'devis' && !o.price) { EC.toast('Indique le prix avant de publier.'); return; }
    if (miss.length) { EC.sheet(EC.sheetHead('Une langue reste à relire') + '<p>Le texte en ' + miss.map(function (l) { return EC.LG[l].toLowerCase(); }).join(' et en ') + ' n\'est pas encore relu. Un visiteur ne doit jamais lire un texte que tu n\'as pas validé.</p><div class="sh-foot">' + EC.btn('Publier sans ' + (miss.length > 1 ? 'ces langues' : 'cette langue'), { act: 'offerPublishFr', data: { id: o.id } }) + EC.btn('Relire maintenant', { kind: 'primary', act: 'offerRelire', data: { l: miss[0] } }) + '</div>', { label: 'Une langue reste à relire' }); return; }
    publish(o);
  });
  EC.on('offerRelire', function (el) { EC.closeSheet(); EC.setQ('l', el.dataset.l); var t = document.getElementById('s-textes'); if (t) t.scrollIntoView({ block: 'start' }); });
  EC.on('offerPublishFr', function (el) { var o = cur(el.dataset.id); o.langs = o.langs.filter(function (l) { return l === 'fr' || o.tr[l] === 'ok'; }); EC.closeSheet(); publish(o); });
  function publish(o) {
    if (!commit(o)) return; o.dictated = false;
    var has = o.onDemand || EC.countSlots(o.id) > 0; o.state = has ? 'live' : 'nores';
    if (!has) { o.why = 'Publiée, mais aucun créneau à venir : personne ne peut la réserver.'; o.cta = 'Ajouter des créneaux'; EC.go('#/offres/' + o.id + '/disponibilites'); EC.toast('Publiée. Il lui manque des créneaux pour être réservable.'); }
    else { EC.go('#/offres/' + o.id); EC.toast('« ' + o.name + ' » est publiée et réservable.'); }
  }

  /* ---------- dicter une offre (E1.8) ---------- */
  EC.on('dictateOffer', function () {
    EC.sheet(EC.sheetHead('Dicter une offre', 'Décris-la comme tu la raconterais à un client. L\'IA remplit la fiche, tu valides.') +
      '<div class="rec" data-state="idle"><button type="button" class="rec-btn" data-act="recToggle" aria-label="Commencer ou arrêter l\'enregistrement">' + ico('mic') + ico('stop') + '</button><p class="rec-idle muted">Appuie pour parler.</p><p class="rec-live"><span class="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>Je t\'écoute. Appuie pour arrêter.</p>' +
      '<div class="rec-done"><p class="heard">« Une dégustation des vins de fête le samedi à onze heures, une heure et demie, quatre à dix personnes, trente francs par personne, avec une planchette en option à dix-huit francs. »</p>' +
      '<dl class="ec-kv" style="margin-top:16px"><dt>Titre</dt><dd>Dégustation des vins de fête ' + EC.ai('IA') + '</dd><dt>Type</dt><dd>Dégustation</dd><dt>Prix</dt><dd>30 CHF par personne</dd><dt>Durée</dt><dd>1 h 30</dd><dt>Personnes</dt><dd>4 à 10</dd><dt>Option</dt><dd>Planchette, 18 CHF</dd><dt>Créneaux</dt><dd>Samedi, 11:00</dd></dl>' +
      '<div class="sh-foot">' + EC.btn('Recommencer', { act: 'recReset' }) + EC.btn('Ouvrir la fiche pour relire', { kind: 'primary', act: 'recOpen' }) + '</div></div></div>', { label: 'Dicter une offre' });
  });
  EC.on('recToggle', function (el) { var r = el.closest('.rec'); r.dataset.state = r.dataset.state === 'idle' ? 'live' : 'done'; });
  EC.on('recReset', function (el) { el.closest('.rec').dataset.state = 'idle'; });
  EC.on('recOpen', function () {
    var o = blank(); delete o.isNew; o.id = 'fetes'; if (EC.offer('fetes')) { EC.go('#/offres/fetes'); return; }
    o.dur = 90; o.min = 4; o.max = 10; o.price = 30; o.dictated = false; o.langs = ['fr', 'de']; o.tr = { de: 'ai', en: 'none' };
    o.t = { fr: ['Dégustation des vins de fête', 'Cinq vins pour les tables de fin d\'année, des bulles au liquoreux, avec nos conseils d\'accords.'], de: ['Degustation der Festtagsweine', 'Fünf Weine für die Festtage, vom Schaumwein bis zum Süsswein, mit unseren Tipps zur Speisenbegleitung.'], en: null };
    o.name = o.t.fr[0]; o.options = [{ id: 'planchette', name: 'Planchette valaisanne', price: 18, per: 'planchette' }]; o.why = 'Dictée à l\'instant. Le texte allemand est à relire.'; o.cta = 'Relire le brouillon';
    EC.db.offers.unshift(o); EC.db.rules.fetes = { 6: ['11:00'] }; EC.go('#/offres/fetes'); EC.toast('Fiche remplie par l\'IA. Rien n\'est publié avant ta relecture.');
  });

  /* ---------- disponibilités d'une offre (E2.1 à E2.4) ---------- */
  var WD = [[1, 'Lundi'], [2, 'Mardi'], [3, 'Mercredi'], [4, 'Jeudi'], [5, 'Vendredi'], [6, 'Samedi'], [0, 'Dimanche']];
  EC.route('offres/:id/disponibilites', function (a) {
    var o = EC.offer(a.id); if (!o) return { redirect: '#/offres' };
    var rules = EC.db.rules[o.id] || {}, times = {}, dated = EC.db.dated.filter(function (d) { return d.offer === o.id && !d.request; });
    Object.keys(rules).forEach(function (k) { rules[k].forEach(function (t) { times[t] = 1; }); }); (o.extraTimes || []).forEach(function (t) { times[t] = 1; });
    var ts = Object.keys(times).sort(), mode = o.onDemand ? 'demande' : (o.mode || (dated.length && !ts.length ? 'dates' : 'reguliers'));
    var grid = '<div class="week"><table><thead><tr><th></th>' + ts.map(function (t) { return '<th class="num">' + t + '</th>'; }).join('') + '</tr></thead><tbody>' + WD.map(function (d) {
      return '<tr><th>' + d[1] + '</th>' + ts.map(function (t) { var on = (rules[d[0]] || []).indexOf(t) >= 0; return '<td><button type="button" class="wk' + (on ? ' is-on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + d[1] + ' ' + t + '" data-act="ruleToggle" data-id="' + o.id + '" data-wd="' + d[0] + '" data-t="' + t + '">' + (on ? ico('check') : '') + '</button></td>'; }).join('') + (ts.length ? '' : '<td class="quiet">Aucune heure pour l\'instant</td>') + '</tr>';
    }).join('') + '</tbody></table></div><div class="optadd" style="margin-top:12px"><input class="ec-input" type="time" name="newTime" value="11:00" aria-label="Nouvelle heure" style="max-width:130px">' + EC.btn('Ajouter une heure', { icon: 'plus', act: 'ruleTime', data: { id: o.id } }) + '</div>';
    var dates = '<div class="stack-sm">' + (dated.length ? dated.map(function (d) { var tk = EC.taken(o.id, d.date, d.time); return '<div class="line"><span class="t"><b>' + EC.day(d.date, { long: true, cap: true }) + ', ' + d.time + '</b><span>' + (EC.future(d.date, d.time) ? tk + ' / ' + o.max + ' places prises' : 'Passée') + '</span></span><button type="button" class="ec-btn ec-btn--icon" data-act="dateDel" data-id="' + o.id + '" data-date="' + d.date + '" aria-label="Retirer cette date"' + (tk ? ' disabled title="Des visiteurs ont réservé cette date"' : '') + '>' + ico('trash') + '</button></div>'; }).join('') : '<p class="quiet">Aucune date pour l\'instant.</p>') +
      '</div><div class="optadd" style="margin-top:12px"><input class="ec-input" type="date" name="newDate" value="2027-01-16" min="2026-12-12" aria-label="Date"><input class="ec-input" type="time" name="newDateTime" value="19:00" aria-label="Heure" style="max-width:130px">' + EC.btn('Ajouter la date', { icon: 'plus', act: 'dateAdd', data: { id: o.id } }) + '</div>';
    var conf = EC.db.offers.filter(function (x) { return x.id !== o.id && x.state !== 'arch'; }), cur = EC.db.conflicts.filter(function (c) { return c.indexOf(o.id) >= 0; }).map(function (c) { return c[0] === o.id ? c[1] : c[0]; });
    var next = EC.nextSlots(o.id, 8);
    var html = EC.back('#/offres/' + o.id, o.name) + EC.head('Disponibilités', esc(o.name) + ' · ' + EC.facts(o), EC.btn('Voir dans l\'agenda', { icon: 'cal', href: '#/agenda' })) +
      '<div class="detail"><div class="stack">' +
      '<section class="ec-card"><h2 class="ec-card-title">Quand peut-on la réserver</h2><div class="form">' + EC.seg('mode', [['reguliers', 'Créneaux réguliers'], ['dates', 'Dates précises'], ['demande', 'Sur demande']], mode, 'dispoMode') +
      '<div data-mode="' + mode + '" data-id="' + o.id + '" class="modes"><div class="m-reguliers"><p class="quiet" style="margin-bottom:12px">Coche les heures de chaque jour. Chaque créneau accueille jusqu\'à ' + o.max + ' personnes.</p>' + grid + '</div>' +
      '<div class="m-dates"><p class="quiet" style="margin-bottom:12px">Pour un événement : une ou plusieurs dates, sans répétition.</p>' + dates + '</div>' +
      '<div class="m-demande"><div class="banner">' + ico('info') + '<span class="t"><b>Pas de créneau fixe</b>Le visiteur propose une date et un nombre de personnes. La demande arrive « à valider » ou « à chiffrer », et tu réponds.</span></div></div></div></div></section>' +
      '<section class="ec-card"><h2 class="ec-card-title">Ne peut pas avoir lieu en même temps que</h2><div class="form">' + EC.chips('conf-' + o.id, conf.map(function (x) { return [x.id, esc(x.name)]; }), cur, true) + '<p class="quiet">Un seul caveau, une seule personne pour accueillir : quand l\'une est réservée, l\'autre n\'est plus proposée à la même heure.</p></div></section>' +
      closuresCard() + '</div>' +
      '<aside class="stack"><div class="ec-card"><h2 class="ec-card-title">Prochains créneaux</h2>' + (next.length ? '<div>' + next.map(function (s) {
        var lab = { blocked: 'Bloqué : ' + s.why, external: 'Occupé : ' + s.why, full: 'Complet', request: 'Demande à chiffrer' }[s.state];
        return '<div class="line"><span class="t"><b>' + EC.day(s.date, { rel: true }) + ', ' + s.time + '</b>' + (lab ? '<span>' + esc(lab) + '</span>' : '') + '</span>' + (s.state === 'open' || s.state === 'full' ? EC.meter(s.taken, s.cap) : '') + '</div>';
      }).join('') + '</div>' : '<p class="quiet">Aucun créneau à venir. Tant qu\'il n\'y en a pas, personne ne peut réserver cette offre.</p>') + '</div>' +
      '<div class="ec-card"><h2 class="ec-card-title">Agenda relié</h2><p class="muted">Un rendez-vous dans l\'Outlook de Pierre bloque le créneau dans les 5 minutes. Les réservations y apparaissent.</p><p style="margin-top:8px"><a class="lnk" href="#/reglages/agenda">Régler la synchronisation</a></p></div></aside></div>';
    return { title: 'Disponibilités · ' + o.name, html: html };
  }, { nav: 'offres' });
  function closuresCard() {
    return '<section class="ec-card" id="fermetures"><h2 class="ec-card-title">Fermetures <span class="end quiet">Pour toutes les offres</span></h2><div>' + EC.db.closures.map(function (c) {
      return '<div class="line"><span class="t"><b>' + esc(c.label) + '</b><span>Du ' + EC.day(c.from) + ' au ' + EC.day(c.to) + '</span></span><button type="button" class="ec-btn ec-btn--icon" data-act="closureDel" data-id="' + c.id + '" aria-label="Retirer la fermeture ' + esc(c.label) + '">' + ico('trash') + '</button></div>';
    }).join('') + '</div><p style="margin-top:12px">' + EC.btn('Ajouter une fermeture', { icon: 'plus', act: 'closureAdd' }) + '</p><p class="quiet" style="margin-top:8px">Vendanges, vacances, jours fériés. Une fermeture l\'emporte sur les créneaux réguliers.</p></section>';
  }
  EC.closuresCard = closuresCard;
  function fresh(o) { var has = o.onDemand || EC.countSlots(o.id) > 0; if (o.state === 'nores' && has) o.state = 'live'; else if (o.state === 'live' && !has) { o.state = 'nores'; o.why = 'Publiée, mais aucun créneau à venir : personne ne peut la réserver.'; o.cta = 'Ajouter des créneaux'; } }
  EC.on('dispoMode', function (el) { EC.act.seg(el); var m = EC.$('.modes'), o = EC.offer(m.dataset.id); m.dataset.mode = el.dataset.v; o.mode = el.dataset.v; o.onDemand = el.dataset.v === 'demande'; fresh(o); });
  EC.on('ruleToggle', function (el) {
    var o = EC.offer(el.dataset.id), r = EC.db.rules[o.id] = EC.db.rules[o.id] || {}, wd = el.dataset.wd, t = el.dataset.t, a = r[wd] = r[wd] || [], i = a.indexOf(t), was = o.state;
    if (i >= 0) a.splice(i, 1); else a.push(t); o.extraTimes = (o.extraTimes || []).concat([t]); fresh(o); EC.render(true);
    if (was === 'nores' && o.state === 'live') EC.toast('« ' + o.name + ' » est maintenant réservable.');
  });
  EC.on('ruleTime', function (el) { var o = EC.offer(el.dataset.id), t = EC.$('[name=newTime]').value; if (!t) return; o.extraTimes = (o.extraTimes || []).concat([t]); EC.render(true); EC.toast('Heure ajoutée. Coche les jours où elle s\'applique.'); });
  EC.on('dateAdd', function (el) { var o = EC.offer(el.dataset.id), d = EC.$('[name=newDate]').value, t = EC.$('[name=newDateTime]').value; if (!d || !t) return; EC.db.dated.push({ offer: o.id, date: d, time: t }); fresh(o); EC.render(true); EC.toast('Date ajoutée : ' + EC.day(d) + ', ' + t + '.'); });
  EC.on('dateDel', function (el) { var o = EC.offer(el.dataset.id), i = EC.db.dated.findIndex(function (d) { return d.offer === o.id && d.date === el.dataset.date; }), x = EC.db.dated.splice(i, 1)[0]; fresh(o); EC.render(true); EC.toast('Date retirée.', function () { EC.db.dated.splice(i, 0, x); fresh(o); }); });
  EC.on('closureDel', function (el) { var i = EC.db.closures.findIndex(function (c) { return c.id === el.dataset.id; }), c = EC.db.closures.splice(i, 1)[0]; EC.render(true); EC.toast('Fermeture « ' + c.label + ' » retirée.', function () { EC.db.closures.splice(i, 0, c); }); });
  EC.on('closureAdd', function () {
    EC.sheet(EC.sheetHead('Ajouter une fermeture', 'Aucune offre ne sera proposée pendant ces jours.') + '<form class="form" data-submit="closureSave">' + EC.field('Motif', EC.input('label', '', 'placeholder="Ex. : vendanges" required')) + '<div class="row2 keep">' + EC.field('Du', '<input class="ec-input" type="date" name="from" value="2027-03-01" min="2026-12-12" required>') + EC.field('Au', '<input class="ec-input" type="date" name="to" value="2027-03-07" min="2026-12-12" required>') + '</div><p class="quiet">Les réservations déjà prises ces jours-là ne sont pas annulées : tu les verras dans une liste à traiter.</p><div class="sh-foot">' + EC.btn('Fermer', { act: 'close' }) + EC.btn('Ajouter la fermeture', { kind: 'primary', submit: true }) + '</div></form>', { label: 'Ajouter une fermeture' });
  });
  EC.on('closureSave', function (f) { if (f.to.value < f.from.value) { EC.toast('La date de fin est avant la date de début.'); return; } EC.db.closures.push({ id: 'c' + Date.now(), from: f.from.value, to: f.to.value, label: f.label.value.trim() || 'Fermeture' }); EC.closeSheet(); EC.render(true); EC.toast('Fermeture ajoutée.'); });
})();
