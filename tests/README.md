# Tests (Playwright)

Local only — no credentials, no network. Supabase is blocked or mocked; owner sessions, customers and phone numbers are fake.
These files are not loaded by any app page and are not in the service-worker PRECACHE (no cache bump needed when they change).

## Setup

```bash
# from the repo root (Playwright + Chromium must be installed)
python3 -m http.server 8765 --bind 127.0.0.1
```

## Run everything

```bash
bash tests/run-all.sh                     # default http://127.0.0.1:8765/
bash tests/run-all.sh http://127.0.0.1:9000/
```

Exit code 0 = every test passed. Each line shows `rc`, `PASS` and `FAIL` counts.

## Run one test

```bash
node tests/<name>.js http://127.0.0.1:8765/ [screenshot-dir/]
node tests/regression/<name>.js http://127.0.0.1:8765/ [screenshot-dir/]
```

The screenshot dir is optional (end it with `/`). Most tests run 360 / 390 px × BM / EN.

## Feature tests — `tests/`

| File | What it checks |
|---|---|
| `owner-auth.js` | Owner sign-in / session (v88: no PIN, logout only on a dead session) |
| `expense-range.js` | Belanja / Untung Rugi "Pilih tarikh" chip + date-range validation (v89) |
| `item-fruit.js` | No repeated "Buah Oren" option line (v90) |
| `stock.js` | Stok: kiraan malam, perlu beli, tetapan bahan/resipi, hiris → biji (v91) |
| `menu-order.js` | Menu & Harga ▲▼, protein, cara masak per item (cookGroup), no stale menu/options write-back (v92) |

## Regression — `tests/regression/`

| File | What it checks |
|---|---|
| `b1.js` | Batal pesanan (sebab, amaran refund) + Ingatkan Bayaran |
| `b2.js` | Butang caj cepat (quote) + Senarai Masak |
| `b3.js` | Cut-off 6 petang, simpan maklumat pelanggan (HSAH), telefon, tetapan cut-off owner |
| `b6.js` | Edit item pesanan owner |
| `b86.js` | Bayaran + belanja (v86) |
| `due.js` | Baki perlu bayar (owner + track) |
| `hsah.js` | Alamat HSAH, caj tetap RM 11 (customer + owner) |
| `paidpill.js` | Pil "Dibayar", resit, track |
| `tc.js` | Peringkat status pesanan, resit, track |
| `wabtn.js` | Butang WhatsApp ikut status |
