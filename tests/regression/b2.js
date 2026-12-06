// Regression: Butang caj cepat (quote) + Senarai Masak.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/b2.js http://127.0.0.1:8765/ [screenshot-dir/]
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
    const BM = lang === 'ms';
    console.log(lang, w);
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); });
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    page = pg;
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    await pg.evaluate(() => { const m = document.getElementById('confirmModal'); if (m.classList.contains('open')) document.getElementById('confirmNo').click(); });
    const seed = await pg.evaluate(async () => {
      await DataAPI.init();
      const tom = addDaysISO(todayISO(), 1), d2 = addDaysISO(todayISO(), 2);
      const set = S().menu.find(m => m.hasNB);
      const nbChoices = ((S().options.nb || {}).choices || []).map(c => c.id || c.name || c).filter(Boolean);
      const nb1 = 'Nasi Putih', nb2 = nbChoices.find(x => x !== 'Nasi Putih') || 'Nasi Kunyit';
      const r = {}; let n = 0;
      const mk = async (key, st, extra) => {
        const o = Object.assign({ id: 'sl_b2_' + key, mcoreOrderId: 'b2' + (++n), name: 'P ' + key, phone: '0123456789', type: 'delivery', mode: 'set', date: tom, slot: '1013', status: st, deliveryFee: 0,
          items: [{ id: set.id, name: set.name, price: set.price, qty: 1, opts: { nb: nb1 } }], address: 'x' }, extra || {});
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, o); DataAPI.upsertOrder(saved); r[key] = saved.id;
      };
      const ap = (taman, poskod) => ({ no: '1', jalan: 'J', taman: taman, poskod: poskod, bandar: 'Sungai Petani', negeri: 'Kedah' });
      await mk('q', 'awaiting_quote', { addressParts: ap('Taman Patani Jaya', '08000'), createdAt: '2026-12-04T05:00:00Z' });
      await mk('old', 'done', { date: '2026-11-01', addressParts: ap(' taman patani jaya ', '08000'), deliveryFee: 8, createdAt: '2026-11-01T01:00:00Z' });
      await mk('new', 'done', { date: '2026-11-20', addressParts: ap('TAMAN PATANI JAYA', ' 08000'), deliveryFee: 9, createdAt: '2026-11-20T01:00:00Z' });
      await mk('zero', 'payment_confirmed', { date: '2026-11-25', addressParts: ap('Taman Patani Jaya', '08000'), deliveryFee: 0, createdAt: '2026-11-25T01:00:00Z' });
      await mk('far', 'done', { date: '2026-11-22', addressParts: ap('Taman Lain', '08000'), deliveryFee: 20, createdAt: '2026-11-22T01:00:00Z' });
      await mk('q2', 'awaiting_quote', { addressParts: ap('Taman Baru', '08100') });
      await mk('hsah', 'awaiting_quote', { quickLocId: 'hsah', quotedFeeHint: 11, addressParts: { no: 'Hospital Sultan Abdul Halim', jalan: 'Jalan Lencongan Timur', taman: 'Bandar Amanjaya', poskod: '08000', bandar: 'Sungai Petani', negeri: 'Kedah' } });
      // cook list
      await mk('c1', 'payment_confirmed', { items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: nb1 }, note: 'kurang pedas' }] });
      await mk('c2', 'cooking', { items: [{ id: set.id, name: set.name, price: set.price, qty: 3, opts: { nb: nb2 } }] });
      await mk('c3', 'done', { items: [{ id: set.id, name: set.name, price: set.price, qty: 1, opts: { nb: nb1 } }] });
      await mk('x1', 'awaiting_payment', { items: [{ id: set.id, name: set.name, price: set.price, qty: 5, opts: { nb: nb1 } }] });
      await mk('x2', 'cancelled', { items: [{ id: set.id, name: set.name, price: set.price, qty: 7, opts: { nb: nb1 } }] });
      await mk('x3', 'payment_confirmed', { date: d2, items: [{ id: set.id, name: set.name, price: set.price, qty: 9, opts: { nb: nb1 } }] });
      return { ids: r, nb1, nb2, setName: itemDisplayName(set), o1: optsText({ nb: nb1 }, set), o2: optsText({ nb: nb2 }, set) };
    });
    const ids = seed.ids;
    const det = async (id) => { await pg.evaluate((id) => { if (typeof closeUiSheets === 'function') closeUiSheets(); openDetail(id); }, id); await pg.waitForTimeout(200); };
    // B2
    await det(ids.q);
    let r = await pg.evaluate(() => ({ chips: [...document.querySelectorAll('.quick-fees .chip')].map(c => ({ t: c.innerText.trim(), h: Math.round(c.getBoundingClientRect().height) })), last: (document.querySelector('.last-fee-hint') || {}).innerText, v: document.getElementById('feeEdit').value }));
    chk(r.chips.map(c => c.t).join('|') === 'RM 5|RM 7|RM 9|RM 11|' + (BM ? 'Lain-lain' : 'Other') && r.chips.every(c => c.h <= 42), 'quick fee chips', r.chips.map(c => c.t));
    chk(r.last === (BM ? 'Caj terakhir kawasan ini: RM 9.00' : 'Last fee for this area: RM 9.00') && r.v === '', 'last area fee hint (most recent, case/trim-insensitive)', r.last);
    await pg.evaluate(() => document.querySelector('.quote-box').scrollIntoView({ block: 'center' }));
    if (out) await pg.screenshot({ path: out + 'b2-quote-' + lang + '-' + w + '.png' });
    await pg.click('[data-quick-fee="7"]');
    chk(await pg.inputValue('#feeEdit') === '7', 'tap RM7 fills 7');
    await pg.click('.quick-fees [data-quick-fee="other"]');
    chk(await pg.inputValue('#feeEdit') === '' && await pg.evaluate(() => document.activeElement.id === 'feeEdit'), 'Lain-lain clears + focus');
    await pg.click('.last-fee-hint');
    chk(await pg.inputValue('#feeEdit') === '9', 'tap last fee fills 9');
    await det(ids.q2);
    chk(await pg.evaluate(() => !document.querySelector('.last-fee-hint')), 'no hint for new area');
    await det(ids.hsah);
    r = await pg.evaluate(() => ({ v: document.getElementById('feeEdit').value, hint: !!document.querySelector('.fixed-fee-hint'), chips: document.querySelectorAll('.quick-fees .chip').length }));
    chk(r.v === '11' && r.hint && r.chips === 5, 'HSAH prefill priority + chips present', r);
    // settings edit
    await pg.evaluate(() => { closeUiSheets(); showView('settings'); }); await pg.waitForTimeout(200);
    await pg.fill('#quickFeesField', 'RM4, 6 ,8.5, 6, abc');
    pg.once('dialog', d => d.accept());
    await pg.click('[data-save-price]'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => ({ s: S().quickFees, field: document.getElementById('quickFeesField').value }));
    chk(JSON.stringify(r.s) === '[4,6,8.5]' && r.field === '4, 6, 8.5', 'settings quickFees saved', r);
    await det(ids.q);
    r = await pg.evaluate(() => [...document.querySelectorAll('.quick-fees .chip')].map(c => c.innerText.trim()));
    chk(r.join('|') === 'RM 4|RM 6|RM 8.50|' + (BM ? 'Lain-lain' : 'Other'), 'quote chips follow settings', r);
    // B3
    await pg.evaluate(() => { closeUiSheets(); showView('dash'); }); await pg.waitForTimeout(200);
    await pg.click('[data-go="cook"]'); await pg.waitForTimeout(250);
    r = await pg.evaluate(() => ({ title: document.getElementById('pageTitle').innerText, date: document.getElementById('cookDate').value, tom: addDaysISO(todayISO(), 1), items: [...document.querySelectorAll('.cook-item')].map(c => ({ name: c.querySelector('.cook-row strong').innerText, qty: c.querySelector('.cook-row .cook-qty').innerText, opts: [...c.querySelectorAll('.cook-opts li')].map(li => li.innerText.replace(/\n/g, ' ')), notes: [...c.querySelectorAll('.cook-notes p')].map(p => p.innerText) })), head: document.querySelector('.cook-head .hint').innerText }));
    chk(r.title === (BM ? 'Senarai Masak' : 'Cooking List') && r.date === r.tom, 'cook view via dashboard, default tomorrow', { t: r.title, d: r.date });
    const it = r.items[0] || {};
    chk(r.items.length === 1 && it.qty === '× 6', 'total 6 (2+3+1; excludes awaiting/cancelled/other date)', r.items);
    chk(it.opts && it.opts.some(x => x.startsWith(seed.o1) && x.endsWith('× 3')) && it.opts.some(x => x.startsWith(seed.o2) && x.endsWith('× 3')), 'option breakdown', it.opts);
    chk(it.notes && it.notes.length === 1 && /kurang pedas \(× 2 · P c1\)/.test(it.notes[0]), 'item note', it.notes);
    chk(/3/.test(r.head), 'order count 3', r.head);
    if (out) await pg.screenshot({ path: out + 'b2-cook-' + lang + '-' + w + '.png', fullPage: true });
    await pg.fill('#cookDate', await pg.evaluate(() => addDaysISO(todayISO(), 2))); await pg.dispatchEvent('#cookDate', 'change'); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => [...document.querySelectorAll('.cook-item .cook-row .cook-qty')].map(x => x.innerText));
    chk(r.join() === '× 9', 'change date -> d+2 total 9', r);
    await pg.evaluate(() => document.getElementById('openDrawer').click()); await pg.waitForTimeout(200);
    chk(await pg.evaluate(() => !!document.querySelector('#drawerNav [data-view="cook"].on')), 'drawer item active');
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
var page;
