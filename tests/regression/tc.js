// Regression: Peringkat status pesanan, resit, track.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/tc.js http://127.0.0.1:8765/ [screenshot-dir/]
// Local mode only: Supabase is blocked, fake owner session, fake customers/phones. Exit code 1 on any FAIL.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8765/';
  const out = process.argv[3] || ''; // optional screenshot dir (ends with /)
  let fails = 0;
  const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
  const isTC = (s) => s.split(/\s+/).every(w => !/^[a-z]/.test(w));
  const STS = ['awaiting_quote', 'awaiting_payment', 'payment_confirmed', 'in_calendar', 'cooking', 'ready', 'rider_booked', 'rider_collect', 'on_the_way', 'done', 'cancelled'];
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    console.log(lang, w);
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
    const pg = await ctx.newPage();
    const errs = [];
    const onErr = (p) => { p.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); };
    onErr(pg);
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const ids = await pg.evaluate(async (STS) => {
      await DataAPI.init();
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const set = S().menu.find(m => m.hasNB);
      let seq = 0; const r = {};
      for (const st of STS.concat(['proof'])) {
        const extra = { mcoreOrderId: 't' + (++seq), status: st === 'proof' ? 'awaiting_payment' : st, deliveryFee: 6, name: 'P ' + st };
        if (st === 'proof') { extra.paymentReview = 'proof_submitted'; extra.proofs = [{ id: 'p1', status: 'pending', filename: 's.jpg' }]; }
        const o = Object.assign({ phone: '0123456789', type: 'delivery', mode: 'set', date: d, slot: '1013',
          items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: 'Nasi Putih' } }], address: 'x' }, extra);
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, extra);
        if (!['awaiting_quote', 'awaiting_payment', 'cancelled', 'proof'].includes(st)) saved.paidAmount = orderTotal(saved);
        DataAPI.upsertOrder(saved); r[st] = saved.id;
      }
      return r;
    }, STS);
    // Tempahan cards: render statusPills for each into view and also check real cards
    await pg.evaluate(() => showView('orders')); await pg.waitForTimeout(300);
    const pills = await pg.evaluate((ids) => {
      const host = document.createElement('div'); host.className = 'card'; host.style.maxWidth = '230px'; document.getElementById('view-orders').prepend(host);
      const res = [];
      for (const id of Object.values(ids)) { const p = document.createElement('div'); p.className = 'pills'; p.innerHTML = statusPills(DataAPI.getOrder(id)); host.appendChild(p); }
      const real = [...document.querySelectorAll('#view-orders .spill')];
      return real.map(s => ({ t: s.innerText.trim(), h: Math.round(s.getBoundingClientRect().height) }));
    }, ids);
    const uniq = [...new Set(pills.map(p => p.t))];
    chk(uniq.every(isTC), 'cards pills Title Case', uniq);
    chk(pills.every(p => p.h <= 23), 'cards pills one line', [...new Set(pills.map(p => p.h))]);
    if (lang === 'ms') chk(uniq.includes('Belum Bayar'), 'Belum Bayar present');
    if (out) await pg.screenshot({ path: out + 'tc-orders-' + lang + '-' + w + '.png', fullPage: true });
    // stage chips
    await pg.evaluate((id) => openDetail(id), ids.cooking); await pg.waitForTimeout(250);
    const chips = await pg.evaluate(() => [...document.querySelectorAll('#detailBody .stage-row button')].map(b => ({ t: b.innerText.trim(), h: Math.round(b.getBoundingClientRect().height), fit: b.scrollWidth <= b.clientWidth + 1 })));
    chk(chips.length > 0 && chips.every(c => isTC(c.t)), 'stage chips Title Case', chips.map(c => c.t));
    chk(chips.every(c => c.fit), 'stage chips no clip', chips.map(c => c.h));
    chk(chips.length === 4, 'v96: 4 stage chips (no Siap / Rider Ambil)', chips.map(c => c.t));
    await pg.evaluate(() => document.querySelector('#detailBody .stage-row').scrollIntoView({ block: 'center' }));
    if (out) await pg.screenshot({ path: out + 'tc-stages-' + lang + '-' + w + '.png' });
    // Resit list
    await pg.evaluate(() => { if (typeof closeUiSheets === 'function') closeUiSheets(); showView('receipts'); }); await pg.waitForTimeout(300);
    const rs = await pg.evaluate(() => [...document.querySelectorAll('#view-receipts .spill')].map(s => ({ t: s.innerText.trim(), h: Math.round(s.getBoundingClientRect().height) })));
    const ru = [...new Set(rs.map(r => r.t))];
    chk(rs.length && ru.every(isTC) && rs.every(r => r.h <= 23), 'resit pills', ru);
    if (out) await pg.screenshot({ path: out + 'tc-resit-' + lang + '-' + w + '.png' });
    // track
    const tp = await ctx.newPage(); onErr(tp);
    for (const k of ['on_the_way', 'awaiting_payment', 'proof']) {
      await tp.goto(base + 'track.html?id=' + encodeURIComponent(ids[k]), { waitUntil: 'load' }); await tp.waitForTimeout(1100);
      const tr = await tp.evaluate(() => ({ S: typeof S, h2: (document.querySelector('h2') || {}).innerText, tl: [...document.querySelectorAll('.tl-item strong')].map(s => s.innerText.trim()), pills: [...document.querySelectorAll('.pills .spill')].map(s => ({ t: s.innerText.trim(), h: Math.round(s.getBoundingClientRect().height) })) }));
      chk(tr.S === 'function' && tr.tl.length && tr.tl.every(isTC) && isTC(tr.h2) && tr.pills.every(p => isTC(p.t) && p.h <= 23), 'track ' + k, { h2: tr.h2, tl: tr.tl, pills: tr.pills.map(p => p.t) });
      if (k === 'on_the_way') chk(tr.tl.length === 4 && !tr.tl.some(x => /^(Siap|Ready|Rider Ambil|Rider Collecting)$/i.test(x)), 'v96: track timeline without Siap / Rider Ambil', tr.tl);
      if (k === 'on_the_way') if (out) await tp.screenshot({ path: out + 'tc-track-' + lang + '-' + w + '.png', fullPage: true });
    }
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
