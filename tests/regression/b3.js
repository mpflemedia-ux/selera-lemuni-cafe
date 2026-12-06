// Regression: Cut-off 6 petang, simpan maklumat pelanggan (HSAH), telefon, tetapan cut-off owner.
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/b3.js http://127.0.0.1:8765/ [screenshot-dir/]
// Local mode only: Supabase is blocked, fake owner session, fake customers/phones. Exit code 1 on any FAIL.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const base = process.argv[2] || 'http://127.0.0.1:8765/';
  const out = process.argv[3] || ''; // optional screenshot dir (ends with /)
  let fails = 0;
  const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
  const T1930 = new Date('2026-12-07T09:30:00Z'), T2030 = new Date('2026-12-07T10:30:00Z'); // Mon KL 17:30 / 18:30
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    const BM = lang === 'ms';
    console.log(lang, w);
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } });
    await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
    const errs = [];
    const onErr = (p) => { p.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); }); p.on('pageerror', e => errs.push('PAGEERR ' + e.message)); };
    // ---- B8 cutoff
    let pg = await ctx.newPage(); onErr(pg);
    await pg.clock.setFixedTime(T1930);
    await pg.goto(base + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
    let r = await pg.evaluate(() => ({ tom: addDaysISO(todayISO(), 1), ok: isDateOrderable(addDaysISO(todayISO(), 1)), hint: !document.getElementById('cutoffHint').hidden, bom: typeof buildOrderMessage }));
    chk(r.tom === '2026-12-08' && r.ok && !r.hint, '17:30 KL: tomorrow open, no hint', r);
    chk(r.bom === 'undefined', 'buildOrderMessage removed');
    await pg.close();
    pg = await ctx.newPage(); onErr(pg);
    await pg.clock.setFixedTime(T2030);
    await pg.goto(base + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
    const hintTxt = BM ? 'Tempahan untuk esok ditutup selepas 6.00 petang.' : 'Orders for tomorrow close after 6.00 pm.';
    r = await pg.evaluate(() => ({ ok: isDateOrderable('2026-12-08'), ok2: isDateOrderable('2026-12-09'), hint: document.getElementById('cutoffHint').hidden ? null : document.getElementById('cutoffHint').innerText }));
    chk(!r.ok && r.ok2 && r.hint === hintTxt, '18:30 KL: tomorrow closed + hint', r);
    await pg.click('#orderDateBtn'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => ({ dis: (document.querySelector('[data-iso="2026-12-08"]') || {}).disabled, foot: document.getElementById('dateCalFoot').hidden ? null : document.getElementById('dateCalFoot').innerText }));
    chk(r.dis === true && r.foot === hintTxt, 'DateCal tomorrow disabled + foot hint', r);
    if (out) await pg.screenshot({ path: out + 'b3-cal-' + lang + '-' + w + '.png' });
    await pg.close();
    // ---- B5 phone + B4 saved details (normal clock)
    pg = await ctx.newPage(); onErr(pg);
    await pg.goto(base + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
    r = await pg.evaluate(() => ['012-3456789', '0123456789', '012 345 6789', '011-23456789', '01123456789', '60123456789', '+60 12-345 6789', '6011-2345 6789', '012-345678', '011-2345678', '0198765432', '03-12345678', '0101234567', 'abc', ''].map(x => [x, normalizeMyPhone(x)]));
    const exp = { '012-3456789': '60123456789', '0123456789': '60123456789', '012 345 6789': '60123456789', '011-23456789': '601123456789', '01123456789': '601123456789', '60123456789': '60123456789', '+60 12-345 6789': '60123456789', '6011-2345 6789': '601123456789', '012-345678': '', '011-2345678': '', '0198765432': '60198765432', '03-12345678': '', '0101234567': '60101234567', 'abc': '', '': '' };
    chk(r.every(([x, v]) => exp[x] === v), 'normalizeMyPhone cases', r.filter(([x, v]) => exp[x] !== v));
    const setup = async () => pg.evaluate(() => {
      const orig = DataAPI.submitCustomerOrder; if (!DataAPI._wrapped) { DataAPI._wrapped = 1; DataAPI.submitCustomerOrder = (o) => { o.id = 'sl_b3_' + Math.random().toString(36).slice(2); return orig(o); }; }
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const el = document.getElementById('orderDate'); el.value = d; el.dispatchEvent(new Event('change'));
      addLine(S().menu.find(m => m.hasNB), { nb: S().options.nb.defaults }, ''); showConfirm(); });
    await setup(); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => !document.getElementById('clearCust').hidden);
    chk(!r, 'no saved details -> Kosongkan hidden');
    await pg.fill('#custName', 'Puan Tiga'); await pg.fill('#custPhone', '012-345');
    await pg.click('[data-addr-quick="hsah"]'); await pg.fill('#cAddrRoom', 'Wad 3 / Katil 7');
    await pg.evaluate(() => document.getElementById('submitOrder').click()); await pg.waitForTimeout(400);
    r = await pg.evaluate(() => ({ err: document.getElementById('formError').innerText, thanks: !document.getElementById('view-thanks').classList.contains('hidden') }));
    chk(!r.thanks && r.err === (BM ? 'Nombor telefon tidak sah. Contoh: 012-3456789 atau 011-23456789.' : 'Invalid phone number. Example: 012-3456789 or 011-23456789.'), 'invalid phone blocked', r);
    await pg.fill('#custPhone', '012 345 6789');
    await pg.evaluate(() => document.getElementById('submitOrder').click()); await pg.waitForTimeout(900);
    r = await pg.evaluate(() => ({ thanks: !document.getElementById('view-thanks').classList.contains('hidden'), o: DataAPI.listOrders().find(o => o.name === 'Puan Tiga'), saved: JSON.parse(localStorage.getItem('slc-customer-details') || 'null') }));
    chk(r.thanks && r.o && r.o.phone === '60123456789', 'order phone normalised 60123456789', r.o && r.o.phone);
    chk(r.saved && r.saved.phone === '60123456789' && r.saved.room === 'Wad 3 / Katil 7' && r.saved.quickLocId === 'hsah' && r.saved.addressParts.no === 'Hospital Sultan Abdul Halim', 'saved locally after success', r.saved);
    await pg.close();
    pg = await ctx.newPage(); onErr(pg);
    await pg.goto(base + 'index.html', { waitUntil: 'load' }); await pg.waitForTimeout(1000);
    await setup(); await pg.waitForTimeout(400);
    r = await pg.evaluate(() => ({ name: document.getElementById('custName').value, phone: document.getElementById('custPhone').value, parts: AddrForm.read('c').parts, roomVis: !document.getElementById('cAddrRoomWrap').hidden, room: document.getElementById('cAddrRoom').value, roomLbl: document.getElementById('cAddrRoomLbl').innerText, fixed: !!document.querySelector('.fixed-fee-line'), chipOn: !!document.querySelector('[data-addr-quick="hsah"].on'), clear: !document.getElementById('clearCust').hidden, clearTxt: document.getElementById('clearCust').innerText }));
    chk(r.name === 'Puan Tiga' && r.phone === '012-3456789', 'autofill name + phone', { n: r.name, p: r.phone });
    chk(r.parts.no === 'Hospital Sultan Abdul Halim' && r.chipOn && r.roomVis && r.room === 'Wad 3 / Katil 7' && r.roomLbl === (BM ? 'No. wad / katil' : 'Ward / bed no.'), 'autofill HSAH = same as tapping (chip, ward)', r);
    chk(r.fixed, 'autofill HSAH -> fixed fee RM 11 in summary');
    chk(r.clear && r.clearTxt === (BM ? 'Kosongkan Maklumat' : 'Clear Details'), 'Kosongkan button shown', r.clearTxt);
    await pg.evaluate(() => document.getElementById('custInfoLabel').scrollIntoView({ block: 'start' }));
    if (out) await pg.screenshot({ path: out + 'b3-autofill-' + lang + '-' + w + '.png' });
    await pg.click('#clearCust'); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => ({ name: document.getElementById('custName').value, phone: document.getElementById('custPhone').value, parts: AddrForm.read('c').parts, roomVis: !document.getElementById('cAddrRoomWrap').hidden, note: !!document.querySelector('.fee-later-note'), key: localStorage.getItem('slc-customer-details'), clear: !document.getElementById('clearCust').hidden }));
    chk(r.name === '' && r.phone === '' && r.parts.no === '' && !r.roomVis && r.note && r.key === null && !r.clear, 'Kosongkan clears all', r);
    await pg.close();
    // ---- owner: manual phone, distance null, settings cutoff
    pg = await ctx.newPage(); onErr(pg);
    // Robust owner steps: wait for the unlocked app (not a fixed sleep), accept every dialog, and give each
    // evaluate a deadline so a stuck step fails with a message instead of hanging until `timeout` kills the run.
    pg.on('dialog', d => d.accept().catch(() => {}));
    const ev = (fn, arg, label) => Promise.race([pg.evaluate(fn, arg), new Promise((_, rej) => setTimeout(() => rej(new Error('b3 step timed out: ' + label)), 15000))]);
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForFunction(() => typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden'), null, { timeout: 15000 });
    await ev(() => { const m = document.getElementById('confirmModal'); if (m && m.classList.contains('open')) document.getElementById('confirmNo').click(); }, null, 'close confirm modal');
    await ev(() => DataAPI.init(), null, 'DataAPI.init');
    await ev(() => showView('settings'), null, 'open settings');
    await pg.waitForSelector('#cutoffTime', { timeout: 15000 });
    r = await pg.inputValue('#cutoffTime');
    chk(r === '18:00', 'Tetapan cutoff default 18:00', r);
    await pg.fill('#cutoffTime', '19:30');
    await pg.click('[data-save-dates]'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => ({ t: S().cutoffTime, h: S().cutoffHour, lbl: cutoffTimeLabel('ms'), lblEn: cutoffTimeLabel('en') }));
    chk(r.t === '19:30' && r.h === 20 && r.lbl === '7.30 malam' && r.lblEn === '7.30 pm', 'save cutoff 19:30 (hour 20 for older readers)', r);
    await pg.evaluate(() => { showView('add'); });
    await pg.fill('#mName', 'Manual B3'); await pg.fill('#mPhone', '03-1234567');
    await pg.click('[data-addr-quick="puteri-ayu"]'); await pg.fill('#mAddrRoom', '2');
    const tomISO = await pg.evaluate(() => addDaysISO(todayISO(), 1));
    await pg.evaluate((d) => { document.getElementById('mDate').value = d; addManualLine(S().menu.find(m => m.id === 17), {}, ''); }, tomISO);
    await pg.click('#miSticky button[type=submit]'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => document.getElementById('addErr').innerText);
    chk(r === (BM ? 'Nombor telefon tidak sah. Contoh: 012-3456789 atau 011-23456789.' : 'Invalid phone number. Example: 012-3456789 or 011-23456789.'), 'owner manual invalid phone', r);
    await pg.fill('#mPhone', '+60 11-2345 6789');
    await pg.click('#miSticky button[type=submit]'); await pg.waitForTimeout(700);
    r = await pg.evaluate(() => { const x = DataAPI.listOrders().find(o => o.name === 'Manual B3'); return x && { phone: x.phone, km: x.distanceKm, src: x.distanceSource, date: x.date }; });
    chk(r && r.phone === '601123456789' && r.km === null && !r.src && r.date === tomISO, 'owner manual: normalised phone, distanceKm null, tomorrow allowed', r);
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
