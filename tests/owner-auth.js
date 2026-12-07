// Owner sign-in / session tests (v88: PIN removed, logout only on a dead session).
// Usage: serve the repo root, then: node tests/owner-auth.js http://127.0.0.1:8765/
// Supabase is fully mocked with page.route (no network, no credentials): the JWTs below are fake, built at runtime.
// Not referenced by any app page and not in the service-worker PRECACHE.
// v96 hardening: lockOwner() reloads the page on sign-out / dead session, so every page read retries across that
// reload, each step has a time limit with a clear message, page + console errors are collected, and a crash in one
// scenario is reported as a FAIL for that scenario instead of killing the whole run.
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8765/';
const shots = process.argv[3] || '';
let fails = 0;
const chk = (c, l, i) => { if (!c) fails++; console.log('  ' + (c ? 'PASS' : 'FAIL') + ' ' + l + (i !== undefined ? ' ' + JSON.stringify(i) : '')); };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);
const fakeJwt = (exp) => b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64({ sub: 'u1', role: 'authenticated', exp, aud: 'authenticated', email: 'x@y.z' }) + '.fake';
const session = (expired) => {
  const exp = expired ? now() - 600 : now() + 3600;
  return { access_token: fakeJwt(exp), token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'fake-refresh',
    user: { id: 'u1', aud: 'authenticated', role: 'authenticated', email: 'x@y.z', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } };
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REJECT = { status: 400, body: { error: 'invalid_grant', error_description: 'Invalid Refresh Token: Refresh Token Not Found', code: 'refresh_token_not_found' } };

async function mk(b, o) {
  const ctx = await b.newContext({ viewport: { width: o.w, height: 800 }, serviceWorkers: 'block' });
  const net = { token: 0, logout: [], offline: !!o.offline, tokenMode: o.token || 'ok' };
  await ctx.route(/supabase\.co/, async (r) => {
    const u = r.request().url();
    if (net.offline) return r.abort();
    if (/rpc\/slc_get_public_menu/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ settings: { cafeName: 'Selera Lemuni Cafe' } }) });
    if (/auth\/v1\/token/.test(u)) {
      net.token++;
      await sleep(150);
      if (net.tokenMode === 'reject') return r.fulfill({ status: REJECT.status, contentType: 'application/json', body: JSON.stringify(REJECT.body) });
      if (net.tokenMode === '5xx') return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"upstream"}' });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session(false)) });
    }
    if (/auth\/v1\/logout/.test(u)) { net.logout.push(u); return r.fulfill({ status: 204, body: '' }); }
    if (/auth\/v1\/user/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(session(false).user) });
    if (/rest\/v1\/slc_settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
    if (/rest\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  await ctx.addInitScript(({ l, st, legacy }) => {
    try {
      if (!sessionStorage.getItem('t-init')) {
        sessionStorage.setItem('t-init', '1');
        localStorage.setItem('sl-lang', l);
        if (st) localStorage.setItem('slc-owner-auth', JSON.stringify(st));
        if (legacy) {
          localStorage.setItem('selera-lemuni-settings', JSON.stringify({ ownerPin: '9999', ownerPinIsPlaceholder: false, cafeName: 'X' }));
          sessionStorage.setItem('sl-owner-ok', '1'); sessionStorage.setItem('sl-pin-nag', '1');
        }
      }
    } catch (e) {}
  }, { l: o.lang, st: o.stored || null, legacy: !!o.legacy });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push('PAGEERR ' + e.message));
  pg.on('console', (m) => { if (m.type() === 'error' && !/supabase|Failed to load resource|ERR_FAILED|ERR_INTERNET_DISCONNECTED|net::/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  return { ctx, pg, errs, net };
}
// pg.evaluate that survives the app's own reload (lockOwner): retry while the old document is being replaced.
const NAV_ERR = /Execution context was destroyed|navigation|Target closed|Cannot find context|frame was detached/i;
async function ev(pg, fn, arg, label) {
  let last;
  for (let i = 0; i < 20; i++) {
    try { return await pg.evaluate(fn, arg); } catch (e) {
      last = e;
      if (!NAV_ERR.test(e.message)) throw new Error((label || 'evaluate') + ': ' + e.message.split('\n')[0]);
      await pg.waitForLoadState('load', { timeout: 5000 }).catch(() => {});
      await sleep(150);
    }
  }
  throw new Error((label || 'evaluate') + ': page kept reloading (' + last.message.split('\n')[0] + ')');
}
// Time limit per step with a readable message.
async function step(label, ms, fn) {
  let tm;
  const guard = new Promise((_, rej) => { tm = setTimeout(() => rej(new Error('STEP TIMEOUT after ' + ms + 'ms: ' + label)), ms); });
  try { return await Promise.race([fn(), guard]); } finally { clearTimeout(tm); }
}
// Run one scenario: any throw becomes one FAIL line naming the scenario; the context is always closed.
async function scenario(label, ctx, fn) {
  try { await step(label, 60000, fn); } catch (e) { chk(false, label + ' — crashed: ' + e.message); }
  finally { await ctx.close().catch(() => {}); }
}
const st = (pg) => ev(pg, () => {
  const vis = (id) => { const e = document.getElementById(id); return !!(e && e.offsetParent !== null); };
  const toast = document.querySelector('.app-toast, #appToast, .toast');
  return {
    app: !document.getElementById('app').classList.contains('hidden'),
    auth: vis('authForm'), net: vis('authNet'), boot: vis('pinBoot'),
    lockText: document.getElementById('pinScreen').innerText,
    stored: !!localStorage.getItem('slc-owner-auth'),
    toast: toast ? toast.innerText.trim() : ''
  };
}, undefined, 'read screen state');
const waitFor = async (pg, fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(fn).catch(() => false)) return Date.now() - t0; await sleep(100); } return -1; };
const appUp = () => !document.getElementById('app').classList.contains('hidden');
const authUp = () => { const e = document.getElementById('authForm'); return !!(e && e.offsetParent !== null); };
const T = (pg, k) => ev(pg, (key) => t(key), k, 'i18n ' + k);
// Sign-out reloads the page: wait for the NEW document to show the email form (fallback: form shown at all).
const markDoc = (pg) => ev(pg, () => { window.__oldDoc = 1; }, undefined, 'mark document');
const waitAuthAfterReload = async (pg, ms) => {
  const t = await waitFor(pg, () => !window.__oldDoc && document.readyState === 'complete' && (function () { const e = document.getElementById('authForm'); return !!(e && e.offsetParent !== null); })(), ms);
  return t >= 0 ? t : waitFor(pg, authUp, 2000);
};
const toastHas = async (pg, txt, ms) => {
  const t0 = Date.now();
  while (Date.now() - t0 < (ms || 4000)) {
    if (await pg.evaluate((x) => { const e = document.getElementById('slcToast'); return !!(e && e.textContent === x); }, txt).catch(() => false)) return true;
    await sleep(100);
  }
  return false;
};

(async () => {
  const b = await chromium.launch();
  for (const lang of ['ms', 'en']) for (const w of [360, 390]) {
    console.log('== ' + lang + ' ' + w);

    // 1) no PIN leftovers (DOM, i18n, settings) + legacy keys cleaned + legacy sl-owner-ok does not unlock
    { const { ctx, pg, errs } = await mk(b, { lang, w, legacy: true });
      await scenario(lang + ' ' + w + ' ' + '1 no PIN leftovers', ctx, async () => {
      await pg.goto(base + 'owner.html');
      if (await waitFor(pg, authUp, 9000) < 0) throw new Error('sign-in form did not show within 9s');
      const s = await st(pg);
      const r = await ev(pg, () => ({
        ids: ['pinPad', 'pinDots', 'pinErr', 'authOffline', 'newPin', 'pinDefaultWarn'].filter((i) => document.getElementById(i)),
        keys: ['enterPin', 'pinHint', 'pinDefaultTitle', 'pinDefaultMsg', 'pinDefaultYes', 'pinDefaultWarn', 'pinNotDefault', 'pinTooShort', 'pinUpdated', 'changePin', 'wrongPin', 'offlineMode', 'offlinePinHint', 'secPin', 'fldNewPin']
          .filter((k) => (I18N.ms && k in I18N.ms) || (I18N.en && k in I18N.en)),
        fns: ['showPinForm', 'isDefaultPin', 'nagDefaultPin'].filter((f) => typeof window[f] === 'function'),
        settings: JSON.parse(localStorage.getItem('selera-lemuni-settings') || '{}'),
        ss: [sessionStorage.getItem('sl-owner-ok'), sessionStorage.getItem('sl-pin-nag')],
        cfg: ('ownerPin' in CONFIG) || ('ownerPinIsPlaceholder' in CONFIG)
      }));
      chk(r.ids.length === 0, 'no PIN DOM ids', r.ids);
      chk(r.keys.length === 0, 'no PIN i18n keys', r.keys);
      chk(r.fns.length === 0 && !r.cfg, 'no PIN functions / CONFIG fields');
      chk(!('ownerPin' in r.settings) && !('ownerPinIsPlaceholder' in r.settings) , 'legacy settings PIN keys dropped', Object.keys(r.settings));
      chk(r.ss[0] === null && r.ss[1] === null, 'legacy sessionStorage keys dropped');
      chk(!s.app && s.auth, 'legacy sl-owner-ok without session -> sign-in, not the app');
      chk(!/\bPIN\b/i.test(s.lockText), 'lock screen text has no "PIN"');
      chk(errs.length === 0, '0 page errors', errs);
      }); }

    // 2) stored valid session -> dashboard directly (sign-in never shown)
    { const { ctx, pg, errs } = await mk(b, { lang, w, stored: session(false) });
      await scenario(lang + ' ' + w + ' ' + '2 stored session -> dashboard', ctx, async () => {
      await pg.addInitScript(() => { window.__authSeen = false; const loop = () => { const e = document.getElementById('authForm'); if (e && e.offsetParent !== null) window.__authSeen = true; requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
      await pg.goto(base + 'owner.html');
      const ms = await waitFor(pg, appUp, 9000);
      const seen = await ev(pg, () => window.__authSeen);
      chk(ms >= 0 && !seen, 'stored session -> dashboard, sign-in never shown', { ms });
      // settings view: no PIN section
      await ev(pg, () => showView('settings'));
      const setTxt = await ev(pg, () => document.getElementById('view-settings').innerText);
      chk(!/\bPIN\b/.test(setTxt) && !(await pg.$('#newPin')), 'settings: no PIN section');
      await ev(pg, () => showView('dash'));
      const lbl = await pg.getAttribute('#logout', 'aria-label');
      chk(lbl === (await T(pg, 'logout')), 'topbar logout aria-label i18n', lbl);
      if (shots) await pg.screenshot({ path: shots + 'auth-dash-' + lang + '-' + w + '.png' });
      chk(errs.length === 0, '0 page errors', errs);
      }); }

    // 3) revoked session -> email form (no offline notice)
    { const { ctx, pg, errs } = await mk(b, { lang, w, stored: session(true), token: 'reject' });
      await scenario(lang + ' ' + w + ' ' + '3 revoked session', ctx, async () => {
      await pg.goto(base + 'owner.html');
      const ms = await waitFor(pg, authUp, 9000);
      const s = await st(pg);
      chk(ms >= 0 && !s.app && !s.net && !s.stored, 'revoked -> email form, session removed, no offline notice', { ms, net: s.net });
      chk(errs.length === 0, '0 page errors', errs);
      }); }

    // 4) offline, no session -> email form + offline notice + Try again (no PIN); back online -> notice hides
    { const { ctx, pg, errs, net } = await mk(b, { lang, w, offline: true });
      await scenario(lang + ' ' + w + ' ' + '4 offline no session', ctx, async () => {
      await pg.goto(base + 'owner.html');
      await waitFor(pg, authUp, 10000);
      await waitFor(pg, () => { const e = document.getElementById('authNet'); return e && e.offsetParent !== null; }, 10000);
      const s = await st(pg);
      const want = await T(pg, 'authNetOffline'), retry = await T(pg, 'authRetry');
      chk(s.auth && s.net && !s.app, 'offline no session -> email form + notice', s);
      chk(s.lockText.indexOf(want) >= 0 && s.lockText.indexOf(retry) >= 0 && !/\bPIN\b/i.test(s.lockText), 'notice + retry text (i18n), no PIN');
      const rb = await ev(pg, () => { const r = document.getElementById('authRetry').getBoundingClientRect(); const box = document.getElementById('authNet').getBoundingClientRect(); return { h: r.height, w: r.width, bw: box.width }; });
      chk(rb.h < 60 && rb.w >= rb.bw - 40, 'retry button one line, full width', rb);
      if (shots) await pg.screenshot({ path: shots + 'auth-offline-' + lang + '-' + w + '.png', fullPage: true });
      const tryUnlock = await ev(pg, () => { unlock(); return !document.getElementById('app').classList.contains('hidden'); });
      chk(!tryUnlock && (await ev(pg, () => !DataAPI.live())), 'local mode: unlock() without session stays locked');
      net.offline = false;
      await pg.click('#authRetry');
      const gone = await waitFor(pg, () => { const e = document.getElementById('authNet'); return !(e && e.offsetParent !== null); }, 9000);
      chk(gone >= 0, 'Try again online -> notice hidden', { gone });
      chk(errs.length === 0, '0 page errors', errs);
      }); }

    // 5) in-app errors with a live session
    const inApp = async (label, token, err, expectKey, expectOut, viaReject) => {
      const { ctx, pg, errs, net } = await mk(b, { lang, w, stored: session(false) });
      await scenario(lang + ' ' + w + ' 5 ' + label, ctx, async () => {
      await pg.goto(base + 'owner.html');
      if (await waitFor(pg, appUp, 9000) < 0) throw new Error('app did not open within 9s');
      await sleep(400);
      net.tokenMode = token;
      if (expectOut) await markDoc(pg);
      const before = net.token;
      const want = await T(pg, expectKey);
      await ev(pg, ({ e, rej }) => { if (rej) Promise.reject(e); else ownerActionError(e); }, { e: err, rej: !!viaReject });
      const seen = await toastHas(pg, want, 12000);
      await sleep(2600);
      const s = await st(pg);
      if (expectOut) {
        const back = await waitAuthAfterReload(pg, 9000);
        const s2 = await st(pg);
        chk(seen && back >= 0 && !s2.app && !s2.stored, label + ' -> toast "' + want + '" then email form', { seen, back });
        chk(net.logout.every((u) => /scope=local/.test(u)), label + ': signOut scope=local', net.logout);
      } else {
        chk(seen && s.app && s.stored, label + ' -> toast "' + want + '", stays in app', { seen, app: s.app, stored: s.stored });
      }
      // supabase-js retries a 5xx refresh internally; the app itself starts a single refresh flight
      if (token !== '5xx') chk(net.token - before <= 1, label + ': at most one refresh', net.token - before);
      chk(errs.length === 0, label + ': 0 page errors', errs);
      });
    };
    await inApp('42501 RLS', 'ok', { code: '42501', message: 'permission denied for function slc_owner_x' }, 'errPermission', false);
    await inApp('42501 via unhandledrejection', 'ok', { code: '42501', message: 'permission denied for table slc_orders' }, 'errPermission', false, true);
    await inApp('JWT expired (refresh ok)', 'ok', { status: 401, code: 'PGRST301', message: 'JWT expired' }, 'sessionResumed', false);
    await inApp('refresh 5xx', '5xx', { status: 401, code: 'PGRST301', message: 'JWT expired' }, 'errNetwork', false);
    await inApp('real session expiry', 'reject', { status: 401, code: 'PGRST301', message: 'JWT expired' }, 'errSession', true);

    // 6) single-flight + already_used re-read (unit level on DataAPI.verifySession)
    { const { ctx, pg, errs, net } = await mk(b, { lang, w, stored: session(false) });
      await scenario(lang + ' ' + w + ' ' + '6 single-flight verifySession', ctx, async () => {
      await pg.goto(base + 'owner.html');
      if (await waitFor(pg, appUp, 9000) < 0) throw new Error('app did not open within 9s');
      await sleep(400);
      const before = net.token;
      const res = await ev(pg, () => Promise.all([DataAPI.verifySession(), DataAPI.verifySession(), DataAPI.verifySession()]));
      chk(net.token - before === 1 && res.every((x) => x === 'refreshed'), 'single-flight: 3 callers, 1 refresh', { calls: net.token - before, res });
      const r = await ev(pg, async (good) => {
        const a = DataAPI._sb.auth, rs = a.refreshSession, gs = a.getSession;
        const used = { name: 'AuthApiError', status: 400, code: 'refresh_token_already_used', message: 'Invalid Refresh Token: Already Used' };
        a.refreshSession = async () => ({ data: { session: null, user: null }, error: used });
        a.getSession = async () => ({ data: { session: good }, error: null });
        const x1 = await DataAPI.verifySession();
        a.getSession = async () => ({ data: { session: null }, error: null });
        const x2 = await DataAPI.verifySession();
        a.refreshSession = async () => ({ data: { session: null, user: null }, error: { name: 'AuthRetryableFetchError', status: 0, message: 'Failed to fetch' } });
        const x3 = await DataAPI.verifySession();
        a.refreshSession = async () => ({ data: { session: null, user: null }, error: { name: 'AuthApiError', status: 400, code: 'session_not_found', message: 'Session not found' } });
        const x4 = await DataAPI.verifySession();
        a.refreshSession = rs; a.getSession = gs;
        return [x1, x2, x3, x4];
      }, session(false));
      chk(r[0] === 'refreshed', 'already_used + other tab refreshed -> stays', r[0]);
      chk(r[1] === 'dead', 'already_used + no session after re-read -> dead', r[1]);
      chk(r[2] === 'offline', 'network refresh error -> keep session', r[2]);
      chk(r[3] === 'dead', 'session_not_found -> dead', r[3]);
      chk(errs.length === 0, '0 page errors', errs);
      }); }

    // 7) topbar logout: confirm first, then local sign-out -> email form
    { const { ctx, pg, errs, net } = await mk(b, { lang, w, stored: session(false) });
      await scenario(lang + ' ' + w + ' ' + '7 topbar logout', ctx, async () => {
      await pg.goto(base + 'owner.html');
      if (await waitFor(pg, appUp, 9000) < 0) throw new Error('app did not open within 9s');
      await pg.click('#logout');
      const modal = await ev(pg, () => document.getElementById('confirmModal').classList.contains('open'));
      const stillApp = await ev(pg, () => !document.getElementById('app').classList.contains('hidden'));
      chk(modal && stillApp, 'topbar logout asks to confirm first');
      await pg.click('#confirmNo');
      chk(await ev(pg, () => !document.getElementById('app').classList.contains('hidden')), 'cancel keeps the owner in');
      await markDoc(pg);
      await pg.click('#logout'); await pg.click('#confirmYes');
      const back = await waitAuthAfterReload(pg, 9000);
      const s = await st(pg);
      chk(back >= 0 && !s.stored && net.logout.length === 1 && /scope=local/.test(net.logout[0]), 'confirm -> signOut scope=local -> email form', net.logout);
      chk(errs.length === 0, '0 page errors', errs);
      }); }
  }
  await b.close();
  console.log(fails ? 'RESULT: ' + fails + ' FAIL' : 'RESULT: ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('  FAIL run crashed: ' + e.message); process.exit(1); });
