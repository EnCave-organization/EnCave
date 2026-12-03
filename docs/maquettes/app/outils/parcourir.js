// Parcourt toutes les routes : erreurs JS, débordement horizontal, liens morts. node parcourir.js [w] [theme]
// Avant : assembler la maquette et la servir sur le port 8765 (voir ../README.md).
const { chromium } = require('playwright');
const R = ['aujourdhui','plus','demandes','demandes/d1','demandes/d2','demandes/d3','demandes/d4','demandes/d5','demandes/d6','demandes/d7','agenda','agenda?v=jour&d=2026-12-16','agenda?v=mois','reservations','reservations?f=toutes','reservations?f=passees','reservations?f=annulees','reservations/b1','reservations/b10','reservations/b14','reservations/b19','reservations/b24','reservations/b30','offres','offres/cepages','offres/apero?l=de','offres/vignes','offres/raclette','offres/entreprise','offres/journee','offres/vendanges','offres/cepages/disponibilites','offres/raclette/disponibilites','offres/entreprise/disponibilites','visiteurs','visiteurs/v20','visiteurs/v1','paiements','paiements?t=releves','assistant','reglages','reglages/cave','reglages/equipe','reglages/agenda','reglages/site','reglages/messages','reglages/assistant','reglages/paiement','v/site','v/page','v/page?offre=raclette','v/page?offre=entreprise','v/messages','v/messages?k=demande&l=fr','v/messages?k=rappel&l=en','v/messages?k=annulation&l=fr','v/messages?k=merci&l=fr','v/messages?k=recu&l=de','v/messages?k=alerte','v/messages?k=resume','v/gerer?b=b11','v/gerer?b=b16','v/gerer?b=b1','plan','nimporte'];
(async () => {
  const [w = '1280', theme = 'light'] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: +w, height: 844 }, colorScheme: theme });
  let errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('http://localhost:8765/index.html?vite'); await p.waitForTimeout(600);
  const hrefs = new Set(); let bad = 0;
  for (const r of R) {
    errs = []; await p.evaluate(h => { location.hash = '#/' + h; }, r); await p.waitForTimeout(120);
    const o = await p.evaluate(() => { const m = document.querySelector('#main,#vmain'); const f = document.querySelector('#frame'); const wide = [...document.querySelectorAll('#view *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > f.getBoundingClientRect().right + 1 && !e.closest('.anchors,.chat-tips,.vtabs,.filters,.tabs,[class*=scroll],.vm-nav ul,.site-top nav,.ag-grid,.ag-week,.ag-scroll,pre'); }).slice(0, 3).map(e => e.className || e.tagName); return { sw: m ? m.scrollWidth : -1, cw: m ? m.clientWidth : -1, len: document.querySelector('#view').innerText.length, wide, hrefs: [...document.querySelectorAll('#view a[href^="#/"]')].map(a => a.getAttribute('href').slice(2)), und: /undefined|NaN|\[object/.test(document.querySelector('#view').innerText) }; });
    o.hrefs.forEach(h => hrefs.add(h));
    const pb = errs.length || o.sw > o.cw || o.und || o.wide.length || o.len < 40;
    if (pb) { bad++; console.log('!!', r, JSON.stringify({ sw: o.sw, cw: o.cw, und: o.und, wide: o.wide, len: o.len }), errs.join(' | ')); }
  }
  console.log(w, theme, R.length + ' routes,', bad, 'avec problème');
  if (process.env.LIENS) { let dead = 0; for (const h of hrefs) { errs = []; await p.evaluate(x => { location.hash = '#/' + x; }, h); await p.waitForTimeout(60); const t = await p.evaluate(() => document.querySelector('#view').innerText); if (errs.length || /introuvable|n.existe pas/i.test(t.slice(0, 300))) { dead++; console.log('lien', h, errs.join('|'), t.slice(0, 60).replace(/\n/g, ' ')); } } console.log(hrefs.size + ' liens,', dead, 'douteux'); }
  await b.close();
})();
