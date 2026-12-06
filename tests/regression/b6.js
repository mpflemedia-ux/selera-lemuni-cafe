// Regression: Edit item pesanan owner (B6).
// Usage: serve the repo root (python3 -m http.server 8765 --bind 127.0.0.1), then:
//   node tests/regression/b6.js http://127.0.0.1:8765/ [screenshot-dir/]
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
    await pg.goto(base + 'owner.html', { waitUntil: 'load' });
    await pg.waitForTimeout(1200);
    await pg.evaluate(() => { const m = document.getElementById('confirmModal'); if (m.classList.contains('open')) document.getElementById('confirmNo').click(); });
    const seed = await pg.evaluate(async () => {
      await DataAPI.init();
      const tom = addDaysISO(todayISO(), 1);
      const set = S().menu.find(m => m.hasNB && m.active !== false);
      const simple = S().menu.find(m => !(m.hasNB || m.hasCook || m.hasSayur) && m.active !== false);
      const r = {}; let n = 0;
      const mk = async (key, st, extra) => {
        const o = Object.assign({ id: 'sl_b6_' + key, mcoreOrderId: 'b6' + (++n), name: 'P ' + key, phone: '0123456789', type: 'delivery', mode: 'set', date: tom, slot: '1013', status: st, deliveryFee: 0,
          items: [{ id: set.id, code: set.code, name: set.name, price: set.price, qty: 1, opts: { nb: 'Nasi Putih' } }], address: 'x' }, extra || {});
        const saved = await DataAPI.submitCustomerOrder(o); Object.assign(saved, o); DataAPI.upsertOrder(saved); r[key] = saved.id;
      };
      await mk('q', 'awaiting_quote');
      await mk('p', 'awaiting_payment');
      await mk('pk', 'awaiting_quote', { mode: 'package', days: [{ date: tom }], items: [] });
      return { ids: r, set: { id: set.id, price: set.price }, simple: { id: simple.id, price: simple.price } };
    });
    const ids = seed.ids;
    const det = async (id) => { await pg.evaluate((id) => { closeUiSheets(); openDetail(id); }, id); await pg.waitForTimeout(250); };
    await det(ids.q);
    let r = await pg.evaluate(() => { const b = document.getElementById('editItems'); return b && { t: b.innerText.trim(), h: Math.round(b.getBoundingClientRect().height), hint: (document.querySelector('.items-lock-hint') || {}).innerText, beforeQuote: !!(b.compareDocumentPosition(document.querySelector('.quote-box')) & 4) }; });
    chk(r && r.t === (BM ? 'Edit Item' : 'Edit Items') && r.h <= 48 && r.beforeQuote, 'Edit Item button in awaiting_quote (one line)', r);
    chk(r && r.hint === (BM ? 'Item boleh diubah sebelum sebut harga dihantar. Selepas itu item dikunci.' : 'Items can be changed before the quote is sent. After that they are locked.'), 'lock hint', r && r.hint);
    await pg.evaluate(() => document.getElementById('editItems').scrollIntoView({ block: 'center' }));
    if (out) await pg.screenshot({ path: out + 'b6-detail-' + lang + '-' + w + '.png' });
    await det(ids.p);
    chk(await pg.evaluate(() => !document.getElementById('editItems')), 'no Edit Item in awaiting_payment');
    await det(ids.pk);
    chk(await pg.evaluate(() => !document.getElementById('editItems')), 'no Edit Item for package');
    // open editor
    await det(ids.q);
    await pg.click('#editItems'); await pg.waitForTimeout(300);
    r = await pg.evaluate((s) => ({ vis: !document.getElementById('view-edititems').classList.contains('hidden'), title: document.getElementById('pageTitle').innerText, badge: (document.querySelector('[data-mi-id="' + s.id + '"] .mi-badge') || {}).innerText, tot: document.getElementById('miStickyTotal').innerText, sheet: !!document.querySelector('#detailSheet.open'), save: document.getElementById('saveItems').innerText }), seed.set);
    chk(r.vis && !r.sheet && r.title === (BM ? 'Edit Item' : 'Edit Items') && r.badge === '1' && r.save === (BM ? 'Simpan Item' : 'Save Items'), 'editor opens with current items', r);
    // change: +2 simple, + set via option sheet with note
    await pg.click('[data-mi-inc="' + seed.simple.id + '"]'); await pg.click('[data-mi-inc="' + seed.simple.id + '"]');
    await pg.click('[data-mi-add="' + seed.set.id + '"]'); await pg.waitForTimeout(300);
    await pg.fill('#optNote', 'kurang pedas'); await pg.click('#confirmAdd'); await pg.waitForTimeout(300);
    const expFood = Math.round((seed.set.price * 2 + seed.simple.price * 2) * 100) / 100;
    r = await pg.evaluate(() => document.getElementById('miStickyTotal').innerText);
    chk(/^4 /.test(r) && r.indexOf(expFood.toFixed(2)) >= 0, 'sticky total updates live', r);
    if (out) await pg.screenshot({ path: out + 'b6-editor-' + lang + '-' + w + '.png', fullPage: false });
    // empty-guard: none here. Save (local fallback)
    await pg.click('#saveItems'); await pg.waitForTimeout(500);
    r = await pg.evaluate((id) => { const o = DataAPI.getOrder(id); return { n: o.items.length, qty: o.items.reduce((s, l) => s + l.qty, 0), food: orderTotal(o), st: o.status, note: (o.items.find(l => l.note) || {}).note, sheet: !!document.querySelector('#detailSheet.open'), tot: document.querySelector('#detailBody .total-row').innerText, edit: !!document.getElementById('editItems') }; }, ids.q);
    chk(r.n === 3 && r.qty === 4 && Math.abs(r.food - expFood) < 0.001 && r.st === 'awaiting_quote' && r.note === 'kurang pedas', 'saved items + total recalculated', r);
    chk(r.sheet && r.edit && r.tot.indexOf(expFood.toFixed(2)) >= 0, 'detail + quote box refreshed', r.tot);
    // live path: payload + error mapping
    const live = await pg.evaluate(async (id) => {
      const calls = []; const o = DataAPI.getOrder(id);
      const origLive = DataAPI.live, origSb = DataAPI._sb, origRef = DataAPI.refreshOrders;
      DataAPI.live = () => true; DataAPI.refreshOrders = async () => {};
      const errs = ['Items can only be edited while awaiting quote', 'Only set orders can be edited', 'Order already paid', 'Too many items', 'Order not found', 'Item not available: SLC-X', 'Invalid quantity', 'Cart is empty'];
      let i = 0;
      DataAPI._sb = { rpc: async (fn, args) => { calls.push({ fn, args }); return { error: { message: errs[i++] } }; } };
      const texts = [];
      for (const e of errs) { try { await DataAPI.updateItems(o, o.items); } catch (ex) { texts.push(slcErrText(ex)); } }
      DataAPI.live = origLive; DataAPI._sb = origSb; DataAPI.refreshOrders = origRef;
      return { fn: calls[0].fn, args: calls[0].args, texts };
    }, ids.q);
    chk(live.fn === 'slc_owner_update_items' && live.args.p_order_id === 'b61' && live.args.p_items.length === 3 && live.args.p_items.every(x => /^SLC-/.test(x.code) && Object.keys(x).join() === 'code,qty,opts,note') && live.args.p_items.some(x => x.note === 'kurang pedas'), 'RPC payload', live.args);
    const expT = BM
      ? ['Item dikunci kerana sebut harga sudah dihantar.', 'Hanya pesanan set boleh diubah.', 'Pesanan ini sudah dibayar.', 'Terlalu banyak item (maksimum 30 baris).', 'Pesanan tidak dijumpai.']
      : ['Items are locked because the quote has been sent.', 'Only set orders can be edited.', 'This order is already paid.', 'Too many items (max 30 lines).', 'Order not found.'];
    chk(expT.every((x, i) => live.texts[i] === x) && live.texts.slice(5).every(x => !/\(/.test(x)), 'error texts BM/EN', live.texts);
    // live error shown in editor, stays in editor
    await pg.evaluate(() => { closeUiSheets(); showView('edititems', 'sl_b6_q'); });
    await pg.waitForTimeout(200);
    await pg.evaluate(() => { window._o = [DataAPI.live, DataAPI._sb]; DataAPI.live = () => true; DataAPI._sb = { rpc: async () => ({ error: { message: 'Items can only be edited while awaiting quote' } }) }; });
    await pg.click('#saveItems'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => { DataAPI.live = window._o[0]; DataAPI._sb = window._o[1]; return { err: document.getElementById('editItemsErr').innerText, vis: !document.getElementById('view-edititems').classList.contains('hidden'), dis: document.getElementById('saveItems').disabled }; });
    chk(r.vis && !r.dis && r.err === expT[0], 'server error shown in editor', r);
    // empty cart guard
    await pg.evaluate(() => { manualLines = []; refreshManualPicker(); });
    await pg.click('#saveItems'); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => document.getElementById('editItemsErr').innerText);
    chk(r === (BM ? 'Sila pilih sekurang-kurangnya satu item.' : 'Please pick at least one item.'), 'empty guard', r);
    // cancel button back to detail, order unchanged
    await pg.click('#editItemsBack'); await pg.waitForTimeout(300);
    r = await pg.evaluate(() => ({ sheet: !!document.querySelector('#detailSheet.open'), n: DataAPI.getOrder('sl_b6_q').items.length, view }));
    chk(r.sheet && r.n === 3 && r.view === 'orders', 'Batal returns to detail, unchanged', r);
    // locked: open editor on awaiting_payment -> bounced
    await pg.evaluate(() => { closeUiSheets(); showView('edititems', 'sl_b6_p'); }); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => ({ view, toast: (document.getElementById('slcToast') || {}).innerText }));
    chk(r.view === 'orders' && r.toast === expT[0], 'editor refuses non-quote order', r);
    // Tempahan baru still starts empty
    await pg.evaluate(() => showView('add')); await pg.waitForTimeout(200);
    r = await pg.evaluate(() => document.getElementById('miStickyTotal').innerText);
    chk(/^0 /.test(r), 'Tempahan Baru picker starts empty', r);
    chk(!errs.length, 'console errors', errs);
    await ctx.close();
  }
  console.log('FAILS', fails); process.exitCode = fails ? 1 : 0;
  await b.close();
})();
