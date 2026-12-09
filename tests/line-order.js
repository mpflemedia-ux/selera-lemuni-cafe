// v102: order lines shown in menu section order (Set → Grill → Lauk → Tambahan → Frozen; then payload.menu position; then stored order).
// sortedOrderLines() is display-only: order.items / Edit Item indexes / saves keep the stored order.
// Usage: serve the repo root, then: node tests/line-order.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (customer/owner/track: local mode) or mocked (rider). Fake data only.
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
const shots = process.argv[3] || '';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeSession = () => ({ access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });

const M = (id, code, name, nameEn, category, price, extra) => Object.assign({ id, code, name, nameEn, category, price, protein: '', hasNB: false, hasCook: false, hasSayur: false }, extra || {});
const MENU = [
  M(1, 'SLC-SET-01', 'Set Ayam Kampung', 'Village Chicken Set', 'set', 12),
  M(20, 'SLC-ITEM-06', 'Set Ikan Bawal', 'Pomfret Set', 'set', 18),
  M(6, 'SLC-GRILL-01', 'Butter Rice Grilled', 'Grilled Butter Rice', 'grill', 15),
  M(8, 'SLC-LAUK-01', 'Lauk Ayam Goreng', 'Fried Chicken', 'lauk', 8, { protein: 'ayam', hasCook: true }),
  M(15, 'SLC-ADD-03', 'Sayur Sawi', 'Mustard Greens', 'tambahan', 2),
  M(13, 'SLC-ADD-01', 'Nasi Putih', 'White Rice', 'tambahan', 2),
  M(22, 'SLC-ITEM-08', 'Ketupat Biasa', 'Plain Ketupat', 'frozen', 26)
];
const CATS = ['semua', 'set', 'grill', 'lauk', 'tambahan', 'frozen'].map((id) => ({ id, name: id, emoji: '•' }));
const L_ = (id, code, name, qty, price, opts, note) => ({ id, code, name, qty, price, opts: opts || {}, note: note || '' });
// stored (cart) order: Tambahan first, frozen, lauk, grill, set, lauk, unknown, set
const ITEMS = [
  L_(15, 'SLC-ADD-03', 'Sayur Sawi', 3, 2),
  L_(22, 'SLC-ITEM-08', 'Ketupat Biasa', 1, 26),
  L_(8, 'SLC-LAUK-01', 'Lauk Ayam Goreng', 1, 8, { cook: 'Bakar' }),
  L_(6, 'SLC-GRILL-01', 'Butter Rice Grilled', 1, 15),
  L_(20, 'SLC-ITEM-06', 'Set Ikan Bawal', 1, 18),
  L_(8, 'SLC-LAUK-01', 'Lauk Ayam Goreng', 1, 8, { cook: 'Kicap' }),
  L_('x99', 'SLC-OLD-99', 'Menu Lama', 1, 5),
  L_(1, 'SLC-SET-01', 'Set Ayam Kampung', 2, 12)
];
const ORDER = { id: 'LO1', receiptNo: 'SLC-2612-0999', mode: 'set', type: 'delivery', status: 'payment_confirmed', date: '2026-12-10', slot: '1013',
  name: 'Ujian Susun', phone: '60123456789', address: 'No 1, Jalan Mawar', items: ITEMS, deliveryFee: 7, paid: true, createdAt: '2026-12-09T01:00:00Z', statusHistory: [] };
const FOOD = 3 * 2 + 26 + 8 + 15 + 18 + 8 + 5 + 2 * 12;
const BM = ['Set Ayam Kampung', 'Set Ikan Bawal', 'Butter Rice Grilled', 'Lauk Ayam Goreng', 'Sayur Sawi', 'Ketupat Biasa', 'Menu Lama'];
const EN = ['Village Chicken Set', 'Pomfret Set', 'Grilled Butter Rice', 'Fried Chicken', 'Mustard Greens', 'Plain Ketupat', 'Menu Lama'];
// increasing positions in a text, and the two lauk notes in stored order (Bakar before Kicap) between Lauk and Sayur
const ordered = (txt, names) => {
  const pos = names.map((n) => txt.indexOf(n));
  const ok = pos.every((p, i) => p >= 0 && (i === 0 || p > pos[i - 1]));
  const bk = txt.indexOf('Bakar'), kc = txt.indexOf('Kicap');
  return { ok: ok && bk > pos[3] && kc > bk && kc < pos[4], pos, bk, kc };
};

async function openPage(b, file, lang, w, owner, extraInit) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('lo-init')) return;
      sessionStorage.setItem('lo-init', '1');
      localStorage.setItem('sl-lang', a.lang);
      if (a.owner) localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      localStorage.setItem('selera-lemuni-settings', JSON.stringify({ menu: a.menu, categories: a.cats }));
      localStorage.setItem('selera-lemuni-orders', JSON.stringify([a.order]));
    } catch (e) {}
    if (a.owner) {
      const iv = setInterval(() => {
        try { if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) { DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv); } } catch (e) {}
      }, 5);
    }
  }, { lang, sess: fakeSession(), owner: !!owner, menu: MENU, cats: CATS, order: ORDER });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + file);
  if (owner) await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  await pg.waitForTimeout(400);
  return { ctx, pg, errs };
}

// ---------- rider (Supabase mocked) ----------
const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcd';
const RVIEW = { state: 'pending', receipt_no: 'SLC-2612-0998', primary_date: '2026-12-10', slot: 'lunch', mode: 'set',
  items: [{ name: 'Sayur Sawi', code: 'SLC-ADD-03', qty: 2, opts: {}, note: '' }, { name: 'Ketupat Biasa (1 kg)', code: 'SLC-ITEM-08', qty: 1, opts: {}, note: '' },
    { name: 'Set Ikan Bawal', code: 'SLC-ITEM-06', qty: 1, opts: {}, note: 'tanpa sambal' }],
  customer_name: 'Puan Aminah', customer_phone: '012-3456789', delivery_address: 'No 1, Jalan Mawar, 08000 Sungai Petani',
  address_parts: null, room: '', delivery_lat: 5.6471, delivery_lng: 100.4877, started_at: null, done_at: null, pod_saved: false, expires_at: '2026-12-10T16:00:00Z' };
// menu: 'ok' (live menu) | 'fail' (HTTP 500) | 'nomenu' (200 without settings.menu); cache: an old cached menu in localStorage
async function riderPage(b, lang, w, menu, cache) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block', permissions: ['geolocation'], geolocation: { latitude: 5.6473, longitude: 100.4877, accuracy: 15 } });
  const st = { calls: [], view: JSON.parse(JSON.stringify(RVIEW)) };
  await ctx.route(/supabase\.co/, async (r) => {
    const m = /\/rest\/v1\/rpc\/(\w+)/.exec(r.request().url());
    if (!m) return r.fulfill({ status: 404, body: '{}' });
    st.calls.push(m[1]);
    if (m[1] === 'slc_get_public_menu') {
      if (menu === 'fail') return r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"boom"}' });
      if (menu === 'nomenu') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ settings: { menu: MENU, categories: CATS } }) });
    }
    let out = { ok: true };
    if (m[1] === 'slc_rider_view') out = st.view;
    if (m[1] === 'slc_rider_start') { out = { ok: true, state: 'on_the_way' }; st.view = Object.assign({}, st.view, { state: 'on_the_way', started_at: '2026-12-10T03:00:00Z' }); }
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) });
  });
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('rd-init')) return;
      sessionStorage.setItem('rd-init', '1');
      localStorage.setItem('sl-lang', a.l);
      if (a.cache) localStorage.setItem('selera-lemuni-settings', JSON.stringify({ menu: a.menu, categories: a.cats }));
    } catch (e) {}
  }, { l: lang, cache: !!cache, menu: MENU, cats: CATS });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + 'rider.html#t=' + TOKEN);
  await pg.waitForFunction(() => document.querySelector('.rd-items'), null, { timeout: 9000 }).catch(() => {});
  await pg.waitForTimeout(200);
  return { ctx, pg, st, errs };
}
const riderItems = (pg) => pg.evaluate(() => Array.from(document.querySelectorAll('.rd-items li')).map((li) => li.childNodes[1].textContent.trim()));

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const NAMES = lang === 'en' ? EN : BM;

    // ================= helper =================
    const { ctx, pg, errs } = await openPage(b, 'owner.html', lang, w, true);
    const hp = await pg.evaluate((items) => {
      const src = JSON.parse(JSON.stringify(items));
      const before = JSON.stringify(src);
      const out = sortedOrderLines(src);
      return { codes: out.map((l) => l.code + (l.opts && l.opts.cook ? ':' + l.opts.cook : '')).join(), same: JSON.stringify(src) === before, copy: out !== src && out.length === src.length,
        empty: sortedOrderLines(null).length + sortedOrderLines(undefined).length };
    }, ITEMS);
    chk(hp.codes === 'SLC-SET-01,SLC-ITEM-06,SLC-GRILL-01,SLC-LAUK-01:Bakar,SLC-LAUK-01:Kicap,SLC-ADD-03,SLC-ITEM-08,SLC-OLD-99', 'sortedOrderLines: set → grill → lauk (stored order) → tambahan → frozen → unknown last', hp.codes);
    chk(hp.same && hp.copy && hp.empty === 0, 'returns a new array; input not mutated; null/undefined → []', hp);

    // ================= owner detail + documents =================
    await pg.evaluate(() => openDetail('LO1')); await pg.waitForTimeout(250);
    const det = await pg.evaluate(() => ({ txt: document.getElementById('detailBody').innerText, rows: Array.from(document.querySelectorAll('#detailBody .item-row')).length,
      overflow: document.documentElement.scrollWidth > window.innerWidth }));
    const dOk = ordered(det.txt, NAMES);
    chk(dOk.ok && det.rows === 9, 'owner detail: Set → Grill → Lauk → Tambahan → Frozen → unknown (8 item rows + caj hantar)', [dOk, det.rows]);
    chk(det.txt.indexOf('RM ' + (FOOD + 7).toFixed(2)) >= 0, 'owner detail: Jumlah unchanged RM ' + (FOOD + 7).toFixed(2) + ' (food ' + FOOD + ' + hantar 7)', det.txt.slice(det.txt.indexOf('Menu Lama'), det.txt.indexOf('Menu Lama') + 300));
    chk(!det.overflow, 'owner detail: no horizontal overflow');
    if (shots && w === 390) await pg.screenshot({ path: shots + 'line-order-detail-' + lang + '.png' });
    const docs = await pg.evaluate(() => {
      const o = DataAPI.getOrder('LO1');
      const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
      return { full: strip(receiptPaperHtml(o)), small: strip(receiptSmallHtml(o)), dO: strip(deliveryOrderHtml(o)), wa: waOrderToCafe(o, ''),
        food: foodTotal(o), stored: o.items.map((l) => l.code).join() };
    });
    for (const [k, lbl] of [['full', 'resit penuh'], ['small', 'resit kecil'], ['dO', 'DO']]) {
      const r = ordered(docs[k], NAMES); chk(r.ok, lbl + ': lines in menu section order', r);
    }
    const waR = ordered(docs.wa, BM);
    chk(waR.ok, 'WA ke kafe (BM text): lines in menu section order', waR);
    chk(docs.food === FOOD && docs.stored === ITEMS.map((l) => l.code).join(), 'food total unchanged; stored order.items untouched', docs);
    if (shots && w === 390) {
      await pg.evaluate(() => showView('do', { kind: 'rk', ids: ['LO1'], back: 'orders' })); await pg.waitForTimeout(300);
      await pg.screenshot({ path: shots + 'line-order-small-' + lang + '.png', fullPage: true });
    }

    // ================= Edit Item: indexes + save keep the stored order =================
    const ei = await pg.evaluate(async () => {
      await DataAPI._putCache(Object.assign({}, DataAPI.getOrder('LO1'), { status: 'awaiting_quote' }));
      showView('edititems', 'LO1');
      const r = { load: manualLines.map((l) => l.code + (l.opts && l.opts.cook ? ':' + l.opts.cook : '')).join() };
      // + on the 2nd Lauk sub-line (Kicap), − on Sayur (simple stepper)
      changeManualQty(8, 1, 1);
      changeManualQty(15, -1);
      r.after = manualLines.map((l) => l.code + (l.opts && l.opts.cook ? ':' + l.opts.cook : '') + 'x' + l.qty).join();
      r.sub = Array.from(document.querySelectorAll('#view-edititems .mi-row[data-mi-id="8"] ~ .mi-sub .mi-sub-text')).map((x) => x.textContent).slice(0, 2);
      const before = JSON.stringify(DataAPI.getOrder('LO1').items);
      await saveEditedItems();
      await new Promise((res) => setTimeout(res, 300));
      const saved = DataAPI.getOrder('LO1');
      r.saved = saved.items.map((l) => l.code + (l.opts && l.opts.cook ? ':' + l.opts.cook : '') + 'x' + l.qty).join();
      r.changedBefore = before !== JSON.stringify(saved.items);
      return r;
    });
    chk(ei.load === ITEMS.map((l) => l.code + (l.opts && l.opts.cook ? ':' + l.opts.cook : '')).join(), 'Edit Item loads lines in stored order', ei.load);
    chk(ei.after === 'SLC-ADD-03x2,SLC-ITEM-08x1,SLC-LAUK-01:Bakarx1,SLC-GRILL-01x1,SLC-ITEM-06x1,SLC-LAUK-01:Kicapx2,SLC-OLD-99x1,SLC-SET-01x2',
      'Edit Item: + on Lauk "Kicap" and − on Sayur hit the right lines', ei.after);
    chk(ei.saved === ei.after && ei.changedBefore, 'save keeps the stored order with the edited qty', ei.saved);
    const det2 = await pg.evaluate(() => { openDetail('LO1'); return document.getElementById('detailBody').innerText; });
    const d2 = ordered(det2, NAMES);
    chk(d2.ok && /2\s*×\s*(Sayur Sawi|Mustard Greens)/.test(det2), 'detail after edit: still sorted; Sayur ×2', d2);
    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();

    // ================= track =================
    const tr = await openPage(b, 'track.html?id=LO1', lang, w, false);
    await tr.pg.waitForTimeout(800);
    const ttxt = await tr.pg.evaluate(() => document.body.innerText);
    const tR = ordered(ttxt, NAMES);
    chk(tR.ok, 'track: lines in menu section order', tR);
    chk(tr.errs.length === 0, 'track: no page errors', tr.errs);
    await tr.ctx.close();

    // ================= customer Ringkasan =================
    const cu = await openPage(b, 'index.html', lang, w, false);
    await cu.pg.waitForFunction(() => document.querySelectorAll('.menu-card').length > 0, null, { timeout: 9000 });
    const conf = await cu.pg.evaluate((items) => {
      state.cart = JSON.parse(JSON.stringify(items)).filter((l) => l.code !== 'SLC-OLD-99');
      const before = JSON.stringify(state.cart);
      renderConfirm();
      return { txt: document.getElementById('confirmSummary').innerText, same: JSON.stringify(state.cart) === before };
    }, ITEMS);
    const cR = ordered(conf.txt + ' Menu Lama', NAMES);
    chk(cR.ok && conf.same, 'Semak & hantar Ringkasan: sorted; cart not reordered', cR);
    chk(cu.errs.length === 0, 'customer: no page errors', cu.errs);
    await cu.ctx.close();

    // ================= rider: live menu =================
    const rd = await riderPage(b, lang, w, 'ok');
    const ri = await riderItems(rd.pg);
    const exp = lang === 'en' ? ['Pomfret Set', 'Mustard Greens', 'Plain Ketupat'] : ['Set Ikan Bawal', 'Sayur Sawi', 'Ketupat Biasa'];
    chk(ri.join('|') === exp.join('|'), 'rider (live menu): Set Ikan Bawal → Sayur Sawi → Ketupat, live names', ri);
    chk(rd.st.calls.indexOf('slc_get_public_menu') >= 0, 'rider loads the public menu', rd.st.calls);
    if (shots && w === 390) await rd.pg.screenshot({ path: shots + 'line-order-rider-' + lang + '.png', fullPage: true });
    chk(rd.errs.length === 0, 'rider: no page errors', rd.errs);
    await rd.ctx.close();

    // ================= rider: menu fails → stored order, buttons still work =================
    const rf = await riderPage(b, lang, w, 'fail');
    const rfi = await riderItems(rf.pg);
    chk(rfi.join('|') === 'Sayur Sawi|Ketupat Biasa (1 kg)|Set Ikan Bawal', 'rider (menu failed): stored order + stored names', rfi);
    await rf.pg.click('#rdStart'); await rf.pg.waitForTimeout(600);
    const started = rf.st.calls.indexOf('slc_rider_start') >= 0 && await rf.pg.evaluate(() => !!document.getElementById('rdFinish'));
    chk(started, 'rider (menu failed): Mula hantar works → Selesai button shown', rf.st.calls);
    chk(rf.errs.length === 0, 'rider (menu failed): no page errors', rf.errs);
    await rf.ctx.close();

    // ================= rider: RPC ok but no menu (a) with an old cached menu, (b) without cache =================
    for (const [cache, lbl] of [[true, '(a) no menu in reply + OLD cached menu'], [false, '(b) no menu in reply, no cache']]) {
      const rn = await riderPage(b, lang, w, 'nomenu', cache);
      const rni = await riderItems(rn.pg);
      const flag = await rn.pg.evaluate(() => DataAPI._menuLive);
      chk(rni.join('|') === 'Sayur Sawi|Ketupat Biasa (1 kg)|Set Ikan Bawal' && flag === false, 'rider ' + lbl + ': stored order + stored names; _menuLive false', [rni, flag]);
      await rn.pg.click('#rdStart'); await rn.pg.waitForTimeout(600);
      const ok = rn.st.calls.indexOf('slc_rider_start') >= 0 && await rn.pg.evaluate(() => !!document.getElementById('rdFinish'));
      chk(ok, 'rider ' + lbl + ': Mula hantar works', rn.st.calls);
      chk(rn.errs.length === 0, 'rider ' + lbl + ': no page errors', rn.errs);
      await rn.ctx.close();
    }
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
