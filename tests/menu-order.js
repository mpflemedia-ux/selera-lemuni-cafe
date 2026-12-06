// v92: Menu & Harga — ▲▼ susun, Protein pilihan, Cara masak ikut item (cookGroup), editor pilihan penuh,
// syncSettings tak tulis balik menu/options lama dari cache.
// Usage: serve the repo root, then: node tests/menu-order.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode). The stale-cache test stubs DataAPI._sb with an in-memory slc_settings row.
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

// Live menu as of 06/12/2026 (order, category, protein) — Bawal at the end, ITEM-07 protein "ayam".
const M = (id, code, name, category, protein, price, extra) => Object.assign({ id, code, name, category, protein, price, hasNB: category === 'set' && protein !== 'grill' && protein !== '' && protein !== 'Daging', hasCook: ['ayam', 'ikan'].indexOf(protein) >= 0, hasSayur: false }, extra || {});
const LIVE = [
  M(1, 'SLC-SET-01', 'Set Ayam (Whole Leg)', 'set', 'ayam', 12), M(2, 'SLC-SET-02', 'Set Ikan Siakap', 'set', 'ikan', 15),
  M(3, 'SLC-SET-03', 'Set Ikan Tenggiri', 'set', 'ikan', 20), M(4, 'SLC-SET-04', 'Set Ikan Merah', 'set', 'ikan', 25),
  M(5, 'SLC-SET-05', 'Set Ikan Salmon', 'set', 'ikan', 28), M(6, 'SLC-GRILL-01', 'Butter Rice + Ayam Grilled & Buah Oren', 'set', 'grill', 15),
  M(7, 'SLC-GRILL-02', 'Butter Rice + Salmon Grilled & Buah Oren', 'set', '', 28), M(8, 'SLC-LAUK-01', 'Ayam (Whole Leg)', 'lauk', 'ayam', 8),
  M(9, 'SLC-LAUK-02', 'Siakap', 'lauk', 'ikan', 10), M(10, 'SLC-LAUK-03', 'Tenggiri', 'lauk', 'ikan', 14), M(12, 'SLC-LAUK-05', 'Ikan Merah', 'lauk', 'ikan', 16),
  M(13, 'SLC-ADD-01', 'Nasi Putih', 'tambahan', '', 2), M(14, 'SLC-ADD-02', 'Bubur Nasi', 'tambahan', '', 2), M(15, 'SLC-ADD-03', 'Sayur Sawi', 'tambahan', '', 2),
  M(16, 'SLC-ADD-04', 'Sayur Campur', 'tambahan', '', 2), M(17, 'SLC-ADD-05', 'Buah Oren', 'tambahan', '', 3),
  M(18, 'SLC-ITEM-01', 'Ikan Salmon', 'lauk', 'ikan', 20, { active: true }), M(19, 'SLC-ITEM-05', 'Spaghetti Bolognese', 'set', 'Daging', 10, { active: true }),
  M(20, 'SLC-ITEM-06', 'Set Ikan Bawal Emas', 'set', 'ikan', 20, { active: true }), M(21, 'SLC-ITEM-07', 'Ikan Bawal Emas', 'lauk', 'ayam', 14, { active: true, hasCook: true })
];
const LIVE_OPT = {
  nb: { label: 'Nasi / Bubur', keys: ['Nasi Putih', 'Bubur'], defaults: 'Nasi Putih' },
  sayur: { label: 'Sayur', keys: ['Sayur Sawi', 'Sayur Campur'], defaults: 'Sayur Sawi' },
  cookAyam: { label: 'Cara masak', keys: ['Ayam Bakar', 'Sup Ayam', 'Stim Halia', 'Masak Halia', 'Masak Lada Hitam'], defaults: 'Ayam Bakar' },
  cookIkan: { label: 'Cara masak', keys: ['Bakar', 'Sup', 'Stim Halia', 'Stim Limau', 'Stim Lemon', 'Masak Asam', 'Masak Lada Hitam', 'Singgang (Putih)', 'Pindang (Kuning)'], defaults: 'Bakar' },
  cookSalmon: { label: 'Cara masak', keys: ['Bakar'], defaults: 'Bakar' }
};
const BAWAL = { label: 'Cara masak', keys: ['Bakar', 'Stim Halia', 'Stim Limau', 'Masak Halia', 'Masak Lada Hitam'], defaults: 'Bakar' };
// Target after the data step (section C of the plan).
const TARGET_CODES = ['SLC-SET-01', 'SLC-SET-02', 'SLC-SET-03', 'SLC-ITEM-06', 'SLC-SET-04', 'SLC-SET-05', 'SLC-GRILL-01', 'SLC-GRILL-02', 'SLC-ITEM-05',
  'SLC-LAUK-01', 'SLC-LAUK-02', 'SLC-LAUK-03', 'SLC-ITEM-07', 'SLC-LAUK-05', 'SLC-ITEM-01',
  'SLC-ADD-01', 'SLC-ADD-02', 'SLC-ADD-03', 'SLC-ADD-04', 'SLC-ADD-05'];
const TARGET = TARGET_CODES.map((c) => {
  const m = JSON.parse(JSON.stringify(LIVE.find((x) => x.code === c)));
  if (c === 'SLC-ITEM-07') m.protein = 'ikan';
  if (c === 'SLC-ITEM-06' || c === 'SLC-ITEM-07') m.cookGroup = 'cookBawal';
  return m;
});
const TARGET_OPT = Object.assign({}, LIVE_OPT, { cookBawal: BAWAL });

async function openPage(b, file, lang, w, menu, options, owner) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((a) => {
    try {
      if (sessionStorage.getItem('mo-init')) return;
      sessionStorage.setItem('mo-init', '1');
      localStorage.setItem('sl-lang', a.lang);
      if (a.owner) localStorage.setItem('slc-owner-auth', JSON.stringify(a.sess));
      localStorage.setItem('selera-lemuni-settings', JSON.stringify({ menu: a.menu, options: a.options }));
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
  }, { lang, sess: fakeSession(), menu, options, owner: !!owner });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  await pg.goto(base + file);
  if (owner) await pg.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
  else await pg.waitForFunction(() => document.querySelectorAll('.menu-card').length > 0, null, { timeout: 9000 });
  await pg.waitForTimeout(300);
  return { ctx, pg, errs };
}

const codes = (pg) => pg.evaluate(() => S().menu.map((m) => m.code));

(async () => {
  const b = await chromium.launch();
  const runs = [['ms', 360], ['ms', 390], ['en', 360], ['en', 390]];
  for (const [lang, w] of runs) {
    console.log('== ' + lang + ' ' + w);
    const L = (ms, en) => (lang === 'en' ? en : ms);

    // ================= OWNER =================
    const { ctx, pg, errs } = await openPage(b, 'owner.html', lang, w, LIVE, LIVE_OPT, true);

    // ---- cookOptionsFor ----
    const co = await pg.evaluate((bawal) => {
      const cur = JSON.parse(localStorage.getItem(CONFIG.storage.settings)); cur.options.cookBawal = bawal; localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
      const f = (o) => (cookOptionsFor(o) || { keys: [] }).keys.join('|');
      const r = {
        bawalSet: f({ hasCook: true, name: 'Set Ikan Bawal Emas', protein: 'ikan', cookGroup: 'cookBawal' }),
        bawalLaukAyam: f({ hasCook: true, name: 'Ikan Bawal Emas', protein: 'ayam', cookGroup: 'cookBawal' }),
        tenggiri: f({ hasCook: true, name: 'Set Ikan Tenggiri', protein: 'ikan' }),
        ayam: f({ hasCook: true, name: 'Ayam', protein: 'ayam' }),
        salmon: f({ hasCook: true, name: 'Ikan Salmon', protein: 'ikan' }),
        missingGroup: f({ hasCook: true, name: 'X', protein: 'ikan', cookGroup: 'cookTiada' }),
        noCook: cookOptionsFor({ hasCook: false, cookGroup: 'cookBawal' })
      };
      delete cur.options.cookBawal; localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
      r.configDefault = f({ hasCook: true, name: 'Ikan Bawal Emas', protein: 'ikan', cookGroup: 'cookBawal' });
      return r;
    }, BAWAL);
    chk(co.bawalSet === BAWAL.keys.join('|') && co.bawalLaukAyam === BAWAL.keys.join('|'), 'cookGroup cookBawal -> 5 Bawal styles (wins over protein)', co.bawalSet);
    chk(co.tenggiri === LIVE_OPT.cookIkan.keys.join('|'), 'Tenggiri (no cookGroup) keeps full cookIkan', co.tenggiri);
    chk(co.ayam === LIVE_OPT.cookAyam.keys.join('|') && co.salmon === 'Bakar', 'ayam -> cookAyam, salmon -> cookSalmon (unchanged)', [co.ayam, co.salmon]);
    chk(co.missingGroup === LIVE_OPT.cookIkan.keys.join('|') && co.noCook === null, 'unknown cookGroup falls back; hasCook false -> none', co.missingGroup);
    chk(co.configDefault === BAWAL.keys.join('|'), 'cookBawal default exists in CONFIG when DB has none yet', co.configDefault);

    // ---- Menu & Harga: ▲▼ ----
    await pg.evaluate(() => showView('menu'));
    await pg.waitForTimeout(250);
    const ui = await pg.evaluate(() => {
      const groups = Array.from(document.querySelectorAll('#view-menu .group-h')).map((g) => g.textContent);
      const items = Array.from(document.querySelectorAll('#view-menu .mh-item'));
      const btn = items[0].querySelector('.mh-ord button').getBoundingClientRect();
      const st = (it) => Array.from(it.querySelectorAll('.mh-ord button')).map((x) => x.disabled ? 'x' : 'o').join('');
      return { groups, n: items.length, btn: [btn.width, btn.height], states: items.map(st), aria: items[1].querySelector('.mh-ord button').getAttribute('aria-label'),
        overflow: document.documentElement.scrollWidth > window.innerWidth,
        rowInBtn: !!document.querySelector('.mh-row .mh-ord') };
    });
    chk(ui.n === 20 && ui.groups.length === 3, 'Menu & Harga lists 20 items in 3 groups', ui.groups);
    chk(ui.btn[0] === 40 && ui.btn[1] === 40, '▲▼ buttons 40x40', ui.btn);
    // set: 9 items, lauk: 6, tambahan: 5 (grouped by category, first appearance)
    const exp = [].concat(['xo', 'oo', 'oo', 'oo', 'oo', 'oo', 'oo', 'oo', 'ox'], ['xo', 'oo', 'oo', 'oo', 'oo', 'ox'], ['xo', 'oo', 'oo', 'oo', 'ox']);
    chk(JSON.stringify(ui.states) === JSON.stringify(exp), 'first ▲ / last ▼ disabled per category', ui.states);
    chk(ui.aria === L('Naik', 'Move up') + ' Set Ikan Siakap', 'aria-label i18n + item name', ui.aria);
    chk(!ui.overflow && !ui.rowInBtn, 'no horizontal overflow; ▲▼ not nested inside the row button', ui);

    const up = async (code, n) => { for (let i = 0; i < n; i++) { await pg.click('.mh-ord button[data-move-menu="' + (await pg.evaluate((c) => S().menu.find((m) => m.code === c).id, code)) + '"][data-d="-1"]'); await pg.waitForTimeout(60); } };
    await up('SLC-ITEM-06', 5);
    await up('SLC-ITEM-07', 2);
    const after = await pg.evaluate(() => {
      const by = (c) => S().menu.filter((m) => m.category === c).map((m) => m.code);
      return { set: by('set'), lauk: by('lauk'), add: by('tambahan'), n: S().menu.length, uniq: new Set(S().menu.map((m) => String(m.id))).size,
        dom: Array.from(document.querySelectorAll('#view-menu .mh-row .nm')).map((e) => e.textContent) };
    });
    chk(after.set.join() === TARGET_CODES.slice(0, 9).join(), 'Set: Bawal right under Tenggiri after 5× ▲', after.set);
    chk(after.lauk.join() === TARGET_CODES.slice(9, 15).join(), 'Lauk: Bawal right under Tenggiri after 2× ▲', after.lauk);
    chk(after.add.join() === TARGET_CODES.slice(15).join() && after.n === 20 && after.uniq === 20, 'Tambahan unchanged; 20 items, no loss/duplicate', after);
    chk(after.dom[3] === 'Set Ikan Bawal Emas' && after.dom[12] === 'Ikan Bawal Emas', 'list re-rendered in the new order', [after.dom[3], after.dom[12]]);
    // ▲ on the first item does nothing
    await pg.evaluate(() => { const b = document.querySelector('.mh-ord button[data-d="-1"]'); b.disabled = false; b.click(); });
    await pg.waitForTimeout(80);
    chk((await codes(pg))[0] === 'SLC-SET-01', '▲ on first item (forced) is a no-op', (await codes(pg))[0]);

    // ---- Protein + Cara masak selects ----
    const openEdit = async (code) => {
      const id = await pg.evaluate((c) => S().menu.find((m) => m.code === c).id, code);
      await pg.click('[data-edit-menu="' + id + '"]'); await pg.waitForTimeout(120); return id;
    };
    let id7 = await openEdit('SLC-ITEM-07');
    const f7 = await pg.evaluate(() => ({
      prot: document.getElementById('emProt').tagName + ':' + document.getElementById('emProt').value,
      protOpts: Array.from(document.getElementById('emProt').options).map((o) => o.textContent),
      cg: document.getElementById('emCookGroup').value,
      cgOpts: Array.from(document.getElementById('emCookGroup').options).map((o) => o.textContent),
      labels: Array.from(document.querySelectorAll('#view-menu .card label')).map((l) => l.textContent.trim()).filter((x) => x && x.length < 30)
    }));
    chk(f7.prot === 'SELECT:ayam' && f7.protOpts.join() === L('Ayam,Ikan,Lain-lain', 'Chicken,Fish,Other'), 'Protein is a select (Ayam/Ikan/Lain-lain), shows current "ayam"', f7);
    chk(f7.cg === '' && f7.cgOpts.join() === L('Ikut protein,Ayam,Ikan,Bawal,Salmon', 'Follow protein,Chicken,Fish,Pomfret,Salmon'), 'Cara masak select, default "Ikut protein"', f7.cgOpts);
    if (shots && w === 390) await pg.screenshot({ path: shots + 'menu-form-' + lang + '.png' });
    await pg.selectOption('#emProt', 'ikan');
    await pg.selectOption('#emCookGroup', 'cookBawal');
    await pg.click('[data-save-menu="' + id7 + '"]'); await pg.waitForTimeout(150);
    const s7 = await pg.evaluate(() => { const m = S().menu.find((x) => x.code === 'SLC-ITEM-07'); return { p: m.protein, g: m.cookGroup, price: m.price, name: m.name, icon: menuIconName(m), cook: cookOptionsFor(m).keys.length }; });
    chk(s7.p === 'ikan' && s7.g === 'cookBawal' && s7.icon === 'fish' && s7.cook === 5, 'save ITEM-07: protein ikan, cookGroup cookBawal, fish icon, 5 styles', s7);
    chk(s7.price === 14 && s7.name === 'Ikan Bawal Emas', 'name + price unchanged (RM 14)', s7);
    // back to "Ikut protein" removes the field
    await openEdit('SLC-ITEM-07');
    await pg.selectOption('#emCookGroup', ''); await pg.click('[data-save-menu="' + id7 + '"]'); await pg.waitForTimeout(120);
    chk(await pg.evaluate(() => !('cookGroup' in S().menu.find((x) => x.code === 'SLC-ITEM-07'))), '"Ikut protein" removes cookGroup');
    await openEdit('SLC-ITEM-07');
    await pg.selectOption('#emCookGroup', 'cookBawal'); await pg.click('[data-save-menu="' + id7 + '"]'); await pg.waitForTimeout(120);

    // existing "other" values kept
    for (const [code, val] of [['SLC-ITEM-05', 'Daging'], ['SLC-GRILL-01', 'grill'], ['SLC-GRILL-02', '']]) {
      const id = await openEdit(code);
      const sel = await pg.evaluate(() => { const s = document.getElementById('emProt'); return [s.value, s.options[s.selectedIndex].textContent]; });
      await pg.click('[data-save-menu="' + id + '"]'); await pg.waitForTimeout(120);
      const p = await pg.evaluate((c) => S().menu.find((x) => x.code === c).protein, code);
      chk(p === val && sel[0] === val && sel[1] === L('Lain-lain', 'Other') + (val ? ' (' + val + ')' : ''), 'existing protein "' + val + '" kept on save (' + code + ')', sel);
    }

    // new item: protein empty + required
    await pg.click('#addMenuBtn'); await pg.waitForTimeout(150);
    const nw = await pg.evaluate(() => { const m = S().menu[S().menu.length - 1]; const s = document.getElementById('emProt'); return { prot: m.protein, isNew: m.isNew, val: s.value, first: s.options[0].textContent, need: s.getAttribute('data-need-pick') }; });
    chk(nw.prot === '' && nw.isNew && nw.val === '' && nw.first === L('— Pilih protein —', '— Choose protein —'), 'new item: protein empty, "Choose protein" placeholder (no ayam default)', nw);
    const nid = await pg.evaluate(() => S().menu[S().menu.length - 1].id);
    await pg.click('[data-save-menu="' + nid + '"]'); await pg.waitForTimeout(150);
    const blocked = await pg.evaluate(() => ({ isNew: S().menu[S().menu.length - 1].isNew, toast: (document.getElementById('slcToast') || {}).textContent || '' }));
    chk(blocked.isNew === true && blocked.toast.indexOf(L('Pilih protein dulu.', 'Choose a protein first.')) >= 0, 'save without protein is refused with i18n message', blocked);
    await pg.selectOption('#emProt', 'ikan');
    await pg.click('[data-save-menu="' + nid + '"]'); await pg.waitForTimeout(150);
    const saved = await pg.evaluate(() => { const m = S().menu[S().menu.length - 1]; return { p: m.protein, a: m.active, n: m.isNew }; });
    chk(saved.p === 'ikan' && saved.a === true && saved.n === undefined, 'after choosing Ikan the new item saves + activates', saved);
    await pg.evaluate((id) => { saveSettings({ menu: S().menu.filter((m) => String(m.id) !== String(id)) }); editingMenuId = null; renderMenuPage(); }, nid);
    if (shots && w === 390) { await pg.setViewportSize({ width: 390, height: 1500 }); await pg.screenshot({ path: shots + 'menu-list-' + lang + '.png' }); await pg.setViewportSize({ width: w, height: 800 }); }

    // ---- Editor pilihan: full copy, Bawal + Salmon fields ----
    await pg.evaluate((bawal) => { saveSettings({ options: Object.assign({}, S().options, { cookBawal: bawal }) }); showView('settings'); }, BAWAL);
    await pg.waitForTimeout(250);
    const ed = await pg.evaluate(() => ({
      bawal: (document.getElementById('optBawal') || {}).value, salmon: (document.getElementById('optSalmon') || {}).value,
      labels: Array.from(document.querySelectorAll('label')).map((l) => l.textContent).filter((x) => /bawal|salmon|pomfret/i.test(x))
    }));
    chk(ed.bawal === BAWAL.keys.join(', ') && ed.salmon === 'Bakar', 'editor shows Bawal + Salmon fields with current values', ed);
    chk(ed.labels.join() === L('Cara masak bawal,Cara masak salmon', 'Pomfret cooking styles,Salmon cooking styles'), 'Bawal/Salmon field labels i18n', ed.labels);
    await pg.fill('#optIkan', 'Bakar, Stim Halia');
    await pg.fill('#optSalmon', 'Bakar, Stim Halia');
    await pg.evaluate(() => { window.alert = () => {}; });
    await pg.click('[data-save-opt]'); await pg.waitForTimeout(150);
    const op = await pg.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem(CONFIG.storage.settings)).options;
      const o = S().options;
      return { keys: Object.keys(raw).sort().join(), ikan: o.cookIkan.keys.join('|'), salmon: o.cookSalmon.keys.join('|') + '/' + o.cookSalmon.defaults, bawal: o.cookBawal.keys.length + '/' + o.cookBawal.label,
        ayam: o.cookAyam.keys.length };
    });
    chk(op.keys === 'cookAyam,cookBawal,cookIkan,cookSalmon,nb,sayur', 'save editor: cache keeps every group (cookSalmon + cookBawal)', op.keys);
    chk(op.ikan === 'Bakar|Stim Halia' && op.salmon === 'Bakar|Stim Halia/Bakar' && op.bawal === '5/Cara masak' && op.ayam === 5, 'edited groups replaced, defaults = first; others untouched', op);
    // only the edited groups go in the partial? -> partial is the full copy (source fix)
    const partial = await pg.evaluate(() => {
      let got = null; const orig = saveSettings; saveSettings = (p) => { got = p; return orig(p); };
      document.querySelector('[data-save-opt]').click(); saveSettings = orig;
      return got && Object.keys(got.options).sort().join();
    });
    chk(partial === 'cookAyam,cookBawal,cookIkan,cookSalmon,nb,sayur', 'editor save starts from the full S().options', partial);

    // ---- syncSettings: stale cache must not write old menu/options back ----
    const sync = await pg.evaluate(async (a) => {
      const db = { payload: JSON.parse(JSON.stringify({ cutoffTime: '18:00', cutoffHour: 18, quickFees: [5, 7], menu: a.target, options: a.targetOpt })) };
      const writes = [];
      const thenable = (v) => ({ eq() { return this; }, then(r, j) { return Promise.resolve(v).then(r, j); } });
      const fake = { from(t) { return {
        select() { return this; }, eq() { return this; },
        maybeSingle() { return Promise.resolve({ data: t === 'slc_settings' ? { payload: JSON.parse(JSON.stringify(db.payload)) } : null, error: null }); },
        update(p) { writes.push(t); if (t === 'slc_settings') db.payload = JSON.parse(JSON.stringify(p.payload)); return thenable({ error: null }); }
      }; } };
      const keep = { sb: DataAPI._sb, live: DataAPI.live, gs: DataAPI.getSession };
      DataAPI._sb = fake; DataAPI.live = () => true; DataAPI.getSession = () => ({ access_token: 'x' });
      const stale = () => { const cur = JSON.parse(localStorage.getItem(CONFIG.storage.settings)); cur.menu = JSON.parse(JSON.stringify(a.live)); cur.options = JSON.parse(JSON.stringify(a.liveOpt)); localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur)); };
      const pay = () => db.payload;
      const out = {};
      try {
        // 1) phone with old cache changes the cut-off
        stale();
        saveSettings({ cutoffTime: '17:00', cutoffHour: 17 });
        await new Promise((r) => setTimeout(r, 150));
        out.cut = { menu: pay().menu.map((m) => m.code).join() === a.targetCodes.join(), prot: pay().menu.find((m) => m.code === 'SLC-ITEM-07').protein,
          cg: pay().menu.filter((m) => m.cookGroup === 'cookBawal').map((m) => m.code).join(), bawal: !!pay().options.cookBawal, ikan: pay().options.cookIkan.keys.length,
          cutoff: pay().cutoffTime, cacheMenu: S().menu.map((m) => m.code).join() === a.targetCodes.join(), cacheBawal: !!S().options.cookBawal && S().options.cookBawal.keys.length };
        // 2) old cache saves the options editor (edits cookIkan only, has no cookBawal of its own)
        stale();
        const o = JSON.parse(JSON.stringify(a.liveOpt)); o.cookIkan = { label: 'Cara masak', keys: ['Bakar', 'Sup'], defaults: 'Bakar' };
        saveSettings({ options: o });
        await new Promise((r) => setTimeout(r, 150));
        out.opt = { ikan: pay().options.cookIkan.keys.join('|'), bawal: pay().options.cookBawal && pay().options.cookBawal.keys.length, salmon: !!pay().options.cookSalmon,
          menu: pay().menu.map((m) => m.code).join() === a.targetCodes.join() };
        // 3) a real menu edit still writes the menu it sends
        const edited = JSON.parse(JSON.stringify(a.target)); edited[0].price = 13;
        saveSettings({ menu: edited });
        await new Promise((r) => setTimeout(r, 150));
        out.menuEdit = pay().menu[0].price;
        // 4) refreshSettingsCache pulls menu + options + quickFees
        stale();
        const ch1 = await DataAPI.refreshSettingsCache();
        const ch2 = await DataAPI.refreshSettingsCache();
        out.refresh = { ch1, ch2, menu: S().menu[3].code, prot: S().menu.find((m) => m.code === 'SLC-ITEM-07').protein, qf: JSON.stringify(JSON.parse(localStorage.getItem(CONFIG.storage.settings)).quickFees) === JSON.stringify(db.payload.quickFees) };
        // 5) refreshOrders -> settings cache refreshed too
        stale();
        const ro = DataAPI.refreshOrders; // live path needs slc_orders; only check the helper is wired
        out.wired = String(ro).indexOf('refreshSettingsCache') >= 0;
        out.writes = writes.filter((w) => w === 'slc_settings').length;
      } finally { DataAPI._sb = keep.sb; DataAPI.live = keep.live; DataAPI.getSession = keep.gs; }
      return out;
    }, { live: LIVE, liveOpt: LIVE_OPT, target: TARGET, targetOpt: TARGET_OPT, targetCodes: TARGET_CODES });
    chk(sync.cut.menu && sync.cut.prot === 'ikan' && sync.cut.cg === 'SLC-ITEM-06,SLC-ITEM-07', 'old cache + cut-off change: DB menu order / protein / cookGroup NOT reverted', sync.cut);
    chk(sync.cut.bawal && sync.cut.ikan === 9 && sync.cut.cutoff === '17:00', 'old cache + cut-off change: DB options kept, cut-off saved', sync.cut);
    chk(sync.cut.cacheMenu && sync.cut.cacheBawal === 5, 'cache now holds the DB menu + options', sync.cut);
    chk(sync.opt.ikan === 'Bakar|Sup' && sync.opt.bawal === 5 && sync.opt.salmon && sync.opt.menu, 'old cache saves options editor: edit kept, cookBawal/cookSalmon + menu order kept in DB', sync.opt);
    chk(sync.menuEdit === 13, 'a real menu edit still writes its menu', sync.menuEdit);
    chk(sync.refresh.ch1 === true && sync.refresh.ch2 === false && sync.refresh.menu === 'SLC-ITEM-06' && sync.refresh.prot === 'ikan' && sync.refresh.qf === true, 'refreshSettingsCache pulls menu/options/quickFees (no-op when same)', sync.refresh);
    chk(sync.wired, 'refreshOrders refreshes the settings cache');

    // ---- Senarai Masak / WhatsApp / Stok with a Bawal order ----
    const flow = await pg.evaluate(async (a) => {
      const cur = JSON.parse(localStorage.getItem(CONFIG.storage.settings)); cur.menu = a.target; cur.options = a.targetOpt; localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
      const d = '2026-12-07';
      const o = { id: 'B1', mode: 'set', status: 'payment_confirmed', date: d, name: 'Ujian', phone: '60123456789', createdAt: new Date().toISOString(),
        items: [{ id: 21, code: 'SLC-ITEM-07', name: 'Ikan Bawal Emas', qty: 1, opts: { cook: 'Stim Limau' } }, { id: 20, code: 'SLC-ITEM-06', name: 'Set Ikan Bawal Emas', qty: 2, opts: { cook: 'Masak Halia', nb: 'Nasi Putih' } }] };
      const cook = cookListFor(d, [o]).items.map((it) => it.name + '×' + it.qty + ':' + Object.keys(it.opts).join('/'));
      const wa = (typeof buildOrderWhatsApp === 'function' ? buildOrderWhatsApp(o) : (typeof orderWaText === 'function' ? orderWaText(o) : ''));
      const items = [{ id: 'bw', code: 'bawal', name_bm: 'Ikan Bawal', name_en: 'Pomfret', unit: 'ekor', sort_order: 10, active: true, safety_qty: 0 },
        { id: 'or', code: 'oren', name_bm: 'Buah Oren', name_en: 'Orange', unit: 'biji', sort_order: 7, active: true, safety_qty: 0 },
        { id: 'li', code: 'limau', name_bm: 'Limau', name_en: 'Lime', unit: 'biji', use_unit: 'hiris', per_unit: 5, sort_order: 8, active: true, safety_qty: 0 }];
      const recipes = [{ rule_type: 'menu', menu_code: 'SLC-ITEM-06', item_id: 'bw', qty: 1 }, { rule_type: 'menu', menu_code: 'SLC-ITEM-06', item_id: 'or', qty: 1 },
        { rule_type: 'menu', menu_code: 'SLC-ITEM-07', item_id: 'bw', qty: 1 }, { rule_type: 'cook', cook_option: 'Stim Limau', item_id: 'li', qty: 2 }];
      const dem = stockDemand(d, [o], items, recipes).rows.slice().sort((x, y) => (x.item.code < y.item.code ? -1 : 1)).map((r) => r.item.code + '=' + r.need + '(' + r.raw + ')');
      return { cook, wa: typeof wa === 'string' ? wa : '', dem };
    }, { target: TARGET, targetOpt: TARGET_OPT });
    chk(flow.cook.some((x) => /Ikan Bawal Emas×1:.*Stim Limau/.test(x)) && flow.cook.some((x) => /Set Ikan Bawal Emas×2:.*Masak Halia/.test(x)), 'Senarai Masak shows Bawal cooking styles', flow.cook);
    chk(flow.dem.join() === 'bawal=3(3),limau=1(2),oren=2(2)', 'Stok: Bawal set ×2 + lauk ×1 -> 3 ekor, 2 oren; Stim Limau -> 2 hiris = 1 limau', flow.dem);

    chk(errs.length === 0, 'owner: no page errors', errs);
    await ctx.close();

    // ================= CUSTOMER =================
    const c = await openPage(b, 'index.html', lang, w, TARGET, TARGET_OPT, false);
    const cu = await c.pg.evaluate(() => {
      const grid = Array.from(document.querySelectorAll('#menuList > *'));
      const seq = grid.map((e) => e.classList.contains('group-h') ? '#' : e.querySelector('.name').textContent);
      return { seq, overflow: document.documentElement.scrollWidth > window.innerWidth };
    });
    const iT = cu.seq.indexOf('Set Ikan Tenggiri'), iB = cu.seq.indexOf('Set Ikan Bawal Emas');
    const lauk = cu.seq.slice(cu.seq.indexOf('#') + 1);
    const lT = lauk.indexOf('Tenggiri'), lB = lauk.indexOf('Ikan Bawal Emas');
    chk(iT >= 0 && iB === iT + 1, 'customer Set: Bawal right under Tenggiri', cu.seq.slice(0, 10));
    chk(lT >= 0 && lB === lT + 1, 'customer Lauk Sahaja: Bawal right under Tenggiri', lauk.slice(0, 7));
    chk(!cu.overflow, 'customer: no horizontal overflow');
    const opt = await c.pg.evaluate(() => {
      const get = (code) => { openOptions(S().menu.find((m) => m.code === code)); const r = Array.from(document.querySelectorAll('#optCook .chip')).map((x) => x.textContent); closeUiSheets(); return r; };
      const price = (code) => { const card = document.querySelector('.menu-card[data-id="' + S().menu.find((m) => m.code === code).id + '"]'); return card.querySelector('.price').textContent; };
      const icon = (code) => menuIconName(S().menu.find((m) => m.code === code));
      return { b6: get('SLC-ITEM-06'), b7: get('SLC-ITEM-07'), ten: get('SLC-LAUK-03'), ayam: get('SLC-SET-01'), p6: price('SLC-ITEM-06'), p7: price('SLC-ITEM-07'), i6: icon('SLC-ITEM-06'), i7: icon('SLC-ITEM-07') };
    });
    chk(opt.b6.join('|') === BAWAL.keys.join('|') && opt.b7.join('|') === BAWAL.keys.join('|'), 'customer: ITEM-06/07 show 5 Bawal styles only', opt.b7);
    chk(opt.ten.length === 9 && opt.ayam.join('|') === LIVE_OPT.cookAyam.keys.join('|'), 'customer: Tenggiri full cookIkan (9), Ayam cookAyam', [opt.ten.length, opt.ayam.length]);
    chk(opt.p6 === 'RM 20.00' && opt.p7 === 'RM 14.00' && opt.i6 === 'fish' && opt.i7 === 'fish', 'customer: RM 20 / RM 14, fish icons', opt);
    // add Bawal lauk to cart -> line keeps the chosen style
    const cart = await c.pg.evaluate(() => {
      openOptions(S().menu.find((m) => m.code === 'SLC-ITEM-07'));
      document.querySelector('#optCook .chip[data-v="Stim Limau"]').click();
      document.getElementById('confirmAdd').click();
      const l = JSON.parse(localStorage.getItem(CONFIG.storage.cart) || '[]');
      return (Array.isArray(l) ? l : (l.items || l.cart || [])).map((x) => x.code + ':' + (x.opts && x.opts.cook) + ':' + x.price);
    });
    chk(cart.join() === 'SLC-ITEM-07:Stim Limau:14', 'customer cart line: code + Bawal style + RM 14', cart);
    if (shots && w === 390) { await c.pg.setViewportSize({ width: 390, height: 2600 }); await c.pg.screenshot({ path: shots + 'customer-' + lang + '.png' }); }
    chk(c.errs.length === 0, 'customer: no page errors', c.errs);
    await c.ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
