// v98 Link Rider: rider.html (no login, token in #t=) + owner rider card / badges / "Selesai tanpa POD" filter / ?order= deep link.
// Usage: serve the repo root, then: node tests/rider.js http://127.0.0.1:8765/
// Supabase is mocked with Playwright routes (fake data only). Runs 360/390 x BM/EN.
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined && !c ? ' ' + JSON.stringify(i) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeSession = () => ({ access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP8z8DAwMDAxMDAwMDAAAANHQEDasKb6QAAAABJRU5ErkJggg==', 'base64');
const TOKEN = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789_-abcd';

const VIEW = (state, extra) => Object.assign({
  state, receipt_no: 'SLC-2612-0201', primary_date: '2026-12-08', slot: 'lunch', mode: 'set',
  items: [{ name: 'Set Ayam (Whole Leg)', code: 'SLC-SET-01', qty: 2, opts: { nb: 'Nasi Putih' }, note: 'kurang pedas' }],
  customer_name: 'Puan Aminah', customer_phone: '012-3456789', delivery_address: 'No 1, Jalan Mawar, 08000 Sungai Petani',
  address_parts: { no: 'No 1', jalan: 'Jalan Mawar', taman: 'Taman Ria', poskod: '08000', bandar: 'Sungai Petani', negeri: 'Kedah', nota: 'Rumah pagar hijau' },
  room: '', delivery_lat: 5.6471, delivery_lng: 100.4877, started_at: null, done_at: null, pod_saved: false, expires_at: '2026-12-09T16:00:00Z'
}, extra || {});

async function riderPage(b, lang, w, opts) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block',
    permissions: ['geolocation', 'clipboard-read', 'clipboard-write'], geolocation: { latitude: 5.6473, longitude: 100.4877, accuracy: 15 } });
  const st = { calls: [], view: opts.view, uploadFails: opts.uploadFails || 0, uploads: 0, urls: [] };
  await ctx.route(/supabase\.co/, async (r) => {
    const u = r.request().url();
    st.urls.push(u);
    const m = /\/rest\/v1\/rpc\/(\w+)/.exec(u);
    if (m) {
      const body = JSON.parse(r.request().postData() || '{}');
      st.calls.push({ fn: m[1], body });
      let out = { ok: true };
      if (m[1] === 'slc_rider_view') out = st.view;
      if (m[1] === 'slc_rider_start') { out = { ok: true, state: 'on_the_way' }; st.view = Object.assign({}, st.view, { state: 'on_the_way', started_at: '2026-12-08T03:00:00Z' }); }
      if (m[1] === 'slc_rider_begin_pod') out = { ok: true, bucket: 'slc-delivery-pod', path: 't/o/l/x.jpg' };
      if (m[1] === 'slc_rider_finish') { out = { ok: true, state: 'done', dist_m: 22 }; st.view = Object.assign({}, st.view, { state: 'done', done_at: '2026-12-08T04:00:00Z', pod_saved: true }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) });
    }
    if (/\/storage\/v1\/object\/slc-delivery-pod\//.test(u)) {
      st.uploads++;
      if (st.uploadFails > 0) { st.uploadFails--; return r.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"x","message":"boom","statusCode":"500"}' }); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"slc-delivery-pod/t/o/l/x.jpg","Id":"1"}' });
    }
    return r.fulfill({ status: 404, body: '{}' });
  });
  await ctx.addInitScript((l) => { try { localStorage.setItem('sl-lang', l); } catch (e) {} }, lang);
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + 'rider.html' + (opts.hash != null ? opts.hash : '#t=' + TOKEN));
  await pg.waitForFunction(() => !document.getElementById('riderLoading'), null, { timeout: 9000 }).catch(() => {});
  await pg.waitForTimeout(150);
  return { ctx, pg, st, errs };
}
const noOverflow = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const text = (pg) => pg.evaluate(() => document.getElementById('riderMain').innerText);

const ORD = (id, status, extra) => Object.assign({ id, mcoreOrderId: id, mode: 'set', type: 'delivery', status, date: '2026-12-08', receiptNo: 'SLC-2612-0' + id.slice(-3),
  name: 'Cust ' + id.slice(-3), phone: '012-3456789', address: 'No 1, Jalan Mawar', items: [{ id: 1, code: 'SLC-SET-01', name: 'Set Ayam', qty: 1, price: 12, opts: {} }], deliveryFee: 5,
  createdAt: '2026-12-07T01:00:00Z', statusHistory: [] }, extra || {});
const U = (n) => '00000000-0000-4000-8000-000000000' + n;
const OWNER_ORDERS = [
  ORD(U('101'), 'payment_confirmed', { paid: true }),                                   // eligible, no link
  ORD(U('102'), 'awaiting_payment', { paid: false }),                                   // unpaid
  ORD(U('103'), 'payment_confirmed', { paid: true, rider: { linkId: 'L3', createdAt: '2026-12-08T01:00:00Z', expiresAt: '2026-12-09T16:00:00Z', startedAt: null, podSaved: false } }),
  ORD(U('104'), 'on_the_way', { paid: true, rider: { linkId: 'L4', expiresAt: '2026-12-09T16:00:00Z', startedAt: '2026-12-08T03:00:00Z', podSaved: false },
    riderIssues: [{ at: '2026-12-08T03:30:00Z', note: 'address: pagar biru' }] }),
  ORD(U('105'), 'done', { paid: true, rider: { linkId: 'L5', expiresAt: '2026-12-09T16:00:00Z', startedAt: '2026-12-08T03:00:00Z', doneAt: '2026-12-08T04:00:00Z',
    podSaved: true, podPath: 't/o/L5/x.jpg', podAt: '2026-12-08T04:00:00Z', podLat: 5.6, podLng: 100.4, podAccM: 12, podDistM: 30 } }),
  ORD(U('106'), 'done', { paid: true, rider: { linkId: 'L6', expiresAt: '2026-12-09T16:00:00Z', startedAt: '2026-12-08T03:00:00Z', doneAt: '2026-12-08T04:00:00Z',
    podSaved: true, podPath: null, podDeletedAt: '2026-12-11T04:17:00Z', podAt: '2026-12-08T04:00:00Z', podDistM: 41, podAccM: 9 } }),
  ORD(U('107'), 'done', { paid: true }),                                                // done without POD (after launch)
  ORD(U('108'), 'done', { paid: true, date: '2026-11-20' }),                            // before launch: not in the filter
  ORD(U('109'), 'done', { paid: true, date: '2026-12-07' })                             // 07/12 done before go-live (v99): not in the filter
];

async function ownerPage(b, lang, w, q) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (!sessionStorage.getItem('rd-init')) {
        sessionStorage.setItem('rd-init', '1');
        localStorage.setItem('sl-lang', a.lang);
        localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
        localStorage.setItem('selera-lemuni-orders', JSON.stringify(a.orders));
      }
    } catch (e) {}
    const iv = setInterval(() => {
      try {
        const app = document.getElementById('app');
        if (typeof DataAPI !== 'undefined' && app && !app.classList.contains('hidden')) { DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv); }
      } catch (e) {}
    }, 5);
  }, { lang, sess: fakeSession(), orders: OWNER_ORDERS });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + 'owner.html' + (q || ''));
  await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  await pg.waitForTimeout(400);
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);

    // ---------- rider: pending ----------
    let { ctx, pg, st, errs } = await riderPage(b, lang, w, { view: VIEW('pending') });
    let tx = await text(pg);
    const head = await pg.evaluate(() => ({ robots: (document.querySelector('meta[name=robots]') || {}).content, ref: (document.querySelector('meta[name=referrer]') || {}).content, title: document.title }));
    chk(/noindex/.test(head.robots || '') && head.ref === 'no-referrer', 'meta robots noindex + referrer no-referrer', head);
    chk(head.title === L('Penghantaran — Selera Lemuni Cafe', 'Delivery — Selera Lemuni Cafe'), 'page title', head.title);
    chk(st.calls[0] && st.calls[0].fn === 'slc_rider_view' && st.calls[0].body.p_token === TOKEN, 'view RPC called with the fragment token');
    chk(!st.urls.some((u) => u.indexOf(TOKEN) >= 0), 'token never in a request URL');
    chk(/SLC-2612-0201/.test(tx) && /Puan Aminah/.test(tx) && /012-3456789/.test(tx), 'receipt no, customer name, phone shown');
    chk(/Rumah pagar hijau/.test(tx) && /Taman Ria/.test(tx), 'address + nota lokasi shown');
    chk(/2×/.test(tx) && /Set Ayam/.test(tx) && /kurang pedas/.test(tx), 'items with qty + note');
    chk(!/RM\s?\d/.test(tx), 'no prices on the rider page', tx.match(/RM\s?\d[^\n]*/));
    chk(!/jangan kutip|don.t collect|dah bayar|\bpaid\b|dibayar/i.test(tx), 'no paid / collect-money label');
    chk(new RegExp(L('Belum mula', 'Not started')).test(tx), 'status pill pending');
    // v100: expiry shown as the day before 11.59 pm (expires_at = 10/12 00:00 MYT)
    chk(tx.indexOf(L('Link tamat Rabu, 09/12/2026 · 11.59 malam', 'Link expires Wednesday, 09/12/2026 · 11.59 pm')) >= 0, 'expiry midnight -> day before 11.59 malam/pm', tx.split('\n').slice(-2));
    chk(!/10\/12\/2026, 00:00/.test(tx), 'no 24h "10/12/2026, 00:00"');
    const links = await pg.evaluate(() => ({
      maps: document.getElementById('rdMaps').href, waze: document.getElementById('rdWaze').href,
      wa: [...document.querySelectorAll('a.btn-wa')].map((a) => decodeURIComponent(a.href)), tel: (document.querySelector('a[href^="tel:"]') || {}).href || ''
    }));
    chk(links.maps === 'https://www.google.com/maps/search/?api=1&query=5.6471,100.4877', 'Google Maps by coordinates', links.maps);
    chk(links.waze === 'https://waze.com/ul?ll=5.6471,100.4877&navigate=yes', 'Waze by coordinates', links.waze);
    chk(links.tel === 'tel:012-3456789'.replace('-', ''), 'Call button tel:', links.tel);
    chk(links.wa.length === 2 && links.wa.every((u) => u.indexOf('https://wa.me/60123456789?text=') === 0), '2 WA buttons to the customer', links.wa);
    chk(/Status terkini ada dalam link yang kafe hantar/.test(links.wa[0]) && !/track\.html|\?id=|http/.test(links.wa[0].split('?text=')[1]), 'WA "Dalam perjalanan": no track link, status line', links.wa[0]);
    chk(/dah sampai/.test(links.wa[1]) && /Rumah pagar hijau/.test(links.wa[1]), 'WA "Saya dah sampai" mentions nota lokasi', links.wa[1]);
    chk(await noOverflow(pg), 'no horizontal overflow (pending)');
    chk(!(await pg.$('#rdCam')), 'POD hidden before start');
    // copy
    await pg.click('.rd-nota');
    await sleep(150);
    const clip = await pg.evaluate(() => navigator.clipboard.readText().catch(() => ''));
    const toast = await pg.evaluate(() => (document.getElementById('slcToast') || {}).textContent || '');
    chk(clip === 'Rumah pagar hijau' && toast === L('Disalin', 'Copied'), 'tap nota -> copied + toast', { clip, toast });
    // start
    await pg.click('#rdStart');
    await pg.waitForSelector('#rdCam', { state: 'attached', timeout: 5000 }).catch(() => {});
    chk(st.calls.some((c) => c.fn === 'slc_rider_start'), 'start RPC called');
    chk(!!(await pg.$('#rdCam')) && !!(await pg.$('#rdGal')), 'POD camera + gallery inputs after start');
    const cam = await pg.evaluate(() => document.getElementById('rdCam').getAttribute('capture'));
    chk(cam === 'environment', 'camera input uses capture=environment');
    chk(await pg.evaluate(() => document.getElementById('rdFinish').disabled), 'Selesai disabled until a photo is picked');
    // pick + finish (2 upload failures then OK -> retried inside one tap)
    st.uploadFails = 2;
    await pg.setInputFiles('#rdGal', { name: 'pod.png', mimeType: 'image/png', buffer: PNG });
    await pg.waitForSelector('.rd-pod-img', { timeout: 5000 }).catch(() => {});
    chk(!!(await pg.$('.rd-pod-img')) && !(await pg.evaluate(() => document.getElementById('rdFinish').disabled)), 'photo preview + Selesai enabled');
    await pg.click('#rdFinish');
    await pg.waitForFunction(() => /rd-done/.test(document.getElementById('riderMain').innerHTML), null, { timeout: 15000 }).catch(() => {});
    const fin = st.calls.find((c) => c.fn === 'slc_rider_finish');
    const beg = st.calls.find((c) => c.fn === 'slc_rider_begin_pod');
    chk(beg && beg.body.p_mime === 'image/jpeg' && beg.body.p_size > 0, 'begin_pod with compressed jpeg', beg && beg.body);
    chk(st.uploads === 3, 'upload retried (2 fails + 1 ok)', st.uploads);
    chk(fin && Math.abs(fin.body.p_lat - 5.6473) < 1e-6 && fin.body.p_acc === 15, 'finish sends geolocation', fin && fin.body);
    tx = await text(pg);
    chk(new RegExp(L('Penghantaran selesai', 'Delivery done')).test(tx) && new RegExp(L('Bukti hantar dah disimpan', 'Proof of delivery saved')).test(tx), 'done screen with POD saved');
    chk(!/Puan Aminah|012-3456789/.test(tx), 'done screen hides customer details');
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();

    // ---------- rider: upload fails 3x -> error + Cuba lagi, then retry works ----------
    ({ ctx, pg, st, errs } = await riderPage(b, lang, w, { view: VIEW('on_the_way', { started_at: '2026-12-08T03:00:00Z' }), uploadFails: 3 }));
    await pg.setInputFiles('#rdCam', { name: 'pod.png', mimeType: 'image/png', buffer: PNG });
    await pg.waitForSelector('.rd-pod-img', { timeout: 5000 }).catch(() => {});
    await pg.click('#rdFinish');
    await pg.waitForFunction(() => document.getElementById('rdErr') && document.getElementById('rdErr').classList.contains('show'), null, { timeout: 15000 }).catch(() => {});
    let e1 = await pg.evaluate(() => ({ err: document.getElementById('rdErr').textContent, btn: document.getElementById('rdFinish').textContent.trim(), dis: document.getElementById('rdFinish').disabled }));
    chk(e1.err === L('Gagal muat naik. Semak internet dan cuba lagi.', 'Upload failed. Check your internet and try again.') && e1.btn === L('Cuba lagi', 'Try again') && !e1.dis, 'after 3 failed uploads: message + "Cuba lagi"', e1);
    chk(!st.calls.some((c) => c.fn === 'slc_rider_finish'), 'finish not called when the upload failed');
    await pg.click('#rdFinish');
    await pg.waitForFunction(() => /rd-done/.test(document.getElementById('riderMain').innerHTML), null, { timeout: 15000 }).catch(() => {});
    chk(/rd-done/.test(await pg.evaluate(() => document.getElementById('riderMain').innerHTML)), 'retry succeeds -> done');
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();

    // ---------- rider: report sheet ----------
    ({ ctx, pg, st, errs } = await riderPage(b, lang, w, { view: VIEW('on_the_way', { delivery_lat: null, delivery_lng: null }) }));
    const nm = await pg.evaluate(() => ({ maps: document.getElementById('rdMaps').href, waze: document.getElementById('rdWaze').href }));
    chk(/query=No%201%2C%20Jalan%20Mawar/.test(nm.maps) && /waze\.com\/ul\?q=No%201/.test(nm.waze), 'no coordinates -> maps/waze by address', nm);
    await pg.click('#rdReport');
    await sleep(350);
    await pg.click('#rdReportSend');
    chk((await pg.textContent('#rdReportErr')) === L('Pilih satu sebab.', 'Choose a reason.'), 'report needs a reason');
    await pg.click('[data-reason="other"]');
    await pg.click('#rdReportSend');
    chk((await pg.textContent('#rdReportErr')) === L('Tulis nota untuk Lain-lain.', 'Write a note for Other.'), '"Lain-lain" needs a note');
    await pg.click('[data-reason="address"]');
    await pg.fill('#rdNote', 'pagar biru');
    await pg.click('#rdReportSend');
    await sleep(400);
    const rep = st.calls.find((c) => c.fn === 'slc_rider_report');
    chk(rep && rep.body.p_reason === 'address' && rep.body.p_note === 'pagar biru', 'report RPC: reason + note', rep && rep.body);
    chk(await pg.evaluate(() => !document.getElementById('rdReportSheet').classList.contains('open')), 'sheet closes after send');
    chk(await noOverflow(pg), 'no horizontal overflow (on the way)');
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();

    // ---------- rider: other states ----------
    const cases = [
      ['expired', VIEW('x', { state: 'expired' }), L('sudah tamat tempoh', 'has expired')],
      ['cancelled', { state: 'cancelled', receipt_no: 'SLC-2612-0201' }, L('dibatalkan', 'cancelled')],
      ['rate', { state: 'rate' }, L('Terlalu banyak cubaan', 'Too many tries')],
      ['invalid', { state: 'invalid' }, L('tidak sah', 'invalid')],
      ['done (no POD)', VIEW('done', { done_at: '2026-12-08T04:00:00Z', pod_saved: false }), L('ditanda selesai oleh kafe', 'marked this order done')]
    ];
    for (const [nmC, v, re] of cases) {
      ({ ctx, pg, st, errs } = await riderPage(b, lang, w, { view: v }));
      tx = await text(pg);
      chk(new RegExp(re).test(tx) && !/Puan Aminah/.test(tx), 'state ' + nmC + ' message', tx.slice(0, 120));
      await ctx.close();
    }
    ({ ctx, pg, st, errs } = await riderPage(b, lang, w, { view: VIEW('pending'), hash: '' }));
    tx = await text(pg);
    chk(new RegExp(L('tidak sah', 'invalid')).test(tx) && st.calls.length === 0, 'no token -> invalid, no RPC');
    await ctx.close();

    // ---------- owner ----------
    ({ ctx, pg, errs } = await ownerPage(b, lang, w));
    await pg.evaluate(() => {
      DataAPI.createRiderLink = async (o) => ({ token: 'TOK_' + o.mcoreOrderId.slice(-3) + '_abcdefghijklmnopqrstuvwxyz0123456789', linkId: 'NEW', expiresAt: '2026-12-09T16:00:00Z' });
      DataAPI.signedPodUrl = async () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const real = DataAPI.refreshOrders;
      DataAPI.refreshOrders = async () => { const o = DataAPI.getOrder('00000000-0000-4000-8000-000000000101'); if (o) { o.rider = { linkId: 'NEW', expiresAt: '2026-12-09T16:00:00Z' }; DataAPI._putCache(o); } return DataAPI._cache; };
      window.__realRefresh = real;
      showView('orders');
    });
    await sleep(200);
    const list = await pg.evaluate(() => {
      const card = (id) => { const el = document.querySelector('[data-open="' + id + '"]'); return el ? el.innerText : ''; };
      return { c3: card('00000000-0000-4000-8000-000000000103'), c4: card('00000000-0000-4000-8000-000000000104'), c5: card('00000000-0000-4000-8000-000000000105'), chip: (document.querySelector('[data-orders-filter="nopod"]') || {}).innerText || '' };
    });
    chk(new RegExp(L('Link dihantar', 'Link sent')).test(list.c3), 'list badge "Link dihantar"', list.c3);
    chk(new RegExp(L('Masalah rider', 'Rider issue')).test(list.c4), 'list badge rider issue', list.c4);
    chk(/POD ✓/.test(list.c5), 'list badge "POD ✓"', list.c5);
    chk(list.chip === L('Selesai tanpa POD', 'Done without POD') + ' · 1', 'filter chip counts 1 (orders before 08/12 excluded)', list.chip);
    await pg.click('[data-orders-filter="nopod"]');
    await sleep(150);
    const fl = await pg.evaluate(() => [...document.querySelectorAll('#view-orders [data-open]')].map((e) => e.getAttribute('data-open')));
    chk(fl.length === 1 && fl[0].endsWith('107'), 'filter shows only done-without-POD', fl);
    chk(await noOverflow(pg), 'owner list no horizontal overflow');
    await pg.click('[data-orders-filter="all"]');

    // detail: eligible -> Hantar ke Rider -> WA link with token (BM text)
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000101'));
    await sleep(350);
    chk(!!(await pg.$('#riderSend')), 'paid delivery: "Hantar ke Rider" shown');
    chk((await pg.textContent('#riderSend')).trim() === L('Hantar ke Rider', 'Send to Rider'), 'button label');
    await pg.click('#riderSend');
    await pg.waitForSelector('#riderWa', { timeout: 5000 }).catch(() => {});
    const wa = await pg.evaluate(() => { const a = document.getElementById('riderWa'); return a ? decodeURIComponent(a.href) : ''; });
    chk(wa.indexOf('https://wa.me/?text=') === 0, 'WA opens chat picker (no number)', wa.slice(0, 40));
    chk(/https:\/\/mpflemedia-ux\.github\.io\/selera-lemuni-cafe\/rider\.html#t=TOK_101_/.test(wa) && /link penghantaran pesanan/.test(wa), 'WA text: BM + rider link with token in #t=', wa);
    chk(!/RM\s?\d/.test(wa), 'rider WA text has no prices');
    chk(/Link tamat Rabu, 09\/12\/2026 · 11\.59 malam\./.test(wa), 'WA {exp}: BM day before 11.59 malam (any UI language)', wa.split('\n').slice(-1));
    const ex = await pg.evaluate(() => ({
      noon: riderExpiryLabel('2026-12-09T06:37:00Z'), noonMs: riderExpiryLabel('2026-12-09T06:37:00Z', 'ms'),
      tgh: riderExpiryLabel('2026-12-09T04:05:00Z', 'ms'), am: riderExpiryLabel('2026-12-08T16:30:00Z', 'ms'),
      night: riderExpiryLabel('2026-12-09T12:15:00Z', 'ms'), mid: riderExpiryLabel('2026-12-09T16:00:00Z', 'ms'), bad: riderExpiryLabel('x'), none: riderExpiryLabel(null)
    }));
    chk(ex.noon === L('Rabu, 09/12/2026 · 2.37 petang', 'Wednesday, 09/12/2026 · 2.37 pm') && ex.noonMs === 'Rabu, 09/12/2026 · 2.37 petang', 'not midnight -> real time, 12-hour', ex);
    chk(ex.tgh === 'Rabu, 09/12/2026 · 12.05 tengah hari' && ex.am === 'Rabu, 09/12/2026 · 12.30 pagi' && ex.night === 'Rabu, 09/12/2026 · 8.15 malam', 'pagi / tengah hari / malam words', ex);
    chk(ex.mid === 'Rabu, 09/12/2026 · 11.59 malam' && ex.bad === '' && ex.none === '', 'midnight -> 11.59 malam; bad input -> empty', ex);
    const stored = await pg.evaluate(() => localStorage.getItem('slc-rider-tok:00000000-0000-4000-8000-000000000101'));
    chk(stored && JSON.parse(stored).linkId === 'NEW', 'token kept on this device for "Hantar semula"');
    chk(!!(await pg.$('#riderRegen')) && !!(await pg.$('#riderCopy')), 'copy link + new link buttons');

    // unpaid
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000102'));
    await sleep(250);
    chk(!(await pg.$('#riderSend')) && new RegExp(L('selepas bayaran disahkan', 'once payment is confirmed')).test(await pg.textContent('#detailBody')), 'unpaid: no rider button, hint shown');
    // existing link without the token on this device -> Jana semula only
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000103'));
    await sleep(250);
    chk(!!(await pg.$('#riderRegen')) && !(await pg.$('#riderSend')) && !(await pg.$('#riderWa')), 'link exists (other device): "Jana semula link" only');
    chk((await pg.textContent('#riderCard')).indexOf(L('Link dihantar · tamat Rabu, 09/12/2026 · 11.59 malam', 'Link sent · expires Wednesday, 09/12/2026 · 11.59 pm')) >= 0, 'owner card: expiry day before 11.59 malam/pm');
    // on the way + issue
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000104'));
    await sleep(250);
    let det = await pg.textContent('#detailBody');
    chk(new RegExp(L('Rider dalam perjalanan sejak', 'Rider on the way since')).test(det) && new RegExp(L('Alamat tak jumpa · pagar biru', "Can't find address · pagar biru")).test(det), 'on the way + rider report shown', det.slice(0, 300));
    chk(!!(await pg.$('#waRider')), 'waRider (customer) button kept');
    // done with POD
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000105'));
    await pg.waitForFunction(() => { const i = document.querySelector('[data-rider-pod]'); return i && /^data:/.test(i.src); }, null, { timeout: 3000 }).catch(() => {});
    det = await pg.textContent('#detailBody');
    chk(await pg.evaluate(() => { const i = document.querySelector('[data-rider-pod]'); return !!i && /^data:/.test(i.src); }), 'POD image via signed URL');
    chk(new RegExp(L('30 m dari lokasi customer', "30 m from the customer's location")).test(det) && new RegExp(L('ketepatan ±12 m', 'accuracy ±12 m')).test(det), 'distance + accuracy', det.slice(0, 300));
    chk(!(await pg.$('#riderSend')) && !(await pg.$('#riderRegen')), 'done: no link buttons');
    // POD deleted
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000106'));
    await sleep(250);
    det = await pg.textContent('#detailBody');
    chk(new RegExp(L('Gambar POD dah dipadam \\(lebih 3 hari\\)', 'POD photo deleted \\(older than 3 days\\)')).test(det) && /41 m/.test(det) && !(await pg.$('[data-rider-pod]')), 'POD deleted: message, distance kept, no image');
    // done without POD
    await pg.evaluate(() => openDetail('00000000-0000-4000-8000-000000000107'));
    await sleep(250);
    chk(new RegExp(L('Selesai tanpa POD', 'Done without POD')).test(await pg.textContent('#detailBody')), 'done without POD shown in detail');
    chk(await noOverflow(pg), 'owner detail no horizontal overflow');

    // mapRow: rider link + rider_issue events
    const mr = await pg.evaluate(() => {
      const o = DataAPI.mapRow({ id: 'x', status: 'on_the_way', items: [], slc_order_events: [
        { status: 'payment_confirmed', at: '2026-12-08T01:00:00Z' }, { status: 'on_the_way', at: '2026-12-08T03:00:00Z', actor: 'rider' },
        { status: 'rider_issue', at: '2026-12-08T03:30:00Z', note: 'no_answer: ' }],
        slc_rider_links: [{ id: 'old', created_at: '2026-12-08T00:00:00Z', revoked_at: '2026-12-08T00:30:00Z' },
          { id: 'cur', created_at: '2026-12-08T00:31:00Z', expires_at: '2026-12-09T16:00:00Z', started_at: '2026-12-08T03:00:00Z', pod_status: 'uploading', pod_path: 'p', pod_dist_m: '12.5' }] });
      return { hist: o.statusHistory.map((h) => h.status), issues: o.riderIssues.length, link: o.rider && o.rider.linkId, podSaved: o.rider.podSaved, podPath: o.rider.podPath };
    });
    chk(mr.hist.join() === 'payment_confirmed,on_the_way' && mr.issues === 1, 'mapRow: rider_issue not a status stage, kept as rider report', mr);
    chk(mr.link === 'cur' && mr.podSaved === false && mr.podPath === null, 'mapRow: newest non-revoked link, unsaved POD path hidden', mr);
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();

    // ?order= deep link
    ({ ctx, pg, errs } = await ownerPage(b, lang, w, '?order=00000000-0000-4000-8000-000000000105'));
    await pg.waitForFunction(() => document.getElementById('detailSheet').classList.contains('open'), null, { timeout: 5000 }).catch(() => {});
    const dl = await pg.evaluate(() => ({ open: document.getElementById('detailSheet').classList.contains('open'), body: document.getElementById('detailBody').innerText, search: location.search }));
    chk(dl.open && /SLC-2612-0105/.test(dl.body), '?order=<uuid> opens that order after login', dl.body.slice(0, 80));
    chk(dl.search === '', 'order param removed from the URL', dl.search);
    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();
    ({ ctx, pg, errs } = await ownerPage(b, lang, w, '?order=not-a-uuid'));
    chk(await pg.evaluate(() => !document.getElementById('detailSheet').classList.contains('open')), 'bad ?order= ignored');
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})();
