// v116: owner Menu & Harga section order (▲▼ on section headings). Pure logic check with the real config.js helpers.
// Usage: node tests/category-order.js   (no server or network needed; the base-url argument is ignored)
// Unit check for owner.html moveMenuCategory / menuCatMovable using the real config.js helpers.
const fs = require('fs'), vm = require('vm');
const repo = require('path').join(__dirname, '..');
const cfg = fs.readFileSync(repo + '/config.js', 'utf8');
const owner = fs.readFileSync(repo + '/owner.html', 'utf8');
const grab = (name) => { const m = owner.match(new RegExp('function ' + name + '\\([\\s\\S]*?\\n    \\}\\n')); if (!m) throw new Error('missing ' + name); return m[0]; };
const store = {};
const ctx = { console, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } }, window: {}, document: { getElementById: () => null, querySelectorAll: () => [] }, navigator: {}, location: { search: '' } };
vm.createContext(ctx);
vm.runInContext(cfg, ctx);
vm.runInContext(grab('menuCatMovable') + grab('moveMenuCategory') + 'var __renders = 0; function renderMenuPage(){ __renders++; }', ctx);
const SKEY = vm.runInContext('CONFIG.storage.settings', ctx);
let fails = 0; const chk = (c, l, i) => { if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const ids = () => ctx.menuCategoryOrder(ctx.S().menu);
const cats = () => ctx.S().categories.map((c) => c.id);

// Live categories (from DB payload) + a menu that uses them
const live = [{ id: 'semua', name: 'Semua' }, { id: 'set', name: 'Nasi & Bubur' }, { id: 'grill', name: 'Grill' }, { id: 'Western', name: 'Western' }, { id: 'lauk', name: 'Lauk Sahaja' }, { id: 'tambahan', name: 'Tambahan' }, { id: 'bayi', name: 'Makanan Bayi' }, { id: 'frozen', name: 'Ketupat Palas Frozen' }, { id: 'setayam', name: 'Set Ayam' }];
const menu = [{ id: 1, category: 'set' }, { id: 2, category: 'grill' }, { id: 3, category: 'Western' }, { id: 4, category: 'lauk' }, { id: 5, category: 'tambahan' }, { id: 6, category: 'bayi' }, { id: 7, category: 'frozen' }, { id: 8, category: 'setayam' }];
const reset = () => { store[SKEY] = JSON.stringify({ categories: live, menu }); };

chk(ctx.menuCatMovable('set') === false && ctx.menuCatMovable('grill') === false, 'set & grill are not movable');
chk(ctx.menuCatMovable('semua') === false && ctx.menuCatMovable('') === false, 'semua and empty are not movable');
chk(ctx.menuCatMovable('frozen') === true && ctx.menuCatMovable('Western') === true, 'normal sections are movable');

reset();
ctx.moveMenuCategory('lauk', -1);            // lauk is above Western? order: Western, lauk -> Western moves below lauk
chk(JSON.stringify(ids()) === JSON.stringify(['set', 'grill', 'lauk', 'Western', 'tambahan', 'bayi', 'frozen', 'setayam']), 'lauk up swaps with Western (skips nothing)', ids());
chk(cats()[0] === 'semua' && cats()[1] === 'set' && cats()[2] === 'grill', 'semua/set/grill stay at their places in categories', cats());

reset();
ctx.moveMenuCategory('Western', -1);         // top movable: no-op
chk(JSON.stringify(ids()) === JSON.stringify(['set', 'grill', 'Western', 'lauk', 'tambahan', 'bayi', 'frozen', 'setayam']), 'top section up is a no-op', ids());

reset();
ctx.moveMenuCategory('lauk', -1);
ctx.moveMenuCategory('lauk', -1);            // lauk now first movable; up must not cross set/grill
chk(ids()[0] === 'set' && ids()[1] === 'grill' && ids()[2] === 'lauk', 'cannot move above the main block', ids());

reset();
ctx.moveMenuCategory('setayam', 1);          // last: no-op
chk(ids()[ids().length - 1] === 'setayam', 'bottom section down is a no-op', ids());

reset();
ctx.moveMenuCategory('frozen', 1);
chk(ids()[6] === 'setayam' && ids()[7] === 'frozen', 'frozen down swaps with setayam', ids());

reset();
const before = JSON.stringify(ctx.S().menu);
ctx.moveMenuCategory('bayi', -1);
chk(JSON.stringify(ctx.S().menu) === before, 'category move does not touch menu items', ids());
chk(cats().length === live.length, 'no category dropped or added', cats());

// Legacy: category used by items but missing from the saved list is kept (appended in menu order)
store[SKEY] = JSON.stringify({ categories: live.slice(0, 5), menu });
ctx.moveMenuCategory('lauk', 1);
chk(cats().indexOf('bayi') >= 0 && cats().indexOf('frozen') >= 0 && cats().indexOf('setayam') >= 0, 'categories missing from saved list are kept after a move', cats());

console.log(fails ? 'RESULT: FAILURES ' + fails : 'RESULT: ALL PASS');
process.exit(fails ? 1 : 0);
