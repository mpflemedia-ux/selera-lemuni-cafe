// v109: the Delivery Order shows the order's location note (addressParts.nota) under the address / room in Penerima,
// only when the order has one. BM "Nota Lokasi", EN "Location Note". Covers the DO screen, the bulk DO print pack,
// PNG capture markup, receipts unchanged, and HTML escaping.
// Usage: serve the repo root, then: node tests/do-locnote.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). Fake TEST data only.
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

const D = '2026-12-23';
const items = [{ id: 1, code: 'SLC-SET-01', name: 'Set Ayam (Whole Leg)', qty: 2, price: 12, opts: { nb: 'Nasi Putih', cook: 'Bakar' } }];
const ORD = (id, rno, extra) => Object.assign({ id, mcoreOrderId: 'M-' + id, mode: 'set', type: 'delivery', status: 'payment_confirmed', date: D, receiptNo: rno,
  name: 'TEST Pelanggan ' + id, phone: '60100000000', address: 'No 1, Jalan Ujian, 30000 Ipoh', items, deliveryFee: 5,
  createdAt: '2026-12-22T01:00:00Z' }, extra || {});
const NOTE = 'Pantai Hospital,dekat cmart amanjaya';
function orders() {
  return [
    ORD('LN1', 'SLC-2612-0901', { addressParts: { line1: 'No 1, Jalan Ujian', poskod: '30000', daerah: 'Ipoh', negeri: 'Perak', nota: NOTE } }),
    ORD('LN2', 'SLC-2612-0902', { room: 'B-12-3', addressParts: { line1: 'No 2, Jalan Ujian', poskod: '30000', daerah: 'Ipoh', negeri: 'Perak', nota: 'Rumah pagar hijau' } }),
    ORD('LN3', 'SLC-2612-0903', { addressParts: { line1: 'No 3, Jalan Ujian', poskod: '30000', daerah: 'Ipoh', negeri: 'Perak' } }),
    ORD('LN4', 'SLC-2612-0904', {}),
    ORD('LN5', 'SLC-2612-0905', { addressParts: { line1: 'No 5, Jalan Ujian', nota: '<b>x</b> & "y"' } })
  ];
}

async function openOwner(b, lang) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', isMobile: true, hasTouch: true });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (!sessionStorage.getItem('ln-init')) {
        sessionStorage.setItem('ln-init', '1');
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
  await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 15000 });
  await pg.waitForTimeout(400);
  await pg.evaluate(async (os) => { for (const o of os) await DataAPI._putCache(o); }, orders());
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch();
  for (const lang of ['ms', 'en']) {
    const L = lang === 'en' ? 'Location Note' : 'Nota Lokasi';
    const other = lang === 'en' ? 'Nota Lokasi' : 'Location Note';
    console.log('--- lang ' + lang);
    const { ctx, pg, errs } = await openOwner(b, lang);
    const r = await pg.evaluate(() => {
      const out = {};
      const parse = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d; };
      for (const id of ['LN1', 'LN2', 'LN3', 'LN4', 'LN5']) {
        const o = DataAPI.getOrder(id);
        const d = parse(deliveryOrderHtml(o));
        const recv = d.querySelector('.do-recv');
        out[id] = { ps: Array.from(recv.querySelectorAll('p')).map((p) => p.className + '=' + p.textContent), note: orderLocationNote(o),
          ln: Array.from(recv.querySelectorAll('.do-locnote')).map((p) => p.textContent), html: recv.innerHTML,
          small: receiptSmallHtml(o), paper: receiptPaperHtml(o) };
      }
      return out;
    });
    chk(r.LN1.ln.length === 1 && r.LN1.ln[0] === L + ': ' + NOTE, lang + ' DO with note: one "' + L + '" line', r.LN1.ps);
    const cls = r.LN1.ps.map((p) => p.split('=')[0]);
    chk(cls.indexOf('do-locnote') === cls.indexOf('do-addr') + 1 && cls.indexOf('do-addr') >= 0, lang + ' note line sits right under the address', cls);
    const cls2 = r.LN2.ps.map((p) => p.split('=')[0]);
    chk(r.LN2.ln.length === 1 && cls2.indexOf('do-room') >= 0 && cls2.indexOf('do-locnote') === cls2.indexOf('do-room') + 1, lang + ' with room: note line after the room line', r.LN2.ps);
    chk(r.LN3.ln.length === 0 && r.LN3.ps.join('|').indexOf(L) < 0, lang + ' addressParts without nota: no note line', r.LN3.ps);
    chk(r.LN4.ln.length === 0 && r.LN4.ps.join('|').indexOf(L) < 0, lang + ' no addressParts: no note line', r.LN4.ps);
    chk(r.LN5.ln.length === 1 && r.LN5.ln[0] === L + ': <b>x</b> & "y"' && r.LN5.html.indexOf('<b>x</b>') < 0, lang + ' note text is HTML-escaped', r.LN5.html);
    for (const id of ['LN1', 'LN2']) {
      chk(r[id].ps.join('|').indexOf(other) < 0, lang + ' ' + id + ': no mixing with "' + other + '"');
      chk(r[id].small.indexOf('do-locnote') < 0 && r[id].paper.indexOf('do-locnote') < 0 && r[id].small.indexOf(NOTE) < 0 && r[id].paper.indexOf(NOTE) < 0, lang + ' ' + id + ': receipts unchanged (no location note added)', null);
    }
    // DO screen
    await pg.evaluate(() => showView('do', 'LN1'));
    await pg.waitForTimeout(300);
    const scr = await pg.evaluate(() => { const p = document.querySelector('#view-do #doPaper .do-locnote'); return p ? p.textContent : null; });
    chk(scr === L + ': ' + NOTE, lang + ' DO screen shows the location note', scr);
    if (shots) await pg.screenshot({ path: shots + '/do-' + lang + '.png', fullPage: true });
    await pg.evaluate(() => showView('do', 'LN2'));
    await pg.waitForTimeout(300);
    if (shots) await pg.screenshot({ path: shots + '/do-room-' + lang + '.png', fullPage: true });
    await pg.evaluate(() => showView('do', 'LN3'));
    await pg.waitForTimeout(300);
    const scr3 = await pg.evaluate(() => document.querySelectorAll('#view-do #doPaper .do-locnote').length);
    chk(scr3 === 0, lang + ' DO screen without note: no line', scr3);
    if (shots) await pg.screenshot({ path: shots + '/do-nonote-' + lang + '.png', fullPage: true });
    // bulk DO print pack
    const pk = await pg.evaluate(() => {
      showView('do', { kind: 'do', ids: ['LN1', 'LN2', 'LN3', 'LN4'], date: '2026-12-23', back: 'cook' });
      return Array.from(document.querySelectorAll('#view-do .pp-pack .do-paper')).map((p) => Array.from(p.querySelectorAll('.do-locnote')).map((x) => x.textContent));
    });
    chk(pk.length === 4 && pk[0].length === 1 && pk[0][0] === L + ': ' + NOTE && pk[1].length === 1 && pk[2].length === 0 && pk[3].length === 0, lang + ' bulk DO print: note only on orders that have one', pk);
    if (shots) await pg.screenshot({ path: shots + '/do-bulk-' + lang + '.png', fullPage: true });
    chk(errs.length === 0, lang + ': no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
