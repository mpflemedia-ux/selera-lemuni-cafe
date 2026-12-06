// Regression: Butang WhatsApp ikut status.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/wabtn.js http://127.0.0.1:8765/ [screenshot-dir/]
// Local mode only: Supabase is blocked, fake owner session, fake customers/phones. Exit code 1 on any FAIL.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8765/';
  const out = process.argv[3] || ''; // optional screenshot dir (ends with /)
  let fails = 0;
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); });
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    const typeS = await pg.evaluate(() => typeof S);
    const ids = await pg.evaluate(async () => {
      await DataAPI.init();
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const set = S().menu.find(m => m.hasNB);
      let seq = 0; const r = {};
      for (const st of ['awaiting_quote', 'awaiting_payment', 'payment_confirmed', 'ready', 'on_the_way']) {
        const extra = { mcoreOrderId: 'w' + (++seq), status: st, deliveryFee: 6 };
        const o = Object.assign({ name: 'Puan Ujian', phone: '0123456789', type: 'delivery', mode: 'set', date: d, slot: '1013',
          items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: 'Nasi Putih' } }],
          address: '10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah' }, extra);
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, extra);
        if (st !== 'awaiting_quote' && st !== 'awaiting_payment') saved.paidAmount = orderTotal(saved);
        DataAPI.upsertOrder(saved); r[st] = saved.id;
      }
      return r;
    });
    for (const st of Object.keys(ids)) {
      await pg.evaluate((id) => { if (typeof closeUiSheets === 'function') closeUiSheets(); openDetail(id); }, ids[st]);
      await pg.waitForTimeout(250);
      const r = await pg.evaluate(() => {
        const g = (id) => document.getElementById(id);
        const a = (id) => { const e = g(id); if (!e) return null; return { text: e.innerText.trim(), msg: decodeURIComponent((e.href.split('text=')[1] || '')), fits: e.scrollWidth <= e.clientWidth + 1, h: e.getBoundingClientRect().height, wfull: Math.round(e.getBoundingClientRect().width) }; };
        const body = document.getElementById('detailBody');
        const trackLink = [...body.querySelectorAll('a')].some(x => /jejak|tracking link/i.test(x.innerText));
        return { payInfo: !!g('waPayInfo'), waCust: !!g('waCust'), trackLink, ready: a('waReady'), rider: a('waRider'), receipt: !!g('waReceipt'), sendQuote: !!g('sendQuote'), print: !!g('openReceipt') && !!g('openDo'), del: !!g('delOrder') };
      });
      let ok = !r.payInfo && !r.waCust && !r.trackLink && r.print && r.del;
      if (st === 'ready') ok = ok && r.ready && !r.rider && r.ready.msg.startsWith('Salam, Puan Ujian.') && /Makanan dah siap/.test(r.ready.msg) && r.ready.fits;
      else if (st === 'on_the_way') ok = ok && r.rider && !r.ready && r.rider.msg.startsWith('Salam, Puan Ujian.') && /Rider Lalamove sudah dalam perjalanan/.test(r.rider.msg) && r.rider.fits;
      else ok = ok && !r.ready && !r.rider;
      if (!ok) fails++;
      const btn = r.ready || r.rider;
      console.log(lang, w, st.padEnd(17), ok ? 'PASS' : 'FAIL', JSON.stringify({ old: [r.payInfo, r.waCust, r.trackLink], receipt: r.receipt, quote: r.sendQuote, btn: btn && btn.text, fits: btn && btn.fits, h: btn && btn.h, w: btn && btn.wfull }));
      if ((st === 'ready' || st === 'on_the_way') && w === 390 && lang === 'ms') console.log('  MSG:', JSON.stringify(btn.msg));
      if (st === 'ready' || st === 'on_the_way') {
        await pg.evaluate((id) => document.getElementById(id).scrollIntoView({ block: 'center' }), st === 'ready' ? 'waReady' : 'waRider');
        if (out) await pg.screenshot({ path: out + 'wa-' + st + '-' + lang + '-' + w + '.png' });
      }
    }
    console.log(lang, w, 'typeof S', typeS, 'errors', errs.length ? JSON.stringify(errs) : 'none');
    if (errs.length || typeS !== 'function') fails++;
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
