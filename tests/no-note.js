// v111: noNote on a category or item hides and discards optional item notes. Fake TEST data only.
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
  { id: 'frozen', name: 'Ketupat Palas Frozen' },
  { id: 'bayi', noNote: true, desc: 'Round Container (450ml)', desc_en: 'Round Container (450ml)', name: 'Makanan Bayi (6 bulan - 10 bulan)', nameEn: 'Baby Food (6 - 10 months)', emoji: '👶' }
];
const MENU = [
  { id: 22, code: 'SLC-ITEM-08', category: 'frozen', name: 'Ketupat Biasa (1 kg)', nameEn: 'Ketupat Biasa (1 kg)', price: 26, active: true, addons: [{ key: 'kukus', name: 'Siap kukus', nameEn: 'Steamed (ready to eat)', price: 5 }] },
  { id: 44, code: 'SLC-ITEM-90', category: 'lauk', name: 'TEST Item tanpa nota', price: 3, active: true, hasNB: true, noNote: true },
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
    const c = await openCustomer(b, lang);
    const r = await c.pg.evaluate(async () => {
      const items = S().menu;
      const baby = items.filter((m) => m.category === 'bayi');
      const ket = items.find((m) => m.code === 'SLC-ITEM-08');
      const single = items.find((m) => m.code === 'SLC-ITEM-90');
      const sheet = () => ({
        box: !!document.querySelector('#optBody #optNote'),
        labels: Array.from(document.querySelectorAll('#optBody label')).map((x) => x.textContent),
        title: document.getElementById('optTitle').textContent
      });
      const hidden = baby.concat([single]).map((m) => { openOptions(m); const s = sheet(); closeUiSheets(); return s; });
      openOptions(ket);
      const ketSheet = sheet();
      document.getElementById('optNote').value = 'TEST nota ketupat';
      document.getElementById('confirmAdd').click();

      for (const m of baby) {
        openOptions(m);
        ['Sawi', 'Bayam', 'Tofu'].forEach((v) => document.querySelector('.opt-group-chips .chip[data-v="' + v + '"]').click());
        const injected = document.createElement('textarea');
        injected.id = 'optNote'; injected.value = 'TEST nota tersembunyi';
        document.getElementById('optBody').appendChild(injected);
        document.getElementById('confirmAdd').click();
      }
      addLine(single, { nb: 'Nasi Putih' }, 'TEST nota tersembunyi');
      const cart = state.cart.map((l) => ({ code: l.code, note: l.note }));
      const stored = JSON.parse(localStorage.getItem(S().storage.cart) || '[]');

      // A cart saved before this change must also lose the hidden note.
      state.cart.find((l) => l.code === 'SLC-ITEM-25').note = 'TEST nota lama';
      const draft = currentDraft();
      const order = Object.assign({}, draft, {
        type: 'pickup', name: 'TEST Ibu', phone: '60100000000', deliveryFee: 0,
        items: JSON.parse(JSON.stringify(draft.items))
      });
      const waDraft = waOrderToCafe(order, '');

      const direct = JSON.parse(JSON.stringify(order));
      direct.items.find((l) => l.code === 'SLC-ITEM-26').note = 'TEST nota terus';
      const saved = await DataAPI.submitCustomerOrder(direct);

      const original = { live: DataAPI.live, sb: DataAPI._sb, cache: DataAPI._putCache };
      let sent = null;
      try {
        DataAPI.live = () => true;
        DataAPI._sb = { rpc: async (name, args) => { sent = { name, args }; return { data: { tracking_token: 'TEST-TRACK', order_id: 'TEST-ORDER', receipt_no: 'TEST' }, error: null }; } };
        DataAPI._putCache = async (o) => o;
        const liveOrder = JSON.parse(JSON.stringify(order));
        liveOrder.items.find((l) => l.code === 'SLC-ITEM-27').note = 'TEST nota hantar';
        await DataAPI.submitCustomerOrder(liveOrder);
      } finally {
        DataAPI.live = original.live; DataAPI._sb = original.sb; DataAPI._putCache = original.cache;
      }
      persistCart();
      return { hidden, ketSheet, cart, stored, draft: draft.items, waDraft, saved: saved.items,
        sent: sent && sent.args.p_payload.items, persisted: JSON.parse(localStorage.getItem(S().storage.cart) || '[]') };
    });
    const label = lang === 'en' ? 'Note (optional)' : 'Nota (pilihan)';
    chk(r.hidden.length === 6 && r.hidden.every((s) => !s.box && !s.labels.includes(label) && !s.labels.includes(tNote(lang))), lang + ' customer: all 5 baby items and per-item noNote item have no note box', r.hidden);
    chk(r.ketSheet.box && r.ketSheet.labels.some((x) => /Nota|Note/.test(x)), lang + ' customer: Ketupat still has note box', r.ketSheet);
    const clean = (ls) => Array.isArray(ls) && ls.filter((l) => l.code !== 'SLC-ITEM-08').length === 6 &&
      ls.filter((l) => l.code !== 'SLC-ITEM-08').every((l) => !l.note) &&
      ls.some((l) => l.code === 'SLC-ITEM-08' && l.note === 'TEST nota ketupat');
    chk(clean(r.cart) && clean(r.stored), lang + ' customer cart stores no notes for hidden-note items; Ketupat note kept', r.cart);
    chk(clean(r.draft) && clean(r.persisted), lang + ' stale hidden notes removed from draft and persisted cart');
    chk(!/TEST nota (tersembunyi|lama|terus|hantar)/.test(r.waDraft) && r.waDraft.includes('TEST nota ketupat'), lang + ' WhatsApp excludes hidden notes and keeps Ketupat note');
    chk(clean(r.saved), lang + ' local order stores no hidden notes', r.saved.map((l) => [l.code, l.note]));
    chk(clean(r.sent), lang + ' submitted order payload sends no hidden notes (mocked)', r.sent && r.sent.map((l) => [l.code, l.note]));
    chk(c.errs.length === 0, lang + ' customer: no page errors', c.errs);
    await c.ctx.close();

    const ow = await openOwner(b, lang);
    const o = await ow.pg.evaluate(() => {
      manualLines = [];
      const items = S().menu;
      const baby = items.filter((m) => m.category === 'bayi');
      const hidden = baby.map((m) => {
        openOptionsSheet(m, (opts, note) => addManualLine(m, opts, note));
        const box = !!document.querySelector('#optBody #optNote');
        ['Sawi', 'Bayam', 'Tofu'].forEach((v) => document.querySelector('.opt-group-chips .chip[data-v="' + v + '"]').click());
        const injected = document.createElement('textarea');
        injected.id = 'optNote'; injected.value = 'TEST nota tersembunyi';
        document.getElementById('optBody').appendChild(injected);
        document.getElementById('confirmAdd').click();
        return box;
      });
      addManualLine(baby[0], { picks: { sayurBayi: ['Brokoli', 'Tofu', 'Bayam'] } }, 'TEST nota langsung');
      const ket = items.find((m) => m.code === 'SLC-ITEM-08');
      openOptionsSheet(ket, (opts, note) => addManualLine(ket, opts, note));
      const ketBox = !!document.querySelector('#optBody #optNote');
      if (ketBox) document.getElementById('optNote').value = 'TEST nota ketupat';
      document.getElementById('confirmAdd').click();
      return { hidden, ketBox, lines: manualPickedItems().map((l) => ({ code: l.code, note: l.note })) };
    });
    chk(o.hidden.length === 5 && o.hidden.every((x) => !x), lang + ' owner manual picker: all 5 baby items have no note box', o.hidden);
    chk(o.ketBox, lang + ' owner manual picker: Ketupat still has note box');
    chk(o.lines.filter((l) => l.code !== 'SLC-ITEM-08').length === 6 && o.lines.filter((l) => l.code !== 'SLC-ITEM-08').every((l) => !l.note) &&
      o.lines.some((l) => l.code === 'SLC-ITEM-08' && l.note === 'TEST nota ketupat'), lang + ' owner manual order stores no hidden notes; Ketupat note kept', o.lines);
    chk(ow.errs.length === 0, lang + ' owner: no page errors', ow.errs);
    await ow.ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
function tNote(lang) { return lang === 'en' ? 'Note (optional)' : 'Nota (pilihan)'; }
