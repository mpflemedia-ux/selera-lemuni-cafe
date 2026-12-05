// Belanja / Untung Rugi "Pick dates" chip + shared date-range validation (v89).
// Usage: serve the repo root, then: node tests/expense-range.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is fully mocked with page.route (no network, no credentials): the session JWT is fake, built at runtime.
// Not referenced by any app page and not in the service-worker PRECACHE.
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
const shots = process.argv[3] || '';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeJwt = (exp) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp, aud: 'authenticated' }) + '.fake';
const session = () => ({ access_token: fakeJwt(now() + 3600), token_type: 'bearer', expires_in: 3600, expires_at: now() + 3600, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Fixture: two expenses inside October (one split), one on each side of it.
const ROWS = [
  { id: 'e1', expense_date: '2026-10-01', vendor: 'Pasar Tani', total: 50, category: 'bahan_mentah', is_split: false, slc_expense_lines: [] },
  { id: 'e2', expense_date: '2026-10-31', vendor: 'Kedai Runcit', total: 100, category: 'bahan_mentah', is_split: true,
    slc_expense_lines: [{ name: 'Gas', qty: 1, amount: 30, category: 'gas_utiliti', sort: 1 }, { name: 'Bekas', qty: 1, amount: 20, category: 'pembungkusan', sort: 2 }] },
  { id: 'e3', expense_date: '2026-09-30', vendor: 'Luar Sept', total: 7, category: 'lain_lain', is_split: false, slc_expense_lines: [] },
  { id: 'e4', expense_date: '2026-11-01', vendor: 'Luar Nov', total: 9, category: 'lain_lain', is_split: false, slc_expense_lines: [] }
].map((r) => Object.assign({ note: '', source: 'manual', receipt_path: null, recurring_id: null, recurring_month: null, slc_expense_recurring: null, created_at: r.expense_date + 'T03:00:00Z' }, r));

async function mk(b, lang, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  const q = [];
  await ctx.route(/supabase\.co/, async (r) => {
    const u = new URL(r.request().url());
    if (/rpc\/slc_get_public_menu/.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ settings: { cafeName: 'Selera Lemuni Cafe' } }) });
    if (/auth\/v1\/token/.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session()) });
    if (/rest\/v1\/slc_expenses/.test(u.pathname)) {
      const ds = u.searchParams.getAll('expense_date');
      const gte = (ds.find((x) => x.startsWith('gte.')) || '').slice(4), lte = (ds.find((x) => x.startsWith('lte.')) || '').slice(4);
      q.push({ gte, lte });
      const rows = ROWS.filter((x) => (!gte || x.expense_date >= gte) && (!lte || x.expense_date <= lte));
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
    }
    if (/rest\/v1\/slc_settings/.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    if (/rest\/v1\//.test(u.pathname)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await ctx.addInitScript(({ l, st }) => {
    try {
      if (!sessionStorage.getItem('t-init')) {
        sessionStorage.setItem('t-init', '1');
        localStorage.setItem('sl-lang', l);
        localStorage.setItem('slc-owner-auth', JSON.stringify(st));
      }
    } catch (e) {}
  }, { l: lang, st: session() });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (/i18n missing key/.test(m.text())) errs.push('I18N ' + m.text()); });
  await pg.goto(base + 'owner.html');
  await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  return { ctx, pg, errs, q };
}
const T = (pg, k, v) => pg.evaluate(([key, vars]) => t(key, vars), [k, v || null]);
const waitText = async (pg, sel, txt, ms) => { const t0 = Date.now(); while (Date.now() - t0 < (ms || 5000)) { const s = await pg.$eval(sel, (e) => e.innerText).catch(() => ''); if (s.indexOf(txt) >= 0) return true; await sleep(100); } return false; };
const chips = (pg, root) => pg.evaluate((r) => Array.from(document.querySelectorAll(r + ' .dash-filters .chips .chip')).map((c) => ({ k: c.getAttribute('data-exp-period') || c.getAttribute('data-dash-period'), on: c.classList.contains('on'), txt: c.innerText.trim() })), root);
const chipVisible = (pg, root) => pg.evaluate((r) => {
  const c = document.querySelector(r + ' .dash-filters .chips .chip.on'); if (!c) return false;
  const row = c.parentElement.getBoundingClientRect(), b = c.getBoundingClientRect();
  return b.left >= row.left - 1 && b.right <= row.right + 1;
}, root);
const ls = (pg) => pg.evaluate(() => [localStorage.getItem('slc-exp-period'), localStorage.getItem('slc-exp-period-from'), localStorage.getItem('slc-exp-period-to')]);

(async () => {
  const b = await chromium.launch();
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    console.log('== ' + lang + ' ' + w);
    const { ctx, pg, errs, q } = await mk(b, lang, w);
    let V = '#view-belanja';
    const L = { today: await T(pg, 'periodToday'), week: await T(pg, 'periodWeek'), month: await T(pg, 'periodMonth'), last: await T(pg, 'periodLastMonth'), custom: await T(pg, 'periodCustom') };

    // Belanja: 5 chips, the 4 old ones unchanged
    await pg.evaluate(() => { localStorage.removeItem('slc-exp-period-from'); localStorage.removeItem('slc-exp-period-to'); localStorage.setItem('slc-exp-period', 'month'); showView('belanja'); });
    await waitText(pg, '#view-belanja', L.custom);
    let c = await chips(pg, '#view-belanja');
    chk(c.length === 5 && c.map((x) => x.k).join() === 'today,week,month,last_month,custom', 'Belanja: 5 chips in order', c.map((x) => x.k));
    chk(c.slice(0, 4).map((x) => x.txt).join('|') === [L.today, L.week, L.month, L.last].join('|') && c[2].on, '4 old chips: same labels, "this month" on');

    // first "Pick dates" -> default this month, chip lit + scrolled into view
    q.length = 0;
    await pg.click('#view-belanja [data-exp-period="custom"]');
    await pg.waitForSelector(V + ' [data-exp-from]', { timeout: 5000 });
    const def = await pg.evaluate(() => [document.querySelector('#view-belanja [data-exp-from]').value, document.querySelector('#view-belanja [data-exp-to]').value, dashPeriodRange('month')]);
    chk(def[0] === def[2].from && def[1] === def[2].to, 'first Pick dates -> this month', def.slice(0, 2));
    await sleep(300);
    c = await chips(pg, '#view-belanja');
    chk(c[4].on && c.filter((x) => x.on).length === 1, 'custom chip lit (only)');
    chk(await chipVisible(pg, '#view-belanja'), 'custom chip scrolled into view');
    const btn = await pg.$eval(V + ' [data-exp-apply-range]', (e) => { const r = e.getBoundingClientRect(); return { h: r.height, w: r.width, ws: getComputedStyle(e).whiteSpace, txt: e.innerText }; });
    const fit = await pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    chk(btn.h < 50 && btn.ws === 'nowrap' && btn.txt === (await T(pg, 'payApplyRange')) && fit, 'Guna tarikh one line, no horizontal page scroll', btn);

    // validation (Belanja)
    const before = await ls(pg);
    await pg.fill(V + ' [data-exp-from]', '2026-10-31'); await pg.fill(V + ' [data-exp-to]', '2026-10-01'); await pg.click(V + ' [data-exp-apply-range]');
    let err = await pg.$eval(V + ' [data-exp-range-err]', (e) => ({ show: e.classList.contains('show'), txt: e.innerText }));
    chk(err.show && err.txt === (await T(pg, 'expRangeOrder')) && JSON.stringify(await ls(pg)) === JSON.stringify(before), 'From > To -> expRangeOrder, range kept', err);
    await pg.fill(V + ' [data-exp-to]', ''); await pg.click(V + ' [data-exp-apply-range]');
    err = await pg.$eval(V + ' [data-exp-range-err]', (e) => ({ show: e.classList.contains('show'), txt: e.innerText }));
    chk(err.show && err.txt === (await T(pg, 'expRangeRequired')) && JSON.stringify(await ls(pg)) === JSON.stringify(before), 'empty To -> expRangeRequired, range kept', err);
    if (shots) await pg.screenshot({ path: shots + 'exp-range-err-' + lang + '-' + w + '.png' });

    // 01/10 - 31/10 -> query + totals (split counted once)
    q.length = 0;
    await pg.fill(V + ' [data-exp-from]', '2026-10-01'); await pg.fill(V + ' [data-exp-to]', '2026-10-31'); await pg.click(V + ' [data-exp-apply-range]');
    const lbl = await T(pg, 'expTotalRange', { from: '01/10', to: '31/10' });
    const ok = await waitText(pg, '#view-belanja .exp-total', lbl);
    chk(q.some((x) => x.gte === '2026-10-01' && x.lte === '2026-10-31'), 'query gte 2026-10-01 / lte 2026-10-31', q);
    const tot = await pg.evaluate(() => ({
      lbl: document.querySelector('#view-belanja .exp-total .lbl').innerText, num: document.querySelector('#view-belanja .exp-total .num').innerText,
      sub: document.querySelector('#view-belanja .exp-total .sub').innerText, cards: document.querySelectorAll('#view-belanja .exp-card').length,
      cats: Array.from(document.querySelectorAll('#view-belanja .cat-sum')).map((e) => e.innerText.replace(/\s+/g, ' ').trim())
    }));
    chk(ok && tot.lbl === lbl, 'label "' + lbl + '"', tot.lbl);
    chk(/RM\s?150\.00/.test(tot.num) && tot.cards === 2 && tot.sub.indexOf(await T(pg, 'expRecords', { n: 2 })) === 0 && /01\/10 – 31\/10/.test(tot.sub), 'total RM 150.00 = Σ in range (inclusive ends), 2 records', tot);
    const cb = await T(pg, 'catBahan'), cg = await T(pg, 'catGas'), cp = await T(pg, 'catPack');
    chk(tot.cats.some((x) => x.indexOf(cb) === 0 && /100\.00/.test(x)) && tot.cats.some((x) => x.indexOf(cg) === 0 && /30\.00/.test(x)) && tot.cats.some((x) => x.indexOf(cp) === 0 && /20\.00/.test(x)) && tot.cats.length === 3, 'category split: bahan 100 / gas 30 / pack 20 (no double count)', tot.cats);
    chk(JSON.stringify(await ls(pg)) === JSON.stringify(['custom', '2026-10-01', '2026-10-31']), 'range saved');
    if (shots) await pg.screenshot({ path: shots + 'exp-range-' + lang + '-' + w + '.png' });

    // old chip still works
    q.length = 0;
    await pg.click('#view-belanja [data-exp-period="month"]');
    await waitText(pg, '#view-belanja .exp-total', await T(pg, 'expTotalMonth'));
    const m = await pg.evaluate(() => dashPeriodRange('month'));
    chk(q.some((x) => x.gte === m.from && x.lte === m.to) && !(await pg.$(V + ' [data-exp-from]')), '"this month" chip: month query, range block hidden');
    // re-pick custom -> saved range reused (not reset to this month)
    await pg.click('#view-belanja [data-exp-period="custom"]');
    await pg.waitForSelector(V + ' [data-exp-from]');
    chk((await pg.$eval(V + ' [data-exp-from]', (e) => e.value)) === '2026-10-01', 'Pick dates again -> saved range reused');

    // Untung Rugi uses the same chips
    await pg.evaluate(() => showView('pnl'));
    V = '#view-pnl';
    await waitText(pg, '#view-pnl', '01/10');
    c = await chips(pg, '#view-pnl');
    const pnl = await pg.evaluate(() => ({ from: (document.querySelector('#view-pnl [data-exp-from]') || {}).value, lbl: (document.querySelector('#view-pnl .pnl-card .lbl') || {}).innerText }));
    chk(c.length === 5 && c[4].on && pnl.from === '2026-10-01' && /01\/10.31\/10/.test(pnl.lbl || ''), 'P&L: custom chip lit + same range', pnl);
    await pg.fill(V + ' [data-exp-from]', '2026-10-15'); await pg.fill(V + ' [data-exp-to]', '2026-10-10'); await pg.click(V + ' [data-exp-apply-range]');
    chk(await pg.$eval(V + ' [data-exp-range-err]', (e) => e.classList.contains('show')), 'P&L: same validation');

    // Dashboard: same validation, then card -> P&L sync, custom chip lit
    await pg.evaluate(() => showView('dash'));
    await pg.click('#view-dash [data-dash-period="custom"]');
    await pg.waitForSelector('#dashFrom');
    const dBefore = await pg.evaluate(() => [localStorage.getItem('slc-dash-period'), localStorage.getItem('slc-dash-from'), localStorage.getItem('slc-dash-to')].join('|'));
    await pg.fill('#dashFrom', '2026-09-20'); await pg.fill('#dashTo', '2026-09-01'); await pg.click('#dashApplyRange');
    let de = await pg.$eval('#dashRangeErr', (e) => ({ show: e.classList.contains('show'), txt: e.innerText }));
    const dAfter = await pg.evaluate(() => [localStorage.getItem('slc-dash-period'), localStorage.getItem('slc-dash-from'), localStorage.getItem('slc-dash-to')].join('|'));
    chk(de.show && de.txt === (await T(pg, 'expRangeOrder')) && dBefore === dAfter, 'Dashboard From > To -> expRangeOrder, range kept', de);
    await pg.fill('#dashTo', ''); await pg.click('#dashApplyRange');
    de = await pg.$eval('#dashRangeErr', (e) => ({ show: e.classList.contains('show'), txt: e.innerText }));
    chk(de.show && de.txt === (await T(pg, 'expRangeRequired')), 'Dashboard empty To -> expRangeRequired', de);
    if (shots) await pg.screenshot({ path: shots + 'dash-range-err-' + lang + '-' + w + '.png' });
    await pg.fill('#dashFrom', '2026-09-01'); await pg.fill('#dashTo', '2026-09-30'); await pg.click('#dashApplyRange');
    await sleep(300);
    chk((await pg.$eval('#dashFrom', (e) => e.value)) === '2026-09-01' && !(await pg.$eval('#dashRangeErr', (e) => e.classList.contains('show'))), 'Dashboard valid range applied');
    chk(await chipVisible(pg, '#view-dash'), 'Dashboard custom chip in view');
    q.length = 0;
    await pg.waitForSelector('#dashProfitCard');
    await pg.click('#dashProfitCard');
    await waitText(pg, '#view-pnl', '01/09');
    c = await chips(pg, '#view-pnl');
    chk(c[4].on && (await pg.$eval(V + ' [data-exp-from]', (e) => e.value)) === '2026-09-01' && q.some((x) => x.gte === '2026-09-01' && x.lte === '2026-09-30'), 'Dashboard card -> P&L: synced range, custom chip lit', c.map((x) => x.on));
    await pg.evaluate(() => showView('belanja'));
    V = '#view-belanja';
    await waitText(pg, '#view-belanja .exp-total', await T(pg, 'expTotalRange', { from: '01/09', to: '30/09' }));
    c = await chips(pg, '#view-belanja');
    const sep = await pg.evaluate(() => document.querySelector('#view-belanja .exp-total .num').innerText);
    chk(c[4].on && /RM\s?7\.00/.test(sep), 'Belanja after sync: custom chip lit, Sept total RM 7.00', sep);
    chk(errs.length === 0, '0 page errors / missing i18n', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
