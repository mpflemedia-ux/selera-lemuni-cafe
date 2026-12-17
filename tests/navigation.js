
const puppeteer = require('/home/box/.local/lib/node_modules/puppeteer-core');
const fs = require('fs');
const out = '/workspace/slc-stok/shots107';
fs.mkdirSync(out, { recursive: true });
const base = process.argv[2] || 'http://127.0.0.1:18471/';
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const sess = { access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
  for (const lang of ['ms', 'en']) {
    console.log('== ' + lang);
    const pg = await b.newPage();
    await pg.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const errs = [];
    pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
    await pg.setRequestInterception(true);
    pg.on('request', (r) => { if (/supabase\.co/.test(r.url())) r.abort(); else r.continue(); });
    await pg.evaluateOnNewDocument((a) => {
      try { localStorage.setItem('sl-lang', a.lang); if (!sessionStorage.getItem('t107')) { localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess)); sessionStorage.setItem('t107', '1'); } } catch (e) {}
      const iv = setInterval(() => { try {
        if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) {
          DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv);
        } } catch (e) {} }, 5);
    }, { lang, sess });
    const state = () => pg.evaluate(() => ({ view, hash: location.hash, depth: history.state && history.state.slcNav ? history.state.slcNav.depth : null,
      drawer: document.getElementById('drawer').classList.contains('open'), detail: document.getElementById('detailSheet').classList.contains('open'),
      sheets: [...document.querySelectorAll('.sheet.open')].map((s) => s.id), stkMode: typeof StockUI !== 'undefined' ? StockUI.mode : null, len: history.length }));
    const go = async (v) => { await pg.evaluate((v) => showView(v), v); await sleep(400); };
    const back = async () => { await pg.evaluate(() => history.back()); await sleep(500); };
    await pg.goto(base + 'owner.html', { waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(800);
    let s = await state();
    chk(s.view === 'dash', 'starts on Dashboard', s);
    // navigate dash -> stok -> orders -> settings
    await go('stok'); await go('orders'); await go('settings');
    s = await state();
    chk(s.view === 'settings' && s.hash === '#settings', 'navigate to Settings updates hash', s);
    await pg.reload({ waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(900);
    s = await state();
    chk(s.view === 'settings' && s.hash === '#settings', 'reload on Settings stays on Settings', s);
    await pg.screenshot({ path: out + '/reload-settings-' + lang + '.png' });
    await back(); s = await state();
    chk(s.view === 'orders', 'back -> Orders (previous page)', s);
    await back(); s = await state();
    chk(s.view === 'stok', 'back -> Stok', s);
    await back(); s = await state();
    chk(s.view === 'dash', 'back -> Dashboard', s);
    // same page twice: no duplicate
    await go('stok'); const l1 = (await state()).len; await go('stok'); await pg.evaluate(() => showView('stok')); await sleep(300);
    const l2 = (await state()).len;
    chk(l1 === l2, 'opening the same page again adds no history entry', [l1, l2]);
    // drawer: back closes drawer only
    await pg.click('#openDrawer'); await sleep(400);
    s = await state(); chk(s.drawer, 'drawer open', s.drawer);
    await back(); s = await state();
    chk(!s.drawer && s.view === 'stok', 'back closes drawer, stays on Stok', s);
    // stok history persists on reload
    await pg.click('[data-stk-hist-open]'); await sleep(500);
    s = await state(); chk(s.hash === '#stok/history' && s.stkMode === 'history', 'Stok history -> #stok/history', s);
    await pg.reload({ waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(1200);
    s = await state(); chk(s.view === 'stok' && s.stkMode === 'history', 'reload keeps Stok history view', s);
    await pg.screenshot({ path: out + '/reload-stok-history-' + lang + '.png' });
    await back(); s = await state();
    chk(s.view === 'stok' && s.stkMode === 'count', 'back from history -> Kiraan malam', s);
    // order detail
    await go('orders');
    const oid = await pg.evaluate(() => { const o = { id: 'loc-test-1', mode: 'set', status: 'payment_confirmed', date: todayISO(), name: 'TEST Nav', phone: '60100000000', items: [], createdAt: new Date().toISOString() }; DataAPI._cache = [o]; DataAPI._writeLocal(DataAPI._cache); renderOrders(); return o.id; });
    await pg.evaluate((id) => openDetail(id), oid); await sleep(500);
    s = await state(); chk(s.detail && s.hash === '#orders/' + oid, 'open order detail -> #orders/<id>', s);
    await pg.reload({ waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(1500);
    s = await state(); chk(s.view === 'orders' && s.detail, 'reload keeps order detail open', s);
    await pg.screenshot({ path: out + '/reload-order-detail-' + lang + '.png' });
    await back(); s = await state();
    chk(!s.detail && s.view === 'orders' && s.hash === '#orders', 'back closes order detail, stays on Orders', s);
    // deep link while logged in
    await pg.goto('about:blank'); await pg.goto(base + 'owner.html#stok', { waitUntil: 'networkidle2' }); await sleep(1200);
    s = await state(); chk(s.view === 'stok', 'deep link #stok opens Stok', s);
    await back(); s = await state(); chk(s.view === 'dash', 'back from deep-linked Stok -> Dashboard', s);

    await go('stok');
    const sheetOpened = await pg.evaluate(async () => { const s = document.getElementById('stkConfirmSheet') || document.querySelector('.sheet:not(#detailSheet)'); if (!s) return ''; s.classList.add('open'); return s.id; });
    await sleep(400);
    s = await state();
    if (sheetOpened) {
      await back(); s = await state();
      chk(s.sheets.indexOf(sheetOpened) < 0 && s.view === 'stok', 'back closes sheet (' + sheetOpened + '), stays on Stok', s);
      await pg.evaluate((id) => document.getElementById(id).classList.add('open'), sheetOpened); await sleep(300);
      await pg.evaluate((id) => document.getElementById(id).classList.remove('open'), sheetOpened); await sleep(500);
      await back(); s = await state();
      chk(s.view === 'dash', 'sheet closed via UI: next back goes to previous page (no dead entry)', s);
    } else chk(false, 'no generic sheet found');
    await go('settings'); await back(); s = await state();
    await pg.evaluate(() => history.forward()); await sleep(500); s = await state();
    chk(s.view === 'settings' && s.hash === '#settings', 'forward returns to Settings', s);

    // receipt view keeps its id across reload
    await go('orders');
    await pg.evaluate((id) => showView('receipt', id), oid); await sleep(500);
    s = await state(); const rh = s.hash;
    chk(/^#receipt\//.test(rh), 'receipt view -> #receipt/<id>', s);
    await pg.reload({ waitUntil: 'networkidle2' });
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(1200); s = await state();
    chk(s.view === 'receipt' && s.hash === rh, 'reload keeps receipt view', [rh, s]);
    await back(); s = await state();
    chk(s.view === 'orders', 'back from receipt -> Orders', s);
    // drawer on Dashboard: back closes drawer and stays
    await go('dash');
    await pg.click('#openDrawer'); await sleep(400);
    await back(); s = await state();
    chk(!s.drawer && s.view === 'dash', 'back closes drawer on Dashboard, stays', s);


    // root: back always ends at Dashboard; first back at Dashboard asks, second within 2s exits
    {
      const pg2 = await b.newPage();
      await pg2.setViewport({ width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
      await pg2.setRequestInterception(true);
      pg2.on('request', (r) => { if (/supabase\.co/.test(r.url())) r.abort(); else r.continue(); });
      await pg2.evaluateOnNewDocument((a) => { localStorage.setItem('sl-lang', a.lang); localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
        const iv = setInterval(() => { try { if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) { DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv); } } catch (e) {} }, 5); }, { lang, sess });
      const st2 = () => pg2.evaluate(() => ({ view, hash: location.hash, url: location.href, app: !document.getElementById('app').classList.contains('hidden'), toast: (document.getElementById('slcToast') || {}).textContent || '' }));
      const back2 = async () => { await pg2.evaluate(() => history.back()); await sleep(600); };
      await pg2.goto('about:blank');
      await pg2.goto(base + 'owner.html#stok', { waitUntil: 'networkidle2' });
      await pg2.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
      await sleep(1000);
      let q = await st2(); chk(q.view === 'stok', 'fresh deep link #stok opens Stok', q);
      await pg2.evaluate(() => showView('settings')); await sleep(400);
      await back2(); q = await st2(); chk(q.view === 'stok', 'deep link: back Settings -> Stok', q);
      await back2(); q = await st2(); chk(q.view === 'dash' && q.app, 'deep link: back Stok -> Dashboard (inserted beneath)', q);
      await back2(); q = await st2();
      chk(q.app && q.view === 'dash' && /owner\.html/.test(q.url) && /sekali lagi|again/i.test(q.toast), 'first back at Dashboard stays and shows exit toast', q);
      await pg2.screenshot({ path: out + '/root-exit-toast-' + lang + '.png' });
      await sleep(2400);
      await back2(); q = await st2();
      chk(q.app && q.view === 'dash' && /owner\.html/.test(q.url) && /sekali lagi|again/i.test(q.toast), 'back after the 2s window: toast again, still in app', q);
      await back2(); await sleep(800);
      const u = pg2.url();
      chk(!/owner\.html/.test(u), 'second back within 2s leaves the app (to previous page)', u);
      await pg2.close();
    }
    await pg.evaluate(() => { localStorage.removeItem('slc-owner-auth'); });
    s = await pg.evaluate(() => ({ hash: location.hash, app: !document.getElementById('app').classList.contains('hidden'), auth: !!localStorage.getItem('slc-owner-auth') }));
    if (s.app) { await pg.reload({ waitUntil: 'networkidle2' }); await sleep(1500); }
    s = await pg.evaluate(() => ({ hash: location.hash, search: location.search, app: !document.getElementById('app').classList.contains('hidden') }));
    chk(s.hash === '' && !s.app, 'logout clears hash and shows login', s);
    await pg.goto('about:blank'); await pg.goto(base + 'owner.html#settings', { waitUntil: 'networkidle2' }); await sleep(1500);
    s = await pg.evaluate(() => ({ hash: location.hash, app: !document.getElementById('app').classList.contains('hidden') }));
    chk(!s.app && s.hash === '#settings', 'logged out deep link shows login and keeps #settings', s);
    await pg.evaluate((sess) => { localStorage.setItem('slc-owner-auth', JSON.stringify(sess)); location.reload(); }, sess);
    await sleep(500);
    await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), { timeout: 15000 });
    await sleep(1200);
    s = await state();
    chk(s.view === 'settings' && s.hash === '#settings', 'after login, deep link lands on Settings', s);
    await back(); s = await state();
    chk(s.view === 'dash', 'back after deep link login -> Dashboard', s);
    chk(errs.length === 0, 'no page errors', errs);
    await pg.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
