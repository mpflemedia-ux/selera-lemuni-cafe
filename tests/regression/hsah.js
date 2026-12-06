// Regression: Alamat HSAH, caj tetap RM 11 (customer + owner).
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/hsah.js http://127.0.0.1:8765/ [screenshot-dir/]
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
    const onErr = (p) => { p.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); };
    onErr(pg);
    await pg.goto(base + 'index.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    // simulate slc_settings holding only Puteri Ayu (old shape, no address_parts)
    await pg.evaluate(() => {
      S().quickLocations = [{ id: 'puteri-ayu', name: 'Puteri Ayu Maternity Centre', address: 'Puteri Ayu Maternity Centre, 10, Lorong 17, Taman Patani Jaya, 08000 Sungai Petani, Kedah', lat: 5.631892, lng: 100.488667, askRoom: true }];
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const el = document.getElementById('orderDate'); el.value = d; el.dispatchEvent(new Event('change'));
      const set = S().menu.find(m => m.hasNB);
      addLine(set, { nb: S().options.nb.defaults }, '');
      showConfirm();
    });
    await pg.waitForTimeout(400);
    const food = await pg.evaluate(() => money(foodTotal(gatherOrder())));
    const foodN = await pg.evaluate(() => foodTotal(gatherOrder()));
    const q = await pg.evaluate(() => {
      const f = document.getElementById('cAddrForm');
      return { text: f.innerText.slice(0, 200), lbl: !!f.querySelector('.addr-quick-lbl'), chips: [...f.querySelectorAll('[data-addr-quick]')].map(c => ({ id: c.getAttribute('data-addr-quick'), t: c.innerText.trim(), h: Math.round(c.getBoundingClientRect().height), w: Math.round(c.getBoundingClientRect().width), fit: c.scrollWidth <= c.clientWidth + 1 })) };
    });
    chk(!q.lbl && !/Lokasi pantas|Quick location/i.test(q.text), 'no quick label');
    chk(q.chips.map(c => c.id).join() === 'puteri-ayu,hsah', 'HSAH shows even with settings = Puteri Ayu only', q.chips.map(c => c.id));
    chk(q.chips.every(c => c.fit && c.h <= 42), 'chips one line', q.chips.map(c => c.h + 'x' + c.w));
    await pg.fill('#custName', 'Puan Hsah'); await pg.fill('#custPhone', '012-3456789');
    await pg.click('[data-addr-quick="hsah"]'); await pg.waitForTimeout(200);
    let st = await pg.evaluate(() => ({ parts: AddrForm.read('c').parts, roomVis: !document.getElementById('cAddrRoomWrap').hidden, roomLbl: document.getElementById('cAddrRoomLbl').innerText, sum: document.getElementById('confirmSummary').innerText, note: !!document.querySelector('.fee-later-note') }));
    chk(st.parts.no === 'Hospital Sultan Abdul Halim' && st.parts.jalan === 'Jalan Lencongan Timur' && st.parts.taman === 'Bandar Amanjaya' && st.parts.poskod === '08000', 'HSAH address filled', st.parts);
    chk(st.roomVis && st.roomLbl === (BM ? 'No. wad / katil' : 'Ward / bed no.'), 'ward/bed field', st.roomLbl);
    const feeLine = BM ? 'Caj penghantaran: RM 11.00 (kadar tetap Hospital Sultan Abdul Halim)' : 'Delivery fee: RM 11.00 (fixed rate Hospital Sultan Abdul Halim)';
    const totLbl = BM ? 'Jumlah' : 'Total';
    const grand = await pg.evaluate((n) => money(n + 11), foodN);
    chk(st.sum.includes(feeLine) && st.sum.replace(/\s+/g, ' ').includes(totLbl + ' ' + grand) && !st.note, 'summary RM 11 + total ' + grand, st.sum.split('\n').slice(-3));
    await pg.fill('#cAddrRoom', 'Wad 5A / Katil 12');
    if (out) await pg.screenshot({ path: out + 'hsah-confirm-' + lang + '-' + w + '.png', fullPage: true });
    // edit address -> back to note
    await pg.fill('#cAddrJalan', 'Jalan Lain'); await pg.waitForTimeout(150);
    st = await pg.evaluate(() => ({ sum: document.getElementById('confirmSummary').innerText, note: !!document.querySelector('.fee-later-note'), fixed: AddrForm.activeFixed('c') }));
    chk(st.note && !/11\.00/.test(st.sum) && !st.fixed, 'edited address -> normal note', st.sum.split('\n').slice(-1));
    // edit bandar only also drops it
    await pg.click('[data-addr-quick="hsah"]'); await pg.fill('#cAddrBandar', 'Kuala Muda'); await pg.waitForTimeout(150);
    chk(await pg.evaluate(() => !!document.querySelector('.fee-later-note')), 'edited bandar -> normal note');
    // re-select & submit
    await pg.click('[data-addr-quick="hsah"]'); await pg.fill('#cAddrRoom', 'Wad 5A / Katil 12'); await pg.waitForTimeout(150);
    await pg.evaluate(() => document.getElementById('submitOrder').click());
    await pg.waitForTimeout(900);
    const th = await pg.evaluate(() => ({ wa: decodeURIComponent((document.getElementById('thanksWa') || {}).href || ''), last: DataAPI.listOrders().find(o => o.name === 'Puan Hsah') }));
    chk(th.last && th.last.status === 'awaiting_quote' && th.last.quickLocId === 'hsah' && th.last.quotedFeeHint === 11, 'order saved awaiting_quote + quick_loc_id/hint', th.last && { s: th.last.status, q: th.last.quickLocId, h: th.last.quotedFeeHint });
    const wa = th.wa.split('text=').pop();
    chk(wa.includes('Caj penghantaran (kadar tetap): RM 11.00') && wa.includes('*Jumlah: ' + grand + '*') && !wa.includes('akan dimaklumkan') && wa.includes('No. wad / katil: Wad 5A / Katil 12'), 'WhatsApp HSAH text');
    if (lang === 'ms' && w === 390) console.log('WA:\n' + wa);
    // owner side
    const op = await ctx.newPage(); onErr(op);
    await op.goto(base + 'owner.html', { waitUntil: 'load' }); await op.waitForTimeout(1200);
    const ids = await op.evaluate(async () => { await DataAPI.init(); const L = DataAPI.listOrders(); return { h: (L.find(o => o.name === 'Puan Hsah') || {}).id, a: (L.find(o => o.name === 'Puan Ayu') || {}).id }; });
    await op.evaluate((id) => openDetail(id), ids.h); await op.waitForTimeout(250);
    const ob = await op.evaluate(() => ({ v: (document.getElementById('feeEdit') || {}).value, hint: (document.querySelector('.fixed-fee-hint') || {}).innerText, btn: !!document.getElementById('sendQuote') }));
    chk(ob.v === '11' && ob.hint === (BM ? 'Kadar tetap Hospital Sultan Abdul Halim' : 'Fixed rate Hospital Sultan Abdul Halim') && ob.btn, 'owner fee box 11 + hint', ob);
    await op.evaluate(() => document.querySelector('.quote-box').scrollIntoView({ block: 'center' }));
    if (out) await op.screenshot({ path: out + 'hsah-owner-' + lang + '-' + w + '.png' });
    // owner can change & send quote
    await op.evaluate((id) => { closeUiSheets(); openDetail(id); }, ids.h); await op.fill('#feeEdit', '12');
    await op.evaluate(() => { const m = document.getElementById('confirmModal'); if (m && m.classList.contains('open')) { const c = [...m.querySelectorAll('button')].find(b => /Batal|Cancel/i.test(b.innerText)); if (c) c.click(); } });
    await op.waitForTimeout(200);
    const [popup] = await Promise.all([ctx.waitForEvent('page', { timeout: 4000 }).catch(() => null), op.click('#sendQuote')]);
    await op.waitForTimeout(500); if (popup) await popup.close().catch(() => {});
    const after = await op.evaluate((id) => { const x = DataAPI.getOrder(id); return { s: x.status, fee: x.deliveryFee }; }, ids.h);
    chk(after.s === 'awaiting_payment' && Number(after.fee) === 12, 'owner changed fee 12 + quote sent', after);
    await op.close();
    // payload built for live submit
    const pl = await pg.evaluate(() => { const o = Object.assign({}, gatherOrder()); return { q: o.quickLocId, h: o.quotedFeeHint }; });
    // Puteri Ayu: no fixed fee
    await pg.goto(base + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1200);
    await pg.evaluate(() => { let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const el = document.getElementById('orderDate'); el.value = d; el.dispatchEvent(new Event('change'));
      const orig = DataAPI.submitCustomerOrder; DataAPI.submitCustomerOrder = (o) => { o.id = 'sl_test_' + Math.random().toString(36).slice(2); return orig(o); };
      addLine(S().menu.find(m => m.hasNB), { nb: S().options.nb.defaults }, ''); showConfirm(); });
    await pg.waitForTimeout(300);
    await pg.evaluate(() => { document.getElementById('custName').value = 'Puan Ayu'; document.getElementById('custPhone').value = '012-3456780'; });
    await pg.click('[data-addr-quick="puteri-ayu"]'); await pg.waitForTimeout(150);
    st = await pg.evaluate(() => ({ parts: AddrForm.read('c').parts, roomLbl: document.getElementById('cAddrRoomLbl').innerText, note: !!document.querySelector('.fee-later-note'), fixed: !!document.querySelector('.fixed-fee-line') }));
    chk(st.parts.no === '10' && st.note && !st.fixed && st.roomLbl === (BM ? 'No. bilik' : 'Room no.'), 'Puteri Ayu as before', st);
    await pg.fill('#cAddrRoom', '3');
    await pg.evaluate(() => document.getElementById('submitOrder').click()); await pg.waitForTimeout(900);
    const pa = await pg.evaluate(() => ({ wa: decodeURIComponent((document.getElementById('thanksWa') || {}).href || ''), last: DataAPI.listOrders().find(o => o.name === 'Puan Ayu') }));
    chk(pa.last && pa.last.quotedFeeHint == null && pa.wa.includes('(Caj penghantaran akan dimaklumkan oleh Kak Nur)') && pa.wa.includes('No. bilik: 3'), 'Puteri Ayu WA unchanged', pa.last && { q: pa.last.quickLocId, h: pa.last.quotedFeeHint });
    { const op = await ctx.newPage(); onErr(op);
    await op.goto(base + 'owner.html', { waitUntil: 'load' }); await op.waitForTimeout(1200);
    const ids = await op.evaluate(async () => { await DataAPI.init(); const L = DataAPI.listOrders(); return { a: (L.find(o => o.name === 'Puan Ayu') || {}).id }; });
    await op.evaluate((id) => { closeUiSheets(); openDetail(id); }, ids.a); await op.waitForTimeout(250);
    const oa = await op.evaluate(() => ({ v: (document.getElementById('feeEdit') || {}).value, hint: !!document.querySelector('.fixed-fee-hint') }));
    chk(oa.v === '' && !oa.hint, 'owner Puteri Ayu fee empty', oa);
    await op.close(); }
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
