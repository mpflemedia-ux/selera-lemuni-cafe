// Regression: v86 bayaran + belanja.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/b86.js http://127.0.0.1:8765/ [screenshot-dir/]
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
    console.log(lang, w);
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); localStorage.setItem('slc-dash-period', 'month'); } catch (e) {} }, lang);
    const pg = await ctx.newPage(); const errs = [];
    pg.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); });
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    await pg.goto(base + 'owner.html', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
    const info = await pg.evaluate(async () => {
      await DataAPI.init();
      const today = todayISO(); const first = startOfMonthISO(today);
      const set = S().menu.find(m => m.hasNB) || S().menu[0];
      let ph = 0; const mk = async (name, pays) => {
        const o = await DataAPI.submitCustomerOrder({ phone: '01234567' + (10 + (++ph)), type: 'pickup', mode: 'set', date: today, slot: '1013', name: name,
          items: [{ id: set.id, name: set.name, price: set.price, qty: 1, opts: {} }] });
        o.mcoreOrderId = 'm' + ph; o.payments = pays; o.paid = true; o.status = 'payment_confirmed'; DataAPI.upsertOrder(o); return o.id;
      };
      const now = new Date().toISOString();
      await mk('Puan Belakang', [{ amount: 20, method: 'duitnow', at: now, payment_date: first }]);
      await mk('Puan Biasa', [{ amount: 15, method: 'duitnow', at: now, payment_date: today }]);
      await mk('Puan Tunai', [{ amount: 12, method: 'cash', at: now, payment_date: today }]);
      showView('dash'); window.__dbg = JSON.stringify({f: loadDashFilters(), o: DataAPI.listOrders().map(o => [o.name, o.phone, (o.payments||[]).map(p=>p.method+':'+p.payment_date)])});
      return { first, today, dbg: window.__dbg };
    });
    await pg.waitForTimeout(300);
    const sub = await pg.evaluate(() => [...document.querySelectorAll('[data-open-paysheet] .sub')].map(s => s.innerText.trim()).pop());
    const L = await pg.evaluate(() => ({ dn: t('payDuitNowTransfer'), cash: t('payCash') }));
    chk(new RegExp(L.dn.replace('/', '\\/') + ' · \\d+ · ' + L.cash + ' · 1$').test(sub), 'dash card method breakdown', sub);
    await pg.evaluate(() => renderPaySheet()); await pg.waitForTimeout(300);
    const items = await pg.evaluate(() => [...document.querySelectorAll('#paySheetBody .pay-item-meta')].map(e => ({ t: e.innerText.trim(), h: Math.round(e.getBoundingClientRect().height), sw: e.scrollWidth, cw: e.clientWidth })));
    const back = items.find(x => /Puan Belakang/.test(x.t)); const norm = items.find(x => /Puan Biasa/.test(x.t)); const cash = items.find(x => /Puan Tunai/.test(x.t));
    const dmy = info.first.split('-').reverse().join('/');
    const sameDay = info.first === info.today;
    chk(sameDay || (back && back.t.includes((lang === 'ms' ? 'Tarikh Bayaran ' : 'Payment Date ') + dmy) && back.t.includes(lang === 'ms' ? 'Direkod ' : 'Recorded ')), 'pay sheet back-dated line', back);
    chk(norm && !/Tarikh Bayaran|Payment Date/.test(norm.t), 'pay sheet normal line unchanged', norm);
    chk(cash && cash.t.endsWith(L.cash), 'pay sheet cash label', cash);
    chk(items.every(x => x.sw <= x.cw + 1), 'pay sheet no overflow', items.map(x => x.h));
    if (out) await pg.screenshot({ path: out + 'v86-pay-' + lang + '-' + w + '.png' });
    await pg.evaluate(() => closeUiSheets && closeUiSheets());
    // books-lock + invalid date mapping
    const errsT = await pg.evaluate(() => [slcErrText(new Error('Books locked through 2026-11-30. Cannot record a payment dated on or before this date.')), slcErrText(new Error('Invalid payment date')), slcErrText(new Error('Order not found'))]);
    chk(errsT[0].includes('30/11/2026') && (lang === 'ms' ? /dikunci/.test(errsT[0]) : /locked/.test(errsT[0])), 'books-lock text', errsT[0]);
    chk(lang === 'ms' ? /Tarikh bayaran tidak sah/.test(errsT[1]) : /Invalid payment date/.test(errsT[1]), 'invalid date text', errsT[1]);
    chk(errsT[2] === (await pg.evaluate(() => t('errOrderNotFound'))), 'existing mapping intact');
    // expense AI date hint
    const ex = await pg.evaluate(async () => {
      expStartForm('ai', { aiState: 'ok' });
      const s = expSaneAiDate('2026-02-24', '2026-12-05');
      expForm.expense_date = s.date; expForm.ai_date_check = s.check; renderExpForm();
      const h = document.getElementById('expDateCheck');
      const r = { s, hint: h && h.innerText.trim(), oneLine: h && h.getBoundingClientRect().height < 40, color: h && getComputedStyle(h).color };
      document.getElementById('expDate').value = '2026-12-01'; expReadFormInputs(); renderExpForm();
      r.after = !!document.getElementById('expDateCheck');
      return r;
    });
    chk(ex.s.check && ex.hint === (lang === 'ms' ? 'Sila Semak Tarikh Resit' : 'Please Check The Receipt Date') && ex.oneLine, 'expense AI date hint', ex);
    chk(ex.after === false, 'hint clears after date edited');
    await pg.evaluate(() => { expForm.ai_date_check = true; renderExpForm(); });
    if (out) await pg.screenshot({ path: out + 'v86-exp-' + lang + '-' + w + '.png' });
    chk(errs.length === 0, 'no console errors', errs);
    await ctx.close();
  }
  await b.close(); console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
})();
