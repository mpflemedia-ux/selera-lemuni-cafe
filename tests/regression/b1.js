// Regression: Batal pesanan (sebab, amaran refund) + Ingatkan Bayaran (owner).
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/b1.js http://127.0.0.1:8765/ [screenshot-dir/]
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
    await ctx.route(/wa\.me|api\.whatsapp/, r => r.fulfill({ status: 200, body: 'wa' }));
    await ctx.addInitScript((l) => { try { (function(){var b=function(o){return btoa(JSON.stringify(o)).replace(/=+$/,'').replace(/\+/g,'-').replace(/\//g,'_');};var exp=Math.floor(Date.now()/1000)+86400;localStorage.setItem('slc-owner-auth',JSON.stringify({access_token:b({alg:'HS256'})+'.'+b({sub:'u1',role:'authenticated',exp:exp,aud:'authenticated'})+'.fake',token_type:'bearer',expires_in:86400,expires_at:exp,refresh_token:'fake',user:{id:'u1',aud:'authenticated',role:'authenticated',email:'x@y.z',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}));var iv=setInterval(function(){try{if(typeof DataAPI!=='undefined'&&document.getElementById('app')&&!document.getElementById('app').classList.contains('hidden')){DataAPI._backend='local';DataAPI._ownerLive=false;clearInterval(iv);}}catch(e){}},5);})(); localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('console', m => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED/i.test(m.text())) errs.push(m.text()); });
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message));
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    await pg.evaluate(() => { const m = document.getElementById('confirmModal'); if (m.classList.contains('open')) document.getElementById('confirmNo').click(); });
    const ids = await pg.evaluate(async () => {
      await DataAPI.init();
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const set = S().menu.find(m => m.hasNB);
      const r = {}; let n = 0;
      const now = Date.now(), iso = (h) => new Date(now - h * 3600000).toISOString();
      const mk = async (key, st, extra) => {
        const o = Object.assign({ id: 'sl_b1_' + key, mcoreOrderId: 'b1' + (++n), name: 'Puan ' + key, phone: '0123456789', type: 'delivery', mode: 'set', date: d, slot: '1013', status: st, deliveryFee: 6,
          items: [{ id: set.id, name: set.name, price: set.price, qty: 2, opts: { nb: 'Nasi Putih' } }], address: 'x' }, extra || {});
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, o); DataAPI.upsertOrder(saved); r[key] = saved.id;
      };
      await mk('quote', 'awaiting_quote', { deliveryFee: 0, statusHistory: [{ status: 'awaiting_quote', at: iso(1) }] });
      await mk('pay', 'awaiting_payment', { statusHistory: [{ status: 'awaiting_quote', at: iso(5) }, { status: 'awaiting_payment', at: iso(3.2) }] });
      await mk('manual', 'awaiting_payment', { statusHistory: [{ status: 'awaiting_payment', at: iso(2) }] });
      await mk('paid', 'payment_confirmed', { paid: true, payments: [{ amount: 30, method: 'duitnow', at: iso(1) }] });
      await mk('other', 'awaiting_payment', {});
      return r;
    });
    const popupUrl = async (fn) => {
      const p = ctx.waitForEvent('page', { timeout: 5000 }).catch(() => null);
      await fn();
      const pop = await p; if (!pop) return '(no popup)';
      for (let i = 0; i < 20 && !/wa\.me|whatsapp/.test(pop.url()); i++) await pop.waitForTimeout(100);
      const u = pop.url(); await pop.close().catch(() => {}); return decodeURIComponent(u.split('text=')[1] || u);
    };
    const det = async (id) => { await pg.evaluate((id) => { if (typeof closeUiSheets === 'function') closeUiSheets(); openDetail(id); }, id); await pg.waitForTimeout(200); };
    // B7
    await det(ids.pay);
    let r = await pg.evaluate(() => { const a = document.getElementById('waRemind'); return a && { t: a.innerText.trim(), msg: decodeURIComponent(a.href.split('text=')[1]), hint: (document.querySelector('.remind-hint') || {}).innerText, fit: a.scrollWidth <= a.clientWidth + 1 }; });
    const tot = await pg.evaluate((id) => money(orderBalance(DataAPI.getOrder(id))), ids.pay);
    const turl = await pg.evaluate((id) => trackUrl(DataAPI.getOrder(id)), ids.pay);
    const no = await pg.evaluate((id) => waOrderNo(DataAPI.getOrder(id)), ids.pay);
    const expMsg = 'Salam Puan pay,\n\nSekadar peringatan, pesanan ' + no + ' masih menunggu bayaran.\n*Jumlah: ' + tot + '*\n\nSila buat pembayaran melalui link ini:\n' + turl + '\n\nTerima kasih.\nKak Nur';
    chk(r && r.t === (BM ? 'Ingatkan Bayaran' : 'Remind Payment') && r.fit, 'remind button', r && r.t);
    chk(r && r.msg === expMsg, 'remind WA text', r && r.msg);
    chk(r && r.hint === (BM ? 'Sebut harga dihantar 3 jam lalu' : 'Quote sent 3 hours ago'), 'remind hint', r && r.hint);
    await pg.evaluate(() => document.getElementById('waRemind').scrollIntoView({ block: 'center' }));
    if (out) await pg.screenshot({ path: out + 'b1-remind-' + lang + '-' + w + '.png' });
    await det(ids.manual);
    r = await pg.evaluate(() => ({ btn: !!document.getElementById('waRemind'), hint: !!document.querySelector('.remind-hint') }));
    chk(r.btn && !r.hint, 'manual order: remind, no quote hint', r);
    for (const k of ['quote', 'paid']) { await det(ids[k]); chk(!(await pg.evaluate(() => !!document.getElementById('waRemind'))), 'no remind on ' + k); }
    // B1 cancel awaiting_quote, Pelanggan batal
    await det(ids.quote);
    await pg.click('#cancelOrder'); await pg.waitForTimeout(150);
    r = await pg.evaluate(() => ({ cancelOpen: document.getElementById('cancelModal').classList.contains('open'), confirmOpen: document.getElementById('confirmModal').classList.contains('open'), chips: [...document.querySelectorAll('#cancelReasons .chip')].map(c => ({ t: c.innerText, h: Math.round(c.getBoundingClientRect().height) })) }));
    chk(r.cancelOpen && !r.confirmOpen && r.chips.length === 4 && r.chips.every(c => c.h <= 42), 'quote: modal direct, 4 reasons one line', r.chips.map(c => c.t));
    if (out) await pg.screenshot({ path: out + 'b1-cancel-modal-' + lang + '-' + w + '.png' });
    await pg.click('#cancelYes');
    chk(await pg.evaluate(() => document.getElementById('cancelErr').innerText.length > 0), 'no reason -> error');
    await pg.click('[data-cancel-reason="customer"]');
    const qno = await pg.evaluate((id) => waOrderNo(DataAPI.getOrder(id)), ids.quote);
    let msg = await popupUrl(() => pg.click('#cancelYes'));
    await pg.waitForTimeout(300);
    let o = await pg.evaluate((id) => { const x = DataAPI.getOrder(id); return { s: x.status, reason: x.cancelReason }; }, ids.quote);
    chk(o.s === 'cancelled' && o.reason === 'Pelanggan batal', 'quote cancelled', o);
    chk(msg === 'Salam Puan quote,\n\nMohon maaf, pesanan ' + qno + ' telah dibatalkan.\nSebab: Pelanggan batal\n\nJika ada sebarang pertanyaan, boleh balas mesej ini.\nTerima kasih.\nKak Nur', 'cancel WA text', msg);
    r = await pg.evaluate(() => ({ btn: !!document.getElementById('cancelOrder'), pill: [...document.querySelectorAll('#detailBody .spill')].map(s => s.innerText) }));
    chk(!r.btn, 'cancelled: no Batal button', r);
    // Lain-lain on 'other'
    await det(ids.other); await pg.click('#cancelOrder'); await pg.waitForTimeout(100);
    await pg.click('[data-cancel-reason="other"]'); await pg.fill('#cancelOther', 'x'); await pg.click('#cancelYes');
    chk(await pg.evaluate(() => /2/.test(document.getElementById('cancelErr').innerText)), 'other 1 char -> error');
    await pg.fill('#cancelOther', 'Alamat tak dapat dikesan');
    msg = await popupUrl(() => pg.click('#cancelYes')); await pg.waitForTimeout(200);
    o = await pg.evaluate((id) => DataAPI.getOrder(id).cancelReason, ids.other);
    chk(o === 'Alamat tak dapat dikesan' && msg.includes('Sebab: Alamat tak dapat dikesan'), 'other reason saved + WA', o);
    // paid -> refund warning first
    await det(ids.paid); await pg.click('#cancelOrder'); await pg.waitForTimeout(150);
    r = await pg.evaluate(() => ({ confirm: document.getElementById('confirmModal').classList.contains('open'), msg: document.getElementById('confirmMsg').innerText, cancel: document.getElementById('cancelModal').classList.contains('open') }));
    chk(r.confirm && !r.cancel && r.msg === (BM ? 'Bayaran perlu dipulangkan secara manual kepada pelanggan. Teruskan batal?' : 'The payment must be refunded to the customer manually. Continue cancelling?'), 'paid: refund warning', r.msg);
    if (out) await pg.screenshot({ path: out + 'b1-refund-' + lang + '-' + w + '.png' });
    await pg.click('#confirmYes'); await pg.waitForTimeout(150);
    chk(await pg.evaluate(() => document.getElementById('cancelModal').classList.contains('open')), 'continue -> reason modal');
    await pg.click('[data-cancel-reason="stock"]');
    msg = await popupUrl(() => pg.click('#cancelYes')); await pg.waitForTimeout(200);
    o = await pg.evaluate((id) => { const x = DataAPI.getOrder(id); return { s: x.status, r: x.cancelReason }; }, ids.paid);
    chk(o.s === 'cancelled' && o.r === 'Stok habis' && msg.includes('Sebab: Stok habis'), 'paid cancelled stok habis', o);
    // exclusions
    r = await pg.evaluate((ids) => {
      const L = DataAPI.listOrders();
      return { quoteCnt: L.filter(o => isQuotePending(o)).length, cancelledBalance: [ids.quote, ids.other, ids.paid].map(id => orderBalance(DataAPI.getOrder(id))) };
    }, ids);
    chk(r.quoteCnt === 0 && r.cancelledBalance.every(v => v === 0), 'cancelled excluded from quote count + unpaid', r);
    await pg.evaluate(() => { closeUiSheets(); showView('calendar'); }); await pg.waitForTimeout(200);
    const calCount = await pg.evaluate((ids) => { const d = DataAPI.getOrder(ids.pay).date; const c = document.querySelector('[data-iso="' + d + '"] small'); return c ? c.innerText : '0'; }, ids);
    chk(calCount === '2', 'calendar count excludes 3 cancelled (2 left)', calCount);
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
