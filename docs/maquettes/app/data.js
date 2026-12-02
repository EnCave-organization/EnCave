/* Données d'exemple, écrites en dur. La cave, ses offres, ses visiteurs et ses réservations sont inventés.
   « Maintenant » est figé au samedi 12 décembre 2026, 09:40. Rien n'est enregistré : recharger la page remet tout à zéro. */
(function () {
  var EC = window.EC;
  EC.now = { date: '2026-12-12', time: '09:40' };
  var db = EC.db = {};

  db.cave = {
    name: 'Cave des Trois Murets', short: 'TM', town: 'Fully', address: 'Chemin des Murets 3, 1926 Fully',
    phone: '027 555 01 20', email: 'bonjour@trois-murets.example', site: 'www.trois-murets.example',
    color: '#8a1c2c', langs: ['fr', 'de', 'en'], slug: 'trois-murets'
  };
  db.users = [
    { id: 'pierre', name: 'Pierre Carron', ini: 'PC', role: 'Propriétaire', what: 'Règle tout', contact: '079 555 01 21', wa: true },
    { id: 'claire', name: 'Claire Roduit', ini: 'CR', role: 'Bureau', what: 'Offres, réservations et messages', contact: 'claire@trois-murets.example', wa: false },
    { id: 'lucie', name: 'Lucie Bender', ini: 'LB', role: 'Accueil', what: 'Liste du jour et arrivées', contact: '079 555 01 23', wa: false }
  ];
  db.me = 'claire';

  var T = {
    cepages: {
      fr: ['Dégustation des cépages autochtones', "Cinq vins de nos cépages valaisans, de la Petite Arvine au Cornalin, commentés au caveau par le vigneron. Une heure pour comprendre ce qui pousse sur les coteaux de Fully."],
      de: ['Degustation der einheimischen Rebsorten', 'Fünf Weine aus unseren Walliser Rebsorten, von der Petite Arvine bis zum Cornalin, im Weinkeller vom Winzer vorgestellt. Eine Stunde, um zu verstehen, was an den Hängen von Fully wächst.'],
      en: ['Tasting of native grape varieties', 'Five wines from our Valais grape varieties, from Petite Arvine to Cornalin, presented in the cellar by the winemaker. One hour to understand what grows on the slopes of Fully.']
    },
    vignes: {
      fr: ['Visite des vignes en terrasses', 'Deux heures de marche facile entre les murs en pierres sèches, puis trois vins dégustés face à la plaine du Rhône. Bonnes chaussures conseillées.'],
      de: ['Führung durch die Rebterrassen', 'Zwei Stunden leichte Wanderung zwischen den Trockensteinmauern, danach drei Weine mit Blick auf die Rhoneebene. Gutes Schuhwerk empfohlen.'],
      en: ['Terraced vineyard tour', 'A two-hour easy walk between the dry-stone walls, then three wines tasted facing the Rhône plain. Good shoes recommended.']
    },
    raclette: {
      fr: ['Soirée raclette et Cornalin', "Raclette au feu de bois, trois fromages d'alpage et nos Cornalins de trois millésimes. Une grande tablée au caveau."],
      de: ['Raclette-Abend mit Cornalin', 'Raclette vom Holzfeuer, drei Alpkäse und unser Cornalin aus drei Jahrgängen. Eine grosse Tafel im Weinkeller.'],
      en: ['Raclette and Cornalin evening', 'Wood-fired raclette, three alpine cheeses and our Cornalin from three vintages. One long table in the cellar.']
    },
    entreprise: {
      fr: ["Sortie d'entreprise", 'Une visite et une dégustation composées pour votre équipe, de 10 à 40 personnes. Dites-nous la date et vos envies, nous vous envoyons un prix.'],
      de: ['Firmenausflug', 'Eine Führung und Degustation für Ihr Team, von 10 bis 40 Personen. Nennen Sie uns Datum und Wünsche, wir senden Ihnen einen Preis.'],
      en: ['Company outing', 'A tour and tasting designed for your team, from 10 to 40 people. Tell us the date and your wishes and we will send you a price.']
    },
    journee: {
      fr: ['Journée découverte de Fully', 'Une journée entière : les vignes le matin, un repas chez un artisan du village, la cave en fin de journée.'],
      de: ['Entdeckungstag in Fully', 'Ein ganzer Tag: am Morgen die Reben, Mittagessen bei einem Handwerker im Dorf, am Ende der Weinkeller.'],
      en: null
    },
    apero: {
      fr: ['Apéro du vendredi au caveau', "Le vendredi en fin de journée, trois vins et une planchette pour bien finir la semaine."],
      de: ['Freitags-Apéro im Weinkeller', 'Am Freitagabend drei Weine und ein Walliser Plättli zum Wochenausklang.'],
      en: null
    },
    vendanges: {
      fr: ['Vendanges participatives 2026', 'Une matinée de vendanges avec nous, puis le repas des vendangeurs.'],
      de: ['Weinlese zum Mitmachen 2026', 'Ein Vormittag Weinlese mit uns, danach das Winzeressen.'],
      en: null
    }
  };

  var PLACE = 'Au caveau, Chemin des Murets 3, 1926 Fully';
  var PRACT = "Parking gratuit devant le caveau (6 places). À 12 minutes à pied de la gare de Charrat-Fully. Le caveau est de plain-pied.";
  db.offers = [
    { id: 'journee', type: 'Forfait', state: 'nores', th: 't-journee', dur: 360, min: 4, max: 8, priceMode: 'groupe', price: 480, child: null,
      langs: ['fr', 'de'], tr: { de: 'ok', en: 'none' }, options: [{ id: 'transport', name: 'Transport depuis la gare de Martigny', price: 60, per: 'groupe' }],
      confirm: 'cave', lead: 72, cancel: 72, pay: 'full', deposit: 30, sched: null,
      why: 'Publiée, mais aucun créneau à venir : personne ne peut la réserver.', cta: 'Ajouter des créneaux' },
    { id: 'apero', type: 'Dégustation', state: 'draft', th: null, dur: 90, min: 6, max: 16, priceMode: 'pers', price: 35, child: null,
      langs: ['fr', 'de'], tr: { de: 'ai', en: 'none' }, options: [{ id: 'planchette', name: 'Planchette valaisanne', price: 18, per: 'planchette' }],
      confirm: 'immediate', lead: 4, cancel: 24, pay: 'onsite', deposit: 30, sched: null, dictated: true,
      why: 'Dictée par Pierre hier. La durée et le texte allemand sont à relire.', cta: 'Relire le brouillon' },
    { id: 'cepages', type: 'Dégustation', state: 'live', th: 't-cepages', dur: 60, min: 2, max: 12, priceMode: 'pers', price: 25, child: 0,
      langs: ['fr', 'de', 'en'], tr: { de: 'ok', en: 'ok' }, options: [{ id: 'planchette', name: 'Planchette valaisanne', price: 18, per: 'planchette' }, { id: 'bouteille', name: 'Une bouteille à emporter', price: 24, per: 'bouteille' }],
      confirm: 'immediate', lead: 2, cancel: 24, pay: 'onsite', deposit: 30, sched: 'Du mardi au samedi, 10:00 et 15:00. Vendredi et samedi aussi à 17:00.' },
    { id: 'vignes', type: 'Visite', state: 'live', th: 't-terrasses', dur: 120, min: 4, max: 10, priceMode: 'pers', price: 45, child: 20,
      langs: ['fr', 'de'], tr: { de: 'ok', en: 'none' }, options: [{ id: 'planchette', name: 'Planchette valaisanne', price: 18, per: 'planchette' }],
      confirm: 'cave', lead: 24, cancel: 48, pay: 'deposit', deposit: 30, sched: 'Du mardi au samedi, 13:00.' },
    { id: 'raclette', type: 'Événement daté', state: 'live', th: 't-raclette', dur: 180, min: 20, max: 40, priceMode: 'pers', price: 65, child: 30,
      langs: ['fr', 'de'], tr: { de: 'ok', en: 'none' }, options: [],
      confirm: 'immediate', lead: 24, cancel: 48, pay: 'full', deposit: 30, sched: 'Deux dates : ven. 18 déc. et ven. 29 janv., 19:00.' },
    { id: 'entreprise', type: 'Groupe sur mesure', state: 'live', th: 't-groupe', dur: null, min: 10, max: 40, priceMode: 'devis', price: null, child: null,
      langs: ['fr', 'de', 'en'], tr: { de: 'ok', en: 'ok' }, options: [],
      confirm: 'cave', lead: 72, cancel: 168, pay: 'none', deposit: 30, sched: 'Sur demande : le visiteur propose une date, tu valides.', onDemand: true },
    { id: 'vendanges', type: 'Événement daté', state: 'arch', prev: 'live', th: 't-vendanges', dur: 240, min: 10, max: 30, priceMode: 'gratuit', price: 0, child: null,
      langs: ['fr', 'de'], tr: { de: 'ok', en: 'none' }, options: [],
      confirm: 'immediate', lead: 24, cancel: 24, pay: 'none', deposit: 30, sched: null, past: 'Terminée · 31 réservations conservées' }
  ];
  db.offers.forEach(function (o) { o.t = T[o.id]; o.name = o.t.fr[0]; o.place = PLACE; o.practical = PRACT; });
  db.offers[0].place = 'Gare de Charrat-Fully, devant le kiosque';
  db.conflicts = [['cepages', 'apero'], ['vignes', 'journee'], ['raclette', 'cepages']];

  /* Créneaux réguliers : jour de la semaine (1 = lundi) vers heures. */
  db.rules = {
    cepages: { 2: ['10:00', '15:00'], 3: ['10:00', '15:00'], 4: ['10:00', '15:00'], 5: ['10:00', '15:00', '17:00'], 6: ['10:00', '15:00', '17:00'] },
    vignes: { 2: ['13:00'], 3: ['13:00'], 4: ['13:00'], 5: ['13:00'], 6: ['13:00'] }
  };
  db.dated = [
    { offer: 'raclette', date: '2026-12-18', time: '19:00' }, { offer: 'raclette', date: '2027-01-29', time: '19:00' },
    { offer: 'entreprise', date: '2026-12-17', time: '16:00', request: true }
  ];
  db.closures = [
    { id: 'c1', from: '2026-12-24', to: '2027-01-04', label: 'Fêtes de fin d\'année' },
    { id: 'c2', from: '2027-02-15', to: '2027-02-21', label: 'Vacances de carnaval' }
  ];
  db.blocks = [{ offer: 'cepages', date: '2026-12-16', time: '10:00', why: 'Livraison de bouteilles', by: 'Pierre' }];
  db.external = [
    { date: '2026-12-15', from: '15:00', to: '16:00', title: 'Dentiste', cal: 'Outlook de Pierre' },
    { date: '2026-12-17', from: '09:30', to: '11:30', title: 'Rendez-vous fiduciaire', cal: 'Outlook de Pierre' },
    { date: '2026-12-10', from: '09:00', to: '12:00', title: 'Mise en bouteille', cal: 'Outlook de Pierre' }
  ];

  db.visitors = [
    ['v1', 'Anna Keller', 'de', 'anna.keller@example.ch', '079 555 02 01', true],
    ['v2', 'Marc Rossier', 'fr', 'marc.rossier@example.ch', '079 555 02 02', true],
    ['v3', 'Emily Smith', 'en', 'emily.smith@example.com', '+44 7700 900123', false],
    ['v4', 'Hans Müller', 'de', 'h.mueller@example.ch', '079 555 02 04', false],
    ['v5', 'Céline Favre', 'fr', 'celine.favre@example.ch', '079 555 02 05', true],
    ['v6', 'Jean-Daniel Dubuis', 'fr', 'jd.dubuis@example.ch', '079 555 02 06', false],
    ['v7', 'Ursula Meier', 'de', 'ursula.meier@example.ch', '079 555 02 07', true],
    ['v8', 'Yann Lattion', 'fr', '', '079 555 02 08', false],
    ['v9', 'Peter Schmid', 'de', 'peter.schmid@example.ch', '079 555 02 09', false],
    ['v10', 'Nathalie Morand', 'fr', 'n.morand@fiduciaire-morand.example', '027 555 02 10', false, 'Fiduciaire Morand SA'],
    ['v11', 'Thomas Brunner', 'de', 'thomas.brunner@example.ch', '', false],
    ['v12', 'Sophie Martin', 'fr', '', '079 555 02 12', false],
    ['v13', 'Laura Bianchi', 'en', 'laura.bianchi@example.com', '', true],
    ['v14', 'Olivier Granges', 'fr', 'o.granges@example.ch', '079 555 02 14', true],
    ['v15', 'Sabine Zurbriggen', 'de', 'sabine.zurbriggen@example.ch', '079 555 02 15', false],
    ['v16', 'David Chappot', 'fr', '', '079 555 02 16', false],
    ['v17', 'Katrin Weber', 'de', 'katrin.weber@example.ch', '079 555 02 17', true],
    ['v18', 'Julie Bruchez', 'fr', 'julie.bruchez@example.ch', '079 555 02 18', true],
    ['v19', 'Michael Turner', 'en', 'm.turner@example.com', '', false],
    ['v20', 'Famille Vouilloz', 'fr', 'vouilloz@example.ch', '079 555 02 20', true]
  ].map(function (r) { return { id: r[0], name: r[1], lang: r[2], email: r[3], phone: r[4], optin: r[5], org: r[6] || '' }; });

  /* id, offre, date, heure, adultes, enfants, visiteur, canal, statut, créée le, remarque, options */
  var B = [
    ['b1', 'cepages', '2026-12-12', '10:00', 2, 0, 'v1', 'site', 'confirmee', '2026-12-08 21:14', 'Souhaite acheter du Cornalin pour Noël.', { planchette: 1 }],
    ['b2', 'cepages', '2026-12-12', '10:00', 4, 0, 'v2', 'telephone', 'confirmee', '2026-12-09 11:02', 'Anniversaire de mariage.'],
    ['b3', 'cepages', '2026-12-12', '10:00', 2, 0, 'v3', 'email', 'confirmee', '2026-12-10 08:47', ''],
    ['b4', 'vignes', '2026-12-12', '13:00', 4, 0, 'v4', 'whatsapp', 'confirmee', '2026-12-08 17:30', 'Un chien les accompagne.'],
    ['b5', 'cepages', '2026-12-12', '15:00', 6, 0, 'v5', 'site', 'confirmee', '2026-12-06 19:55', '', { planchette: 2 }],
    ['b6', 'cepages', '2026-12-12', '15:00', 3, 1, 'v6', 'telephone', 'confirmee', '2026-12-10 14:20', 'Une poussette.'],
    ['b7', 'cepages', '2026-12-12', '15:00', 2, 0, 'v7', 'site', 'confirmee', '2026-12-11 07:31', ''],
    ['b8', 'cepages', '2026-12-12', '17:00', 2, 0, 'v8', 'telephone', 'confirmee', '2026-12-11 16:05', 'A appelé depuis la vigne voisine.'],
    ['b9', 'vignes', '2026-12-16', '13:00', 6, 0, 'v9', 'site', 'demandee', '2026-12-11 18:10', 'Deux personnes marchent lentement.'],
    ['b10', 'entreprise', '2026-12-17', '16:00', 14, 0, 'v10', 'email', 'demandee', '2026-12-11 15:42', 'Sortie de fin d\'année. Budget autour de 60 CHF par personne. Un apéritif dînatoire serait apprécié.'],
    ['b11', 'cepages', '2026-12-15', '10:00', 2, 0, 'v13', 'site', 'confirmee', '2026-12-09 22:40', ''],
    ['b13', 'cepages', '2026-12-16', '15:00', 5, 0, 'v14', 'telephone', 'confirmee', '2026-12-11 10:15', 'Reviennent après leur visite de vendredi.'],
    ['b14', 'vignes', '2026-12-17', '13:00', 4, 0, 'v15', 'site', 'confirmee', '2026-12-10 12:03', ''],
    ['b15', 'cepages', '2026-12-18', '17:00', 3, 0, 'v16', 'whatsapp', 'confirmee', '2026-12-11 20:18', ''],
    ['b16', 'raclette', '2026-12-18', '19:00', 8, 0, 'v17', 'site', 'confirmee', '2026-11-28 20:02', 'Une personne végétarienne.'],
    ['b17', 'raclette', '2026-12-18', '19:00', 6, 0, 'v18', 'site', 'confirmee', '2026-12-01 12:44', ''],
    ['b18', 'raclette', '2026-12-18', '19:00', 4, 0, 'v19', 'site', 'confirmee', '2026-12-02 09:10', ''],
    ['b19', 'raclette', '2026-12-18', '19:00', 4, 1, 'v20', 'site', 'confirmee', '2026-12-03 18:27', 'Étaient 6, une personne en moins depuis le 9 déc.'],
    ['b20', 'raclette', '2026-12-18', '19:00', 4, 0, 'v2', 'telephone', 'confirmee', '2026-12-05 10:30', ''],
    ['b21', 'raclette', '2026-12-18', '19:00', 4, 0, 'v6', 'site', 'confirmee', '2026-12-07 21:15', ''],
    ['b22', 'cepages', '2026-12-19', '10:00', 2, 0, 'v18', 'site', 'confirmee', '2026-12-11 19:00', ''],
    ['b23', 'cepages', '2026-12-19', '15:00', 4, 0, 'v17', 'site', 'confirmee', '2026-12-10 16:48', ''],
    ['b24', 'cepages', '2026-12-11', '15:00', 4, 0, 'v14', 'telephone', 'venue', '2026-12-07 09:20', '', null, "Ont aimé l'Humagne rouge. 6 bouteilles achetées."],
    ['b25', 'cepages', '2026-12-11', '17:00', 2, 0, 'v16', 'whatsapp', 'absente', '2026-12-10 18:02', ''],
    ['b26', 'vignes', '2026-12-10', '13:00', 4, 1, 'v20', 'site', 'venue', '2026-12-06 08:15', '', null, 'Les enfants ont adoré les murs. Veulent revenir aux vendanges.'],
    ['b27', 'cepages', '2026-12-09', '10:00', 3, 0, 'v19', 'site', 'annulee_visiteur', '2026-12-04 13:12', '', null, null, 'Empêchement'],
    ['b28', 'raclette', '2026-12-18', '19:00', 2, 0, 'v13', 'site', 'annulee_visiteur', '2026-12-04 22:01', '', null, null, 'Changement de programme'],
    ['b29', 'cepages', '2026-12-05', '15:00', 6, 0, 'v5', 'site', 'venue', '2026-11-30 17:45', '', null, 'Clients fidèles, 12 bouteilles de Petite Arvine.'],
    ['b30', 'vignes', '2026-12-04', '13:00', 4, 0, 'v7', 'site', 'annulee_cave', '2026-11-30 10:08', '', null, null, 'Neige sur les terrasses']
  ];
  db.bookings = B.map(function (r, i) {
    return { id: r[0], ref: 'TM-' + (2401 + i), offer: r[1], date: r[2], time: r[3], adults: r[4], kids: r[5], visitor: r[6], channel: r[7], status: r[8],
      created: r[9], note: r[10] || '', opts: r[11] || {}, after: r[12] || '', reason: r[13] || '', extra: [] };
  });
  db.byId = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  db.byId(db.bookings, 'b10').quote = { state: 'todo', price: null };
  db.byId(db.bookings, 'b19').extra = [{ at: '2026-12-09 10:12', who: 'Claire (bureau)', what: 'Passée de 6 à 5 personnes à la demande du visiteur' }, { at: '2026-12-09 10:14', who: 'Claire (bureau)', what: 'Remboursement partiel de 65 CHF' }];
  db.byId(db.bookings, 'b3').via = 'assistant';
  db.byId(db.bookings, 'b4').via = 'assistant';
  db.byId(db.bookings, 'b15').via = 'assistant';
  db.byId(db.bookings, 'b25').via = 'assistant';

  /* Paiements (E8). Montants en CHF. « Frais » est un exemple : le prestataire n'est pas encore choisi. */
  db.payments = [
    ['p1', '2026-11-28', 'b16', 'in', 520, 'twint'], ['p2', '2026-11-30', 'b30', 'in', 54, 'twint', 'Acompte de 30 %'],
    ['p3', '2026-12-01', 'b17', 'in', 390, 'carte'], ['p4', '2026-12-02', 'b18', 'in', 260, 'twint'],
    ['p5', '2026-12-03', 'b19', 'in', 355, 'carte'], ['p6', '2026-12-03', 'b30', 'out', 54, 'twint', 'Annulée par la cave : remboursement intégral, automatique'],
    ['p7', '2026-12-04', 'b28', 'in', 130, 'twint'], ['p8', '2026-12-05', 'b20', 'in', 260, 'twint'],
    ['p9', '2026-12-06', 'b26', 'in', 60, 'carte', 'Acompte de 30 %'], ['p10', '2026-12-07', 'b21', 'in', 260, 'carte'],
    ['p11', '2026-12-08', 'b28', 'out', 130, 'twint', 'Annulation plus de 48 h avant : remboursement automatique'],
    ['p12', '2026-12-08', 'b4', 'in', 54, 'twint', 'Acompte de 30 %'], ['p13', '2026-12-09', 'b19', 'out', 65, 'carte', 'Remboursement partiel par Claire : une personne en moins'],
    ['p14', '2026-12-10', 'b14', 'in', 54, 'carte', 'Acompte de 30 %']
  ].map(function (r) { return { id: r[0], date: r[1], booking: r[2], dir: r[3], amount: r[4], method: r[5], label: r[6] || '' }; });
  db.statements = [
    { id: 's11', month: 'Novembre 2026', in: 2340, out: 195, fees: 35.1, paid: 2109.9, count: 21, state: 'Versé le 2 déc.' },
    { id: 's10', month: 'Octobre 2026', in: 3915, out: 130, fees: 58.75, paid: 3726.25, count: 34, state: 'Versé le 3 nov.' },
    { id: 's9', month: 'Septembre 2026', in: 2780, out: 0, fees: 41.7, paid: 2738.3, count: 26, state: 'Versé le 2 oct.' }
  ];

  /* Demandes entrantes (E6). */
  db.requests = [
    { id: 'd1', channel: 'email', visitor: 'v11', lang: 'de', at: '2026-12-12 08:52', subject: 'Degustation am 19. Dezember', state: 'draft',
      text: 'Guten Tag\n\nWir sind vom 18. bis 20. Dezember in Fully und möchten gerne am Samstag, 19. Dezember, mit 4 Personen zu einer Degustation kommen, am liebsten gegen 15 Uhr. Ist das möglich? Eine Person trinkt keinen Alkohol.\n\nFreundliche Grüsse\nThomas Brunner',
      fr: 'Bonjour, nous sommes à Fully du 18 au 20 décembre et aimerions venir déguster le samedi 19 décembre à 4 personnes, de préférence vers 15 heures. Est-ce possible ? Une personne ne boit pas d\'alcool.',
      got: { offer: 'cepages', date: '2026-12-19', time: '15:00', people: 4, lang: 'Allemand', special: 'Une personne ne boit pas d\'alcool' },
      check: 'Samedi 19 déc., 15:00 : 8 places libres sur 12. Vérifié à l\'instant.',
      draft: 'Guten Tag Herr Brunner\n\nVielen Dank für Ihre Anfrage. Am Samstag, 19. Dezember, um 15:00 Uhr haben wir gerne Platz für Sie: Degustation der einheimischen Rebsorten, 4 Personen, 25 CHF pro Person, Dauer eine Stunde. Für die Person, die keinen Alkohol trinkt, halten wir Traubensaft aus unseren Reben bereit.\n\nSoll ich die Plätze für Sie reservieren? Eine kurze Antwort genügt.\n\nFreundliche Grüsse\nClaire Roduit\nCave des Trois Murets',
      draftFr: 'Bonjour Monsieur Brunner, merci pour votre demande. Samedi 19 décembre à 15:00, nous avons de la place : dégustation des cépages autochtones, 4 personnes, 25 CHF par personne, une heure. Pour la personne qui ne boit pas d\'alcool, nous avons du jus de raisin de nos vignes. Dois-je réserver les places ? Une courte réponse suffit.' },
    { id: 'd2', channel: 'whatsapp', visitor: 'v12', lang: 'fr', at: '2026-12-12 09:21', subject: '', state: 'draft',
      text: 'Bonjour ! Est-ce qu\'il reste de la place ce soir à 17h pour 3 personnes ? Merci 🙂',
      got: { offer: 'cepages', date: '2026-12-12', time: '17:00', people: 3, lang: 'Français', special: '' },
      check: 'Aujourd\'hui, 17:00 : 10 places libres sur 12. Vérifié à l\'instant.',
      draft: 'Bonjour Sophie, oui, il reste de la place ce soir à 17:00 pour 3 personnes : dégustation des cépages autochtones, 25 CHF par personne, à régler sur place. Je vous inscris ?',
      draftFr: '' },
    { id: 'd3', channel: 'email', visitor: 'v10', lang: 'fr', at: '2026-12-11 15:42', subject: 'Sortie de fin d\'année, 14 personnes', state: 'quote', booking: 'b10',
      text: 'Bonjour,\n\nNous cherchons une sortie de fin d\'année pour notre équipe de 14 personnes, le jeudi 17 décembre en fin d\'après-midi. Une visite de cave suivie d\'un apéritif dînatoire nous plairait. Notre budget est d\'environ 60 CHF par personne.\n\nPouvez-vous nous faire une proposition ?\n\nMeilleures salutations\nNathalie Morand, Fiduciaire Morand SA',
      got: { offer: 'entreprise', date: '2026-12-17', time: '16:00', people: 14, lang: 'Français', special: 'Apéritif dînatoire, budget 60 CHF par personne' },
      check: 'Jeudi 17 déc. dès 16:00 : le caveau est libre.' },
    { id: 'd4', channel: 'email', visitor: null, from: 'Regula Imhof', mail: 'regula.imhof@example.ch', lang: 'de', at: '2026-12-12 07:15', subject: 'Sunntig', state: 'manual',
      text: 'Grüezi mitenand\n\nHend ihr am Sunntig au offe? Mir wäred z\'sächst und würded gern öppis degustiere, viellicht au mit em Zmittag wenn das gaht.\n\nLiebi Grüess, Regula',
      fr: 'Bonjour, êtes-vous aussi ouverts dimanche ? Nous serions six et aimerions déguster quelque chose, peut-être aussi avec le repas de midi si c\'est possible.',
      got: { offer: null, date: null, time: null, people: 6, lang: 'Allemand (dialecte)', special: 'Repas de midi' },
      why: 'Le caveau est fermé le dimanche et aucune offre ne comprend de repas de midi. L\'assistant ne propose rien de lui-même.' },
    { id: 'd5', channel: 'whatsapp', visitor: 'v16', lang: 'fr', at: '2026-12-11 20:11', subject: '', state: 'done', booking: 'b15', by: 'Claire, hier à 20:16',
      text: 'Salut, on peut venir à 3 vendredi prochain en fin de journée ?',
      got: { offer: 'cepages', date: '2026-12-18', time: '17:00', people: 3, lang: 'Français', special: '' },
      sent: 'Bonjour David, oui : vendredi 18 décembre à 17:00, dégustation des cépages autochtones pour 3 personnes, 25 CHF par personne. Je vous inscris ?' },
    { id: 'd6', channel: 'email', visitor: 'v3', lang: 'en', at: '2026-12-10 08:31', subject: 'Tasting on Saturday?', state: 'done', booking: 'b3', by: 'Claire, jeudi à 08:44',
      text: 'Hello, we are two friends visiting Valais this weekend. Could we join a tasting on Saturday morning?',
      fr: 'Bonjour, nous sommes deux amies en visite en Valais ce week-end. Pourrions-nous nous joindre à une dégustation samedi matin ?',
      got: { offer: 'cepages', date: '2026-12-12', time: '10:00', people: 2, lang: 'Anglais', special: '' },
      sent: 'Hello Emily, yes, with pleasure: Saturday 12 December at 10:00, tasting of native grape varieties for 2 people, 25 CHF per person, paid at the cellar. Shall I book it for you?' },
    { id: 'd7', channel: 'email', visitor: null, from: 'Bernard Luisier', mail: 'b.luisier@example.ch', lang: 'fr', at: '2026-12-11 11:05', subject: 'Horaires du caveau', state: 'auto', by: 'Mode automatique, hier à 11:06',
      text: 'Bonjour, quels sont vos horaires d\'ouverture cette semaine ? Merci.',
      got: { offer: null, date: null, time: null, people: null, lang: 'Français', special: 'Question sur les horaires' },
      sent: 'Bonjour Monsieur Luisier, le caveau est ouvert du mardi au samedi, de 10:00 à 18:00. Les dégustations ont lieu à 10:00 et 15:00, et aussi à 17:00 le vendredi et le samedi. Au plaisir de vous accueillir.' }
  ];
  db.ignored = 9;

  /* Réglages de l'assistant (section 11 de la référence) : brouillon, auto, demander. */
  db.autonomy = [
    { id: 'libre', name: 'Créneau libre sur une offre à confirmation immédiate', level: 'brouillon', can: ['brouillon', 'auto', 'demander'] },
    { id: 'horaires', name: 'Horaires, accès, parking', level: 'auto', can: ['brouillon', 'auto', 'demander'] },
    { id: 'modif', name: 'Modification ou annulation par le visiteur', level: 'brouillon', can: ['brouillon', 'demander'] },
    { id: 'groupes', name: 'Groupes et demandes sur mesure', level: 'demander', can: ['brouillon', 'demander'] },
    { id: 'devis', name: 'Devis et prix particuliers', level: 'demander', can: ['demander'] },
    { id: 'reclam', name: 'Réclamations', level: 'demander', can: ['demander'] },
    { id: 'presse', name: 'Presse et partenaires', level: 'demander', can: ['demander'] }
  ];
  db.channels = [
    { id: 'gmail', name: 'E-mail', detail: 'bonjour@trois-murets.example (Outlook)', on: true, since: 'Relié le 2 déc.' },
    { id: 'wa', name: 'WhatsApp professionnel', detail: '027 555 01 20', on: true, since: 'Relié le 4 déc.' }
  ];
  db.calendars = [
    { id: 'o1', name: 'Outlook de Pierre', detail: 'pierre@trois-murets.example', on: true, sync: 'il y a 2 minutes', blocks: true, shows: true },
    { id: 'g1', name: 'Google Agenda', detail: 'Pas encore relié', on: false }
  ];
  db.assistantOn = true;

  /* Modèles de messages (E4.6). */
  db.templates = [
    { id: 'confirmation', name: 'Confirmation de réservation', when: 'Dès que la réservation est confirmée', to: 'Visiteur', on: true },
    { id: 'rappel', name: 'Rappel de la veille', when: 'La veille à 18:00, sauf réservation prise moins de 24 h avant', to: 'Visiteur', on: true },
    { id: 'demande', name: 'Demande reçue, en attente de la cave', when: 'Pour une offre à validation par la cave', to: 'Visiteur', on: true },
    { id: 'annulation', name: 'Annulation', when: 'Quand le visiteur ou la cave annule', to: 'Visiteur', on: true },
    { id: 'merci', name: 'Remerciement et invitation à laisser un avis', when: 'Le lendemain à 10:00, sauf visiteur absent ; un avis par an au plus', to: 'Visiteur', on: true },
    { id: 'recu', name: 'Reçu de paiement', when: 'À chaque encaissement ou remboursement', to: 'Visiteur', on: true }
  ];
  db.alerts = [
    { id: 'new', name: 'Nouvelle réservation', mail: true, wa: true },
    { id: 'chg', name: 'Modification', mail: true, wa: false },
    { id: 'can', name: 'Annulation', mail: true, wa: true },
    { id: 'ask', name: 'Demande à valider ou à chiffrer', mail: true, wa: true },
    { id: 'sum', name: 'Résumé de demain, chaque soir à 18:30', mail: true, wa: true }
  ];
  db.widget = { form: 'bouton', color: '#8a1c2c', logo: true, platform: 'wordpress' };
  db.payout = { provider: 'Prestataire de paiement (exemple)', iban: 'CH93 0076 2011 6238 5295 7', twint: true, cards: true, next: 'Lundi 14 déc.', nextAmount: 108 };
})();
