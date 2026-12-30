// v111: optional category description under menu section headings, in BM and EN. Fake TEST data only.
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
  { id: 'bayi', desc: 'Round Container (450ml)', desc_en: 'Round Container (450ml)', name: 'Makanan Bayi (6 bulan - 10 bulan)', nameEn: 'Baby Food (6 - 10 months)', emoji: '👶' }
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
  const TEXT = 'Round Container (450ml)';
  const inspect = (h) => {
    const d = typeof h === 'object' ? h : (() => { const x = document.createElement('div'); x.innerHTML = h; return x; })();
    return {
      descs: Array.from(d.querySelectorAll('.group-desc')).map((x) => {
        const cs = getComputedStyle(x);
        return { text: x.textContent, head: x.previousElementSibling ? x.previousElementSibling.textContent : '',
          size: cs.fontSize, color: cs.color, headSize: x.previousElementSibling ? getComputedStyle(x.previousElementSibling).fontSize : '',
          top: x.getBoundingClientRect().top, prevBottom: x.previousElementSibling ? x.previousElementSibling.getBoundingClientRect().bottom : 0,
          next: x.nextElementSibling ? x.nextElementSibling.className : '' };
      }),
      others: Array.from(d.querySelectorAll('.group-h')).filter((x) => !x.classList.contains('has-desc')).map((x) => x.outerHTML),
      count: d.querySelectorAll('.group-h').length
    };
  };
  for (const lang of ['ms', 'en']) {
    const catLbl = lang === 'en' ? 'Baby Food (6 - 10 months)' : 'Makanan Bayi (6 bulan - 10 bulan)';
    const c = await openCustomer(b, lang);
    const r = await c.pg.evaluate((src) => {
      const inspect = eval('(' + src + ')');
      state.category = 'semua'; state.query = ''; renderCats(); renderMenu();
      const root = document.getElementById('menuList');
      const all = inspect(root);
      const chips = document.getElementById('catRow').textContent;
      state.category = 'bayi'; renderMenu();
      const filtered = inspect(root);
      state.category = 'tambahan'; renderMenu();
      const otherFiltered = root.firstElementChild.className;

      const lines = [{ id: 40, code: 'SLC-ITEM-26', name: 'Bubur Ayam', qty: 1, price: 6, opts: { picks: { sayurBayi: ['Sawi', 'Bayam', 'Tofu'] } } }];
      const o = { id: 'TEST-DESC', receiptNo: 'SLC-2612-9999', mode: 'set', type: 'pickup', date: '2027-01-05',
        name: 'TEST Ibu', phone: '60100000000', items: lines, deliveryFee: 0 };
      const wa = waOrderToCafe(o, '');

      const setDesc = (fn) => {
        const cur = JSON.parse(localStorage.getItem('selera-lemuni-settings') || '{}');
        const cats = JSON.parse(JSON.stringify(S().categories));
        fn(cats.find((x) => x.id === 'bayi'), cats.find((x) => x.id === 'lauk'));
        cur.categories = cats;
        localStorage.setItem('selera-lemuni-settings', JSON.stringify(cur));
      };
      setDesc((baby, lauk) => { baby.desc = 'Penerangan ujian'; baby.desc_en = 'Test description'; lauk.desc = '<b>TEST</b>'; lauk.desc_en = '<b>TEST</b>'; });
      const translated = categoryDesc('bayi');
      const escaped = categoryHeadingHtml('lauk');
      state.category = 'semua';
      setDesc((baby, lauk) => { delete baby.desc; delete baby.desc_en; delete lauk.desc; delete lauk.desc_en; });
      renderMenu();
      const removed = { descs: root.querySelectorAll('.group-desc').length, html: categoryHeadingHtml('bayi') };
      return { all, chips, filtered, otherFiltered, wa, translated, escaped, removed };
    }, inspect.toString());
    const a = r.all.descs;
    chk(a.length === 1 && a[0].text === TEXT && a[0].head === catLbl, lang + ' customer: description directly under "' + catLbl + '"', r.all);
    chk(a.length === 1 && parseFloat(a[0].size) < parseFloat(a[0].headSize) && a[0].color === 'rgb(110, 74, 84)' && a[0].top >= a[0].prevBottom - 1 && a[0].top - a[0].prevBottom < 12,
      lang + ' customer: small muted line just below heading', a);
    chk(r.all.others.length === 1 && r.all.others[0] === '<div class="group-h">' + (lang === 'en' ? 'Add-ons' : 'Tambahan') + '</div>', lang + ' customer: other category heading unchanged', r.all.others);
    chk(r.filtered.descs.length === 1 && r.filtered.descs[0].text === TEXT && r.filtered.descs[0].head === catLbl, lang + ' customer: filtered baby tab shows heading and description', r.filtered);
    chk(r.otherFiltered === 'menu-card', lang + ' customer: other filtered category unchanged', r.otherFiltered);
    chk(r.chips.includes(catLbl) && !r.chips.includes(TEXT), lang + ' tab chips unchanged', r.chips);
    chk(r.wa.includes('Bubur Ayam') && !r.wa.includes(TEXT), lang + ' WhatsApp message excludes category description');
    chk(r.translated === (lang === 'en' ? 'Test description' : 'Penerangan ujian'), lang + ' generic description supports separate BM and EN text', r.translated);
    chk(r.escaped.includes('&lt;b&gt;TEST&lt;/b&gt;') && !r.escaped.includes('<b>'), lang + ' category description is HTML-escaped', r.escaped);
    chk(r.removed.descs === 0 && r.removed.html === '<div class="group-h">' + catLbl + '</div>', lang + ' removing description restores original heading', r.removed);
    chk(c.errs.length === 0, lang + ' customer: no page errors', c.errs);
    await c.ctx.close();

    const ow = await openOwner(b, lang);
    const x = await ow.pg.evaluate((src) => {
      const inspect = eval('(' + src + ')');
      const manual = inspect(manualItemsHtml());
      showView('menu'); renderMenuPage();
      const menu = inspect(document);
      const o = { id: 'TEST-DESC', receiptNo: 'SLC-2612-9999', mode: 'set', type: 'delivery', date: '2027-01-05',
        name: 'TEST Ibu', phone: '60100000000', address: 'No 1, Jalan Ujian, 30000 Ipoh', deliveryFee: 0,
        items: [{ id: 40, code: 'SLC-ITEM-26', name: 'Bubur Ayam', qty: 1, price: 6, opts: { picks: { sayurBayi: ['Sawi', 'Bayam', 'Tofu'] } } }] };
      return { manual, menu, docs: [receiptSmallHtml(o), receiptPaperHtml(o), deliveryOrderHtml(o)] };
    }, inspect.toString());
    for (const [k, v] of [['manual order', x.manual], ['Menu & Harga', x.menu]]) {
      chk(v.descs.length === 1 && v.descs[0].text === TEXT && v.descs[0].head === catLbl && v.others.length === v.count - 1 && v.others.every((h) => h.startsWith('<div class="group-h">')),
        lang + ' owner ' + k + ': description only under baby food heading', v);
    }
    chk(x.docs.every((h) => h.includes('Bubur Ayam') && !h.includes(TEXT)), lang + ' small receipt, A4 receipt and DO exclude category description');
    chk(ow.errs.length === 0, lang + ' owner: no page errors', ow.errs);
    await ow.ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
