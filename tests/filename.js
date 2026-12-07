// v97: file names follow the document number — Save as PDF (document.title while printing), PNG download, WA share file.
// Usage: serve the repo root, then: node tests/filename.js http://127.0.0.1:8765/
// Supabase is blocked (local mode). Fake data only. window.print, html2canvas and navigator.share are stubbed:
// each stub records the name the browser would use (title at print time, a.download, File.name).
// Baseline for "unchanged" checks = commit fc89b65 (v96).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const path = require('path');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeSession = () => ({ access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });

// v96 sources of the paper markup + 4x6 print page, to prove they are unchanged.
let OLD = '';
try {
  const src = execFileSync('git', ['show', 'fc89b65:ui.js'], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
  const fn = (name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; } return src.slice(i, j + 1).replace('function ' + name + '(', 'function __old_' + name + '('); };
  OLD = ['receiptPaperHtml', 'receiptSmallHtml', 'deliveryOrderHtml', 'applyPrintPage'].map(fn).join('\n');
} catch (e) { console.log('  (baseline fc89b65 not available: ' + e.message + ')'); }

const D = '2026-12-08';
const kt = [{ id: 1, code: 'SLC-SET-01', name: 'Set Ayam (Whole Leg)', qty: 2, price: 12, opts: { nb: 'Nasi Putih', cook: 'Bakar' } }];
const ORD = (id, rno, status, extra) => Object.assign({ id, mcoreOrderId: 'M-' + id, mode: 'set', type: 'delivery', status, date: D, receiptNo: rno,
  name: 'Pelanggan ' + id, phone: '012-345' + String(id.length).padStart(4, '0'), address: 'No 1, Jalan Mawar, 53100 Kuala Lumpur', items: kt, deliveryFee: 5,
  createdAt: '2026-12-07T01:00:00Z' }, extra || {});
const ORDERS = [
  ORD('F1', 'SLC-2612-0114', 'payment_confirmed', { paid: true, payments: [{ method: 'duitnow', amount: 29 }] }),
  ORD('F2', 'SLC-2612-0115', 'cooking'),
  ORD('F3', 'SLC-2612-0116', 'done', { paid: true }),
  ORD('F4', 'SLC-2612-0117', 'on_the_way', { paid: true }),
  ORD('N1', '', 'payment_confirmed', { paid: true, date: '2026-12-21' }),
  ORD('N2', '—', 'payment_confirmed', { paid: true, date: '2026-12-21' })
];

const STUBS = () => {
  window.__printed = []; window.__downloads = []; window.__shared = [];
  window.print = () => { window.__printed.push(document.title); };
  window.receiptPaperCanvas = async () => ({ toDataURL: () => 'data:image/png;base64,iVBORw0KGgo=', toBlob: (cb) => cb(new Blob(['x'], { type: 'image/png' })) });
  HTMLAnchorElement.prototype.click = function () { if (this.download) window.__downloads.push(this.download); };
  navigator.canShare = () => true;
  navigator.share = async (d) => { window.__shared.push(d.files[0].name); };
};

async function openOwner(b, lang, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (!sessionStorage.getItem('fn-init')) {
        sessionStorage.setItem('fn-init', '1');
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
  await pg.evaluate(async (a) => {
    for (const o of a.orders) await DataAPI._putCache(o);
    if (a.old) { const sc = document.createElement('script'); sc.textContent = a.old; document.head.appendChild(sc); }
  }, { orders: ORDERS, old: OLD });
  await pg.evaluate(STUBS);
  return { ctx, pg, errs };
}

const state = (pg) => pg.evaluate(() => ({ title: document.title, printed: window.__printed.slice(), dl: window.__downloads.slice(), shared: window.__shared.slice(), flag: window.__printTitle || '' }));
const reset = (pg) => pg.evaluate(() => { window.__printed.length = 0; window.__downloads.length = 0; window.__shared.length = 0; });

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);
    const APP = L('Pemilik — Selera Lemuni Cafe', 'Owner — Selera Lemuni Cafe');
    const { ctx, pg, errs } = await openOwner(b, lang, w);

    // ---- 1. names ----
    const nm = await pg.evaluate(() => ({
      a4: docFileName(DataAPI.getOrder('F1'), 'a4'), dO: docFileName(DataAPI.getOrder('F1'), 'do'),
      noA: docFileName(DataAPI.getOrder('N1'), 'a4'), noD: docFileName(DataAPI.getOrder('N1'), 'do'),
      dashA: docFileName(DataAPI.getOrder('N2'), 'a4'), dashD: docFileName(DataAPI.getOrder('N2'), 'do'),
      safe: safeFileName('SLC/26:12*01?"<x>|'), title: document.title
    }));
    chk(nm.a4 === 'SLC-2612-0114' && nm.dO === 'DO-2612-0114', 'docFileName: SLC-2612-0114 / DO-2612-0114', nm);
    chk(nm.noA === 'resit-selera-lemuni' && nm.noD === 'do-selera-lemuni' && nm.dashA === 'resit-selera-lemuni' && nm.dashD === 'do-selera-lemuni', 'no receipt number ("" / "—") -> old names', nm);
    chk(!/[\/\\:*?"<>|]/.test(nm.safe) && /SLC 26 12 01 x/.test(nm.safe), 'safeFileName drops / \\ : * ? " < > |', nm.safe);
    chk(nm.title === APP, 'app title before print = ' + APP, nm.title);

    // ---- 2. A4 receipt: PDF via printAs, min 2s, afterprint restore, chrome not overwriting ----
    await pg.evaluate(() => showView('receipt', 'F1'));
    await pg.waitForSelector('[data-rv="pdf"]');
    await pg.evaluate(STUBS);
    await pg.click('[data-rv="pdf"]');
    let s = await state(pg);
    chk(s.printed[0] === 'SLC-2612-0114' && s.title === 'SLC-2612-0114', 'receipt PDF: title at print = SLC-2612-0114', s);
    await pg.evaluate(() => { window.dispatchEvent(new Event('afterprint')); window.dispatchEvent(new Event('focus')); applyOwnerChrome(); });
    s = await state(pg);
    chk(s.title === 'SLC-2612-0114' && !!s.flag, 'early afterprint/focus + applyOwnerChrome inside 2s: title kept', s.title);
    await sleep(2300);
    s = await state(pg);
    chk(s.title === APP && !s.flag, 'restored to app title ~2s after early afterprint (not stuck)', s.title);

    // focus path, and a title change requested during print wins after restore
    await reset(pg);
    await pg.click('[data-rv="pdf"]');
    await pg.evaluate(() => setAppTitle('Sementara X'));
    s = await state(pg);
    chk(s.title === 'SLC-2612-0114', 'setAppTitle during print does not overwrite', s.title);
    await sleep(2100);
    s = await state(pg);
    chk(s.title === 'SLC-2612-0114', 'no afterprint/focus yet: still document name (60s backstop pending)', s.title);
    await pg.evaluate(() => window.dispatchEvent(new Event('focus')));
    s = await state(pg);
    chk(s.title === 'Sementara X', 'focus after 2s restores; latest app title kept', s.title);
    await pg.evaluate(() => applyOwnerChrome());
    chk((await state(pg)).title === APP, 'applyOwnerChrome works again after restore', APP);

    // visibilitychange path
    await pg.click('[data-rv="pdf"]'); await sleep(2100);
    await pg.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    chk((await state(pg)).title === APP, 'tab visible after 2s restores title', APP);

    // browser menu / Ctrl+P: beforeprint uses the current document name
    await reset(pg);
    await pg.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    s = await state(pg);
    chk(s.title === 'SLC-2612-0114', 'beforeprint (Ctrl+P) on receipt view -> SLC-2612-0114', s.title);
    await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    chk((await state(pg)).title === APP, 'afterprint restores after Ctrl+P', APP);

    // PNG + share
    await reset(pg);
    await pg.click('[data-rv="png"]'); await pg.click('[data-rv="share"]'); await pg.waitForTimeout(200);
    s = await state(pg);
    chk(s.dl[0] === 'SLC-2612-0114.png', 'receipt PNG = SLC-2612-0114.png', s.dl);
    chk(s.shared[0] === 'SLC-2612-0114.png', 'Kongsi WA file = SLC-2612-0114.png', s.shared);
    const shareText = await pg.evaluate(() => { let txt = ''; navigator.share = async (d) => { txt = d.text; window.__shared.push(d.files[0].name); }; return sharePaperFile(DataAPI.getOrder('F1'), document.getElementById('receiptPaper'), 'a4').then(() => txt); });
    chk(/ SLC-2612-0114 — Selera Lemuni Cafe$/.test(shareText), 'WA share text unchanged (lead + No resit — cafe)', shareText);

    // ---- 3. small receipt (1 order) from receipt page ----
    await reset(pg);
    await pg.click('[data-rv="small"]');
    await pg.waitForSelector('#printPack');
    await pg.click('#printPack');
    s = await state(pg);
    chk(s.printed[0] === 'SLC-2612-0114', 'resit kecil (1 order) -> SLC-2612-0114', s.printed);
    const page4x6 = await pg.evaluate(() => Array.from(document.querySelectorAll('style')).some((x) => /size: 4in 6in; margin: 0 13\.6mm 26\.4mm 0/.test(x.textContent)));
    chk(page4x6, '4x6 print page (v94) still applied for resit kecil', page4x6);
    await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));

    // ---- 4. DO ----
    await pg.evaluate(() => showView('do', 'F1'));
    await pg.waitForSelector('#dlDoPdf');
    await pg.evaluate(STUBS);
    await pg.click('#dlDoPdf'); await pg.click('#dlDoPng'); await pg.click('#shareDo'); await pg.waitForTimeout(200);
    s = await state(pg);
    chk(s.printed[0] === 'DO-2612-0114', 'DO PDF -> DO-2612-0114', s.printed);
    chk(s.dl[0] === 'DO-2612-0114.png' && s.shared[0] === 'DO-2612-0114.png', 'DO PNG + Kongsi WA = DO-2612-0114.png', [s.dl, s.shared]);
    await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    chk((await state(pg)).title === APP, 'DO: title restored', APP);

    // no number -> old names everywhere
    await pg.evaluate(() => showView('do', 'N1')); await pg.waitForSelector('#dlDoPdf'); await pg.evaluate(STUBS);
    await pg.click('#dlDoPdf'); await pg.click('#dlDoPng'); await pg.waitForTimeout(100);
    s = await state(pg);
    chk(s.printed[0] === 'do-selera-lemuni' && s.dl[0] === 'do-selera-lemuni.png', 'DO without No resit -> do-selera-lemuni(.png)', s);
    await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await pg.evaluate(() => showView('receipt', 'N1')); await pg.waitForSelector('[data-rv="pdf"]'); await pg.evaluate(STUBS);
    await pg.click('[data-rv="pdf"]'); await pg.click('[data-rv="png"]'); await pg.waitForTimeout(100);
    s = await state(pg);
    chk(s.printed[0] === 'resit-selera-lemuni' && s.dl[0] === 'resit-selera-lemuni.png', 'receipt without No resit -> resit-selera-lemuni(.png)', s);
    await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));

    // ---- 5. bulk packs from Senarai Masak ----
    for (const kind of ['rk', 'do']) {
      await pg.evaluate((a) => showView('do', { kind: a.kind, ids: printPackIds(a.d), date: a.d, back: 'cook' }), { kind, d: D });
      await pg.waitForSelector('#printPack'); await pg.evaluate(STUBS);
      const n = await pg.evaluate((d) => printPackIds(d).length, D);
      await pg.click('#printPack');
      s = await state(pg);
      const want = kind === 'rk' ? L('Resit kecil 08-12-2026 (' + n + ' order)', 'Small receipts 08-12-2026 (' + n + ' orders)') : L('DO 08-12-2026 (' + n + ' order)', 'DO 08-12-2026 (' + n + ' orders)');
      chk(n >= 2 && s.printed[0] === want, 'pukal ' + kind + ' -> "' + want + '.pdf"', s.printed);
      await sleep(2100); await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));
      chk((await state(pg)).title === APP, 'pukal ' + kind + ': title restored', APP);
    }
    // leaving paper views clears the Ctrl+P name
    await pg.evaluate(() => showView('orders'));
    await pg.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
    chk((await state(pg)).title === APP, 'Ctrl+P on non-paper view keeps app title', APP);
    await pg.evaluate(() => window.dispatchEvent(new Event('afterprint')));

    // ---- 6. paper markup / 4x6 / small receipt colours unchanged vs v96 ----
    if (OLD) {
      const reg = await pg.evaluate(() => ['F1', 'F2', 'F3', 'N1'].map((id) => {
        const o = DataAPI.getOrder(id);
        return [receiptPaperHtml(o) === __old_receiptPaperHtml(o), receiptSmallHtml(o) === __old_receiptSmallHtml(o), deliveryOrderHtml(o) === __old_deliveryOrderHtml(o)];
      }).concat([[applyPrintPage.toString().replace('applyPrintPage', '') === __old_applyPrintPage.toString().replace('__old_applyPrintPage', '')]]));
      chk(reg.every((r) => r.every(Boolean)), 'A4 / resit kecil / DO markup + applyPrintPage (4x6) identical to v96', reg);
    }
    const rkCss = await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = receiptSmallHtml(DataAPI.getOrder('F1')); document.body.appendChild(d); const el = d.querySelector('.rk-paper,.rk-box,[class^="rk"]'); const c = el ? getComputedStyle(el).color + '|' + getComputedStyle(el).backgroundColor : ''; d.remove(); return c; });
    chk(!!rkCss, 'resit kecil still renders with its colours', rkCss);

    // ---- 7. customer track page (receipt.js shared) ----
    const tp = await ctx.newPage();
    tp.on('pageerror', (e) => errs.push('TRACK ' + e.message));
    await tp.goto(base + 'track.html?id=F1');
    await tp.waitForSelector('#trackReceipt [data-rv="pdf"]', { timeout: 9000 }).catch(() => {});
    const TRK = L('Jejak pesanan — Selera Lemuni Cafe', 'Track order — Selera Lemuni Cafe');
    const has = await tp.$('#trackReceipt [data-rv="pdf"]');
    chk(!!has, 'track: receipt with PDF button shown for paid order');
    if (has) {
      await tp.evaluate(STUBS);
      await tp.click('#trackReceipt [data-rv="pdf"]'); await tp.click('#trackReceipt [data-rv="png"]'); await tp.waitForTimeout(100);
      s = await state(tp);
      chk(s.printed[0] === 'SLC-2612-0114' && s.dl[0] === 'SLC-2612-0114.png', 'track: PDF SLC-2612-0114 + PNG SLC-2612-0114.png', s);
      await tp.evaluate(() => applyTrackChrome());
      chk((await state(tp)).title === 'SLC-2612-0114', 'track: applyTrackChrome during print does not overwrite');
      await sleep(2100); await tp.evaluate(() => window.dispatchEvent(new Event('afterprint')));
      chk((await state(tp)).title === TRK, 'track: title restored to ' + TRK, (await state(tp)).title);
    }
    await tp.close();

    chk(errs.length === 0, 'no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('  FAIL run crashed: ' + e.message); process.exit(1); });
