// v101: "Ruang nota pelanggan" (menu flag hasNote) — Butter Rice + Ayam/Salmon Grilled (SLC-GRILL-01/02) open a note-only sheet.
// Usage: serve the repo root, then: node tests/item-note.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). The live-payload test feeds slcApplyPublicMenu() over an old cache without hasNote.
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

const M = (id, code, name, category, protein, price, extra) => Object.assign({ id, code, name, category, protein, price, hasNB: category === 'set' && !!protein && protein !== 'grill', hasCook: ['ayam', 'ikan'].indexOf(protein) >= 0, hasSayur: false }, extra || {});
const OLD_MENU = [
  M(1, 'SLC-SET-01', 'Set Ayam (Whole Leg)', 'set', 'ayam', 12),
  M(6, 'SLC-GRILL-01', 'Butter Rice + Ayam Grilled & Buah Oren', 'set', 'grill', 15, { nameEn: 'Butter Rice + Grilled Chicken & Orange', hasNB: false }),
  M(7, 'SLC-GRILL-02', 'Butter Rice + Salmon Grilled & Buah Oren', 'set', '', 28, { nameEn: 'Butter Rice + Grilled Salmon & Orange', hasNB: false }),
  M(19, 'SLC-ITEM-05', 'Spaghetti Bolognese', 'set', 'Daging', 10, { hasNB: false, cookGroup: 'cookAyam' }),
  M(13, 'SLC-ADD-01', 'Nasi Putih', 'tambahan', '', 2, { nameEn: 'White Rice' }),
  M(22, 'SLC-ITEM-08', 'Ketupat Biasa (1 kg)', 'frozen', 'lain', 26, { nameEn: 'Plain Ketupat (1 kg)', addons: [{ key: 'kukus', name: 'Siap kukus', nameEn: 'Steamed (ready to eat)', price: 5 }] })
];
const LIVE_MENU = OLD_MENU.map((m) => (m.code === 'SLC-GRILL-01' || m.code === 'SLC-GRILL-02') ? Object.assign({}, m, { hasNote: true }) : Object.assign({}, m));
const CATS = [{ id: 'semua', name: 'Semua', emoji: '✨' }, { id: 'set', name: 'Nasi & Bubur', emoji: '🍚' }, { id: 'tambahan', name: 'Tambahan', emoji: '➕' }, { id: 'frozen', name: 'Ketupat Palas Frozen', emoji: '🍙' }];

async function openPage(b, file, lang, w, settings, owner) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('in-init')) return;
      sessionStorage.setItem('in-init', '1');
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
    const NOTE_LBL = L('Nota (pilihan)', 'Note (optional)');
    const NS = L('Nota', 'Note');

    // ================= CUSTOMER (old cache, then the live payload) =================
    const c = await openPage(b, 'index.html', lang, w, { menu: OLD_MENU, categories: CATS }, false);
    const live = await c.pg.evaluate((menu) => {
      const before = S().menu.find((m) => m.code === 'SLC-GRILL-01').hasNote === true;
      slcApplyPublicMenu({ settings: { menu: menu } });
      renderMenu();
      const g = (code) => S().menu.find((m) => m.code === code);
      let d = todayISO();
      for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      document.getElementById('orderDate').value = d;
      state.cart = [];
      return { before, g1: g('SLC-GRILL-01').hasNote, g2: g('SLC-GRILL-02').hasNote, sp: 'hasNote' in g('SLC-ITEM-05'),
        sheet: [itemHasSheet(g('SLC-GRILL-01')), itemHasSheet(g('SLC-ITEM-05')), itemHasSheet(g('SLC-ADD-01')), itemHasSheet(g('SLC-SET-01')), itemHasSheet(g('SLC-ITEM-08'))] };
    }, LIVE_MENU);
    chk(!live.before && live.g1 === true && live.g2 === true && !live.sp, 'customer reads hasNote from the live payload over an old cache (GRILL-01/02 only)', live);
    chk(live.sheet.join() === 'true,false,false,true,true', 'itemHasSheet: grill yes · spaghetti no · tambahan no · set yes · ketupat yes', live.sheet);

    const card = (code) => c.pg.evaluate((cd) => S().menu.find((m) => m.code === cd).id, code);
    const isOpen = () => c.pg.evaluate(() => document.getElementById('optSheet').classList.contains('open'));
    const g1 = await card('SLC-GRILL-01');
    await c.pg.click('.menu-card[data-id="' + g1 + '"] [data-act="inc"]'); await c.pg.waitForTimeout(150);
    const sh = await c.pg.evaluate(() => {
      const body = document.getElementById('optBody');
      return { open: document.getElementById('optSheet').classList.contains('open'), labels: Array.from(body.querySelectorAll('label')).map((l) => l.textContent),
        chips: body.querySelectorAll('.chips,.chip').length, hint: body.querySelector('.hint').textContent, kids: Array.from(body.children).map((e) => e.tagName + (e.id ? '#' + e.id : '')).join(','),
        overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    chk(sh.open && sh.labels.join('|') === NOTE_LBL && sh.chips === 0, 'GRILL-01 [+] opens note-only sheet ("' + NOTE_LBL + '", no chips)', sh);
    chk(/RM 15\.00$/.test(sh.hint) && sh.kids === 'P,LABEL,TEXTAREA#optNote,BUTTON#confirmAdd', 'sheet = price hint + Nota + Tambah only (no empty label)', sh.kids);
    chk(!sh.overflow, 'sheet: no horizontal overflow');
    await c.pg.fill('#optNote', 'kurang pedas');
    if (shots && w === 390) await c.pg.screenshot({ path: shots + 'item-note-sheet-' + lang + '.png' });
    await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(100);
    await c.pg.click('.menu-card[data-id="' + g1 + '"] [data-act="inc"]'); await c.pg.waitForTimeout(100);
    await c.pg.fill('#optNote', 'kurang pedas'); await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(100);
    await c.pg.click('.menu-card[data-id="' + g1 + '"] [data-act="inc"]'); await c.pg.waitForTimeout(100);
    await c.pg.fill('#optNote', 'tiada oren'); await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(100);
    const g2 = await card('SLC-GRILL-02');
    await c.pg.click('.menu-card[data-id="' + g2 + '"] [data-act="inc"]'); await c.pg.waitForTimeout(100);
    const g2open = await isOpen();
    await c.pg.click('#confirmAdd'); await c.pg.waitForTimeout(100);
    // Tambahan: straight into the cart, no sheet
    const a1 = await card('SLC-ADD-01');
    await c.pg.click('.menu-card[data-id="' + a1 + '"] [data-act="inc"]'); await c.pg.waitForTimeout(100);
    const addOpen = await isOpen();
    const cart = await c.pg.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem(CONFIG.storage.cart) || '[]');
      const lines = Array.isArray(raw) ? raw : (raw.items || raw.cart || []);
      return { lines: lines.map((l) => l.code + ':' + JSON.stringify(l.opts) + ':' + (l.note || '-') + ':' + l.price + 'x' + l.qty), total: cartTotal(lines),
        qty: document.querySelector('.menu-card[data-id="6"] .qty').textContent };
    });
    chk(cart.lines.slice(0, 2).join('|') === 'SLC-GRILL-01:{}:kurang pedas:15x2|SLC-GRILL-01:{}:tiada oren:15x1', 'same note → qty +1; different note → 2nd line', cart.lines);
    chk(g2open && cart.lines[2] === 'SLC-GRILL-02:{}:-:28x1', 'GRILL-02 also opens the sheet; empty note → plain line', cart.lines[2]);
    chk(!addOpen && cart.lines[3] === 'SLC-ADD-01:{}:-:2x1', 'Tambahan: no sheet, straight into the cart', [addOpen, cart.lines[3]]);
    chk(cart.total === 15 * 3 + 28 + 2 && cart.qty === '3', 'price/total unchanged (RM 15 × 3 + 28 + 2); card stepper shows 3', cart);
    // stepper − removes from the last GRILL-01 line, never touches the other note
    await c.pg.click('.menu-card[data-id="' + g1 + '"] [data-act="dec"]'); await c.pg.waitForTimeout(100);
    const dec = await c.pg.evaluate(() => state.cart.filter((l) => l.code === 'SLC-GRILL-01').map((l) => l.note + 'x' + l.qty).join());
    chk(dec === 'kurang pedasx2', '[−] removes the last GRILL-01 line ("tiada oren"), keeps "kurang pedas" ×2', dec);
    const conf = await c.pg.evaluate(() => { renderConfirm(); return document.getElementById('confirmSummary').textContent; });
    chk(conf.indexOf(NS + ': kurang pedas') >= 0, 'Semak & hantar (Ringkasan) shows "' + NS + ': kurang pedas"', conf.slice(0, 160));
    // option item + ketupat unchanged
    const other = await c.pg.evaluate(() => {
      openOptions(S().menu.find((m) => m.code === 'SLC-SET-01'));
      const set = { nb: !!document.getElementById('optNB'), cook: !!document.getElementById('optCook'), note: !!document.getElementById('optNote') };
      openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-08'));
      const kt = Array.from(document.querySelectorAll('#optAddon .chip')).map((x) => x.getAttribute('data-v') || 'base');
      closeUiSheets();
      return { set, kt };
    });
    chk(other.set.nb && other.set.cook && other.set.note && other.kt.indexOf('kukus') >= 0, 'Set Ayam sheet (nasi + masak + nota) and ketupat kukus chips unchanged', other);
    if (shots && w === 390) { await c.pg.evaluate(() => { document.getElementById('confirmSummary').scrollIntoView(); }); await c.pg.screenshot({ path: shots + 'item-note-confirm-' + lang + '.png' }); }
    chk(c.errs.length === 0, 'customer: no page errors', c.errs);
    await c.ctx.close();

    // ================= OWNER =================
    const { ctx, pg, errs } = await openPage(b, 'owner.html', lang, w, { menu: LIVE_MENU, categories: CATS }, true);
    await pg.evaluate(() => showView('menu')); await pg.waitForTimeout(250);
    // editor: GRILL-01 box ticked; save keeps protein etc.
    await pg.click('[data-edit-menu="6"]'); await pg.waitForTimeout(150);
    const ed1 = await pg.evaluate(() => { const x = document.getElementById('emNote'); return { ok: !!x, on: x && x.checked, lbl: x && x.parentElement.textContent.trim(), overflow: document.documentElement.scrollWidth > window.innerWidth }; });
    chk(ed1.ok && ed1.on && ed1.lbl === L('Ruang nota pelanggan', 'Customer note field') && !ed1.overflow, 'Menu & Harga: GRILL-01 "' + ed1.lbl + '" ticked', ed1);
    if (shots && w === 390) { await pg.evaluate(() => document.getElementById('emNote').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: shots + 'item-note-editor-' + lang + '.png' }); }
    await pg.click('[data-save-menu="6"]'); await pg.waitForTimeout(150);
    // Spaghetti: tick the box → hasNote true; cookGroup/protein kept
    await pg.click('[data-edit-menu="19"]'); await pg.waitForTimeout(150);
    const spOff = await pg.evaluate(() => document.getElementById('emNote').checked);
    await pg.check('#emNote'); await pg.click('[data-save-menu="19"]'); await pg.waitForTimeout(150);
    // Ketupat: save untouched → addons kept, no hasNote
    await pg.click('[data-edit-menu="22"]'); await pg.waitForTimeout(150);
    await pg.click('[data-save-menu="22"]'); await pg.waitForTimeout(150);
    const sv = await pg.evaluate(() => { const g = (c) => S().menu.find((m) => m.code === c); return {
      g1: [g('SLC-GRILL-01').hasNote, g('SLC-GRILL-01').protein, g('SLC-GRILL-01').price].join(), sp: [g('SLC-ITEM-05').hasNote, g('SLC-ITEM-05').cookGroup, g('SLC-ITEM-05').protein].join(),
      kt: [g('SLC-ITEM-08').hasNote, (g('SLC-ITEM-08').addons || []).map((a) => a.key + a.price).join()].join(), n: S().menu.length }; });
    chk(!spOff && sv.g1 === 'true,grill,15' && sv.sp === 'true,cookAyam,Daging', 'save: GRILL-01 keeps hasNote/protein/price; Spaghetti box ticked → hasNote, cookGroup/protein kept', sv);
    chk(sv.kt === 'false,kukus5' && sv.n === 6, 'ketupat save: addons kept, hasNote false; no item lost', sv);
    // turn Spaghetti back off
    await pg.click('[data-edit-menu="19"]'); await pg.waitForTimeout(150); await pg.uncheck('#emNote'); await pg.click('[data-save-menu="19"]'); await pg.waitForTimeout(150);
    const spBack = await pg.evaluate(() => S().menu.find((m) => m.code === 'SLC-ITEM-05').hasNote);
    chk(spBack === false, 'untick → hasNote false (customer goes back to direct add)', spBack);

    // manual order: GRILL uses the sheet (+) and keeps the note
    const man = await pg.evaluate(() => {
      manualLines = [];
      const d = document.createElement('div'); d.innerHTML = manualItemsHtml();
      const row = (id) => d.querySelector('.mi-row[data-mi-id="' + id + '"]');
      return { g1: !!row(6).querySelector('[data-mi-add]'), add: !!row(13).querySelector('[data-mi-inc]') };
    });
    chk(man.g1 && man.add, 'Tempahan Baru: GRILL-01 uses (+) sheet; Tambahan keeps − / + stepper', man);
    const gItem = 'S().menu.find((m) => m.code === "SLC-GRILL-01")';
    await pg.evaluate((g) => { const it = eval(g); openOptionsSheet(it, (o, n) => addManualLine(it, o, n)); }, gItem);
    const osh = await pg.evaluate(() => ({ labels: Array.from(document.querySelectorAll('#optBody label')).map((l) => l.textContent), chips: document.querySelectorAll('#optBody .chip').length }));
    chk(osh.labels.join('|') === NOTE_LBL && osh.chips === 0, 'owner sheet: note only', osh);
    await pg.fill('#optNote', 'sos asing'); await pg.click('#confirmAdd'); await pg.waitForTimeout(80);
    const ml = await pg.evaluate(() => { const d = document.createElement('div'); d.innerHTML = manualItemsHtml();
      return { lines: manualLines.map((l) => l.note + ':' + l.price + 'x' + l.qty), sub: Array.from(d.querySelectorAll('.mi-sub-text')).map((x) => x.textContent) }; });
    chk(ml.lines.join() === 'sos asing:15x1' && /RM 15\.00 · sos asing$/.test(ml.sub[0] || ''), 'owner manual: GRILL line with note, sub-line shows the note', ml);

    // Edit Item: existing note kept, qty change keeps it, another note can be added
    const ei = await pg.evaluate(async () => {
      const o = { id: 'NT1', mode: 'set', status: 'awaiting_quote', date: '2026-12-09', name: 'Ujian', phone: '60123456789', createdAt: new Date().toISOString(),
        items: [{ id: 6, code: 'SLC-GRILL-01', name: 'Butter Rice + Ayam Grilled & Buah Oren', qty: 1, price: 15, opts: {}, note: 'kurang pedas' }, { id: 13, code: 'SLC-ADD-01', name: 'Nasi Putih', qty: 1, price: 2, opts: {} }] };
      await DataAPI._putCache(o);
      showView('edititems'); renderEditItems('NT1');
      const r = { load: manualLines.map((l) => l.code + ':' + (l.note || '-') + 'x' + l.qty).join() };
      changeManualQty(6, 1, 0);
      const it = S().menu.find((m) => m.code === 'SLC-GRILL-01');
      addManualLine(it, {}, 'tiada oren');
      r.after = manualLines.map((l) => l.code + ':' + (l.note || '-') + 'x' + l.qty).join();
      r.sub = Array.from(document.querySelectorAll('#view-edititems .mi-sub-text')).map((x) => x.textContent);
      const ord = Object.assign({}, o, { status: 'payment_confirmed', items: manualPickedItems() });
      const cook = cookListFor('2026-12-09', [ord]).items.find((x) => x.key === 'SLC-GRILL-01');
      r.cook = cook ? cook.qty + ':' + cook.notes.map((n) => n.text + 'x' + n.qty).join('/') : '';
      const strip = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
      r.small = strip(receiptSmallHtml(ord)); r.do = strip(deliveryOrderHtml(ord));
      return r;
    });
    chk(ei.load === 'SLC-GRILL-01:kurang pedasx1,SLC-ADD-01:-x1', 'Edit Item loads GRILL note', ei.load);
    chk(ei.after === 'SLC-GRILL-01:kurang pedasx2,SLC-ADD-01:-x1,SLC-GRILL-01:tiada orenx1', 'Edit Item: + keeps the note; a 2nd note adds its own line', ei.after);
    chk(ei.sub.some((s) => /kurang pedas/.test(s)) && ei.sub.some((s) => /tiada oren/.test(s)), 'Edit Item sub-lines show both notes', ei.sub);
    chk(ei.cook === '3:kurang pedasx2/tiada orenx1', 'Senarai Masak: GRILL-01 ×3 with both notes', ei.cook);
    chk(ei.small.indexOf('kurang pedas') >= 0 && ei.small.indexOf('tiada oren') >= 0, 'resit kecil shows the notes', ei.small.slice(0, 200));
    chk(ei.do.indexOf('kurang pedas') >= 0 && ei.do.indexOf('tiada oren') >= 0, 'DO shows the notes', ei.do.slice(0, 200));
    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
