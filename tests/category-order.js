// v117: owner Menu & Harga section order (▲▼ on every section) + new-category form.
// Pure logic check: owner.html helpers run against the real config.js helpers. No server or network needed.
// Usage: node tests/category-order.js   (the base-url argument is ignored)
const fs = require('fs'), vm = require('vm'), path = require('path');
const repo = path.join(__dirname, '..');
const cfg = fs.readFileSync(repo + '/config.js', 'utf8');
const owner = fs.readFileSync(repo + '/owner.html', 'utf8');
const grab = (name) => { const m = owner.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\n    \\}\\n')); if (!m) throw new Error('missing ' + name); return m[0]; };
const store = {};
const ctx = { console, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, window: {}, document: { getElementById: () => null, querySelectorAll: () => [] }, navigator: {}, location: { search: '' }, alert: (m) => { ctx.__alerts.push(m); }, __alerts: [], t: (k) => k, categoryLabel: (c) => c };
vm.createContext(ctx);
vm.runInContext(cfg, ctx);
vm.runInContext(grab('menuCatMovable') + grab('moveMenuCategory') + grab('tcat') + grab('saveNewCategory') + grab('toggleCategoryHidden') +
  'var showNewCat = true; var __renders = 0; function renderMenuPage(){ __renders++; }', ctx);
const SKEY = vm.runInContext('CONFIG.storage.settings', ctx);
let fails = 0; const chk = (c, l, i) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const ids = () => ctx.menuCategoryOrder(ctx.S().menu);
const cats = () => ctx.S().categories.map((c) => c.id);
const live = [{ id: 'semua', name: 'Semua' }, { id: 'set', name: 'Nasi & Bubur' }, { id: 'grill', name: 'Grill' }, { id: 'Western', name: 'Western' }, { id: 'lauk', name: 'Lauk Sahaja' }, { id: 'tambahan', name: 'Tambahan' }, { id: 'bayi', name: 'Makanan Bayi' }, { id: 'frozen', name: 'Ketupat Palas Frozen' }, { id: 'setayam', name: 'Set Ayam' }];
const menu = [{ id: 1, category: 'set' }, { id: 2, category: 'grill' }, { id: 3, category: 'Western' }, { id: 4, category: 'lauk' }, { id: 5, category: 'tambahan' }, { id: 6, category: 'bayi' }, { id: 7, category: 'frozen' }, { id: 8, category: 'setayam' }];
const reset = () => { store[SKEY] = JSON.stringify({ categories: live, menu }); };

// Movability: every section, but never Semua or package
chk(ctx.menuCatMovable('set') && ctx.menuCatMovable('grill') && ctx.menuCatMovable('frozen'), 'set, grill and normal sections are movable');
chk(!ctx.menuCatMovable('semua') && !ctx.menuCatMovable('package') && !ctx.menuCatMovable(''), 'semua, package and empty are not movable');

// Moves
reset();
ctx.moveMenuCategory('Western', -1);   // swaps with Grill
chk(JSON.stringify(ids().slice(0, 4)) === JSON.stringify(['set', 'Western', 'grill', 'lauk']), 'Western up swaps with Grill', ids());
reset();
ctx.moveMenuCategory('set', 1);        // Nasi & Bubur down swaps with Grill
chk(JSON.stringify(ids().slice(0, 3)) === JSON.stringify(['grill', 'set', 'Western']), 'Nasi & Bubur can move down', ids());
reset();
ctx.moveMenuCategory('set', -1);       // top: no-op
chk(JSON.stringify(ids()) === JSON.stringify(['set', 'grill', 'Western', 'lauk', 'tambahan', 'bayi', 'frozen', 'setayam']), 'top section up is a no-op', ids());
reset();
ctx.moveMenuCategory('setayam', 1);    // bottom: no-op
chk(ids()[ids().length - 1] === 'setayam', 'bottom section down is a no-op', ids());
reset();
ctx.moveMenuCategory('frozen', 1);
chk(ids()[6] === 'setayam' && ids()[7] === 'frozen', 'frozen down swaps with setayam', ids());
reset();
const before = JSON.stringify(ctx.S().menu);
ctx.moveMenuCategory('bayi', -1);
chk(JSON.stringify(ctx.S().menu) === before, 'category move does not touch menu items');
chk(cats().length === live.length && cats()[0] === 'semua', 'no category dropped; semua stays first', cats());
store[SKEY] = JSON.stringify({ categories: live.slice(0, 5), menu });
ctx.moveMenuCategory('lauk', 1);
chk(cats().indexOf('bayi') >= 0 && cats().indexOf('frozen') >= 0 && cats().indexOf('setayam') >= 0, 'categories missing from the saved list are kept', cats());

// New category form
reset();
const fields = { ncName: 'Ayam Goreng Kampung', ncNameEn: '', ncEmoji: '' };
ctx.document.getElementById = (id) => (id in fields ? { value: fields[id] } : null);
ctx.saveNewCategory();
const added = ctx.S().categories.find((c) => c.id === 'ayamgorengkampung');
chk(!!added && added.name === 'Ayam Goreng Kampung' && added.emoji === '🍽️' && added.nameEn === undefined, 'new category: id from name, default emoji, optional EN empty');
chk(ctx.S().categories[ctx.S().categories.length - 1].id === 'ayamgorengkampung', 'new category appended at the end of the order');
chk(ctx.showNewCat === false, 'form closes after save');
fields.ncName = 'Frozen'; ctx.showNewCat = true;
ctx.saveNewCategory();
chk(ctx.S().categories.filter((c) => c.id === 'frozen').length === 1 && ctx.S().categories.some((c) => c.id === 'frozen2'), 'duplicate id gets a numbered suffix', cats());
fields.ncName = '  !!!  ';
const n0 = ctx.S().categories.length;
ctx.saveNewCategory();
chk(ctx.S().categories.length === n0 && ctx.__alerts.length >= 1, 'name with no letters or digits is not saved');
fields.ncName = '';
ctx.saveNewCategory();
chk(ctx.__alerts.length >= 2, 'empty name shows a message and is not saved');
fields.ncName = 'Semua'; ctx.saveNewCategory();
chk(ctx.S().categories.some((c) => c.id === 'semua2'), 'reserved id "semua" is never reused');

// Hide / show a section (customer only; nothing is deleted)
reset();
chk(ctx.categoryIsHidden('set') === false, 'sections are visible by default');
ctx.toggleCategoryHidden('set');
chk(ctx.categoryIsHidden('set') === true && ctx.S().menu.length === 8, 'hiding Nasi & Bubur keeps its items and the menu', { hidden: ctx.categoryIsHidden('set') });
chk(ctx.activeMenu().every((m) => m.category !== 'set') && ctx.activeMenu().length === 7, 'customer active menu drops only the hidden section items (1 of 8)');
chk(cats().indexOf('set') >= 0, 'hidden section stays in categories (owner still sees it)');
ctx.toggleCategoryHidden('set');
chk(ctx.categoryIsHidden('set') === false && ctx.activeMenu().length === 8, 'showing it again restores the section');
ctx.toggleCategoryHidden('semua');
chk(!ctx.S().categories.find((c) => c.id === 'semua').hidden, 'semua cannot be hidden');
store[SKEY] = JSON.stringify({ categories: live.slice(0, 3), menu });
ctx.toggleCategoryHidden('frozen');
chk(ctx.categoryIsHidden('frozen') === true && cats().indexOf('frozen') >= 0, 'a category missing from the saved list is added hidden', cats());

console.log(fails ? 'RESULT: FAILURES ' + fails : 'RESULT: ALL PASS');
process.exit(fails ? 1 : 0);
