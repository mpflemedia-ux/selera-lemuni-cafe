// v96: "Siap" (ready) and "Rider Ambil" (rider_collect) retired from the delivery flow.
// Flow: Menunggu Quote → Menunggu Bayaran → Bayaran Disahkan → Dalam Perjalanan → Selesai.
// Old rows: ready / rider_booked → Bayaran Disahkan, rider_collect → Dalam Perjalanan (display + next step only; DB unchanged).
// Usage: serve the repo root, then: node tests/stage-retire.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). Fake data only.
const { chromium } = require('playwright');
const path = require('path');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
const shots = process.argv[3] || '';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeSession = () => ({ access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });

const D = '2026-12-08';
const ORD = (id, status, hist) => ({ id, mcoreOrderId: 'M-' + id, mode: 'set', type: 'delivery', status, paid: true, date: D, receiptNo: 'SLC-261208-0' + id.slice(1),
  name: 'Pelanggan ' + id, phone: '0123456789', address: 'No 1, Jalan Mawar', deliveryFee: 5, createdAt: '2026-12-07T01:00:00Z',
  payments: [{ method: 'duitnow', amount: 29, at: '2026-12-07T02:00:00Z' }],
  statusHistory: hist.map((h, i) => ({ status: h, at: '2026-12-07T0' + (2 + i) + ':00:00Z' })),
  items: [{ id: 1, code: 'SLC-SET-01', name: 'Set Ayam (Whole Leg)', qty: 2, price: 12, opts: { nb: 'Nasi Putih' } }] });
const ORDERS = [
  ORD('S1', 'ready', ['awaiting_payment', 'payment_confirmed', 'ready']),
  ORD('S2', 'rider_booked', ['awaiting_payment', 'payment_confirmed', 'rider_booked']),
  ORD('S3', 'rider_collect', ['awaiting_payment', 'payment_confirmed', 'ready', 'rider_collect']),
  ORD('S4', 'on_the_way', ['awaiting_payment', 'payment_confirmed', 'on_the_way']),
  ORD('S5', 'payment_confirmed', ['awaiting_payment', 'payment_confirmed'])
];

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);
    const PC = L('Bayaran Disahkan', 'Payment Confirmed'), OTW = L('Dalam Perjalanan', 'On The Way');
    const CHIPS = [L('Menunggu Bayaran', 'Awaiting Payment'), PC, OTW, L('Selesai', 'Done')];
    const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
    await ctx.route(/supabase\.co/, (r) => r.abort());
    await ctx.addInitScript((a) => {
      try {
        if (!sessionStorage.getItem('sr-init')) {
          sessionStorage.setItem('sr-init', '1');
          localStorage.setItem('sl-lang', a.lang);
          localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
        }
      } catch (e) {}
      const iv = setInterval(() => {
        try {
          const app = document.getElementById('app');
          if (typeof DataAPI !== 'undefined' && app && !app.classList.contains('hidden')) { DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv); }
        } catch (e) {}
      }, 5);
    }, { lang, sess: fakeSession() });
    const pg = await ctx.newPage();
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.goto(base + 'owner.html');
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
    await pg.waitForTimeout(300);
    await pg.evaluate(async (os) => { for (const o of os) await DataAPI._putCache(o); }, ORDERS);

    // ---- config ----
    const cfg = await pg.evaluate(() => ({ del: STATUS_FLOW.delivery.join(), pick: STATUS_FLOW.pickup.join(),
      alias: ['ready', 'rider_booked', 'rider_collect', 'cooking', 'in_calendar', 'proof_submitted'].map((s) => canonicalStatus(s)).join(),
      chain: Object.keys(STATUS_ALIAS).every((k) => !STATUS_ALIAS[STATUS_ALIAS[k]]),
      tpl: customerWaTemplates({ name: 'X', date: '2026-12-08' }, 'ready'), rider: customerWaTemplates({ name: 'X' }, 'rider'),
      i18n: [t('notifyReady'), t('notifyRider')] }));
    chk(cfg.del === 'awaiting_quote,awaiting_payment,payment_confirmed,on_the_way,done', 'delivery flow: Quote → Bayaran → Disahkan → Dalam Perjalanan → Selesai', cfg.del);
    chk(cfg.pick === 'awaiting_quote,awaiting_payment,payment_confirmed,done', 'pickup flow without Siap', cfg.pick);
    chk(cfg.alias === 'payment_confirmed,payment_confirmed,on_the_way,payment_confirmed,payment_confirmed,awaiting_payment' && cfg.chain, 'aliases: ready/rider_booked → payment_confirmed, rider_collect → on_the_way, no alias chain', cfg.alias);
    chk(cfg.tpl === '' && /Rider Lalamove sudah dalam perjalanan/.test(cfg.rider), 'WA template "ready" removed; "rider" (on the way) unchanged', cfg.rider);
    chk((cfg.i18n[0] === '' || cfg.i18n[0] === 'notifyReady') && cfg.i18n[1] && cfg.i18n[1] !== 'notifyRider', 'i18n notifyReady removed, notifyRider kept', cfg.i18n);

    // ---- owner detail per old status ----
    const expect = { S1: [PC, 'on_the_way', false], S2: [PC, 'on_the_way', false], S3: [OTW, 'done', true], S4: [OTW, 'done', true], S5: [PC, 'on_the_way', false] };
    for (const id of Object.keys(expect)) {
      const r = await pg.evaluate((oid) => {
        if (typeof closeUiSheets === 'function') closeUiSheets();
        openDetail(oid);
        const row = document.querySelector('#detailBody .stage-row');
        const bs = Array.from(row.querySelectorAll('button'));
        const rr = row.getBoundingClientRect();
        const rows = {}; bs.forEach((x) => { const t = Math.round(x.getBoundingClientRect().top); rows[t] = (rows[t] || 0) + 1; });
        const o = DataAPI.getOrder(oid);
        return { chips: bs.map((x) => x.textContent.trim()), on: bs.filter((x) => x.classList.contains('on')).map((x) => x.textContent.trim()),
          vis: bs.every((x) => x.getBoundingClientRect().width > 0 && x.textContent.trim() && x.scrollWidth <= x.clientWidth + 1),
          inRow: bs.every((x) => { const r = x.getBoundingClientRect(); return r.left >= rr.left - 1 && r.right <= rr.right + 1; }), rows: Object.values(rows),
          pill: Array.from(document.querySelectorAll('#detailBody .pills .spill')).map((x) => x.textContent.trim()), next: nextStatus(o),
          waReady: !!document.getElementById('waReady'), waRider: !!document.getElementById('waRider'), cls: statusPills(o).indexOf('spill ok') >= 0,
          overflow: document.documentElement.scrollWidth > window.innerWidth };
      }, id);
      const [label, next, rider] = expect[id];
      chk(r.chips.join('|') === CHIPS.join('|') && r.vis && r.inRow && r.rows.every((n) => n >= 1) && r.rows.reduce((a, c) => a + c, 0) === 4, id + ' (' + ORDERS.find((o) => o.id === id).status + '): 4 chips, all filled, inside the row', { chips: r.chips, rows: r.rows });
      chk(r.on.join() === label && r.pill.indexOf(label) >= 0, id + ': shows "' + label + '" (chip + pill)', { on: r.on, pill: r.pill });
      chk(r.next === next, id + ': next step = ' + next, r.next);
      chk(!r.waReady && r.waRider === rider, id + ': no "food ready" WA; "on the way" WA ' + (rider ? 'shown' : 'hidden'), [r.waReady, r.waRider]);
      chk(!r.overflow, id + ': no horizontal overflow');
      if (shots && w === 390 && id === 'S1') {
        await pg.evaluate(() => document.querySelector('#detailBody .stage-row').scrollIntoView({ block: 'center' }));
        await pg.screenshot({ path: path.join(shots, 'sr-chips-' + lang + '.png') });
      }
    }
    // old "ready" order advances normally: Bayaran Disahkan → Dalam Perjalanan → Selesai
    await pg.evaluate(() => { if (typeof closeUiSheets === 'function') closeUiSheets(); openDetail('S1'); });
    await pg.click('#detailBody .stage-row button[data-stage="on_the_way"]'); await pg.waitForTimeout(200);
    const s1a = await pg.evaluate(() => ({ st: DataAPI.getOrder('S1').status, rider: !!document.getElementById('waRider'), on: (document.querySelector('#detailBody .stage-row .on') || {}).textContent }));
    chk(s1a.st === 'on_the_way' && s1a.rider && s1a.on === OTW, 'old ready order → tap Dalam Perjalanan: status on_the_way + WA rider button', s1a);
    await pg.click('#detailBody .stage-row button[data-stage="done"]'); await pg.waitForTimeout(200);
    chk(await pg.evaluate(() => DataAPI.getOrder('S1').status) === 'done', 'then Selesai: status done');

    // ---- Senarai Masak / Stok Perlu Beli / cetak pukal still count every old-status order ----
    const cnt = await pg.evaluate((d) => {
      const all = DataAPI.listOrders();
      const items = [{ id: 'i1', name: 'Beras', unit: 'kg', active: true, sort_order: 1 }];
      const recipes = [{ id: 'r1', rule_type: 'menu', menu_code: 'SLC-SET-01', item_id: 'i1', qty: 1 }];
      return { cook: cookListFor(d, all).orders, cookQty: (cookListFor(d, all).items[0] || {}).qty, stock: stockDemand(d, all, items, recipes).orders,
        pack: printPackIds(d).join(), cookable: ['ready', 'rider_booked', 'rider_collect'].every((s) => isCookable({ status: s })) };
    }, D);
    chk(cnt.cook === 5 && cnt.cookQty === 10, 'Senarai Masak counts all 5 orders (incl. old ready / rider_booked / rider_collect)', cnt);
    chk(cnt.stock === 5, 'Stok Perlu Beli counts all 5 orders', cnt.stock);
    chk(cnt.pack.split(',').length === 5 && cnt.cookable, 'cetak pukal (DO / resit kecil) includes all 5 orders', cnt.pack);

    // ---- customer track timeline ----
    const tp = await ctx.newPage();
    tp.on('pageerror', (e) => errs.push('TRACK ' + e.message));
    for (const [id, cur] of [['S3', OTW], ['S2', PC], ['S4', OTW]]) {
      await tp.goto(base + 'track.html?id=' + encodeURIComponent(id)); await tp.waitForTimeout(900);
      const tl = await tp.evaluate(() => Array.from(document.querySelectorAll('.tl-item')).map((x) => ({ t: x.querySelector('strong').textContent.trim(), cur: x.classList.contains('current'), when: (x.querySelector('.hint') || {}).textContent || '' })));
      const titles = tl.map((x) => x.t);
      chk(titles.join('|') === CHIPS.join('|') && !titles.some((x) => /^(Siap|Ready|Rider Ambil|Rider Collecting)$/.test(x)), 'track ' + id + ': timeline without Siap / Rider Ambil', titles);
      chk((tl.find((x) => x.cur) || {}).t === cur, 'track ' + id + ': current = ' + cur, tl.find((x) => x.cur));
      if (id === 'S3') chk(!!tl[2].when && !!tl[1].when, 'track S3 (rider_collect): Dalam Perjalanan + Bayaran Disahkan have times from history', tl.map((x) => x.when));
      if (shots && w === 390 && id === 'S3') await tp.screenshot({ path: path.join(shots, 'sr-track-' + lang + '.png'), fullPage: true });
    }
    await tp.close();
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('Error', e); process.exit(1); });
