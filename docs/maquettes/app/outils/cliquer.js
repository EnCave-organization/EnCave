// Clique chaque action de chaque écran (puis celles des feuilles ouvertes) et relève les erreurs JS. node cliquer.js [w]
// Avant : assembler la maquette et la servir sur le port 8765 (voir ../README.md).
const { chromium } = require('playwright');
const R = ['aujourdhui','demandes/d1','demandes/d2','demandes/d3','demandes/d4','demandes/d6','agenda','agenda?v=jour&d=2026-12-16','agenda?v=mois','reservations','reservations/b1','reservations/b9','reservations/b10','reservations/b14','reservations/b16','reservations/b19','reservations/b24','offres','offres/cepages','offres/apero?l=de','offres/raclette','offres/cepages/disponibilites','offres/entreprise/disponibilites','visiteurs','visiteurs/v20','paiements','paiements?t=releves','assistant','reglages/cave','reglages/equipe','reglages/agenda','reglages/site','reglages/messages','reglages/assistant','reglages/paiement','v/site','v/page','v/page?offre=raclette','v/page?offre=entreprise','v/messages','v/gerer?b=b11','v/gerer?b=b16','plus'];
(async () => {
  const w = +(process.argv[2] || 1280); const b = await chromium.launch(); let total = 0, bad = 0;
  for (const r of R) {
    const p = await b.newPage({ viewport: { width: w, height: 844 } }); let errs = [];
    p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto('http://localhost:8765/index.html?vite#/' + r); await p.waitForTimeout(350);
    const n = await p.evaluate(() => document.querySelectorAll('#view [data-act]').length);
    for (let i = 0; i < n; i++) {
      errs = [];
      const info = await p.evaluate(async ({ i, r }) => {
        const w = ms => new Promise(x => setTimeout(x, ms));
        if (location.hash !== '#/' + r) { location.hash = '#/' + r; await w(80); }
        const el = document.querySelectorAll('#view [data-act]')[i]; if (!el || el.disabled) return null;
        const name = el.dataset.act; el.click(); await w(60);
        const inner = [];
        for (let k = 0; k < 12; k++) { const s = document.querySelectorAll('#ov [data-act]:not([data-act=close])'); if (!s[k] || s[k].disabled) break; inner.push(s[k].dataset.act); s[k].click(); await w(40); if (!document.querySelector('#ov [data-act]')) break; }
        const f = document.querySelector('#ov form[data-submit]'); if (f) { f.querySelectorAll('input[required],textarea[required]').forEach(x => { x.value = x.type === 'email' ? 'a@b.ch' : 'Test'; x.dispatchEvent(new Event('input', { bubbles: true })); }); f.requestSubmit(); await w(60); inner.push('submit'); }
        const c = document.querySelector('#ov [data-act=close]'); if (c) c.click(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await w(30);
        const t = document.querySelector('#frame').innerText;
        return { name, inner, und: /undefined|NaN|\[object/.test(t) };
      }, { i, r });
      if (!info) continue; total++;
      if (errs.length || info.und) { bad++; console.log('!!', r, info.name, info.inner.join('>'), info.und ? 'UNDEF' : '', errs.join(' | ').slice(0, 300)); }
    }
    await p.close();
  }
  console.log(w, total, 'actions,', bad, 'en erreur'); await b.close();
})();
