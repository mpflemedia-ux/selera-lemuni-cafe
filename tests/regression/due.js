// Regression: Baki perlu bayar (owner + track).
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/due.js http://127.0.0.1:8765/ [screenshot-dir/]
// Local mode only: Supabase is blocked, fake owner session, fake customers/phones. Exit code 1 on any FAIL.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8765/';
  const out = process.argv[3] || ''; // optional screenshot dir (ends with /)
  let fails = 0;
  const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    const LBL = lang === 'ms' ? 'Jumlah perlu dibayar' : 'Amount due';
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
    const ids = await pg.evaluate(async () => {
      await DataAPI.init();
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const set = S().menu.find(m => m.hasNB);
      let seq = 0; const r = {};
      const mk = async (key, extra, paid) => {
        extra = Object.assign({ mcoreOrderId: 'd' + (++seq), deliveryFee: 6 }, extra);
        const o = Object.assign({ name: 'Puan ' + key, phone: '0123456789', type: 'delivery', mode: 'set', date: d, slot: '1013',
          items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: 'Nasi Putih' } }],
          address: '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah' }, extra);
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, extra);
        if (paid) saved.paidAmount = orderTotal(saved);
        DataAPI.upsertOrder(saved); r[key] = saved.id;
      };
      await mk('paid', { status: 'payment_confirmed' }, true);
      await mk('unpaid', { status: 'awaiting_payment' }, false);
      await mk('km0', { status: 'ready', distanceKm: 0, distanceSource: 'haversine' }, true);
      await mk('km52', { status: 'ready', distanceKm: 5.2, distanceSource: 'osrm' }, true);
      return r;
    });
    const det = async (id) => { await pg.evaluate((id) => { if (typeof closeUiSheets === 'function') closeUiSheets(); openDetail(id); }, id); await pg.waitForTimeout(250);
      return pg.evaluate(() => { const b = document.getElementById('detailBody'); const row = b.querySelector('.baki-row');
        const fee = [...b.querySelectorAll('.item-row')].find(r => /Caj hantar|Delivery/i.test(r.innerText));
        const hint = [...b.querySelectorAll('p.hint')].map(p => p.innerText).filter(t => /km/.test(t)); return { hint, baki: row ? row.innerText.replace(/\s+/g, ' ').trim() : null, fee: fee ? fee.innerText.replace(/\n/g, ' | ') : null, sub: fee && fee.querySelector('.sub') ? fee.querySelector('.sub').innerText : null, km0: /0\.0 km/.test(b.innerText) }; }); };
    const tot = await pg.evaluate((id) => money(orderTotal(DataAPI.getOrder(id))), ids.unpaid);
    const zero = await pg.evaluate(() => money(0));
    let r = await det(ids.paid); chk(r.baki === LBL + ' ' + zero, 'paid baki', r.baki);
    r = await det(ids.unpaid); chk(r.baki === LBL + ' ' + tot, 'unpaid baki', r.baki);
    await pg.evaluate(() => document.querySelector('#detailBody .baki-row').scrollIntoView({ block: 'center' }));
    if (out) await pg.screenshot({ path: out + 'due-owner-' + lang + '-' + w + '.png' });
    r = await det(ids.km0); chk(!r.km0 && r.hint.length === 0 && r.sub === null && !/\(/.test(r.fee), 'km0 no distance line', r);
    r = await det(ids.km52); chk(r.sub && r.sub.startsWith('5.2 km · ') && r.hint.length === 1 && r.hint[0].startsWith('5.2 km · ') && /\(5\.2 km\)/.test(r.fee), 'km5.2 shows', r);
    const lbl = await pg.evaluate((ids) => [deliveryChargeLabel(DataAPI.getOrder(ids.km0)), deliveryChargeLabel(DataAPI.getOrder(ids.km52)), deliveryChargeLabel({ distanceKm: null })], ids);
    chk(!/km/.test(lbl[0]) && /5\.2 km/.test(lbl[1]) && !/km/.test(lbl[2]), 'deliveryChargeLabel', lbl);
    const tp = await ctx.newPage(); onErr(tp);
    await tp.goto(base + 'track.html?id=' + encodeURIComponent(ids.unpaid), { waitUntil: 'load' });
    await tp.waitForTimeout(1200);
    const tr = await tp.evaluate(() => ({ S: typeof S, baki: (document.querySelector('.baki-row') || {}).innerText }));
    chk(tr.S === 'function' && tr.baki && tr.baki.replace(/\s+/g, ' ').trim() === LBL + ' ' + tot, 'track baki', tr);
    await tp.evaluate(() => document.querySelector('.baki-row').scrollIntoView({ block: 'center' }));
    if (out) await tp.screenshot({ path: out + 'due-track-' + lang + '-' + w + '.png' });
    await tp.goto(base + 'track.html?id=' + encodeURIComponent(ids.km0), { waitUntil: 'load' });
    await tp.waitForTimeout(1000);
    chk(await tp.evaluate(() => !/0\.0 km/.test(document.body.innerText)), 'track km0 no 0.0 km');
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
