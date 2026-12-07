// v94: Cetak resit kecil (88x126mm, same print path as the DO) + bulk DO / small receipts from Senarai Masak.
// Usage: serve the repo root, then: node tests/receipt-small.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). Fake data only. Print preview = page.pdf() with print media and CSS page size,
// read back with pdftotext / pdftoppm (poppler). Baseline for "unchanged" checks = commit f337f15 (v93).
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rk-'));
const pdfText = (file, page) => execFileSync('pdftotext', ['-layout'].concat(page ? ['-f', String(page), '-l', String(page)] : []).concat([file, '-']), { encoding: 'utf8' });
const pdfPages = (file) => Number((execFileSync('pdfinfo', [file], { encoding: 'utf8' }).match(/Pages:\s+(\d+)/) || [])[1] || 0);
const pdfSize = (file) => ((execFileSync('pdfinfo', [file], { encoding: 'utf8' }).match(/Page size:\s+([\d.]+ x [\d.]+)/) || [])[1] || '');

// v93 baseline sources of the A4 receipt and DO markup, to prove they are unchanged.
let OLD = null;
try {
  const src = execFileSync('git', ['show', 'f337f15:ui.js'], { encoding: 'utf8', cwd: path.join(__dirname, '..') });
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b));
  OLD = cut('function receiptPaperHtml(order) {', 'function deliveryOrderHtml(order) {').replace('function receiptPaperHtml', 'function __oldReceipt') +
    cut('function deliveryOrderHtml(order) {', '/* Shared option sheet').replace('function deliveryOrderHtml', 'function __oldDo');
} catch (e) { console.log('  (baseline f337f15 not available: ' + e.message + ')'); }

const MENU_EXTRA = { id: 22, code: 'SLC-ITEM-08', name: 'Ketupat Biasa (1 kg)', nameEn: 'Plain Ketupat (1 kg)', price: 26, emoji: '🍙', category: 'frozen', protein: 'lain',
  desc: '1 kg / pek', hasNB: false, hasCook: false, hasSayur: false, addons: [{ key: 'kukus', name: 'Siap kukus', nameEn: 'Steamed (ready to eat)', price: 5 }] };
const D = '2026-12-08', D_EMPTY = '2026-12-20';
const ORD = (id, rno, status, extra) => Object.assign({ id, mcoreOrderId: 'M-' + id, mode: 'set', type: 'delivery', status, date: D, receiptNo: rno,
  name: 'Pelanggan ' + id, phone: '012-345' + String(id).padStart(4, '0'), address: 'No ' + id + ', Jalan Mawar, Taman Melati, 53100 Kuala Lumpur',
  createdAt: '2026-12-07T01:00:00Z' }, extra || {});
function orders() {
  const kt = [{ id: 22, code: 'SLC-ITEM-08', name: 'Ketupat Biasa (1 kg)', qty: 1, price: 26, opts: { addons: [] } },
    { id: 22, code: 'SLC-ITEM-08', name: 'Ketupat Biasa (1 kg)', qty: 2, price: 31, opts: { addons: ['kukus'] } }];
  const long = [];
  for (let i = 0; i < 10; i++) long.push({ id: 1, code: 'SLC-SET-01', name: 'Set Ayam (Whole Leg)', qty: 1 + (i % 3), price: 12, opts: { nb: 'Nasi Putih', cook: 'Bakar' }, note: 'Nota baris ' + i + ' kurang pedas' });
  return [
    ORD('A1', 'SLC-261208-003', 'payment_confirmed', { items: kt, deliveryFee: 7, distanceKm: 5.2, paid: true, payments: [{ method: 'duitnow', amount: 95 }] }),
    ORD('A2', 'SLC-261208-001', 'cooking', { items: [kt[1]], deliveryFee: 5 }),
    ORD('A3', 'SLC-261208-010', 'done', { items: long, deliveryFee: 9, distanceKm: 8, notes: 'Letak depan pintu' }),
    ORD('X1', 'SLC-261208-004', 'cancelled', { items: kt, deliveryFee: 5 }),
    ORD('X2', 'SLC-261208-005', 'awaiting_payment', { items: kt, deliveryFee: 5 }),
    ORD('X3', 'SLC-261208-006', 'awaiting_quote', { items: kt }),
    ORD('Y1', 'SLC-261209-001', 'payment_confirmed', { items: kt, date: '2026-12-09', deliveryFee: 5 })
  ];
}

async function openOwner(b, lang, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (!sessionStorage.getItem('rk-init')) {
        sessionStorage.setItem('rk-init', '1');
        localStorage.setItem('sl-lang', a.lang);
        localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      }
    } catch (e) {}
    const iv = setInterval(() => {
      try {
        if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) {
          DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv);
        }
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
    const s = S(); if (!s.menu.some((m) => m.code === 'SLC-ITEM-08')) s.menu.push(a.extra);
    for (const o of a.orders) await DataAPI._putCache(o);
    if (a.old) { const sc = document.createElement('script'); sc.textContent = a.old; document.head.appendChild(sc); }
  }, { orders: orders(), extra: MENU_EXTRA, old: OLD });
  return { ctx, pg, errs };
}

async function printPdf(pg, name) {
  const f = path.join(tmp, name + '.pdf');
  await pg.emulateMedia({ media: 'print' });
  await pg.pdf({ path: f, preferCSSPageSize: true, printBackground: true });
  await pg.emulateMedia({ media: 'screen' });
  return f;
}
function pdfShot(file, out) {
  if (!shots) return;
  execFileSync('pdftoppm', ['-r', '110', '-png', file, path.join(shots, out)]);
}

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);
    const { ctx, pg, errs } = await openOwner(b, lang, w);

    // ---- 1. same numbers as the A4 receipt ----
    const same = await pg.evaluate(() => {
      const parse = (html, sel) => {
        const d = document.createElement('div'); d.innerHTML = html;
        return {
          rows: Array.from(d.querySelectorAll(sel + ' tbody tr')).map((tr) => Array.from(tr.children).map((td) => td.textContent.trim()).join('|')),
          tot: Array.from(d.querySelectorAll('.r-tot-row')).map((r) => r.textContent.trim()),
          status: (d.querySelector('.r-status,.rk-status') || {}).textContent,
          no: d.textContent.indexOf(DataAPI.getOrder('A1').receiptNo) >= 0
        };
      };
      return ['A1', 'A2', 'A3', 'X2'].map((id) => {
        const o = DataAPI.getOrder(id);
        return { id, big: parse(receiptPaperHtml(o), '.r-table'), small: parse(receiptSmallHtml(o), '.rk-table') };
      });
    });
    same.forEach((x) => chk(JSON.stringify(x.big.rows) === JSON.stringify(x.small.rows) && JSON.stringify(x.big.tot) === JSON.stringify(x.small.tot) && x.big.status === x.small.status,
      'order ' + x.id + ': small receipt lines/totals/status identical to A4 receipt', x.small.tot.concat([x.small.status])));
    const a1 = same[0].small;
    chk(a1.rows[1] && /Ketupat.*\|2\|RM 31\.00\|RM 62\.00$/.test(a1.rows[1]) && /Siap kukus|Steamed/.test(a1.rows[1]) && /Frozen/.test(a1.rows[0]) && /\|1\|RM 26\.00\|RM 26\.00$/.test(a1.rows[0]),
      'A1: Frozen 1 × 26.00 + Siap kukus 2 × 31.00 = 62.00 (v93 addon)', a1.rows);
    chk(/88\.00/.test(a1.tot[0]) && /5\.2 km/.test(a1.tot[1]) && /7\.00/.test(a1.tot[1]) && /95\.00/.test(a1.tot[2]), 'A1: Subtotal 88.00, delivery (5.2 km) 7.00, total 95.00', a1.tot);
    chk(a1.status === L('Status: Dibayar', 'Status: Paid') && same[3].small.status === L('Status: Belum bayar', 'Status: Unpaid'), 'status Dibayar (A1 paid) / Belum bayar (X2 awaiting payment)', [a1.status, same[3].small.status]);

    // ---- 2. A4 receipt + DO markup unchanged vs v93 ----
    if (OLD) {
      const reg = await pg.evaluate(() => ['A1', 'A2', 'A3', 'X1'].map((id) => {
        const o = DataAPI.getOrder(id);
        return [receiptPaperHtml(o) === __oldReceipt(o), deliveryOrderHtml(o) === __oldDo(o)];
      }));
      chk(reg.every((r) => r[0]), 'A4 receipt markup identical to v93 for 4 orders', reg);
      chk(reg.every((r) => r[1]), 'DO markup identical to v93 for 4 orders', reg);
    }

    // ---- 3. single DO view + A4 receipt toolbar unchanged; small button on owner receipt ----
    const doV = await pg.evaluate(() => {
      showView('do', 'A1');
      const st = document.getElementById('receiptPrintPage');
      return { paper: !!document.getElementById('doPaper'), btns: Array.from(document.querySelectorAll('#view-do .r-toolbar button')).map((x) => x.id).join(),
        page: st && st.textContent, cls: document.documentElement.classList.contains('print-do'), back: document.getElementById('view-do').getAttribute('data-back') };
    });
    chk(doV.paper && doV.btns === 'backDo,dlDoPng,dlDoPdf,shareDo' && /size: 4in 6in; margin: 0 13.6mm 26.4mm 0/.test(doV.page) && doV.cls && doV.back === null,
      'single DO: same toolbar (Back/PNG/Print/WA), 4x6 @page, html.print-do', doV);
    const pDo = await printPdf(pg, 'do-' + lang + w);
    chk(pdfSize(pDo) === '288 x 432' && pdfPages(pDo) === 1, 'single DO prints on one 4x6 page', [pdfSize(pDo), pdfPages(pDo)]);
    const rc = await pg.evaluate(() => {
      showView('receipt', 'A1');
      const st = document.getElementById('receiptPrintPage');
      return { btns: Array.from(document.querySelectorAll('#view-receipt .r-toolbar button')).map((x) => x.getAttribute('data-rv') + ':' + x.textContent).join('|'),
        page: st ? st.textContent : '', cls: document.documentElement.classList.contains('print-do'), kecil: document.documentElement.classList.contains('receipt-kecil') };
    });
    chk(rc.btns.indexOf('back:') === 0 && /png:.*\|pdf:.*\|share:.*\|small:/.test(rc.btns) && rc.btns.endsWith('small:' + L('Cetak resit kecil', 'Print small receipt')),
      'owner receipt toolbar: Back, PNG, Print/PDF, WA + "' + L('Cetak resit kecil', 'Print small receipt') + '"', rc.btns);
    chk(rc.page === '' && !rc.cls && !rc.kecil, 'A4 receipt mode: no 4x6 @page, no print-do / receipt-kecil class', rc);
    const pA4 = await printPdf(pg, 'a4-' + lang + w);
    chk(/^595\.\d* x 841\.\d*$|^612 x 792$/.test(pdfSize(pA4)) && /SLC-261208-003/.test(pdfText(pA4)), 'A4 receipt still prints at default page size', pdfSize(pA4));

    // ---- 4. single small receipt from the receipt screen ----
    await pg.click('#view-receipt [data-rv="small"]'); await pg.waitForTimeout(150);
    const sm = await pg.evaluate(() => {
      const v = document.getElementById('view-do');
      const th = document.querySelector('.rk-table th'), grand = document.querySelector('.rk-paper .r-tot-row.grand span'), logo = document.querySelector('.rk-logo');
      const cs = (e) => getComputedStyle(e);
      return { view: !v.classList.contains('hidden'), papers: v.querySelectorAll('.rk-paper').length, info: v.querySelector('.pp-info').textContent,
        btns: Array.from(v.querySelectorAll('.r-toolbar button')).map((x) => x.id).join(), cls: document.documentElement.classList.contains('print-do'),
        th: cs(th).backgroundColor, grand: cs(grand).backgroundColor, ink: cs(grand).color, logoFilter: cs(logo).filter, logoOk: logo.complete && logo.naturalWidth > 0,
        adjust: cs(th).printColorAdjust || cs(th).webkitPrintColorAdjust, title: cs(document.querySelector('.rk-title')).color,
        minPt: Math.min.apply(null, Array.from(document.querySelectorAll('.rk-paper *')).filter((e) => e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()))
          .map((e) => parseFloat(cs(e).fontSize) * 0.75)) };
    });
    chk(sm.view && sm.papers === 1 && sm.btns === 'backPack,printPack' && sm.cls, 'small receipt opens in view "do": 1 paper, [Back][Print], print-do mode', sm);
    chk(sm.th === 'rgb(248, 222, 231)' && sm.grand === 'rgb(248, 222, 231)' && sm.logoFilter === 'none' && sm.logoOk && sm.adjust === 'exact',
      'colour: pink table header + pink JUMLAH box (var(--header)), full-colour logo, print-color-adjust: exact', sm);
    chk(sm.minPt >= 7.99, 'smallest text on the small receipt >= 8pt', sm.minPt);
    // Black & white legibility: grayscale contrast of maroon ink on the pink header
    const lum = (rgb) => { const v = rgb.match(/\d+/g).slice(0, 3).map(Number).map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const cr = (lum(sm.grand) + 0.05) / (lum(sm.ink) + 0.05);
    chk(cr >= 7, 'JUMLAH box contrast (maroon on pink) >= 7:1, legible in black & white', cr.toFixed(1));
    const pSm = await printPdf(pg, 'small-' + lang + w);
    const tSm = pdfText(pSm);
    chk(pdfSize(pSm) === '288 x 432' && pdfPages(pSm) === 1 && /SLC-261208-003/.test(tSm) && /95\.00/.test(tSm) && /~Kak Nur/.test(tSm),
      'print preview: one 4x6 page with receipt no, RM 95.00 and ~Kak Nur', [pdfSize(pSm), pdfPages(pSm)]);
    if (w === 390) pdfShot(pSm, 'rk-single-' + lang);
    if (shots && w === 390) await pg.screenshot({ path: path.join(shots, 'rk-screen-' + lang + '.png'), fullPage: true });
    await pg.click('#backPack'); await pg.waitForTimeout(100);
    chk(await pg.evaluate(() => !document.getElementById('view-receipt').classList.contains('hidden')), 'Back returns to the receipt screen');

    // ---- 5. long order (10 items + notes) breaks onto a 2nd 4x6 page ----
    await pg.evaluate(() => showView('do', { kind: 'rk', ids: ['A3'], back: 'cook' }));
    const pLong = await printPdf(pg, 'long-' + lang + w);
    const np = pdfPages(pLong);
    const all = pdfText(pLong);
    const per = []; for (let i = 1; i <= np; i++) per.push(pdfText(pLong, i));
    const head = L('MENU', 'MENU');
    const notesOk = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].every((i) => all.indexOf('Nota baris ' + i + ' ') >= 0);
    chk(np >= 2 && pdfSize(pLong) === '288 x 432', 'long order: ' + np + ' pages, each 4x6', np);
    chk(notesOk && /9\.00/.test(all) && /~Kak Nur/.test(all), 'long order: all 10 lines + notes present, totals and sign-off printed (nothing clipped)');
    chk(per.filter((t) => t.indexOf(head) >= 0 && t.indexOf(L('JUMLAH', 'TOTAL')) >= 0).length >= 2, 'long order: table header repeats on page 2');
    const box = await pg.evaluate(() => { const p = document.querySelector('.rk-paper'); return getComputedStyle(p).width; });
    chk(box === '332.598px' || Math.abs(parseFloat(box) - 332.6) < 1, 'same 88mm box width (screen)', box);
    if (w === 390) pdfShot(pLong, 'rk-long-' + lang);

    // ---- 6. bulk from Senarai Masak ----
    await pg.evaluate((d) => { showView('cook'); const i = document.getElementById('cookDate'); i.value = d; i.dispatchEvent(new Event('change')); }, D);
    await pg.waitForTimeout(100);
    const ck = await pg.evaluate(() => {
      const bs = Array.from(document.querySelectorAll('.cook-print button'));
      const wrap = document.querySelector('.cook-print').getBoundingClientRect();
      return { txt: bs.map((x) => x.textContent), dis: bs.map((x) => x.disabled), hint: !!document.getElementById('printNothingHint'),
        full: bs.every((x) => Math.abs(x.getBoundingClientRect().width - wrap.width) < 1), oneLine: bs.every((x) => x.getBoundingClientRect().height <= 48 && x.scrollWidth <= x.clientWidth),
        ids: printPackIds('2026-12-08'), overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    chk(ck.txt.join('|') === L('Cetak semua DO|Cetak semua resit kecil', 'Print all DOs|Print all small receipts') && !ck.dis[0] && !ck.dis[1] && !ck.hint, 'Senarai Masak: 2 bulk buttons enabled', ck.txt);
    chk(ck.full && ck.oneLine && !ck.overflow, 'bulk buttons one line, stacked full width at ' + w + 'px, no overflow', ck);
    chk(ck.ids.join() === 'A2,A1,A3', 'bulk = paid..done orders of the date sorted by receipt no; cancelled / awaiting / other date excluded', ck.ids);
    if (shots && w === 390) await pg.screenshot({ path: path.join(shots, 'rk-cook-' + lang + '.png') });
    await pg.click('#printAllSmall'); await pg.waitForTimeout(150);
    const pk = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-do .pp-pack .rk-paper').length, oids: Array.from(document.querySelectorAll('#view-do .rk-paper')).map((p) => p.getAttribute('data-oid')).join(),
      info: document.querySelector('#view-do .pp-info').textContent, brk: getComputedStyle(document.querySelectorAll('#view-do .rk-paper')[1]).breakBefore }));
    chk(pk.n === 3 && pk.oids === 'A2,A1,A3' && /3/.test(pk.info), 'bulk small receipts: 3 papers in receipt-no order', pk);
    const pBulk = await printPdf(pg, 'bulk-' + lang + w);
    const bp = pdfPages(pBulk);
    const starts = []; for (let i = 1; i <= bp; i++) { const t = pdfText(pBulk, i); const m = t.match(/SLC-261208-\d{3}/); if (/Com\.Reg\.No|RESIT|RECEIPT/i.test(t.split('\n').slice(0, 6).join(' ')) && m) starts.push(m[0]); }
    chk(starts.join() === 'SLC-261208-001,SLC-261208-003,SLC-261208-010' && bp >= 4, 'bulk print: each receipt starts its own 4x6 page (' + bp + ' pages, long one spans 2+)', starts);
    chk(!/SLC-261208-00[456]|SLC-261209/.test(pdfText(pBulk)), 'bulk print: cancelled / awaiting / other-date orders not printed');
    if (w === 390) pdfShot(pBulk, 'rk-bulk-' + lang);
    await pg.click('#backPack'); await pg.waitForTimeout(100);
    chk(await pg.evaluate(() => !document.getElementById('view-cook').classList.contains('hidden')), 'Back from bulk returns to Senarai Masak');
    await pg.click('#printAllDo'); await pg.waitForTimeout(150);
    const pd = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-do .pp-pack .do-paper').length, rk: document.querySelectorAll('#view-do .rk-paper').length,
      ids: document.querySelectorAll('#view-do #doPaper').length, nos: Array.from(document.querySelectorAll('#view-do .do-meta p')).filter((p, i) => i % 2 === 0).map((p) => p.textContent).join() }));
    chk(pd.n === 3 && pd.rk === 0 && pd.ids === 0 && /DO-261208-001.*DO-261208-003.*DO-261208-010/.test(pd.nos), 'bulk DOs: 3 B/W DO papers in receipt-no order (no duplicate ids)', pd);
    const pBd = await printPdf(pg, 'bulkdo-' + lang + w);
    const dstarts = []; for (let i = 1; i <= pdfPages(pBd); i++) { const t = pdfText(pBd, i); const m = t.match(/DO-261208-\d{3}/); if (m && t.split('\n').slice(0, 4).join(' ').match(/DELIVERY ORDER/i)) dstarts.push(m[0]); }
    chk(dstarts.join() === 'DO-261208-001,DO-261208-003,DO-261208-010', 'bulk DO print: each DO starts its own 4x6 page', dstarts);
    if (w === 390) pdfShot(pBd, 'rk-bulkdo-' + lang);
    // back trap (phone back) from a pack returns to Senarai Masak
    await pg.evaluate(() => history.back()); await pg.waitForTimeout(250);
    chk(await pg.evaluate(() => !document.getElementById('view-cook').classList.contains('hidden')), 'phone Back from bulk preview returns to Senarai Masak');

    // ---- 7. empty date: buttons disabled + hint ----
    await pg.evaluate((d) => { showView('cook'); const i = document.getElementById('cookDate'); i.value = d; i.dispatchEvent(new Event('change')); }, D_EMPTY);
    await pg.waitForTimeout(100);
    const em = await pg.evaluate(() => ({ dis: Array.from(document.querySelectorAll('.cook-print button')).map((x) => x.disabled), hint: (document.getElementById('printNothingHint') || {}).textContent }));
    chk(em.dis.join() === 'true,true' && em.hint === L('Tiada order untuk dicetak pada tarikh ini.', 'No orders to print for this date.'), 'date with no orders: both buttons disabled + hint', em);

    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();

    // ---- 8. customer track page: no small-receipt button ----
    const tctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
    await tctx.route(/supabase\.co/, (r) => r.abort());
    const tp = await tctx.newPage(); const terr = [];
    tp.on('pageerror', (e) => terr.push(e.message));
    await tp.goto(base + 'track.html');
    await tp.waitForTimeout(400);
    const tr = await tp.evaluate((o) => { const el = document.createElement('div'); document.body.appendChild(el); ReceiptView.mount(el, o, { share: false });
      return Array.from(el.querySelectorAll('.r-toolbar button')).map((x) => x.getAttribute('data-rv')).join(); }, orders()[0]);
    chk(tr === 'png,pdf', 'track page receipt: PNG + Print/PDF only, no small-receipt button', tr);
    chk(terr.length === 0, 'track: no page errors', terr);
    await tctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('Error', e); process.exit(1); });
