// v90: no repeated "Buah Oren" / "Orange" option line when the item name already says it.
// Usage: serve the repo root, then: node tests/item-fruit.js http://127.0.0.1:8765/ [screenshot-dir/]
// Supabase is blocked (local mode, no network, no credentials). The owner page opens on a fake stored session,
// then the test switches DataAPI to local so it reads the order created on the customer page.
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

// Live-like menu: the grill sets come from the DB as category "set" with "& Buah Oren" in the name (no nameEn).
const SEED = () => {
  const menu = CONFIG.menu.map((m) => Object.assign({}, m));
  const g1 = menu.find((m) => m.id === 6), g2 = menu.find((m) => m.id === 7);
  Object.assign(g1, { name: 'Butter Rice + Ayam Grilled & Buah Oren', category: 'set' }); delete g1.nameEn;
  Object.assign(g2, { name: 'Butter Rice + Salmon Grilled & Buah Oren', category: 'set' }); delete g2.nameEn;
  menu.push({ id: 90, code: 'SLC-T-90', name: 'Set Ayam + Air Oren', price: 13, emoji: '🍗', category: 'set', protein: 'ayam', desc: '', hasNB: false, hasCook: false, hasSayur: false });
  menu.push({ id: 91, code: 'SLC-T-91', name: 'Nasi Bakar Istimewa', nameEn: 'Grilled Rice & Orange', price: 14, emoji: '🍚', category: 'set', protein: 'ayam', desc: '', hasNB: false, hasCook: false, hasSayur: false });
  const raw = localStorage.getItem(CONFIG.storage.settings);
  const cur = raw ? JSON.parse(raw) : {};
  cur.menu = menu;
  localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
};

async function ctxFor(b, lang, w) {
  const ctx = await b.newContext({ viewport: { width: w, height: 800 }, serviceWorkers: 'block' });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript((l) => { try { localStorage.setItem('sl-lang', l); sessionStorage.setItem('sl-pin-nag', '1'); } catch (e) {} }, lang);
  return ctx;
}
const watch = (pg, errs) => pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
// Split an option line into its parts: "a, b · Nota: c" -> {opts:[a,b], note:"c", raw}
const parse = (s) => {
  const raw = String(s || '');
  const [o, ...rest] = raw.split(' · ');
  const isNote = /^(Nota|Note):/.test(o);
  return { raw, opts: isNote || !o ? [] : o.split(', '), note: isNote ? o : rest.join(' · ') };
};

(async () => {
  const b = await chromium.launch();
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    console.log('== ' + lang + ' ' + w);
    const ctx = await ctxFor(b, lang, w);
    const errs = [];
    const pg = await ctx.newPage(); watch(pg, errs);
    await pg.goto(base + 'index.html'); await pg.waitForTimeout(600);
    await pg.evaluate(SEED); await pg.reload(); await pg.waitForTimeout(900);
    const FRUIT = await pg.evaluate(() => t('includedFruit'));
    const NOTE = await pg.evaluate(() => t('noteShort'));

    // unit level: slcNameHasFruit / includedSides
    const u = await pg.evaluate(() => ({
      g1: includedSides(menuById(6), getLang()), air: includedSides(menuById(90), getLang()), en: includedSides(menuById(91), getLang()),
      set: includedSides(menuById(1), getLang()), add: includedSides(menuById(17), getLang()),
      fn: [slcNameHasFruit({ name: 'Set Ayam + Air Oren' }), slcNameHasFruit({ name: 'x & buah  oren' }), slcNameHasFruit({ nameEn: 'Rice & Orange' }), slcNameHasFruit({ name: 'Buah Orenji' })]
    }));
    chk(u.g1 === '' && u.en === '', '"…& Buah Oren" / nameEn "…Orange" -> no fruit side', u);
    chk(u.air === FRUIT && u.set === FRUIT && u.add === '', '"Set Ayam + Air Oren" + Set Ayam keep fruit; add-on none', u);
    chk(u.fn.join() === 'false,true,true,false', 'full-phrase match only', u.fn);

    // Semak & hantar
    await pg.evaluate(() => {
      let d = todayISO(); for (let i = 0; i < 30 && !isDateOrderable(d); i++) d = addDaysISO(d, 1);
      const el = document.getElementById('orderDate'); el.value = d; el.dispatchEvent(new Event('change'));
      const set = menuById(1);
      addLine(menuById(6), {}, '');
      addLine(menuById(7), {}, 'potong dua');
      addLine(menuById(90), {}, 'tanpa ais');
      addLine(set, { nb: S().options.nb.defaults, cook: (cookOptionsFor(set) || {}).defaults, sayur: S().options.sayur.defaults }, 'kurang pedas');
      showConfirm();
    });
    await pg.waitForTimeout(300);
    const conf = await pg.evaluate(() => Array.from(document.querySelectorAll('#confirmSummary p')).filter((p) => / × /.test(p.innerText))
      .map((p) => ({ name: p.childNodes[0].textContent, hint: (p.querySelector('.hint') || {}).innerText || '' })));
    const chkLines = (where, rows) => {
      const by = (re) => rows.find((r) => re.test(r.name)) || {};
      const g1 = parse(by(/Ayam Grilled/).hint), g2 = parse(by(/Salmon Grilled/).hint), air = parse(by(/Air Oren/).hint), set = parse(by(/^(Set Ayam|Chicken Set)\b(?! \+)/).hint);
      chk(rows.length === 4, where + ': 4 item lines', rows.length);
      chk(g1.raw === '', where + ': Ayam Grilled & Buah Oren -> no option line', g1.raw);
      chk(g2.raw === NOTE + ': potong dua', where + ': Salmon Grilled -> note only, no dangling separator', g2.raw);
      chk(air.opts.join() === FRUIT && air.note === NOTE + ': tanpa ais', where + ': "Set Ayam + Air Oren" keeps ' + FRUIT + ' + note', air.raw);
      chk(set.opts.length === 4 && set.opts[3] === FRUIT && set.note === NOTE + ': kurang pedas' && set.opts.every(Boolean), where + ': Set Ayam keeps rice/cook/veg + ' + FRUIT + ' + note', set.raw);
    };
    chkLines('Semak & hantar', conf);
    if (shots) await pg.screenshot({ path: shots + 'fruit-confirm-' + lang + '-' + w + '.png', fullPage: true });

    // submit (local) -> WhatsApp text
    await pg.fill('#custName', 'Ujian Buah'); await pg.fill('#custPhone', '012-3456789');
    await pg.click('[data-addr-quick="puteri-ayu"]'); await pg.fill('#cAddrRoom', '12');
    await pg.click('#submitOrder'); await pg.waitForTimeout(900);
    const sub = await pg.evaluate(() => {
      const all = JSON.parse(localStorage.getItem(CONFIG.storage.orders) || '[]');
      return { wa: decodeURIComponent((document.getElementById('thanksWa') || {}).href || ''), id: all[0] && all[0].id };
    });
    const waLines = sub.wa.split('\n');
    const after = (re) => { const i = waLines.findIndex((l) => re.test(l)); if (i < 0) return null; const o = []; for (let j = i + 1; j < waLines.length && /^ {2}\S/.test(waLines[j]); j++) o.push(waLines[j].trim()); return o; };
    const waG1 = after(/Ayam Grilled & Buah Oren × 1/), waAir = after(/Set Ayam \+ Air Oren × 1/), waSet = after(/• Set Ayam × 1/);
    chk(waG1 && waG1.length === 0, 'WhatsApp: grill set has no "Buah Oren" line', waG1);
    chk(waAir && waAir[0] === 'Buah Oren' && waSet && /, Buah Oren$/.test(waSet[0]), 'WhatsApp: Air Oren set + Set Ayam keep Buah Oren (BM text)', { waAir, waSet });

    // track
    const tp = await ctx.newPage(); watch(tp, errs);
    await tp.goto(base + 'track.html?id=' + encodeURIComponent(sub.id)); await tp.waitForTimeout(1200);
    const tr = await tp.evaluate(() => Array.from(document.querySelectorAll('p.sum-line')).filter((p) => / × /.test(p.innerText))
      .map((p) => ({ name: p.querySelector('span').childNodes[0].textContent, hint: (p.querySelector('.hint') || {}).innerText || '' })));
    chkLines('Track', tr);
    if (shots) await tp.screenshot({ path: shots + 'fruit-track-' + lang + '-' + w + '.png', fullPage: true });
    await tp.close();

    // owner: detail sheet, receipt, DO, owner receipt lines, Senarai Masak
    const op = await ctx.newPage(); watch(op, errs);
    await op.addInitScript((st) => {
      try { localStorage.setItem('slc-owner-auth', JSON.stringify(st)); } catch (e) {}
      const iv = setInterval(() => { try { if (typeof DataAPI !== 'undefined' && !document.getElementById('app').classList.contains('hidden')) { DataAPI._backend = 'local'; DataAPI._ownerLive = false; clearInterval(iv); } } catch (e) {} }, 5);
    }, fakeSession());
    await op.goto(base + 'owner.html');
    await op.waitForFunction(() => !document.getElementById('app').classList.contains('hidden'), null, { timeout: 9000 });
    await op.waitForTimeout(300);
    await op.evaluate((id) => { DataAPI._cache = DataAPI._readLocal(); openDetail(id); }, sub.id);
    await op.waitForTimeout(300);
    const det = await op.evaluate(() => Array.from(document.querySelectorAll('#detailBody .item-row .left')).map((e) => ({
      name: e.childNodes[0].textContent.replace(/^\d+× /, ''), hint: Array.from(e.querySelectorAll('.sub')).map((s) => s.innerText).join(' · ') })));
    chkLines('Owner detail', det.filter((r) => /Grilled|Air Oren|^(Set Ayam|Chicken Set)\b/.test(r.name)));
    chk(det.length >= 4, 'Owner detail rows present', det.length);
    if (shots) await op.screenshot({ path: shots + 'fruit-owner-' + lang + '-' + w + '.png' });
    const out = await op.evaluate((id) => {
      const o = DataAPI.getOrder(id);
      const div = document.createElement('div');
      div.innerHTML = receiptPaperHtml(o);
      const rc = Array.from(div.querySelectorAll('tr')).filter((tr) => tr.querySelector('td')).map((tr) => ({ name: tr.querySelector('td').childNodes[0].textContent, hint: (tr.querySelector('.r-opt') || {}).textContent || '' }));
      const rl = receiptLines(o).map((x) => { const i = x.menu.indexOf(' — '); return { name: i < 0 ? x.menu : x.menu.slice(0, i), hint: i < 0 ? '' : x.menu.slice(i + 3) }; });
      const doTxt = (() => { const d = document.createElement('div'); d.innerHTML = deliveryOrderHtml(o); return d.innerText; })();
      const cook = cookListFor(o.date, [Object.assign({}, o, { status: 'payment_confirmed' })]).items.map((r) => ({ name: r.name, keys: Object.keys(r.opts || {}) }));
      return { rc, rl, doTxt, cook };
    }, sub.id);
    chkLines('Receipt (paper/PDF)', out.rc.filter((r) => / /.test(r.name) && !/^RM/.test(r.name)).slice(0, 4));
    chkLines('Owner receipt lines', out.rl);
    const doG1 = out.doTxt.split('\n').filter((l) => /Ayam Grilled & Buah Oren/.test(l));
    chk(!/Ayam Grilled & Buah Oren[^\n]*\n\s*(Buah Oren|Orange)\b/.test(out.doTxt) && doG1.length >= 1, 'DO print: no repeated fruit line under grill set');
    chk(/Air Oren[\s\S]{0,80}(Buah Oren|Orange)/.test(out.doTxt), 'DO print: Air Oren set keeps fruit');
    const cg = out.cook.find((r) => /Ayam Grilled/.test(r.name)), ca = out.cook.find((r) => /Air Oren/.test(r.name));
    chk(cg && cg.keys.join() === '' && ca && ca.keys.join() === FRUIT, 'Senarai Masak: grill set without fruit option, Air Oren set with', { cg, ca });

    // legacy order: opts saved as a string
    const leg = await op.evaluate(() => {
      const line = (id, opts) => ({ id, name: menuById(id).name, price: menuById(id).price, qty: 1, opts });
      return [itemOptsAndNoteText(line(1, 'Nasi Putih, Bakar')), itemOptsAndNoteText(line(6, 'Butter rice lebih')), itemOptsAndNoteText(line(1, 'Bubur, Buah Oren')), itemOptsAndNoteText(line(90, ''))];
    });
    chk(leg[0] === 'Nasi Putih, Bakar, ' + FRUIT && leg[1] === 'Butter rice lebih' && leg[2] === 'Bubur, Buah Oren' && leg[3] === FRUIT, 'legacy string opts', leg);
    chk(errs.length === 0, '0 page errors', errs);
    await ctx.close();
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})();
