// Regression: Pil "Dibayar", resit, track.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/paidpill.js http://127.0.0.1:8765/ [screenshot-dir/]
// Local mode only: Supabase is blocked, fake owner session, fake customers/phones. Exit code 1 on any FAIL.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8765/';
  const out = process.argv[3] || ''; // optional screenshot dir (ends with /)
  let fails = 0;
  const chk = (cond, label, info) => { if (!cond) fails++; console.log('  ' + (cond ? 'PASS' : 'FAIL') + ' ' + label + (info ? ' ' + JSON.stringify(info) : '')); };
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    const PAID = lang === 'ms' ? 'Bayaran Disahkan' : 'Payment Confirmed';
    const DONE = lang === 'ms' ? 'Selesai' : null;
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
      for (const st of ['awaiting_payment', 'payment_confirmed', 'ready', 'done']) {
        const extra = { mcoreOrderId: 'p' + (++seq), status: st, deliveryFee: 6, name: 'Puan ' + st };
        const o = Object.assign({ phone: '0123456789', type: 'delivery', mode: 'set', date: d, slot: '1013',
          items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: 'Nasi Putih' } }],
          address: '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah' }, extra);
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, extra);
        if (st !== 'awaiting_payment') saved.paidAmount = orderTotal(saved);
        DataAPI.upsertOrder(saved); r[st] = saved.id;
      }
      return r;
    });
    await pg.evaluate(() => showView('orders'));
    await pg.waitForTimeout(300);
    const cards = await pg.evaluate((ids) => {
      const res = {};
      for (const [st, id] of Object.entries(ids)) {
        const o = DataAPI.getOrder(id);
        const div = document.createElement('div'); div.className = 'pills'; div.innerHTML = statusPills(o);
        // find rendered card on page if present
        const card = [...document.querySelectorAll('#view-orders .pills')].find(p => (p.closest('[data-id]') || {}).getAttribute && String(p.closest('[data-id]').getAttribute('data-id')) === String(id));
        const host = card || div;
        if (!card) document.getElementById('view-orders').appendChild(div);
        const pills = [...host.querySelectorAll('.spill')];
        res[st] = { onPage: !!card, pills: pills.map(s => s.innerText.trim()), oneLine: pills.every(s => s.getBoundingClientRect().height < 24 && s.scrollWidth <= s.clientWidth + 1), h: pills.map(s => Math.round(s.getBoundingClientRect().height)) };
      }
      return res;
    }, ids);
    const cnt = (a, x) => a.filter(v => v === x).length;
    const STP = await pg.evaluate(() => statusMeta('payment_confirmed').label);
    chk(cnt(cards.payment_confirmed.pills, PAID) + (STP !== PAID ? cnt(cards.payment_confirmed.pills, STP) : 0) === 1 && cards.payment_confirmed.pills.filter(p => /Bayaran Disahkan|Payment confirmed/i.test(p)).length === 1, 'payment_confirmed: one confirmed pill', cards.payment_confirmed);
    chk(cards.done.pills.includes(PAID) && cards.done.pills.includes(DONE || cards.done.pills[1]), 'done: status + paid', cards.done);
    chk(cards.ready.pills.includes(PAID), 'ready: paid pill', cards.ready);
    const unpaidLbl = await pg.evaluate(() => t('unpaid'));
    chk(cards.awaiting_payment.pills.includes(unpaidLbl) && !cards.awaiting_payment.pills.includes(PAID), 'unpaid: ' + unpaidLbl, cards.awaiting_payment);
    chk(Object.values(cards).every(c => c.oneLine), 'pills one line', Object.fromEntries(Object.entries(cards).map(([k, v]) => [k, v.h])));
    if (out) await pg.screenshot({ path: out + 'paid-orders-' + lang + '-' + w + '.png', fullPage: true });
    // Resit list
    const rl = await pg.evaluate(async () => {
      const v = [...document.querySelectorAll('[data-view]')].map(x => x.getAttribute('data-view'));
      return v;
    });
    const resit = await pg.evaluate(() => {
      const views = ['receipts', 'resit', 'receipt'];
      for (const v of views) { try { showView(v); if (document.getElementById('view-' + v) && !document.getElementById('view-' + v).hidden) return v; } catch (e) {} }
      return null;
    });
    await pg.waitForTimeout(300);
    const rtext = await pg.evaluate((v) => { const el = v && document.getElementById('view-' + v); return el ? [...el.querySelectorAll('.spill.ok')].map(s => ({ t: s.innerText.trim(), h: Math.round(s.getBoundingClientRect().height) })) : null; }, resit);
    chk(rtext && rtext.length && rtext.every(x => x.t === PAID && x.h < 24), 'resit list (' + resit + ')', rtext && rtext.slice(0, 3));
    if (resit) if (out) await pg.screenshot({ path: out + 'paid-resit-' + lang + '-' + w + '.png' });
    // track page
    const tp = await ctx.newPage(); onErr(tp);
    await tp.goto(base + 'track.html?id=' + encodeURIComponent(ids.done), { waitUntil: 'load' });
    await tp.waitForTimeout(1200);
    const tr = await tp.evaluate(() => ({ S: typeof S, pills: [...document.querySelectorAll('.pills .spill')].map(s => ({ t: s.innerText.trim(), h: Math.round(s.getBoundingClientRect().height) })) }));
    chk(tr.S === 'function' && tr.pills.some(p => p.t === PAID && p.h < 24) && tr.pills.filter(p => p.t === PAID).length === 1, 'track done', tr);
    if (out) await tp.screenshot({ path: out + 'paid-track-' + lang + '-' + w + '.png' });
    await tp.goto(base + 'track.html?id=' + encodeURIComponent(ids.payment_confirmed), { waitUntil: 'load' });
    await tp.waitForTimeout(1000);
    const tr2 = await tp.evaluate(() => [...document.querySelectorAll('.pills .spill')].map(s => s.innerText.trim()));
    chk(tr2.filter(p => p === PAID).length === 1, 'track payment_confirmed pills', tr2);
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
