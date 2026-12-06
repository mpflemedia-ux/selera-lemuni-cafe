// v91: Stok — kiraan malam / perlu beli / tetapan (owner).
// Usage: serve the repo root, then: node tests/stock.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode, no network, no credentials): the owner page opens on a fake stored session,
// then DataAPI + StockAPI run on localStorage (seeded like sql/stock/2026-12-06_stock.sql).
// Not referenced by any app page and not in the service-worker PRECACHE.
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

async function ownerPage(b, lang, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      localStorage.setItem('sl-lang', a.lang);
      localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      const raw = localStorage.getItem('sl-settings') || '{}';
      const cur = JSON.parse(raw); cur.blockedDates = ['2026-12-14']; localStorage.setItem('sl-settings', JSON.stringify(cur));
    } catch (e) {}
    const iv = setInterval(() => {
      try {
        if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) {
          DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv);
          StockAPI.loaded = false; StockAPI.err = ''; StockAPI.loading = null;
        }
      } catch (e) {}
    }, 5);
  }, { lang, sess: fakeSession() });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + 'owner.html');
  await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  await pg.waitForTimeout(400);
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const { ctx, pg, errs } = await ownerPage(b, lang, w);
    // the settings key used by this app
    const blk = await pg.evaluate(() => { const k = CONFIG.storage.settings; const cur = JSON.parse(localStorage.getItem(k) || '{}'); cur.blockedDates = ['2026-12-14']; localStorage.setItem(k, JSON.stringify(cur)); return blockedDatesList(); });
    chk(blk.indexOf('2026-12-14') >= 0, 'blocked date 14/12 set for the test', blk);

    // ---------- pure calc ----------
    const u = await pg.evaluate(async () => {
      StockAPI.loaded = false; StockAPI.err = '';
      const st = JSON.parse(JSON.stringify(await StockAPI.load(true)));
      const id = (c) => String(st.items.find((i) => i.code === c).id);
      const ord = (lines, extra) => Object.assign({ id: 'o' + Math.random(), mode: 'set', status: 'payment_confirmed', date: '2026-12-07',
        items: lines.map((l) => ({ code: l[0], qty: l[1], opts: l[2] ? { cook: l[2] } : {} })) }, extra || {});
      const need = (orders, c) => { const r = stockDemand('2026-12-07', orders, st.items, st.recipes).rows.find((x) => x.item.code === c); return [r.need, r.raw]; };
      const limauN = [0, 1, 2, 3, 6].map((n) => need(Array.from({ length: n }, () => ord([['SLC-SET-02', 1, 'Stim Limau']])), 'limau')[0]);
      const mixed = [ord([['SLC-SET-02', 1, 'Stim Limau']]), ord([['SLC-SET-02', 2, 'Stim Limau']]), ord([['SLC-SET-03', 1, 'Stim Lemon'], ['SLC-LAUK-05', 1, 'Stim Lemon']])];
      // the 2 live orders for Mon 07/12 the owner named + noise that must not count
      const real = [ord([['SLC-LAUK-02', 1, 'Stim Halia'], ['SLC-LAUK-01', 1, 'Masak Lada Hitam']]), ord([['SLC-GRILL-01', 1, '']]),
        ord([['SLC-SET-01', 1, 'Ayam Bakar']], { status: 'awaiting_payment' }), ord([['SLC-SET-01', 1, 'Ayam Bakar']], { status: 'awaiting_quote' }),
        ord([['SLC-SET-01', 1, 'Ayam Bakar']], { status: 'cancelled' }), ord([['SLC-SET-01', 5, '']], { date: '2026-12-10' })];
      const third = ord([['SLC-LAUK-01', 1, 'Ayam Bakar'], ['SLC-LAUK-02', 1, 'Stim Lemon'], ['SLC-LAUK-03', 1, 'Bakar'], ['SLC-LAUK-05', 1, 'Bakar'], ['SLC-ITEM-01', 1, 'Bakar']]);
      const pick = (orders) => { const d = stockDemand('2026-12-07', orders, st.items, st.recipes); const o = {}; d.rows.forEach((r) => { if (r.raw) o[r.item.code] = r.item.use_unit ? r.need + '(' + r.raw + ' ' + r.item.use_unit + ')' : r.need; }); return { n: d.orders, o }; };
      const pkg = { id: 'p1', mode: 'package', status: 'in_calendar', days: [{ date: '2026-12-07', dishes: [{ protein: 'siakap', cook: 'Stim Limau' }, { protein: 'ayam', cook: 'Sup Ayam' }] }, { date: '2026-12-08', dishes: [{ protein: 'salmon', cook: 'Bakar' }] }] };
      // cook day from count date (6 AM rule), not from the clock
      const kl = (s) => new Date(s + '+08:00');
      const lastSun = { items: st.items, recipes: st.recipes, counts: st.items.map((i) => ({ count_date: '2026-12-06', item_id: i.id, qty: 0, updated_at: '2026-12-06T13:42:00Z' })) };
      return {
        limauN, mixed: [need(mixed, 'limau'), need(mixed, 'lemon')], two: need([ord([['SLC-SET-02', 1, 'Stim Limau']]), ord([['SLC-SET-04', 1, 'Stim Limau']])], 'limau'),
        real: pick(real), real3: pick(real.concat([third])), pkg: pick([pkg]),
        cookDay: [stockNextCookDay('2026-12-04'), stockNextCookDay('2026-12-05'), stockNextCookDay('2026-12-06'), stockNextCookDay('2026-12-13'), stockNextCookDay('2026-12-07')],
        cntDate: [stockCountDateFor(kl('2026-12-07T05:59:00')), stockCountDateFor(kl('2026-12-07T06:00:00')), stockCountDateFor(kl('2026-12-06T21:42:00')), stockCountDateFor(kl('2026-12-07T00:30:00'))],
        monMorning: (() => { const p = stockPlan(real, lastSun, kl('2026-12-07T08:00:00')); return [p.countDate, p.cookDate, p.stale, p.toBuy]; })(),
        cookMatch: [stockCookMatches('Stim Limau', 'Stim Limau'), stockCookMatches(' stim  limau ', 'Stim Limau'), stockCookMatches('Ikan Stim Limau', 'Stim Limau'), stockCookMatches('Stim Limau Nipis', 'Stim Limau'), stockCookMatches('', 'Stim Limau')],
        conv: [stockToCountUnit({ use_unit: 'hiris', per_unit: 5 }, 0), stockToCountUnit({ use_unit: 'hiris', per_unit: 5 }, 5), stockToCountUnit({ use_unit: 'hiris', per_unit: 5 }, 5.0000001), stockToCountUnit({ use_unit: 'hiris', per_unit: 5 }, 5.01), stockToCountUnit({}, 1.5)]
      };
    });
    chk(u.limauN.join() === '0,1,1,2,3', 'Stim Limau 0/1/2/3/6 orders -> 0/1/1/2/3 biji (2 hiris, per 5)', u.limauN);
    chk(JSON.stringify(u.mixed) === '[[2,6],[1,4]]', 'Stim Limau + Stim Lemon counted separately (6 hiris -> 2, 4 hiris -> 1)', u.mixed);
    chk(JSON.stringify(u.two) === '[1,4]', '2 orders x 2 hiris = 4 hiris -> 1 biji (no per-order rounding)', u.two);
    chk(u.real.n === 2 && JSON.stringify(u.real.o) === '{"ayam":1,"cb":1,"siakap":1,"oren":1}', 'live Mon 07/12 (2 orders): Ayam 1, CB 1, Siakap 1, Oren 1; awaiting/cancelled/other date ignored', u.real);
    chk(u.real3.n === 3 && JSON.stringify(u.real3.o) === '{"ayam":2,"cb":1,"siakap":2,"tenggiri":1,"merah":1,"salmon":1,"oren":1,"lemon":"1(2 hiris)"}', 'with the 3rd order (06/12 3:05 PM): lauk add no orange, Stim Lemon 2 hiris', u.real3);
    chk(JSON.stringify(u.pkg.o) === '{"ayam":1,"siakap":1,"limau":"1(2 hiris)"}', 'package day: protein + cooking-style rule, only that date', u.pkg);
    chk(u.cookDay.join() === '2026-12-07,2026-12-07,2026-12-07,2026-12-15,2026-12-08', 'next cook day: Fri/Sat/Sun -> Mon; Sun 13/12 skips blocked 14/12 -> Tue', u.cookDay);
    chk(u.cntDate.join() === '2026-12-06,2026-12-07,2026-12-06,2026-12-06', 'count date: before 6 AM = previous night', u.cntDate);
    chk(u.monMorning.join() === '2026-12-06,2026-12-07,false,4', 'count Sun night, open Mon 8 AM -> still for Mon 07/12', u.monMorning);
    chk(u.cookMatch.join() === 'true,true,true,false,false', 'cooking-style match (exact / trimmed / suffix only)', u.cookMatch);
    chk(u.conv.join() === '0,1,1,2,2', 'unit conversion: ceil, float noise ignored', u.conv);

    // ---------- UI: Kiraan malam ----------
    const today = await pg.evaluate(() => stockCountDateFor());
    const cookDay = await pg.evaluate((d) => stockNextCookDay(d), today);
    await pg.evaluate((cd) => {
      const mk = (code, qty, cook) => ({ code, qty, opts: cook ? { cook } : {} });
      const o = (items, st) => ({ id: 'T' + Math.random().toString(36).slice(2), mode: 'set', status: st || 'payment_confirmed', date: cd, name: 'Ujian', phone: '60123456789', items, createdAt: new Date().toISOString() });
      DataAPI._cache = [o([mk('SLC-SET-01', 3, 'Bakar')]), o([mk('SLC-SET-02', 2, 'Stim Limau')]), o([mk('SLC-SET-02', 1, 'Stim Limau')]),
        o([mk('SLC-GRILL-01', 2)]), o([mk('SLC-SET-01', 9)], 'awaiting_payment')];
      DataAPI._writeLocal(DataAPI._cache);
      showView('stok');
    }, cookDay);
    await pg.waitForTimeout(500);
    await pg.click('[data-stk-tab="kiraan"]');
    await pg.waitForTimeout(200);
    const k = await pg.evaluate(() => ({
      title: document.getElementById('pageTitle').textContent,
      rows: document.querySelectorAll('[data-stk-cnt]').length,
      names: Array.from(document.querySelectorAll('.cnt-row strong')).map((e) => e.textContent),
      btn: (() => { const r = document.querySelector('[data-stk-step]').getBoundingClientRect(); return [r.width, r.height]; })(),
      inp: (() => { const r = document.querySelector('[data-stk-cnt]').getBoundingClientRect(); return r.height; })(),
      forTxt: document.querySelector('.stk-for').textContent
    }));
    chk(k.title === (lang === 'en' ? 'Stock' : 'Stok') && k.rows === 9, 'Stok page opens, 9 seeded items', k);
    chk(k.names[0] === (lang === 'en' ? 'Chicken' : 'Ayam') && k.names[8] === 'Lemon', 'items in seed order', k.names);
    chk(k.btn[0] >= 48 && k.btn[1] >= 48 && k.inp >= 48, 'thumb-size steppers + input (>=48px)', [k.btn, k.inp]);
    chk(k.forTxt.indexOf('→') > 0, 'count date -> cook day line', k.forTxt);
    // fill: Ayam 2, CB 0, Siakap 7, Tenggiri 8, Merah 6, Salmon 1, Oren 5, Limau 1, Lemon 0
    const counts = [2, 0, 7, 8, 6, 1, 5, 1, 0];
    const ids = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.getAttribute('data-stk-cnt')));
    for (let i = 0; i < ids.length; i++) {
      if (i === 0) { await pg.click(`[data-stk-step="${ids[0]}"][data-d="1"]`); await pg.click(`[data-stk-step="${ids[0]}"][data-d="1"]`); await pg.click(`[data-stk-step="${ids[0]}"][data-d="1"]`); await pg.click(`[data-stk-step="${ids[0]}"][data-d="-1"]`); continue; }
      await pg.fill(`[data-stk-cnt="${ids[i]}"]`, String(counts[i]));
    }
    const minus0 = await pg.evaluate((id) => { document.querySelector(`[data-stk-step="${id}"][data-d="-1"]`).click(); document.querySelector(`[data-stk-step="${id}"][data-d="-1"]`).click(); return document.querySelector(`[data-stk-cnt="${id}"]`).value; }, ids[1]);
    chk(minus0 === '0', 'minus never goes below 0', minus0);
    chk(await pg.evaluate(() => slcPageBusy()), 'unsaved count blocks background re-render / app reload');
    // sticky Simpan never covers the last row
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await pg.waitForTimeout(150);
    const cover = await pg.evaluate(() => { const rows = document.querySelectorAll('.cnt-row'); const last = rows[rows.length - 1].getBoundingClientRect(); const bar = document.querySelector('.stk-save').getBoundingClientRect(); return [Math.round(last.bottom), Math.round(bar.top)]; });
    chk(cover[0] <= cover[1], 'Simpan bar does not cover the last row at the bottom', cover);
    if (shots) await pg.screenshot({ path: shots + 'stok-kiraan-' + lang + '-' + w + '.png' });
    await pg.click('[data-stk-save-count]');
    await pg.waitForTimeout(400);
    const saved = await pg.evaluate((d) => ({ n: StockAPI.st.counts.filter((c) => c.count_date === d).length, tab: StockUI.tab, toast: (document.getElementById('appToast') || document.querySelector('.app-toast') || {}).textContent || '' }), today);
    chk(saved.n === 9 && saved.tab === 'beli', 'Simpan -> 9 rows for the date, opens Perlu beli', saved);

    // ---------- UI: Perlu beli ----------
    const buy = await pg.evaluate(() => {
      const row = (c) => { const r = document.querySelector('[data-stk-buy="' + c + '"]'); return r ? [r.querySelector('[data-have]').textContent, r.querySelector('[data-need]').textContent, r.querySelector('[data-buy]').textContent, (r.querySelector('.spill') || {}).className, r.querySelector('.hint').textContent] : null; };
      return { ayam: row('ayam'), cb: row('cb'), siakap: row('siakap'), oren: row('oren'), limau: row('limau'), lemon: row('lemon'),
        flow: document.querySelector('.stk-flow').textContent, tabBadge: (document.querySelector('[data-stk-tab="beli"] .d-count') || {}).textContent,
        drawerBadge: (document.querySelector('[data-view="stok"] .d-count') || {}).textContent };
    });
    chk(buy.ayam && buy.ayam.slice(0, 3).join() === '2,3,1' && /warn/.test(buy.ayam[3]), 'Ayam: Ada 2, Perlu 3, Beli 1, Tak cukup', buy.ayam);
    chk(buy.cb.slice(0, 3).join() === '0,2,2', 'CB: grill x2 -> Perlu 2, Beli 2', buy.cb);
    chk(buy.siakap.slice(0, 3).join() === '7,3,0' && /ok/.test(buy.siakap[3]), 'Siakap: enough -> Beli 0, Cukup', buy.siakap);
    chk(buy.oren.slice(0, 3).join() === '5,8,3', 'Oren: 3+3+2 sets -> Perlu 8, Beli 3', buy.oren);
    chk(buy.limau.slice(0, 3).join() === '1,2,1' && /\(6 hiris\)/.test(buy.limau[4]), 'Limau: 3 x Stim Limau = 6 hiris -> Perlu 2 biji (6 hiris), Beli 1', buy.limau);
    chk(buy.lemon.slice(0, 3).join() === '0,0,0', 'Lemon: none needed', buy.lemon);
    chk(/→/.test(buy.flow), 'header shows Kiraan -> Untuk masak', buy.flow);
    chk(buy.tabBadge === '4' && buy.drawerBadge === '4', 'badge = items to buy (tab + drawer)', [buy.tabBadge, buy.drawerBadge]);
    if (shots) await pg.screenshot({ path: shots + 'stok-beli-' + lang + '-' + w + '.png', fullPage: true });
    // new order comes in -> recomputed on re-render
    await pg.evaluate((cd) => { DataAPI._cache.push({ id: 'Tnew', mode: 'set', status: 'payment_confirmed', date: cd, items: [{ code: 'SLC-SET-04', qty: 1, opts: { cook: 'Stim Lemon' } }] }); DataAPI._writeLocal(DataAPI._cache); ownerRerenderSafe(); }, cookDay);
    await pg.waitForTimeout(200);
    const after = await pg.evaluate(() => { const r = document.querySelector('[data-stk-buy="lemon"]'); return [r.querySelector('[data-need]').textContent, r.querySelector('[data-buy]').textContent]; });
    chk(after.join() === '1,1', 'new order (Stim Lemon) -> Lemon Perlu 1 Beli 1 after refresh', after);
    // safety stock adds to Beli
    await pg.evaluate(async () => { const it = StockAPI.st.items.find((i) => i.code === 'siakap'); await StockAPI.saveItem(Object.assign({}, it, { safety_qty: 6 })); renderStok(); });
    const sk = await pg.evaluate(() => { const r = document.querySelector('[data-stk-buy="siakap"]'); return [r.querySelector('[data-buy]').textContent, (r.querySelector('.spill') || {}).className]; });
    chk(sk[0] === '2' && /amber/.test(sk[1]), 'safety stock: Siakap 3 + 6 - 7 = 2, status Stok selamat', sk);
    // Lihat Senarai Masak -> same cook day
    await pg.click('[data-stk-cook]');
    await pg.waitForTimeout(250);
    const cv = await pg.evaluate(() => [view, document.getElementById('cookDate').value]);
    chk(cv[0] === 'cook' && cv[1] === cookDay, 'Lihat Senarai Masak opens the same cook day', cv);
    await pg.evaluate(() => showView('stok'));

    // ---------- re-save same date (upsert) + prefill next date ----------
    await pg.click('[data-stk-tab="kiraan"]');
    await pg.waitForTimeout(150);
    const hintSaved = await pg.evaluate(() => document.querySelectorAll('.stk-head .hint')[1].textContent);
    await pg.fill(`[data-stk-cnt="${ids[8]}"]`, '4');
    await pg.click('[data-stk-save-count]');
    await pg.waitForTimeout(300);
    const up = await pg.evaluate((d) => { const c = StockAPI.st.counts.filter((x) => x.count_date === d); return [c.length, c.length ? c.reduce((n, x) => n + x.qty, 0) : 0]; }, today);
    chk(up[0] === 9 && up[1] === 34, 'save again same date updates (still 9 rows)', { up, hintSaved });
    await pg.click('[data-stk-tab="kiraan"]');
    const next = await pg.evaluate((d) => addDaysISO(d, 1), today);
    await pg.fill('#stkDate', next);
    await pg.dispatchEvent('#stkDate', 'change');
    await pg.waitForTimeout(150);
    const pre = await pg.evaluate(() => ({ vals: Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.value).join(), hint: document.querySelectorAll('.stk-head .hint')[1].textContent }));
    chk(pre.vals === '2,0,7,8,6,1,5,1,4', 'new date prefilled with the last count', pre);

    // ---------- Tetapan ----------
    await pg.click('[data-stk-tab="tetapan"]');
    await pg.waitForTimeout(150);
    const ts = await pg.evaluate(() => ({
      rules: Array.from(document.querySelectorAll('[data-stk-rule^="cook:"] li')).map((e) => e.textContent),
      setAyam: Array.from(document.querySelectorAll('[data-stk-rule="menu:SLC-SET-01"] li')).map((e) => e.textContent),
      salmonLauk: !!document.querySelector('[data-stk-rule="menu:SLC-ITEM-01"]'),
      notCounted: Array.from(document.querySelectorAll('.norcp .chip')).map((e) => e.textContent)
    }));
    const L = lang === 'en' ? { limau: 'Lime', lemon: 'Lemon', ayam: 'Chicken', oren: 'Orange' } : { limau: 'Limau', lemon: 'Lemon', ayam: 'Ayam', oren: 'Buah Oren' };
    chk(ts.rules.join() === '+2 hiris ' + L.lemon + ',+2 hiris ' + L.limau, 'cooking-style rules shown in use unit', ts.rules);
    chk(ts.setAyam.join() === '1 × ' + L.ayam + ',1 × ' + L.oren && ts.salmonLauk, 'recipes by live menu code (SET-01, ITEM-01)', ts);
    chk(ts.notCounted.length >= 4, 'menus with no ingredient listed as not counted', ts.notCounted);
    if (shots) await pg.screenshot({ path: shots + 'stok-tetapan-' + lang + '-' + w + '.png', fullPage: true });
    // edit Limau: change per_unit -> warning, save -> toast warning
    const limauId = await pg.evaluate(() => String(StockAPI.st.items.find((i) => i.code === 'limau').id));
    await pg.click(`[data-stk-item-edit="${limauId}"]`);
    await pg.waitForTimeout(100);
    const w0 = await pg.evaluate(() => document.querySelector('[data-stk-use-warn]').classList.contains('hidden'));
    await pg.fill('#stkFPer', '4');
    const w1 = await pg.evaluate(() => ({ hidden: document.querySelector('[data-stk-use-warn]').classList.contains('hidden'), txt: document.querySelector('[data-stk-use-warn]').textContent }));
    chk(w0 && !w1.hidden && /hiris/.test(w1.txt), 'use-unit warning appears only when changed', w1);
    if (shots) await pg.screenshot({ path: shots + 'stok-form-' + lang + '-' + w + '.png' });
    await pg.fill('#stkFPer', '');
    await pg.fill('#stkFUse', '');
    const w2 = await pg.evaluate(() => !document.querySelector('[data-stk-use-warn]').classList.contains('hidden'));
    chk(w2, 'warning also when use unit cleared');
    await pg.fill('#stkFUse', 'hiris');
    const bad = await pg.evaluate(() => { document.querySelector('[data-stk-item-save]').click(); return !!document.querySelector('[data-stk-form]'); });
    chk(bad, 'use unit without "1 biji = N" is rejected (form stays)');
    await pg.fill('#stkFPer', '4');
    await pg.click('[data-stk-item-save]');
    await pg.waitForTimeout(250);
    const lim = await pg.evaluate(() => StockAPI.st.items.find((i) => i.code === 'limau'));
    chk(lim.use_unit === 'hiris' && Number(lim.per_unit) === 4, 'Limau saved 1 biji = 4 hiris', [lim.use_unit, lim.per_unit]);
    // add ingredient -> appears in Kiraan + recipe choices; deactivate -> hidden
    await pg.click('[data-stk-item-new]');
    await pg.fill('#stkFBm', 'Kentang'); await pg.fill('#stkFEn', 'Potato'); await pg.fill('#stkFUnit', 'kg');
    await pg.click('[data-stk-item-save]');
    await pg.waitForTimeout(250);
    const added = await pg.evaluate(() => StockAPI.st.items.filter((i) => !i.deleted_at).length);
    chk(added === 10, 'new ingredient added', added);
    // reorder: move Ayam down
    const ayamId = await pg.evaluate(() => String(StockAPI.st.items.find((i) => i.code === 'ayam').id));
    await pg.click(`[data-stk-move="${ayamId}"][data-d="1"]`);
    await pg.waitForTimeout(200);
    const order = await pg.evaluate(() => stockActiveItems(StockAPI.st.items).slice(0, 2).map((i) => i.code).join());
    chk(order === 'cb,ayam', 'reorder (Ayam down)', order);
    const kentId = await pg.evaluate(() => String(StockAPI.st.items.find((i) => i.name_bm === 'Kentang').id));
    await pg.click(`[data-stk-active="${kentId}"]`);
    await pg.waitForTimeout(200);
    await pg.click('[data-stk-tab="kiraan"]');
    await pg.waitForTimeout(150);
    const kc = await pg.evaluate(() => document.querySelectorAll('[data-stk-cnt]').length);
    chk(kc === 9, 'inactive ingredient hidden from Kiraan malam', kc);
    // recipe edit: Set Ayam + Kentang? (inactive, not offered) -> add Lemon 1 hiris, save
    await pg.click('[data-stk-tab="tetapan"]');
    await pg.click('[data-stk-rule-open="menu"][data-target="SLC-SET-01"]');
    await pg.waitForTimeout(100);
    const offer = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-line-item="0"] option')).map((o) => o.textContent));
    chk(offer.indexOf('Kentang') < 0 && offer.indexOf('Potato') < 0, 'inactive ingredient not offered in recipes', offer.length);
    await pg.click('[data-stk-line-add]');
    const lemonId = await pg.evaluate(() => String(StockAPI.st.items.find((i) => i.code === 'lemon').id));
    await pg.selectOption('[data-stk-line-item="2"]', lemonId);
    await pg.fill('[data-stk-line-qty="2"]', '1');
    await pg.click('[data-stk-rule-save]');
    await pg.waitForTimeout(250);
    const sa = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-rule="menu:SLC-SET-01"] li')).map((e) => e.textContent));
    chk(sa.length === 3 && sa[2] === '1 hiris Lemon', 'recipe edited (+1 hiris Lemon)', sa);
    // new cooking-style rule
    await pg.click('[data-stk-rule-new]');
    await pg.selectOption('[data-stk-rule-opt]', 'Masak Asam');
    await pg.waitForTimeout(100);
    await pg.selectOption('[data-stk-line-item="0"]', lemonId);
    await pg.fill('[data-stk-line-qty="0"]', '1');
    await pg.click('[data-stk-rule-save]');
    await pg.waitForTimeout(250);
    const nr = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-rule="cook:Masak Asam"] li')).map((e) => e.textContent));
    chk(nr.join() === '+1 hiris Lemon', 'new cooking-style rule saved', nr);

    // ---------- layout / i18n / no notifications ----------
    for (const tab of ['kiraan', 'beli', 'tetapan']) {
      await pg.click(`[data-stk-tab="${tab}"]`);
      await pg.waitForTimeout(120);
      const lay = await pg.evaluate(() => ({
        over: document.documentElement.scrollWidth > window.innerWidth,
        wrapped: Array.from(document.querySelectorAll('#view-stok button')).filter((x) => x.offsetParent && x.textContent.trim() && x.getClientRects().length && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim()).slice(0, 3)
      }));
      chk(!lay.over && lay.wrapped.length === 0, tab + ': no horizontal scroll, buttons one line', lay);
    }
    const keys = await pg.evaluate(() => { const ks = Object.keys(I18N.ms).filter((k) => /^stk|^stock$/.test(k)); return { ms: ks.length, missingEn: ks.filter((k) => !(k in I18N.en)) }; });
    chk(keys.ms > 50 && keys.missingEn.length === 0, 'i18n BM/EN complete', keys);
    const nt = await pg.evaluate(async () => /new Notification|showNotification|wa\.me|whatsapp|push-send|pushManager|NT\.notify|slc_notify/i.test(await (await fetch('stock.js')).text()));
    chk(!nt, 'no push / bell / WhatsApp in Stok code');
    if (shots && w === 390) {
      await pg.evaluate(() => { document.getElementById('drawer').classList.add('open'); });
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: shots + 'stok-drawer-' + lang + '-' + w + '.png' });
    }
    chk(errs.length === 0, '0 page errors', errs);
    await ctx.close();
  }
  // desktop shots
  if (shots) {
    for (const lang of ['ms', 'en']) {
      const { ctx, pg } = await ownerPage(b, lang, 1280);
      await pg.evaluate(async () => {
        const st = await StockAPI.load(true);
        const d = stockCountDateFor(), cd = stockNextCookDay(d);
        await StockAPI.saveCount(d, Object.fromEntries(st.items.map((i, ix) => [String(i.id), [2, 0, 7, 8, 6, 1, 5, 1, 0][ix] || 0])));
        DataAPI._cache = [{ id: 'D1', mode: 'set', status: 'payment_confirmed', date: cd, items: [{ code: 'SLC-SET-01', qty: 3, opts: {} }, { code: 'SLC-SET-02', qty: 3, opts: { cook: 'Stim Limau' } }, { code: 'SLC-GRILL-01', qty: 2, opts: {} }] }];
        DataAPI._writeLocal(DataAPI._cache);
        StockUI.tab = 'beli'; showView('stok');
      });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: shots + 'stok-beli-' + lang + '-1280.png', fullPage: true });
      await ctx.close();
    }
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
