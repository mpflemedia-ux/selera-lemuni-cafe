// v91/v105/v106: Stok — Kiraan malam only (Perlu beli / Tetapan tabs removed in v104; v105 adds confirm sheet, reminder, history, faster entry, WhatsApp share).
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
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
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

    // ---------- UI: Kiraan malam (v104: only page; v105: reminder, history, confirm sheet, faster entry, WhatsApp) ----------
    const today = await pg.evaluate(() => stockCountDateFor());
    await pg.evaluate(() => { showView('stok'); });
    await pg.waitForTimeout(600);
    await pg.evaluate(() => { showView('dash'); showView('stok'); });
    await pg.waitForTimeout(400);
    const k = await pg.evaluate(() => ({
      title: document.getElementById('pageTitle').textContent,
      tabs: document.querySelectorAll('[data-stk-tab], .stk-tabs').length,
      pane: document.querySelector('[data-stk-pane]') ? document.querySelector('[data-stk-pane]').getAttribute('data-stk-pane') : null,
      rows: document.querySelectorAll('[data-stk-cnt]').length,
      names: Array.from(document.querySelectorAll('.cnt-row strong')).map((e) => e.textContent),
      btn: (() => { const r = document.querySelector('[data-stk-step]').getBoundingClientRect(); return [r.width, r.height]; })(),
      inp: (() => { const r = document.querySelector('[data-stk-cnt]').getBoundingClientRect(); return r.height; })(),
      date: (document.querySelector('.stk-datefmt') || {}).textContent || '', groups: document.querySelectorAll('.cnt-group').length, footerH: Math.round(document.querySelector('.stk-save').getBoundingClientRect().height), hint: !!document.querySelector('.stk-save .hint'),
      hist: (document.querySelector('[data-stk-hist-open]') || {}).textContent || '',
      forTxt: document.querySelector('.stk-for').textContent,
      units: Array.from(document.querySelectorAll('.cnt-row .hint')).map((e) => e.textContent.trim()),
      drawerBadge: document.querySelectorAll('[data-view="stok"] .d-count').length
    }));
    chk(k.title === (lang === 'en' ? 'Stock' : 'Stok') && k.rows === 9, 'Stok page opens on Kiraan malam, 9 seeded items', k.rows);
    chk(k.tabs === 0 && k.pane === 'kiraan', 'no Perlu beli / Tetapan tabs; opening Stok shows Kiraan', [k.tabs, k.pane]);
    chk(k.drawerBadge === 0, 'no Perlu beli badge on the Stok drawer item', k.drawerBadge);
    chk(k.names[0] === (lang === 'en' ? 'Chicken' : 'Ayam') && k.names[8] === 'Lemon', 'items in seed order', k.names);
    chk(k.btn[0] >= 44 && k.btn[1] >= 44 && k.inp >= 44, 'compact steppers + input still >=44px', [k.btn, k.inp]);
    chk(k.groups === 1 && k.footerH <= 64 && !k.hint, 'one grouped card, slim footer (<=64px), no footer hint text', [k.groups, k.footerH, k.hint]);
    chk(/^\d{2}\/\d{2}\/\d{4}$/.test(k.date), 'date shown as DD/MM/YYYY', k.date);
    
    chk(k.forTxt.indexOf('→') > 0, 'count date -> cook day line', k.forTxt);
    const enUnits = ['pieces', 'slices', 'fish', 'pieces', 'pieces', 'slices', 'pieces', 'pieces', 'pieces'];
    const bmUnits = ['ketul', 'keping', 'ekor', 'ketul', 'ketul', 'keping', 'biji', 'biji', 'biji'];
    chk(k.units.map((u) => u.split(' · ')[0]).join('|') === (lang === 'en' ? enUnits : bmUnits).join('|'), 'units in the UI language (' + lang + ')', k.units);
    chk(k.hist.indexOf(lang === 'en' ? 'History' : 'Sejarah') === 0, 'History / Sejarah button', k.hist);

    // reminder logic (21:00 MYT rule, before-06:00 count date)
    const rem = await pg.evaluate(() => {
      const kl = (s) => new Date(s + '+08:00');
      const d = stockCountDateFor();
      const o = StockAPI._readLocal(); const keep = o.counts; o.counts = []; StockAPI._writeLocal(o); StockAPI.st = o;
      const r = [stockTonightUnsaved(kl(d + 'T20:59:00')), stockTonightUnsaved(kl(d + 'T21:00:00')), stockTonightUnsaved(kl(d + 'T23:30:00')),
        stockTonightUnsaved(kl(addDaysISO(d, 1) + 'T03:00:00'))];
      const o2 = StockAPI._readLocal(); o2.counts = keep; StockAPI._writeLocal(o2); StockAPI.st = o2;
      return r;
    });
    chk(rem.join() === 'false,true,true,true', 'reminder window: off 20:59, on from 21:00, on after midnight before 06:00', rem);

    // fill: Ayam 2, CB 0, Siakap 7, Tenggiri 8, Merah 6, Salmon 1, Oren 5, Limau 1, Lemon 0
    const counts = [2, 0, 7, 8, 6, 1, 5, 1, 0];
    const ids = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.getAttribute('data-stk-cnt')));
    for (let i = 0; i < ids.length; i++) {
      if (i === 0) { await pg.click('[data-stk-step="' + ids[0] + '"][data-d="1"]'); await pg.click('[data-stk-step="' + ids[0] + '"][data-d="1"]'); await pg.click('[data-stk-step="' + ids[0] + '"][data-d="1"]'); await pg.click('[data-stk-step="' + ids[0] + '"][data-d="-1"]'); continue; }
      await pg.fill('[data-stk-cnt="' + ids[i] + '"]', String(counts[i]));
    }
    const minus0 = await pg.evaluate((id) => { document.querySelector('[data-stk-step="' + id + '"][data-d="-1"]').click(); document.querySelector('[data-stk-step="' + id + '"][data-d="-1"]').click(); return document.querySelector('[data-stk-cnt="' + id + '"]').value; }, ids[1]);
    chk(minus0 === '0', 'minus never goes below 0', minus0);
    const holdZero = async (id) => { const bb = await (await pg.$('[data-stk-step="' + id + '"][data-d="-1"]')).boundingBox(); await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.mouse.down(); await pg.waitForTimeout(750); await pg.mouse.up(); await pg.waitForTimeout(150); };
    await holdZero(ids[3]);
    const hb = await pg.evaluate((id) => { const tag = document.querySelector('[data-stk-row="' + id + '"] .stk-zero-tag'); return [document.querySelector('[data-stk-cnt="' + id + '"]').value, !!(tag && !tag.hidden), document.querySelector('[data-stk-save-count]').textContent]; }, ids[3]);
    chk(hb[0] === '0' && hb[1], 'long-press on − sets the item to 0 (Habis/Out tag shown)', hb);
    await pg.fill('[data-stk-cnt="' + ids[3] + '"]', '8');
    await pg.dispatchEvent('[data-stk-cnt="' + ids[3] + '"]', 'input');
    chk(await pg.evaluate(() => slcPageBusy()), 'unsaved count blocks background re-render / app reload');
    await pg.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await pg.waitForTimeout(150);
    const cover = await pg.evaluate(() => { const rows = document.querySelectorAll('.cnt-row'); const last = rows[rows.length - 1].getBoundingClientRect(); const bar = document.querySelector('.stk-save').getBoundingClientRect(); return [Math.round(last.bottom), Math.round(bar.top)]; });
    chk(cover[0] <= cover[1], 'Simpan bar does not cover the last row at the bottom', cover);
    if (shots) await pg.screenshot({ path: shots + 'stok-kiraan-' + lang + '-' + w + '.png' });

    // Simpan -> confirm sheet (nothing saved yet), Kembali keeps the draft
    await pg.click('[data-stk-save-count]');
    await pg.waitForTimeout(400);
    const cf = await pg.evaluate((d) => { const s = document.getElementById('stkConfirmSheet'); return { open: !!s && s.classList.contains('open'), rows: s ? s.querySelectorAll('.stk-cf-row').length : 0, saved: StockAPI.st.counts.filter((c) => c.count_date === d).length }; }, today);
    chk(cf.open && cf.saved === 0, 'Simpan opens the check sheet before saving (nothing saved yet)', cf);
    if (shots) await pg.screenshot({ path: shots + 'stok-confirm-' + lang + '-' + w + '.png' });
    await pg.click('[data-stk-confirm-back]');
    await pg.waitForTimeout(400);
    const bk = await pg.evaluate((d) => ({ open: document.getElementById('stkConfirmSheet').classList.contains('open'), vals: Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.value).join(), saved: StockAPI.st.counts.filter((c) => c.count_date === d).length }), today);
    chk(!bk.open && bk.vals === counts.join() && bk.saved === 0, 'Kembali closes the sheet, keeps the draft, saves nothing', bk);
    await pg.click('[data-stk-save-count]');
    await pg.waitForTimeout(400);
    await pg.click('[data-stk-confirm-save]');
    await pg.waitForTimeout(500);
    const saved = await pg.evaluate((d) => ({ n: StockAPI.st.counts.filter((c) => c.count_date === d).length, pane: document.querySelector('[data-stk-pane]').getAttribute('data-stk-pane'),
      vals: Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.value).join(), wa: !!document.querySelector('[data-stk-wa]'), sheet: document.getElementById('stkConfirmSheet').classList.contains('open') }), today);
    chk(saved.n === 9 && saved.pane === 'kiraan' && saved.vals === counts.join() && !saved.sheet, 'Confirm save -> 9 rows for the date, stays on Kiraan malam', saved);
    chk(saved.wa, 'Kongsi ke WhatsApp button shown after the date is saved');
    const wa = await pg.evaluate((d) => ({ text: stockWaText(d), url: stockWaUrl(d) }), today);
    chk(wa.url.indexOf('https://wa.me/') === 0 && /Kiraan malam/.test(wa.text) && /Untuk masak:/.test(wa.text) && /- Ayam: 2 ketul/.test(wa.text) && /- Ikan Siakap: 7 ekor/.test(wa.text) && !/pieces|slices|fish/.test(wa.text), 'WhatsApp text is BM with qty + BM unit', wa.text);

    // change with a big jump -> highlighted in the sheet
    await pg.fill('[data-stk-cnt="' + ids[8] + '"]', '4');
    await pg.dispatchEvent('[data-stk-cnt="' + ids[8] + '"]', 'input');
    await pg.fill('[data-stk-cnt="' + ids[4] + '"]', '30');
    await pg.dispatchEvent('[data-stk-cnt="' + ids[4] + '"]', 'input');
    await pg.click('[data-stk-save-count]');
    await pg.waitForTimeout(400);
    const cf2 = await pg.evaluate(() => { const s = document.getElementById('stkConfirmSheet'); return { rows: Array.from(s.querySelectorAll('.stk-cf-row')).map((r) => r.innerText.replace(/\s+/g, ' ') + (r.classList.contains('jump') ? ' [JUMP]' : '')), txt: s.innerText }; });
    chk(cf2.rows.length === 2 && cf2.rows.some((r) => /Lemon/.test(r) && /0 → 4/.test(r) && !/JUMP/.test(r)) && cf2.rows.some((r) => /JUMP/.test(r) && /6 → 30/.test(r)), 'sheet lists changed items old -> new; big jump highlighted', cf2.rows);
    chk(cf2.txt.indexOf(lang === 'en' ? 'Compared with the count already saved' : 'kiraan yang dah disimpan') >= 0, 'sheet compares with the saved count of this date', cf2.txt.slice(0, 200));
    await pg.click('[data-stk-confirm-save]');
    await pg.waitForTimeout(500);
    const up = await pg.evaluate((d) => { const c = StockAPI.st.counts.filter((x) => x.count_date === d); return [c.length, c.length ? c.reduce((n, x) => n + x.qty, 0) : 0]; }, today);
    chk(up[0] === 9 && up[1] === 58, 'save again same date updates (still 9 rows)', up);

    // next date prefilled with the last count + "Sama macam semalam"
    const next = await pg.evaluate((d) => addDaysISO(d, 1), today);
    await pg.fill('#stkDate', next);
    await pg.dispatchEvent('#stkDate', 'change');
    await pg.waitForTimeout(250);
    const pre = await pg.evaluate(() => ({ vals: Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.value).join(), same: !!document.querySelector('[data-stk-same]') }));
    chk(pre.vals === '2,0,7,8,30,1,5,1,4' && pre.same, 'new date prefilled with the last count, "Sama macam semalam" shown', pre);
    await holdZero(ids[0]);
    await pg.click('[data-stk-same]');
    await pg.waitForTimeout(300);
    const sm = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-stk-cnt]')).map((e) => e.value).join());
    chk(sm === '2,0,7,8,30,1,5,1,4', '"Sama macam semalam" refills all items from the previous count', sm);

    // history (read-only)
    await pg.click('[data-stk-hist-open]');
    await pg.waitForTimeout(300);
    const hs = await pg.evaluate(() => ({ pane: document.querySelector('[data-stk-pane]').getAttribute('data-stk-pane'), cards: document.querySelectorAll('[data-stk-hist]').length,
      zeros: document.querySelectorAll('.hist-tr.zero').length, inputs: document.querySelectorAll('#view-stok input, #view-stok [data-stk-step]').length, back: !!document.querySelector('[data-stk-hist-back]') }));
    chk(hs.pane === 'history' && hs.cards === 1 && hs.zeros === 1 && hs.inputs === 0 && hs.back, 'History lists saved dates, highlights 0 (CB), read-only', hs);
    if (shots) await pg.screenshot({ path: shots + 'stok-history-' + lang + '-' + w + '.png', fullPage: true });
    await pg.click('[data-stk-hist-back]');
    await pg.waitForTimeout(300);
    chk(await pg.evaluate(() => document.querySelector('[data-stk-pane]').getAttribute('data-stk-pane')) === 'kiraan', 'back from history -> Kiraan malam');
    await pg.fill('#stkDate', today);
    await pg.dispatchEvent('#stkDate', 'change');
    await pg.waitForTimeout(250);

    // ---------- layout / i18n ----------
    for (const pane of ['kiraan', 'history']) {
      if (pane === 'history') { await pg.click('[data-stk-hist-open]'); await pg.waitForTimeout(200); }
      const lay = await pg.evaluate(() => ({
        over: document.documentElement.scrollWidth > window.innerWidth,
        wrapped: Array.from(document.querySelectorAll('#view-stok button')).filter((x) => x.offsetParent && x.textContent.trim() && x.getClientRects().length && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim()).slice(0, 3)
      }));
      chk(!lay.over && lay.wrapped.length === 0, pane + ': no horizontal scroll, buttons one line', lay);
    }
    await pg.click('[data-stk-hist-back]');
    await pg.waitForTimeout(200);
    const keys = await pg.evaluate(() => { const ks = Object.keys(I18N.ms).filter((k) => /^stk|^stock$/.test(k)); return { ms: ks.length, missingEn: ks.filter((k) => !(k in I18N.en)), missingMs: Object.keys(I18N.en).filter((k) => /^stk|^stock$/.test(k) && !(k in I18N.ms)) }; });
    chk(keys.ms >= 30 && keys.missingEn.length === 0 && keys.missingMs.length === 0, 'i18n BM/EN complete', keys);
    if (lang === 'en') {
      const en = await pg.evaluate(() => document.getElementById('view-stok').innerText);
      chk(!/ketul|keping|ekor|biji|Simpan|kiraan|Sejarah/.test(en), 'EN Stok page has no BM words', en.slice(0, 300));
    }
    const nt = await pg.evaluate(async () => /new Notification|showNotification|push-send|pushManager|NT\.notify|slc_notify/i.test(await (await fetch('stock.js')).text()));
    chk(!nt, 'no push / bell notifications in Stok code');
    if (shots && w === 390) {
      await pg.evaluate(() => { document.getElementById('drawer').classList.add('open'); });
      await pg.waitForTimeout(200);
      await pg.screenshot({ path: shots + 'stok-drawer-' + lang + '-' + w + '.png' });
    }
    chk(errs.length === 0, '0 page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
