// v93: Ketupat Palas Frozen — kategori "frozen", addon berbayar (Siap kukus +RM 5) per item, harga dikira semula di server.
// Usage: serve the repo root, then: node tests/ketupat.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). The stale-cache test stubs DataAPI._sb with an in-memory slc_settings row.
// Fake data only. Not referenced by any app page and not in the service-worker PRECACHE.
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

const M = (id, code, name, category, protein, price, extra) => Object.assign({ id, code, name, category, protein, price, hasNB: category === 'set', hasCook: ['ayam', 'ikan'].indexOf(protein) >= 0, hasSayur: false }, extra || {});
const ADDONS = [{ key: 'kukus', name: 'Siap kukus', nameEn: 'Steamed (ready to eat)', price: 5 }];
const KT = (id, code, name, nameEn, price) => ({ id, code, name, nameEn, price, emoji: '🍙', category: 'frozen', protein: 'lain', desc: '1 kg / pek', descEn: '1 kg / pack',
  hasNB: false, hasCook: false, hasSayur: false, addons: JSON.parse(JSON.stringify(ADDONS)) });
const BASE_MENU = [
  M(1, 'SLC-SET-01', 'Set Ayam (Whole Leg)', 'set', 'ayam', 12), M(3, 'SLC-SET-03', 'Set Ikan Tenggiri', 'set', 'ikan', 20),
  M(8, 'SLC-LAUK-01', 'Ayam (Whole Leg)', 'lauk', 'ayam', 8), M(21, 'SLC-ITEM-07', 'Ikan Bawal Emas', 'lauk', 'ikan', 14),
  M(13, 'SLC-ADD-01', 'Nasi Putih', 'tambahan', '', 2, { nameEn: 'White Rice' }), M(17, 'SLC-ADD-05', 'Buah Oren', 'tambahan', '', 3, { nameEn: 'Orange' })
];
const MENU = BASE_MENU.slice(0, 4).concat([KT(22, 'SLC-ITEM-08', 'Ketupat Biasa (1 kg)', 'Plain Ketupat (1 kg)', 26), KT(23, 'SLC-ITEM-09', 'Ketupat Pulut Hitam (1 kg)', 'Black Glutinous Rice Ketupat (1 kg)', 30)], BASE_MENU.slice(4));
const OLD_CATS = [{ id: 'semua', name: 'Semua', emoji: '✨' }, { id: 'set', name: 'Nasi & Bubur', emoji: '🍚' }, { id: 'grill', name: 'Grill', emoji: '🥗' }, { id: 'lauk', name: 'Lauk Sahaja', emoji: '🥘' }, { id: 'tambahan', name: 'Tambahan', emoji: '➕' }];
const CATS = OLD_CATS.slice(0, 4).concat([{ id: 'frozen', name: 'Ketupat Palas Frozen', emoji: '🍙' }], OLD_CATS.slice(4));

async function openPage(b, file, lang, w, settings, owner) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('kt-init')) return;
      sessionStorage.setItem('kt-init', '1');
      localStorage.setItem('sl-lang', a.lang);
      if (a.owner) localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      localStorage.setItem('selera-lemuni-settings', JSON.stringify(a.settings));
    } catch (e) {}
    if (a.owner) {
      const iv = setInterval(() => {
        try {
          if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) {
            DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv);
          }
        } catch (e) {}
      }, 5);
    }
  }, { lang, sess: fakeSession(), settings, owner: !!owner });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + file);
  if (owner) await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  else await pg.waitForFunction(() => document.querySelectorAll('.menu-card').length > 0, null, { timeout: 9000 });
  await pg.waitForTimeout(300);
  return { ctx, pg, errs };
}

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);
    const KUKUS = L('Siap kukus', 'Steamed (ready to eat)');
    const SEC = L('Ketupat Palas Frozen', 'Frozen Ketupat Palas');
    const N08 = L('Ketupat Biasa (1 kg)', 'Plain Ketupat (1 kg)');

    // ================= CUSTOMER =================
    const c = await openPage(b, 'index.html', lang, w, { menu: MENU, categories: CATS }, false);
    const cu = await c.pg.evaluate(() => {
      const grid = Array.from(document.querySelectorAll('#menuList > *'));
      const seq = grid.map((e) => e.classList.contains('group-h') ? '#' + e.textContent : e.querySelector('.name').textContent);
      const card = (code) => document.querySelector('.menu-card[data-id="' + S().menu.find((m) => m.code === code).id + '"]');
      const k8 = card('SLC-ITEM-08'), k9 = card('SLC-ITEM-09');
      const it = S().menu.find((m) => m.code === 'SLC-ITEM-08');
      return { seq, desc: k8.querySelector('.desc').textContent, p8: k8.querySelector('.price').textContent, p9: k9.querySelector('.price').textContent,
        icon: menuIconName(it), tone: menuIconTone(it), chips: Array.from(document.querySelectorAll('#catRow .cat-chip')).map((x) => x.getAttribute('data-cat')),
        overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    const iSec = cu.seq.indexOf('#' + SEC), iLauk = cu.seq.findIndex((x) => x[0] === '#' && x !== '#' + SEC && cu.seq.indexOf(x) < iSec), iTam = cu.seq.findIndex((x, i) => x[0] === '#' && i > iSec);
    chk(iSec > 0 && iLauk >= 0 && iLauk < iSec && iTam > iSec, 'customer: section "' + SEC + '" after Lauk, before Tambahan', cu.seq);
    chk(cu.seq[iSec + 1] === N08 && cu.seq[iSec + 2] === L('Ketupat Pulut Hitam (1 kg)', 'Black Glutinous Rice Ketupat (1 kg)') && iTam === iSec + 3, 'customer: 2 ketupat cards in the section (EN names)', cu.seq.slice(iSec, iSec + 4));
    chk(cu.desc === L('1 kg / pek', '1 kg / pack') && cu.p8 === 'RM 26.00' && cu.p9 === 'RM 30.00', 'card: "1 kg / pek|pack", RM 26.00 / RM 30.00', [cu.desc, cu.p8, cu.p9]);
    chk(cu.icon === 'rice' && cu.tone === 'green', 'ketupat icon is an existing non-chicken/fish icon (rice, green tile)', [cu.icon, cu.tone]);
    chk(cu.chips.join() === 'lauk,frozen,tambahan', 'customer chips: Lauk, Ketupat Palas Frozen, Tambahan', cu.chips);
    chk(!cu.overflow, 'customer: no horizontal overflow');
    await c.pg.click('#catRow [data-cat="frozen"]'); await c.pg.waitForTimeout(100);
    const filt = await c.pg.evaluate(() => Array.from(document.querySelectorAll('#menuList .menu-card .name')).map((e) => e.textContent));
    chk(filt.length === 2 && filt[0] === N08, 'chip "frozen" filters to the 2 ketupat', filt);
    await c.pg.click('#catRow [data-cat="frozen"]'); await c.pg.waitForTimeout(100);

    // options sheet
    const sheet = await c.pg.evaluate(() => {
      openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-08'));
      const labels = Array.from(document.querySelectorAll('#optBody label')).map((l) => l.textContent);
      const chips = Array.from(document.querySelectorAll('#optAddon .chip')).map((x) => x.textContent + (x.classList.contains('on') ? '*' : ''));
      return { labels, chips, other: !!document.querySelector('#optNB,#optCook,#optSayur'), hint: document.querySelector('#optBody .hint').textContent };
    });
    chk(sheet.labels[0] === L('Penyediaan', 'Preparation'), 'sheet group label "Penyediaan" / "Preparation"', sheet.labels);
    chk(sheet.chips.join('|') === 'Frozen*|' + KUKUS + ' +RM 5.00', 'chips: Frozen (default) | ' + KUKUS + ' +RM 5.00', sheet.chips);
    chk(!sheet.other && sheet.hint === L('1 kg / pek', '1 kg / pack') + ' · RM 26.00', 'no nasi/cook/sayur groups; hint shows desc + RM 26.00', sheet.hint);
    if (shots && w === 390) await c.pg.screenshot({ path: shots + 'ketupat-sheet-' + lang + '.png' });
    // add 1 frozen + 2 kukus via the real buttons
    await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(80);
    for (let i = 0; i < 2; i++) {
      await c.pg.evaluate(() => openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-08')));
      await c.pg.click('#optAddon .chip[data-v="kukus"]'); await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(80);
    }
    const cart = await c.pg.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem(CONFIG.storage.cart) || '[]');
      const lines = Array.isArray(raw) ? raw : (raw.items || raw.cart || []);
      renderConfirm();
      return { lines: lines.map((l) => l.code + ':' + JSON.stringify(l.opts.addons) + ':' + l.price + 'x' + l.qty),
        total: cartTotal(lines), opt: lines.map((l) => itemOptsAndNoteText(l)), sum: document.getElementById('confirmSummary').textContent,
        bar: (document.getElementById('cartBarTotal') || {}).textContent,
        fallback: lineTotal({ id: 22, qty: 2, opts: { addons: ['kukus'] } }) + '/' + lineTotal({ id: 22, qty: 1, opts: { addons: [] } }) + '/' + lineTotal({ id: 22, qty: 1, opts: { addons: ['palsu'] } }) };
    });
    chk(cart.lines.join() === 'SLC-ITEM-08:[]:26x1,SLC-ITEM-08:["kukus"]:31x2', 'cart: 2 separate lines — frozen RM 26 ×1, kukus RM 31 ×2', cart.lines);
    chk(cart.total === 88 && /RM 88\.00/.test(cart.bar || ''), 'cart total RM 88.00 (26 + 62)', [cart.total, cart.bar]);
    chk(cart.opt.join('|') === 'Frozen|' + KUKUS, 'line options text: Frozen | ' + KUKUS, cart.opt);
    chk(/RM 26\.00/.test(cart.sum) && /RM 62\.00/.test(cart.sum) && /RM 88\.00/.test(cart.sum), 'Semak & hantar: 26.00 + 62.00 = 88.00', cart.sum);
    chk(cart.fallback === '62/26/26', 'lineTotal fallback uses item price + addon (unknown key ignored client-side)', cart.fallback);
    if (shots && w === 390) { await c.pg.setViewportSize({ width: 390, height: 2200 }); await c.pg.screenshot({ path: shots + 'ketupat-menu-' + lang + '.png' }); }
    // a normal item is unchanged
    const norm = await c.pg.evaluate(() => { const m = S().menu.find((x) => x.code === 'SLC-ADD-01'); return [lineUnitPrice(m, {}), lineUnitPrice(m, { addons: ['kukus'] }), hasAddons(m), optsText({}, m)]; });
    chk(norm[0] === 2 && norm[1] === 2 && norm[2] === false && norm[3] === '', 'item without addons: price/opts text unchanged', norm);
    chk(c.errs.length === 0, 'customer: no page errors', c.errs);
    await c.ctx.close();

    // ================= OWNER =================
    const { ctx, pg, errs } = await openPage(b, 'owner.html', lang, w, { menu: MENU, categories: CATS }, true);
    await pg.evaluate(() => showView('menu')); await pg.waitForTimeout(250);
    const mh = await pg.evaluate(() => Array.from(document.querySelectorAll('#view-menu .group-h')).map((g) => g.textContent));
    chk(mh.indexOf(SEC) === 2, 'Menu & Harga: group "' + SEC + '" between Lauk and Tambahan', mh);
    const id8 = await pg.evaluate(() => S().menu.find((m) => m.code === 'SLC-ITEM-08').id);
    await pg.click('[data-edit-menu="' + id8 + '"]'); await pg.waitForTimeout(150);
    const f = await pg.evaluate(() => {
      const cat = document.getElementById('emCat');
      const rows = Array.from(document.querySelectorAll('#emAddons .em-addon')).map((r) => r.getAttribute('data-key') + ':' + Array.from(r.querySelectorAll('input')).map((i) => i.value).join('/'));
      return { tag: cat.tagName, val: cat.value, opts: Array.from(cat.options).map((o) => o.value + '=' + o.textContent), rows, overflow: document.documentElement.scrollWidth > window.innerWidth,
        rm: (() => { const r = document.querySelector('[data-rm-addon]').getBoundingClientRect(); return [r.width >= 44, r.height >= 44, !!document.querySelector('[data-rm-addon]').getAttribute('aria-label')]; })() };
    });
    chk(f.tag === 'SELECT' && f.val === 'frozen' && f.opts.indexOf('frozen=' + SEC) >= 0 && f.opts.indexOf('semua=' + L('Semua', 'All')) < 0, 'editor: category is a select incl. "' + SEC + '" (no Semua)', f.opts);
    chk(f.rows.join() === 'kukus:Siap kukus/Steamed (ready to eat)/5', 'editor: addon row kukus (BM/EN/+RM 5)', f.rows);
    chk(!f.overflow && f.rm.every(Boolean), 'editor: no overflow; ✕ is 44×44 with aria-label', f.rm);
    if (shots && w === 390) { await pg.evaluate(() => document.getElementById('emCat').scrollIntoView({ block: 'start' })); await pg.waitForTimeout(100); await pg.screenshot({ path: shots + 'ketupat-editor-' + lang + '.png' }); }
    // add an option, change kukus price, save
    await pg.click('#emAddAddon');
    await pg.fill('#emAddons .em-addon:nth-child(2) [data-ad="name"]', 'Bungkus Daun');
    await pg.fill('#emAddons .em-addon:nth-child(2) [data-ad="nameEn"]', 'Leaf wrap');
    await pg.fill('#emAddons .em-addon:nth-child(2) [data-ad="price"]', '1.5');
    await pg.fill('#emAddons .em-addon:nth-child(1) [data-ad="price"]', '6');
    await pg.click('[data-save-menu="' + id8 + '"]'); await pg.waitForTimeout(150);
    const s1 = await pg.evaluate(() => S().menu.find((m) => m.code === 'SLC-ITEM-08').addons);
    chk(JSON.stringify(s1) === JSON.stringify([{ key: 'kukus', name: 'Siap kukus', price: 6, nameEn: 'Steamed (ready to eat)' }, { key: 'bungkusdaun', name: 'Bungkus Daun', price: 1.5, nameEn: 'Leaf wrap' }]), 'save: kukus key kept (+RM 6), new option key "bungkusdaun" +RM 1.50', s1);
    // remove the new row + restore price
    await pg.click('[data-edit-menu="' + id8 + '"]'); await pg.waitForTimeout(150);
    await pg.click('#emAddons .em-addon:nth-child(2) [data-rm-addon]');
    await pg.fill('#emAddons .em-addon:nth-child(1) [data-ad="price"]', '5');
    await pg.click('[data-save-menu="' + id8 + '"]'); await pg.waitForTimeout(150);
    const s2 = await pg.evaluate(() => { const m = S().menu.find((x) => x.code === 'SLC-ITEM-08'); return { a: m.addons, cat: m.category, price: m.price, n: S().menu.length }; });
    chk(JSON.stringify(s2.a) === JSON.stringify([{ key: 'kukus', name: 'Siap kukus', price: 5, nameEn: 'Steamed (ready to eat)' }]) && s2.cat === 'frozen' && s2.price === 26 && s2.n === 8, 'remove row: back to kukus +RM 5; category/price kept; no item lost', s2);
    // a normal item saved via the editor gets no addons key
    const idA = await pg.evaluate(() => S().menu.find((m) => m.code === 'SLC-ADD-01').id);
    await pg.click('[data-edit-menu="' + idA + '"]'); await pg.waitForTimeout(150);
    const catA = await pg.evaluate(() => document.getElementById('emCat').value);
    await pg.click('[data-save-menu="' + idA + '"]'); await pg.waitForTimeout(150);
    const sA = await pg.evaluate(() => { const m = S().menu.find((x) => x.code === 'SLC-ADD-01'); return [m.category, 'addons' in m, m.price]; });
    chk(catA === 'tambahan' && sA.join() === 'tambahan,false,2', 'normal item: category kept, no addons key, price unchanged', sA);

    // manual order picker + edit items price
    const man = await pg.evaluate(() => {
      const html = manualItemsHtml();
      const d = document.createElement('div'); d.innerHTML = html;
      const groups = Array.from(d.querySelectorAll('.group-h')).map((g) => g.textContent);
      const row = d.querySelector('.mi-row[data-mi-id="22"]');
      return { groups, add: !!(row && row.querySelector('[data-mi-add]')) };
    });
    chk(man.groups.indexOf(SEC) >= 0 && man.add, 'Tempahan Baru: frozen group + ketupat uses option sheet (+)', man);
    await pg.evaluate(() => { manualLines = []; openOptionsSheet(S().menu.find((m) => m.code === 'SLC-ITEM-08'), (o, n) => addManualLine(S().menu.find((m) => m.code === 'SLC-ITEM-08'), o, n)); });
    await pg.click('#optAddon .chip[data-v="kukus"]'); await pg.click('#confirmAdd'); await pg.waitForTimeout(80);
    await pg.evaluate(() => openOptionsSheet(S().menu.find((m) => m.code === 'SLC-ITEM-08'), (o, n) => addManualLine(S().menu.find((m) => m.code === 'SLC-ITEM-08'), o, n)));
    await pg.click('#confirmAdd'); await pg.waitForTimeout(80);
    const ml = await pg.evaluate(() => ({ lines: manualPickedItems().map((l) => JSON.stringify(l.opts.addons) + ':' + l.price), sub: manualSubtotal(),
      label: (() => { const d = document.createElement('div'); d.innerHTML = manualItemsHtml(); return Array.from(d.querySelectorAll('.mi-sub-text')).map((x) => x.textContent); })() }));
    chk(ml.lines.join() === '["kukus"]:31,[]:26' && ml.sub === 57, 'owner manual: kukus RM 31 + frozen RM 26 = 57', ml);
    chk(ml.label.join('|') === '1 × ' + KUKUS + ' · RM 31.00|1 × Frozen · RM 26.00', 'owner manual sub-lines show option + price', ml.label);
    const ed = await pg.evaluate(async () => {
      const o = { id: 'KT1', mode: 'set', status: 'awaiting_quote', date: '2026-12-08', name: 'Ujian', phone: '60123456789', createdAt: new Date().toISOString(),
        items: [{ id: 22, code: 'SLC-ITEM-08', name: 'Ketupat Biasa (1 kg)', qty: 1, price: 26, opts: { addons: [] } }, { id: 22, code: 'SLC-ITEM-08', name: 'Ketupat Biasa (1 kg)', qty: 2, price: 31, opts: { addons: ['kukus'] } }] };
      await DataAPI._putCache(o);
      showView('edititems'); renderEditItems('KT1');
      const r = { lines: manualLines.map((l) => l.price + 'x' + l.qty), sub: manualSubtotal() };
      manualLines[1].qty = 1; r.after = manualSubtotal();
      const cook = cookListFor('2026-12-08', [Object.assign({}, o, { status: 'payment_confirmed' })]).items.map((it) => it.name + '×' + it.qty + ':' + Object.keys(it.opts).map((k) => k + '=' + it.opts[k]).join('/'));
      r.cook = cook;
      return r;
    });
    chk(ed.lines.join() === '26x1,31x2' && ed.sub === 88 && ed.after === 57, 'Edit Item: loads 26×1 + 31×2 = 88; kukus 2 → 1 = 57', ed);
    chk(ed.cook.length === 1 && ed.cook[0] === N08 + '×3:Frozen=1/' + KUKUS + '=2', 'Senarai Masak: Ketupat ×3 split Frozen 1 / ' + KUKUS + ' 2', ed.cook);

    // syncSettings: stale cache (no frozen category) changes the cut-off -> frozen not lost
    const sync = await pg.evaluate(async (a) => {
      const db = { payload: JSON.parse(JSON.stringify({ cutoffTime: '18:00', cutoffHour: 18, quickFees: [5, 7], menu: a.menu, categories: a.cats })) };
      const thenable = (v) => ({ eq() { return this; }, then(r, j) { return Promise.resolve(v).then(r, j); } });
      const fake = { from(t) { return {
        select() { return this; }, eq() { return this; },
        maybeSingle() { return Promise.resolve({ data: t === 'slc_settings' ? { payload: JSON.parse(JSON.stringify(db.payload)) } : null, error: null }); },
        update(p) { if (t === 'slc_settings') db.payload = JSON.parse(JSON.stringify(p.payload)); return thenable({ error: null }); }
      }; } };
      const keep = { sb: DataAPI._sb, live: DataAPI.live, gs: DataAPI.getSession };
      DataAPI._sb = fake; DataAPI.live = () => true; DataAPI.getSession = () => ({ access_token: 'x' });
      const stale = () => { const cur = JSON.parse(localStorage.getItem(CONFIG.storage.settings)); cur.menu = JSON.parse(JSON.stringify(a.oldMenu)); cur.categories = JSON.parse(JSON.stringify(a.oldCats)); localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur)); };
      const out = {};
      try {
        stale();
        saveSettings({ cutoffTime: '17:00', cutoffHour: 17 });
        await new Promise((r) => setTimeout(r, 150));
        const p = db.payload;
        out.cut = { cats: p.categories.map((c) => c.id).join(), menu: p.menu.filter((m) => m.category === 'frozen').map((m) => m.code + '+' + (m.addons || []).map((x) => x.key + x.price).join()).join(), cutoff: p.cutoffTime,
          cacheCats: S().categories.map((c) => c.id).join() };
        // a real categories edit still writes what it sends
        const edited = JSON.parse(JSON.stringify(a.cats)); edited[4].name = 'Ketupat';
        saveSettings({ categories: edited });
        await new Promise((r) => setTimeout(r, 150));
        out.catEdit = db.payload.categories[4].name;
        db.payload.categories[4].name = 'Ketupat Palas Frozen';
        stale();
        const ch1 = await DataAPI.refreshSettingsCache();
        const ch2 = await DataAPI.refreshSettingsCache();
        out.refresh = { ch1, ch2, cats: S().categories.map((c) => c.id).join() };
      } finally { DataAPI._sb = keep.sb; DataAPI.live = keep.live; DataAPI.getSession = keep.gs; }
      return out;
    }, { menu: MENU, cats: CATS, oldMenu: BASE_MENU, oldCats: OLD_CATS });
    chk(sync.cut.cats === 'semua,set,grill,lauk,frozen,tambahan' && sync.cut.menu === 'SLC-ITEM-08+kukus5,SLC-ITEM-09+kukus5' && sync.cut.cutoff === '17:00',
      'old cache + cut-off change: DB categories keep "frozen", ketupat + addons kept, cut-off saved', sync.cut);
    chk(sync.cut.cacheCats === 'semua,set,grill,lauk,frozen,tambahan', 'cache categories now hold "frozen"', sync.cut.cacheCats);
    chk(sync.catEdit === 'Ketupat', 'a real categories edit still writes its categories', sync.catEdit);
    chk(sync.refresh.ch1 === true && sync.refresh.ch2 === false && sync.refresh.cats.indexOf('frozen') > 0, 'refreshSettingsCache pulls categories (no-op when same)', sync.refresh);

    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
