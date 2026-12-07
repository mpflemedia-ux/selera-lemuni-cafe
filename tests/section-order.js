// v95: section order from payload.categories (customer sections + chips, owner Menu & Harga, owner Tempahan Baru).
// Usage: serve the repo root, then: node tests/section-order.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). Fake data only.
const { chromium } = require('playwright');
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

const M = (id, code, name, category, protein, price, extra) => Object.assign({ id, code, name, category, protein, price, hasNB: category === 'set', hasCook: ['ayam', 'ikan'].indexOf(protein) >= 0, hasSayur: false }, extra || {});
const KT = (id, code, name, nameEn, price) => ({ id, code, name, nameEn, price, emoji: '🍙', category: 'frozen', protein: 'lain', desc: '1 kg / pek', descEn: '1 kg / pack',
  hasNB: false, hasCook: false, hasSayur: false, addons: [{ key: 'kukus', name: 'Siap kukus', nameEn: 'Steamed (ready to eat)', price: 5 }] });
// Live-like array after the data move: ketupat after ADD-05. One grill-category item to prove Set + Grill stay together on top.
const MENU = [
  M(1, 'SLC-SET-01', 'Set Ayam (Whole Leg)', 'set', 'ayam', 12), M(3, 'SLC-SET-03', 'Set Ikan Tenggiri', 'set', 'ikan', 20),
  M(30, 'SLC-GRILL-09', 'Grill Test', 'grill', 'ayam', 18, { hasNB: false }),
  M(8, 'SLC-LAUK-01', 'Ayam (Whole Leg)', 'lauk', 'ayam', 8), M(21, 'SLC-ITEM-07', 'Ikan Bawal Emas', 'lauk', 'ikan', 14),
  M(13, 'SLC-ADD-01', 'Nasi Putih', 'tambahan', '', 2, { nameEn: 'White Rice' }), M(14, 'SLC-ADD-02', 'Telur Mata', 'tambahan', '', 2), M(17, 'SLC-ADD-05', 'Buah Oren', 'tambahan', '', 3, { nameEn: 'Orange' }),
  KT(22, 'SLC-ITEM-08', 'Ketupat Biasa (1 kg)', 'Plain Ketupat (1 kg)', 26), KT(23, 'SLC-ITEM-09', 'Ketupat Pulut Hitam (1 kg)', 'Black Glutinous Rice Ketupat (1 kg)', 30)
];
const C = (id, name) => ({ id, name });
const CATS = [C('semua', 'Semua'), C('set', 'Nasi & Bubur'), C('grill', 'Grill'), C('lauk', 'Lauk Sahaja'), C('tambahan', 'Tambahan'), C('frozen', 'Ketupat Palas Frozen')];
const SWAPPED = [C('semua', 'Semua'), C('set', 'Nasi & Bubur'), C('grill', 'Grill'), C('frozen', 'Ketupat Palas Frozen'), C('tambahan', 'Tambahan'), C('lauk', 'Lauk Sahaja')];
const OLD = [C('semua', 'Semua'), C('set', 'Nasi & Bubur'), C('grill', 'Grill'), C('lauk', 'Lauk Sahaja'), C('tambahan', 'Tambahan')];
// Old menu array with ketupat between lauk and tambahan (pre-move data) — order must still come from categories.
const MENU_OLD_ARRAY = MENU.slice(0, 5).concat(MENU.slice(8), MENU.slice(5, 8));

async function openPage(b, file, lang, w, owner) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('so-init')) return;
      sessionStorage.setItem('so-init', '1');
      localStorage.setItem('sl-lang', a.lang);
      if (a.owner) localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      localStorage.setItem('selera-lemuni-settings', JSON.stringify({ menu: a.menu, categories: a.cats }));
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
  }, { lang, sess: fakeSession(), owner: !!owner, menu: MENU, cats: CATS });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + file);
  if (owner) await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  else await pg.waitForFunction(() => document.querySelectorAll('.menu-card').length > 0, null, { timeout: 9000 });
  await pg.waitForTimeout(300);
  return { ctx, pg, errs };
}
// Write menu/categories into the settings cache (S() reads it on every call).
const setData = (pg, menu, cats, extra) => pg.evaluate((a) => {
  const cur = JSON.parse(localStorage.getItem(CONFIG.storage.settings) || '{}');
  cur.menu = a.menu; if (a.cats) cur.categories = a.cats; else delete cur.categories;
  Object.assign(cur, a.extra || {});
  localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
}, { menu, cats, extra });

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);
    const LBL = { lauk: L('Lauk Sahaja', 'Lauk Only'), tambahan: L('Tambahan', 'Add-ons'), frozen: L('Ketupat Palas Frozen', 'Frozen Ketupat Palas'), set: L('Nasi & Bubur', 'Rice & Porridge') };

    // ================= CUSTOMER =================
    const c = await openPage(b, 'index.html', lang, w, false);
    const cust = () => c.pg.evaluate(() => {
      renderCats(); renderMenu();
      const seq = Array.from(document.querySelectorAll('#menuList > *')).map((e) => e.classList.contains('group-h') ? '#' + e.textContent : e.getAttribute('data-id'));
      return { seq, heads: seq.filter((x) => x[0] === '#').map((x) => x.slice(1)), chips: Array.from(document.querySelectorAll('#catRow .cat-chip')).map((x) => x.getAttribute('data-cat')),
        overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    let r = await cust();
    chk(r.heads.join('|') === [LBL.lauk, LBL.tambahan, LBL.frozen].join('|'), 'customer: sections Lauk → Tambahan → Ketupat Palas Frozen', r.heads);
    chk(r.seq.slice(0, 3).join() === '1,3,30' && r.seq[3][0] === '#', 'customer: Set + Grill untitled main block on top (incl. grill item)', r.seq.slice(0, 4));
    chk(r.seq.slice(-3).join() === '#' + LBL.frozen + ',22,23', 'customer: ketupat cards last', r.seq.slice(-3));
    chk(r.chips.join() === 'lauk,tambahan,frozen', 'customer chips: Lauk, Tambahan, Ketupat Palas Frozen', r.chips);
    chk(!r.overflow, 'customer: no horizontal overflow');
    if (shots && w === 390) { await c.pg.setViewportSize({ width: 390, height: 2400 }); await c.pg.screenshot({ path: path.join(shots, 'so-customer-' + lang + '.png') }); await c.pg.setViewportSize({ width: 390, height: 800 }); }
    // old menu array order (ketupat before Tambahan in the array) → order still from categories
    await setData(c.pg, MENU_OLD_ARRAY, CATS);
    r = await cust();
    chk(r.heads.join('|') === [LBL.lauk, LBL.tambahan, LBL.frozen].join('|') && r.chips.join() === 'lauk,tambahan,frozen', 'customer: old menu array order does not change sections/chips', [r.heads, r.chips]);
    // categories reordered → sections + chips follow; package chip stays last
    await setData(c.pg, MENU, SWAPPED, { packageEnabled: true });
    r = await cust();
    chk(r.heads.join('|') === [LBL.frozen, LBL.tambahan, LBL.lauk].join('|'), 'customer: categories reordered → sections follow', r.heads);
    chk(r.chips.join() === 'frozen,tambahan,lauk,package', 'customer: chips follow, Pakej stays last when ON', r.chips);
    chk(r.seq.slice(0, 3).join() === '1,3,30', 'customer: main Set + Grill block still on top', r.seq.slice(0, 3));
    // old cache without "frozen" in categories → ketupat still its own section at the end
    await setData(c.pg, MENU, OLD, { packageEnabled: false });
    r = await cust();
    chk(r.heads.join('|') === [LBL.lauk, LBL.tambahan, LBL.frozen].join('|') && r.seq.slice(-2).join() === '22,23' && r.chips.join() === 'lauk,tambahan,frozen', 'old cache without "frozen": ketupat still own section + chip at the end', [r.heads, r.chips]);
    // no frozen items → no frozen chip/section
    await setData(c.pg, MENU.slice(0, 8), CATS);
    r = await cust();
    chk(r.chips.join() === 'lauk,tambahan' && r.heads.indexOf(LBL.frozen) < 0, 'no active ketupat → no frozen chip / section', r.chips);
    // chip filter + price / kukus / cart unchanged
    await setData(c.pg, MENU, CATS);
    await cust();
    await c.pg.click('#catRow [data-cat="frozen"]'); await c.pg.waitForTimeout(100);
    const filt = await c.pg.evaluate(() => Array.from(document.querySelectorAll('#menuList .menu-card')).map((e) => e.getAttribute('data-id')).join());
    chk(filt === '22,23', 'chip "frozen" filters to the 2 ketupat', filt);
    await c.pg.click('#catRow [data-cat="frozen"]'); await c.pg.waitForTimeout(100);
    await c.pg.evaluate(() => openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-08')));
    await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(80);
    await c.pg.evaluate(() => openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-08')));
    await c.pg.click('#optAddon .chip[data-v="kukus"]'); await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(80);
    const cart = await c.pg.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem(CONFIG.storage.cart) || '[]');
      const lines = Array.isArray(raw) ? raw : (raw.items || raw.cart || []);
      return { lines: lines.map((l) => l.code + ':' + JSON.stringify(l.opts.addons) + ':' + l.price + 'x' + l.qty).join(), total: cartTotal(lines) };
    });
    chk(cart.lines === 'SLC-ITEM-08:[]:26x1,SLC-ITEM-08:["kukus"]:31x1' && cart.total === 57, 'price / Siap kukus +RM 5 / cart unchanged (26 + 31 = 57)', cart);
    chk(c.errs.length === 0, 'customer: no page errors', c.errs);
    await c.ctx.close();

    // ================= OWNER =================
    const { ctx, pg, errs } = await openPage(b, 'owner.html', lang, w, true);
    const mh = () => pg.evaluate(() => { showView('menu'); return Array.from(document.querySelectorAll('#view-menu .group-h')).map((g) => g.textContent); });
    const mi = () => pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = manualItemsHtml(); return Array.from(d.querySelectorAll('.group-h')).map((g) => g.textContent); });
    const grillLbl = await pg.evaluate(() => categoryLabel('grill'));
    let g = await mh();
    chk(g.join('|') === [LBL.set, grillLbl, LBL.lauk, LBL.tambahan, LBL.frozen].join('|'), 'Menu & Harga: groups follow categories, Ketupat last', g);
    let m2 = await mi();
    chk(m2.join('|') === [LBL.set, grillLbl, LBL.lauk, LBL.tambahan, LBL.frozen].join('|'), 'Tempahan Baru: groups follow categories, Ketupat last', m2);
    if (shots && w === 390) {
      await pg.setViewportSize({ width: 390, height: 2000 }); await pg.evaluate(() => showView('menu')); await pg.screenshot({ path: path.join(shots, 'so-menu-' + lang + '.png') });
      await pg.evaluate(() => showView('add')); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(shots, 'so-add-' + lang + '.png'), fullPage: true });
      await pg.setViewportSize({ width: 390, height: 800 });
    }
    await setData(pg, MENU_OLD_ARRAY, CATS);
    g = await mh();
    chk(g.join('|') === [LBL.set, grillLbl, LBL.lauk, LBL.tambahan, LBL.frozen].join('|'), 'Menu & Harga: old menu array order (stale phone) does not move the Ketupat group', g);
    await setData(pg, MENU, SWAPPED);
    g = await mh(); m2 = await mi();
    chk(g.join('|') === [LBL.set, grillLbl, LBL.frozen, LBL.tambahan, LBL.lauk].join('|') && m2.join('|') === g.join('|'), 'categories reordered → Menu & Harga + Tempahan Baru follow', [g, m2]);
    await setData(pg, MENU, OLD);
    g = await mh(); m2 = await mi();
    chk(g[g.length - 1] === LBL.frozen && m2[m2.length - 1] === LBL.frozen, 'old cache without "frozen": Ketupat group still listed last (owner)', [g, m2]);

    // ▲▼ v92: swaps inside the same group only
    await setData(pg, MENU, CATS);
    await mh();
    const dis = await pg.evaluate(() => ({ up08: document.querySelector('[data-move-menu="22"][data-d="-1"]').disabled, dn09: document.querySelector('[data-move-menu="23"][data-d="1"]').disabled,
      dn05: document.querySelector('[data-move-menu="17"][data-d="1"]').disabled, up01: document.querySelector('[data-move-menu="13"][data-d="-1"]').disabled }));
    chk(dis.up08 && dis.dn09 && dis.dn05 && dis.up01, '▲ first / ▼ last disabled within each group', dis);
    await pg.click('[data-move-menu="23"][data-d="-1"]'); await pg.waitForTimeout(100);
    await pg.click('[data-move-menu="13"][data-d="1"]'); await pg.waitForTimeout(100);
    const after = await pg.evaluate(() => ({ codes: S().menu.map((m) => m.code).join(), groups: Array.from(document.querySelectorAll('#view-menu .group-h')).map((g) => g.textContent).join('|') }));
    chk(after.codes === 'SLC-SET-01,SLC-SET-03,SLC-GRILL-09,SLC-LAUK-01,SLC-ITEM-07,SLC-ADD-02,SLC-ADD-01,SLC-ADD-05,SLC-ITEM-09,SLC-ITEM-08', '▲▼ swap only with the neighbour in the same group', after.codes);
    chk(after.groups === [LBL.set, grillLbl, LBL.lauk, LBL.tambahan, LBL.frozen].join('|'), 'group order unchanged after ▲▼', after.groups);
    const ov = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    chk(!ov, 'owner: no horizontal overflow');
    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'FAILURES: ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('Error', e); process.exit(1); });
