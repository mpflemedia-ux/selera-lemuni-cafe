// v110: Makanan Bayi (6 bulan - 10 bulan) / Baby Food (6 - 10 months) — generic multi-pick option groups (min/max = 3).
// Covers: category tab order & bilingual labels, tapping + opens sheet, disabled Add under 3, blocked 4th pick,
// untick & re-pick, price unchanged, separate cart lines for different picks & merged line for same picks in different order,
// BM WhatsApp message (always BM), owner detail, small & A4 receipt, Delivery Order, rider itemOptsAndNoteText, and owner manual picker.
// Usage: node tests/baby-food.js http://127.0.0.1:8765/
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeSession = () => ({ access_token: b64({ alg: 'HS256' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp: now() + 86400, aud: 'authenticated' }) + '.fake',
  token_type: 'bearer', expires_in: 86400, expires_at: now() + 86400, refresh_token: 'fake-refresh',
  user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } });

const VEG = [
  'Sawi', 'Lobak Merah', 'Ubi Kentang', 'Brokoli', 'Bayam', 'Kobis Bunga',
  'Tofu', 'Pak Choy', 'Keledek Oren', 'Keledek Ungu', 'Lobak Putih', 'Unsalted Butter'
];
const OG = [{
  key: 'sayurBayi',
  label: 'Pilih 3 sayur',
  labelEn: 'Choose 3 vegetables',
  min: 3,
  max: 3,
  options: VEG.map((v) => ({ key: v, name: v }))
}];
const CATS = [
  { id: 'semua', name: 'Semua', emoji: '✨' },
  { id: 'set', name: 'Nasi & Bubur', emoji: '🍚' },
  { id: 'lauk', name: 'Lauk Sahaja', emoji: '🥘' },
  { id: 'tambahan', name: 'Tambahan', emoji: '➕' },
  { id: 'bayi', name: 'Makanan Bayi (6 bulan - 10 bulan)', nameEn: 'Baby Food (6 - 10 months)', emoji: '👶' }
];
const MENU = [
  { id: 1, code: 'SLC-SET-01', category: 'set', name: 'Set Ayam (Whole Leg)', price: 12, active: true, hasNB: true, hasCook: true, hasSayur: true },
  { id: 13, code: 'SLC-ADD-01', category: 'tambahan', name: 'Nasi Putih', price: 2, active: true },
  { id: 39, code: 'SLC-ITEM-25', category: 'bayi', name: 'Bubur Ikan Bilis', nameEn: 'Bubur Ikan Bilis', price: 5, active: true, optionGroups: OG },
  { id: 40, code: 'SLC-ITEM-26', category: 'bayi', name: 'Bubur Ayam', nameEn: 'Bubur Ayam', price: 6, active: true, optionGroups: OG },
  { id: 41, code: 'SLC-ITEM-27', category: 'bayi', name: 'Bubur Ikan Merah', nameEn: 'Bubur Ikan Merah', price: 8, active: true, optionGroups: OG },
  { id: 42, code: 'SLC-ITEM-28', category: 'bayi', name: 'Bubur Ikan Tenggiri', nameEn: 'Bubur Ikan Tenggiri', price: 8, active: true, optionGroups: OG },
  { id: 43, code: 'SLC-ITEM-29', category: 'bayi', name: 'Bubur Salmon', nameEn: 'Bubur Salmon', price: 8, active: true, optionGroups: OG }
];

async function openCustomer(b, lang) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', isMobile: true, hasTouch: true });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      localStorage.setItem('sl-lang', a.lang);
      localStorage.setItem('selera-lemuni-settings', JSON.stringify({ categories: a.cats, menu: a.menu }));
      localStorage.removeItem('sl-cart');
    } catch (e) {}
  }, { lang, cats: CATS, menu: MENU });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => { console.error('PAGEERR', e.message); errs.push('PAGEERR ' + e.message); });
  await pg.goto(base + 'index.html');
  await pg.waitForFunction(() => document.querySelectorAll('.menu-card').length > 0, null, { timeout: 12000 });
  await pg.waitForTimeout(200);
  // Ensure a valid orderDate is selected
  await pg.evaluate(() => {
    const el = document.getElementById('orderDate');
    if (el && !el.value) { el.value = '2027-01-05'; el.dispatchEvent(new Event('change')); }
  });
  return { ctx, pg, errs };
}

async function openOwner(b, lang) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', isMobile: true, hasTouch: true });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      localStorage.setItem('sl-lang', a.lang);
      localStorage.setItem('selera-lemuni-settings', JSON.stringify({ categories: a.cats, menu: a.menu }));
      localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
    } catch (e) {}
    const iv = setInterval(() => {
      try {
        if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) {
          DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv);
        }
      } catch (e) {}
    }, 5);
  }, { lang, cats: CATS, menu: MENU, sess: fakeSession() });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + 'owner.html');
  await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 15000 });
  await pg.waitForTimeout(300);
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch();
  for (const lang of ['ms', 'en']) {
    console.log('--- customer lang ' + lang);
    const { ctx, pg, errs } = await openCustomer(b, lang);
    const catLbl = lang === 'en' ? 'Baby Food (6 - 10 months)' : 'Makanan Bayi (6 bulan - 10 bulan)';
    const heading = lang === 'en' ? 'Choose 3 vegetables' : 'Pilih 3 sayur';

    const cats = await pg.evaluate(() => Array.from(document.querySelectorAll('#catRow .cat-chip')).map((x) => ({ id: x.getAttribute('data-cat'), text: x.textContent.trim() })));
    const last = cats[cats.length - 1];
    chk(last && last.id === 'bayi' && last.text === catLbl, lang + ' last category tab is "' + catLbl + '"', cats);

    // Click bayi tab
    await pg.click('#catRow .cat-chip[data-cat="bayi"]');
    const cards = await pg.evaluate(() => Array.from(document.querySelectorAll('#menuList .menu-card')).map((c) => ({
      name: c.querySelector('.name').textContent.trim(),
      price: c.querySelector('.price').textContent.trim()
    })));
    chk(cards.length === 5 && cards[0].name === 'Bubur Ikan Bilis' && cards[0].price === 'RM 5.00' && cards[4].name === 'Bubur Salmon' && cards[4].price === 'RM 8.00',
      lang + ' 5 baby food cards with exact names & prices', cards);

    // Tap + on Bubur Ayam (id 40) -> opens sheet, does NOT add directly
    await pg.click('#menuList .menu-card[data-id="40"] [data-act="inc"]');
    const s0 = await pg.evaluate(() => ({
      open: document.getElementById('optSheet').classList.contains('open'),
      cartLen: state.cart.length,
      label: (document.querySelector('.opt-group-head label') || {}).textContent,
      count: (document.querySelector('.opt-group-count') || {}).textContent,
      disabled: document.getElementById('confirmAdd').disabled,
      chips: Array.from(document.querySelectorAll('.opt-group-chips .chip')).map((c) => c.textContent.trim())
    }));
    chk(s0.open && s0.cartLen === 0, lang + ' tapping + opens sheet without adding directly', [s0.open, s0.cartLen]);
    chk(s0.label === heading && s0.count === '0/3' && s0.disabled === true, lang + ' heading="' + heading + '", counter=0/3, Add disabled', [s0.label, s0.count, s0.disabled]);
    chk(s0.chips.join('|') === VEG.join('|'), lang + ' all 12 vegetables in exact order', s0.chips.length);

    // Pick 1, then 2 -> still disabled
    await pg.click('.opt-group-chips .chip[data-v="Sawi"]');
    await pg.click('.opt-group-chips .chip[data-v="Brokoli"]');
    const s2 = await pg.evaluate(() => ({
      count: document.querySelector('.opt-group-count').textContent,
      disabled: document.getElementById('confirmAdd').disabled
    }));
    chk(s2.count === '2/3' && s2.disabled === true, lang + ' at 2 picks: counter=2/3, Add still disabled', s2);

    // Pick 3rd -> enabled, remaining 9 disabled
    await pg.click('.opt-group-chips .chip[data-v="Tofu"]');
    const s3 = await pg.evaluate(() => ({
      count: document.querySelector('.opt-group-count').textContent,
      disabled: document.getElementById('confirmAdd').disabled,
      blockedOthers: Array.from(document.querySelectorAll('.opt-group-chips .chip:not(.on)')).every((c) => c.disabled)
    }));
    chk(s3.count === '3/3' && s3.disabled === false && s3.blockedOthers === true, lang + ' at 3 picks: counter=3/3, Add enabled, others disabled', s3);

    // Try clicking 4th (force click) -> blocked!
    await pg.click('.opt-group-chips .chip[data-v="Bayam"]', { force: true });
    const s4 = await pg.evaluate(() => Array.from(document.querySelectorAll('.opt-group-chips .chip.on')).map((c) => c.getAttribute('data-v')));
    chk(s4.length === 3 && s4.indexOf('Bayam') < 0, lang + ' 4th pick blocked', s4);

    // Untick Brokoli -> 2/3, disabled again, Bayam enabled; then pick Bayam -> 3/3
    await pg.click('.opt-group-chips .chip[data-v="Brokoli"]');
    const sUntick = await pg.evaluate(() => ({
      count: document.querySelector('.opt-group-count').textContent,
      disabled: document.getElementById('confirmAdd').disabled,
      bayamDisabled: document.querySelector('.opt-group-chips .chip[data-v="Bayam"]').disabled
    }));
    chk(sUntick.count === '2/3' && sUntick.disabled === true && sUntick.bayamDisabled === false, lang + ' untick re-enables other chips & disables Add', sUntick);

    await pg.click('.opt-group-chips .chip[data-v="Bayam"]');
    await pg.click('#confirmAdd');

    // Add Bubur Ayam again with SAME 3 vegs tapped in REVERSE order -> merges into qty 2
    await pg.click('#menuList .menu-card[data-id="40"] [data-act="inc"]');
    await pg.click('.opt-group-chips .chip[data-v="Tofu"]');
    await pg.click('.opt-group-chips .chip[data-v="Bayam"]');
    await pg.click('.opt-group-chips .chip[data-v="Sawi"]');
    await pg.click('#confirmAdd');

    // Add Bubur Ayam again with DIFFERENT 3 vegs -> separate cart line!
    await pg.click('#menuList .menu-card[data-id="40"] [data-act="inc"]');
    await pg.click('.opt-group-chips .chip[data-v="Lobak Merah"]');
    await pg.click('.opt-group-chips .chip[data-v="Keledek Oren"]');
    await pg.click('.opt-group-chips .chip[data-v="Unsalted Butter"]');
    await pg.click('#confirmAdd');

    const cartCheck = await pg.evaluate(() => {
      const o = {
        id: 'TEST-BAYI', receiptNo: 'SLC-2612-9999', mode: 'set', type: 'pickup', date: '2027-01-05',
        name: 'TEST Ibu', phone: '60100000000', items: state.cart, deliveryFee: 0
      };
      return {
        len: state.cart.length,
        l0: { qty: state.cart[0].qty, price: state.cart[0].price, opts: state.cart[0].opts, sub: itemOptsAndNoteText(state.cart[0]) },
        l1: { qty: state.cart[1].qty, price: state.cart[1].price, opts: state.cart[1].opts, sub: itemOptsAndNoteText(state.cart[1]) },
        total: cartTotal(state.cart),
        wa: waOrderToCafe(o, '')
      };
    });
    chk(cartCheck.len === 2, lang + ' different veg picks = 2 separate cart lines; same picks in different order merged', cartCheck.len);
    chk(cartCheck.l0.qty === 2 && cartCheck.l0.price === 6 && cartCheck.l0.sub === 'Sawi, Bayam, Tofu', lang + ' line 0 merged qty=2, RM6, "Sawi, Bayam, Tofu"', cartCheck.l0);
    chk(cartCheck.l1.qty === 1 && cartCheck.l1.price === 6 && cartCheck.l1.sub === 'Lobak Merah, Keledek Oren, Unsalted Butter', lang + ' line 1 separate qty=1, RM6, "Lobak Merah, Keledek Oren, Unsalted Butter"', cartCheck.l1);
    chk(cartCheck.total === 18, lang + ' cart total = RM 18 (price unchanged by vegs)', cartCheck.total);
    chk(cartCheck.wa.includes('Bubur Ayam') && cartCheck.wa.includes('Sawi, Bayam, Tofu') && cartCheck.wa.includes('Lobak Merah, Keledek Oren, Unsalted Butter') && cartCheck.wa.includes('Pesanan') && !cartCheck.wa.includes('Choose 3'),
      lang + ' WhatsApp message is always BM and includes chosen vegetables', cartCheck.wa.slice(0, 260));
    chk(errs.length === 0, lang + ' customer: no page errors', errs);
    await ctx.close();

    // Owner: detail, receipt small, receipt A4, DO, and manual order sheet
    console.log('--- owner lang ' + lang);
    const ow = await openOwner(b, lang);
    const owRes = await ow.pg.evaluate(async () => {
      const ord = {
        id: 'TEST-B1', mcoreOrderId: 'M-TEST-B1', mode: 'set', type: 'delivery', status: 'payment_confirmed',
        date: '2027-01-05', receiptNo: 'SLC-2612-9901', name: 'TEST Pelanggan Bayi', phone: '60100000000',
        address: 'No 1, Jalan Ujian, 30000 Ipoh', deliveryFee: 5, createdAt: '2026-12-30T01:00:00Z',
        items: [
          { id: 40, code: 'SLC-ITEM-26', name: 'Bubur Ayam', qty: 2, price: 6, opts: { picks: { sayurBayi: ['Sawi', 'Bayam', 'Tofu'] } }, note: '' },
          { id: 43, code: 'SLC-ITEM-29', name: 'Bubur Salmon', qty: 1, price: 8, opts: { picks: { sayurBayi: ['Brokoli', 'Keledek Ungu', 'Unsalted Butter'] } }, note: 'Kisar halus' }
        ]
      };
      await DataAPI._putCache(ord);
      const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' ').trim(); };
      openDetail('TEST-B1');
      const det = document.getElementById('detailBody').textContent.replace(/\s+/g, ' ').trim();
      return {
        small: strip(receiptSmallHtml(ord)),
        paper: strip(receiptPaperHtml(ord)),
        doTxt: strip(deliveryOrderHtml(ord)),
        det,
        rider0: itemOptsAndNoteText(ord.items[0]),
        rider1: itemOptsAndNoteText(ord.items[1])
      };
    });
    const expected0 = 'Sawi, Bayam, Tofu';
    const expected1 = 'Brokoli, Keledek Ungu, Unsalted Butter';
    chk(owRes.small.includes(expected0) && owRes.small.includes(expected1), lang + ' small receipt lists chosen vegetables', null);
    chk(owRes.paper.includes(expected0) && owRes.paper.includes(expected1), lang + ' A4 receipt lists chosen vegetables', null);
    chk(owRes.doTxt.includes(expected0) && owRes.doTxt.includes(expected1), lang + ' DO lists chosen vegetables', null);
    chk(owRes.det.includes(expected0) && owRes.det.includes(expected1), lang + ' owner order detail lists chosen vegetables', null);
    chk(owRes.rider0 === expected0 && owRes.rider1.includes(expected1) && owRes.rider1.includes('Kisar halus'), lang + ' rider itemOptsAndNoteText lists vegetables + note', [owRes.rider0, owRes.rider1]);

    // Owner manual order sheet test
    await ow.pg.evaluate(() => {
      manualLines = [];
      const it = S().menu.find((m) => m.code === 'SLC-ITEM-25');
      openOptionsSheet(it, (o, n) => addManualLine(it, o, n));
    });
    const m0 = await ow.pg.evaluate(() => ({ disabled: document.getElementById('confirmAdd').disabled, count: document.querySelector('.opt-group-count').textContent }));
    chk(m0.disabled === true && m0.count === '0/3', lang + ' owner manual sheet starts disabled 0/3', m0);
    await ow.pg.click('.opt-group-chips .chip[data-v="Sawi"]');
    await ow.pg.click('.opt-group-chips .chip[data-v="Lobak Merah"]');
    await ow.pg.click('.opt-group-chips .chip[data-v="Ubi Kentang"]');
    await ow.pg.click('#confirmAdd');
    const m1 = await ow.pg.evaluate(() => manualLines);
    chk(m1.length === 1 && m1[0].price === 5 && m1[0].opts.picks.sayurBayi.join(', ') === 'Sawi, Lobak Merah, Ubi Kentang', lang + ' owner manual line added with 3 vegs', m1);
    chk(ow.errs.length === 0, lang + ' owner: no page errors', ow.errs);
    await ow.ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
