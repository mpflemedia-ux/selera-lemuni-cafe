/* ============================================================
   TETAPAN KAFE — edit di fail ini sahaja
   Digunakan oleh menu pelanggan (index.html) dan app pemilik (owner.html)

   Sumber data:
   - Menu, waktu, lokasi, TikTok, WhatsApp: poster menu Mike
   - Bayaran / QR: poster bayaran Mike
   - No. akaun disahkan: 5521 8962 9198 (Maybank Bhd, dari resit)
   ============================================================ */
const CONFIG = {
  cafeName: "Selera Lemuni Cafe",
  title: "Makanan Berpantang by Selera Lemuni Cafe",
  tagline: "Makanan Berpantang",
  currency: "RM",
  location: "Sungai Petani, Kedah",
  deliveryBy: "Lalamove",
  contactName: "Kak Nur",
  tiktok: "@seleralemunicafe",
  hoursNote: "BUKA Isnin–Jumaat, 9.00 pagi–1.00 petang. TUTUP Sabtu & Ahad.",
  lastOrderNote: "NOTA: order sehari awal untuk mengelakkan sebarang kesulitan.",
  deliveryNote: "Caj hantar mengikut jarak: bawah 5 km RM7, +RM0.50 setiap km seterusnya.",

  // REAL — WhatsApp Kak Nur, 013-2030 683
  whatsappNumber: "60132030683",
  whatsappIsPlaceholder: false,
  whatsappDisplay: "013-2030683",

  // PLACEHOLDER — tukar PIN pemilik sebelum digunakan
  ownerPin: "1234",
  ownerPinIsPlaceholder: true,

  /* Harga pakej — hanya digunakan jika packageEnabled = true. Caj hantar Lalamove mengikut kawasan:
     pemilik isi jumlah sebenar pada setiap pesanan. defaultDeliveryFee = cadangan awal (bukan caj tetap). */
  packagePrice: 18,
  /* Set true to bring back the Pakej tab and multi-day builder. */
  packageEnabled: false,
  defaultDeliveryFee: 0,
  lalamoveRate: 0,
  /* Origin: 289 Jalan Seri Gedung, Taman Seri Gedung, 08000 Sungai Petani, Kedah.
     OSM spells the estate Taman Sri Gedung. Point below reverse-geocodes to
     Jalan Sri Gedung 6 inside that taman (house 289 is not individually mapped).
     Editable in owner Tetapan. */
  cafeAddress: "289 Jalan Seri Gedung, Taman Seri Gedung, 08000 Sungai Petani, Kedah",
  cafeLat: 5.603435,
  cafeLng: 100.484082,
  /* Bawah baseKm km = base RM; then + perKm for each extra km (ceiled). maxKm 0 = no block. */
  deliveryFee: { base: 7, baseKm: 5, perKm: 0.5, maxKm: 0 },
  /* Extra closed dates (YYYY-MM-DD). Owner can edit in Tetapan. Weekends are always closed. */
  blockedDates: [],
  /* How far ahead a customer may book, in days from today. */
  maxAdvanceDays: 28,
  /* 'delivery' = Lalamove only. Set to 'pickup_and_delivery' to show Ambil again. */
  fulfilment: "delivery",
  logo: "logo.png",
  qrCard: "duitnow-card.png",
  bankCard: "bank-card.png",
  publicBaseUrl: "https://mpflemedia-ux.github.io/selera-lemuni-cafe",
  mcoreTenantId: "299d7a89-abe9-45bf-9368-b0a91d96b8cc",
  ownerEmail: "seleralemunicafe@gmail.com",
  /* Anon key is public by design. Never put the service role key in this app. */
  supabase: {
    url: "https://wjqhhnjlgoigoagsnsen.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndqcWhobmpsZ29pZ29hZ3Nuc2VuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3OTU1NTMsImV4cCI6MjA5NTM3MTU1M30.FWLOZEV47hg5H5b4XKU1Wbiutv8Z3GbagS-aLbHmhaw",
    publicToken: "f64a25a2c0f998b22c9e973e9d22d06c51bc5ccfeed1800e"
  },

  /* Bayaran disahkan dari resit Mike: Maybank Bhd 5521 8962 9198. */
  payment: {
    isPlaceholder: false,
    bank: "Maybank Bhd",
    accountNo: "5521 8962 9198",
    accountName: "Selera Lemuni Cafe",
    regNo: "PG0578768-X",
    qrImage: "duitnow-qr.png",
    qrCard: "duitnow-card.png",
    bankCard: "bank-card.png",
    hasDuitNowQr: true
  },

  storage: {
    cart: "selera-lemuni-cart",
    orders: "selera-lemuni-orders",
    settings: "selera-lemuni-settings",
    customers: "selera-lemuni-customers"
  },

  /* Perkhidmatan makan tengahari sahaja (9:00–1:00). */
  slots: [
    { id: "0910", label: "9:00 – 10:00 pagi" },
    { id: "1011", label: "10:00 – 11:00 pagi" },
    { id: "1112", label: "11:00 pagi – 12:00 tengahari" },
    { id: "1213", label: "12:00 – 1:00 petang" }
  ],

  orderTypes: [
    { id: "pickup", label: "Ambil sendiri" },
    { id: "delivery", label: "Delivery (Lalamove)" }
  ],

  options: {
    nb: { label: "Nasi / Bubur", keys: ["Nasi Putih", "Bubur"], defaults: "Nasi Putih" },
    sayur: { label: "Sayur", keys: ["Sayur Sawi", "Sayur Campur"], defaults: "Sayur Sawi" },
    cookAyam: { label: "Cara masak", keys: ["Bakar", "Sup Ayam", "Stim Halia", "Masak Halia", "Masak Lada Hitam"], defaults: "Bakar" },
    cookIkan: { label: "Cara masak", keys: ["Bakar", "Stim Halia", "Stim Limau", "Stim Lemon", "Masak Asam", "Masak Lada Hitam", "Singgang (Putih)", "Pindang (Kuning)"], defaults: "Bakar" }
  },

  packageProteins: [
    { id: "ayam", name: "Ayam", cookGroup: "cookAyam" },
    { id: "siakap", name: "Ikan Siakap", cookGroup: "cookIkan" },
    { id: "tenggiri", name: "Ikan Tenggiri", cookGroup: "cookIkan" },
    { id: "merah", name: "Ikan Merah", cookGroup: "cookIkan" },
    { id: "salmon", name: "Ikan Salmon", cookGroup: "cookIkan" }
  ],

  categories: [
    { id: "semua", name: "Semua", emoji: "✨" },
    { id: "set", name: "Nasi & Bubur", emoji: "🍚" },
    { id: "grill", name: "Grill", emoji: "🥗" },
    { id: "lauk", name: "Lauk Sahaja", emoji: "🥘" }
  ],

  /* Menu sebenar dari poster / papan Mike. Buah oren termasuk dalam setiap set. Lauk sahaja = protein sahaja, tanpa nasi. */
  menu: [
    { id: 1, code: "SLC-SET-01", name: "Nasi Putih/Bubur + Ayam", price: 12, emoji: "🍗", category: "set", protein: "ayam", desc: "Ayam. Termasuk Sayur & Buah Oren.", hasNB: true, hasCook: true, hasSayur: true },
    { id: 2, code: "SLC-SET-02", name: "Nasi Putih/Bubur + Ikan Siakap", price: 15, emoji: "🐟", category: "set", protein: "ikan", desc: "Ikan siakap. Termasuk Sayur & Buah Oren.", hasNB: true, hasCook: true, hasSayur: true },
    { id: 3, code: "SLC-SET-03", name: "Nasi Putih/Bubur + Ikan Tenggiri", price: 20, emoji: "🐠", category: "set", protein: "ikan", desc: "Ikan tenggiri. Termasuk Sayur & Buah Oren.", hasNB: true, hasCook: true, hasSayur: true },
    { id: 4, code: "SLC-SET-04", name: "Nasi Putih/Bubur + Ikan Merah", price: 25, emoji: "🐡", category: "set", protein: "ikan", desc: "Ikan merah. Termasuk Sayur & Buah Oren.", hasNB: true, hasCook: true, hasSayur: true },
    { id: 5, code: "SLC-SET-05", name: "Nasi Putih/Bubur + Ikan Salmon", price: 28, emoji: "🍣", category: "set", protein: "ikan", desc: "Ikan salmon. Termasuk Sayur & Buah Oren.", hasNB: true, hasCook: true, hasSayur: true },
    { id: 6, code: "SLC-GRILL-01", name: "Butter Rice + Chicken Grilled", price: 15, emoji: "🥗", category: "grill", protein: "grill", desc: "Nasi butter dengan ayam grill. Termasuk Buah Oren.", hasNB: false, hasCook: false, hasSayur: false },
    { id: 7, code: "SLC-GRILL-02", name: "Butter Rice + Salmon Grilled", price: 28, emoji: "🍣", category: "grill", protein: "grill", desc: "Nasi butter dengan salmon grill. Termasuk Buah Oren.", hasNB: false, hasCook: false, hasSayur: false },
    { id: 8, code: "SLC-LAUK-01", name: "Ayam", price: 8, emoji: "🍗", category: "lauk", protein: "ayam", desc: "Lauk sahaja (tanpa nasi). Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 9, code: "SLC-LAUK-02", name: "Siakap", price: 10, emoji: "🐟", category: "lauk", protein: "ikan", desc: "Lauk sahaja (tanpa nasi). Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 10, code: "SLC-LAUK-03", name: "Tenggiri", price: 12, emoji: "🐠", category: "lauk", protein: "ikan", desc: "Lauk sahaja (tanpa nasi). Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 11, code: "SLC-LAUK-04", name: "Salmon", price: 20, emoji: "🍣", category: "lauk", protein: "ikan", desc: "Lauk sahaja (tanpa nasi). Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false },
    { id: 12, code: "SLC-LAUK-05", name: "Ikan Merah", price: 16, emoji: "🐡", category: "lauk", protein: "ikan", desc: "Lauk sahaja (tanpa nasi). Pilih cara masak.", hasNB: false, hasCook: true, hasSayur: false }
  ]
};

const STATUSES = [
  { id: "awaiting_payment", label: "Menunggu Bayaran", emoji: "💳" },
  { id: "proof_submitted", label: "Menunggu Pengesahan", emoji: "📄" },
  { id: "payment_confirmed", label: "Bayaran Disahkan", emoji: "✅" },
  { id: "in_calendar", label: "Dalam Kalendar", emoji: "📅" },
  { id: "cooking", label: "Sedang Dimasak", emoji: "👩‍🍳" },
  { id: "ready", label: "Siap", emoji: "🍱" },
  { id: "rider_booked", label: "Rider Ditempah", emoji: "📲" },
  { id: "rider_collect", label: "Rider Ambil", emoji: "🛵" },
  { id: "on_the_way", label: "Dalam Perjalanan", emoji: "🛣️" },
  { id: "done", label: "Selesai", emoji: "🏡" }
];

const STATUS_FLOW = {
  delivery: ["awaiting_payment", "proof_submitted", "payment_confirmed", "in_calendar", "cooking", "ready", "rider_booked", "rider_collect", "on_the_way", "done"],
  pickup: ["awaiting_payment", "proof_submitted", "payment_confirmed", "in_calendar", "cooking", "ready", "done"]
};

function fulfilmentMode() {
  try {
    if (typeof S === "function") return S().fulfilment || CONFIG.fulfilment || "delivery";
  } catch (e) { /* ignore */ }
  return (CONFIG && CONFIG.fulfilment) || "delivery";
}
function isDeliveryOnly() {
  return fulfilmentMode() === "delivery";
}
function isPackageEnabled() {
  try {
    if (typeof S === "function") return S().packageEnabled === true;
  } catch (e) { /* ignore */ }
  return !!(CONFIG && CONFIG.packageEnabled);
}
function defaultOrderType() {
  return isDeliveryOnly() ? "delivery" : "pickup";
}
function statusFlowFor(order) {
  if (isDeliveryOnly() || !order || order.type === "delivery") return STATUS_FLOW.delivery;
  return STATUS_FLOW.pickup;
}

function money(n) {
  return "RM " + Number(n).toFixed(2);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/"/g, """);
}

function menuById(id) {
  return CONFIG.menu.find((m) => String(m.id) === String(id));
}

function cookOptionsFor(item) {
  if (!item || !item.hasCook) return null;
  return item.protein === "ayam" ? CONFIG.options.cookAyam : CONFIG.options.cookIkan;
}

function slotById(id) {
  return CONFIG.slots.find((s) => s.id === id);
}

function orderTypeLabel(id) {
  if (id === "delivery") return (typeof t === "function") ? t("deliveryFull") : "Delivery (Lalamove)";
  if (id === "pickup") return (typeof t === "function") ? t("pickupFull") : "Ambil sendiri";
  const row = CONFIG.orderTypes.find((x) => x.id === id);
  return row ? row.label : id;
}

function statusMeta(id) {
  const row = STATUSES.find((s) => s.id === id) || { id: id, label: id, emoji: "" };
  const label = (typeof t === "function") ? t("st_" + id) : row.label;
  return { id: row.id, emoji: row.emoji, label: (label && label !== ("st_" + id)) ? label : row.label };
}

function includedSides(item) {
  if (!item) return "";
  if (item.category === "lauk") return "";
  if (item.hasSayur) return "Sayur & buah oren";
  if (item.category === "grill" || item.category === "set") return "Buah oren";
  return "";
}

function optsText(opts, item) {
  if (!opts) return item ? includedSides(item) : "";
  if (typeof opts === "string") {
    const base = opts.trim();
    const extra = item ? includedSides(item) : "";
    if (!base) return extra;
    if (extra && base.toLowerCase().indexOf("buah") === -1) return base + ", " + extra;
    return base;
  }
  const parts = [opts.nb, opts.cook, opts.sayur].filter(Boolean);
  const extra = item ? includedSides(item) : "";
  if (extra) parts.push(extra);
  return parts.join(", ");
}

function lineTotal(line) {
  const item = menuById(line.id);
  const price = line.price != null ? line.price : (item ? item.price : 0);
  return price * (line.qty || 0);
}

function cartTotal(lines) {
  return (lines || []).reduce((s, l) => s + lineTotal(l), 0);
}

function pad2(n) { return String(n).padStart(2, "0"); }

function toISODate(d) {
  return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
}

function parseISODate(iso) {
  const [y, m, d] = (iso || "").split("-").map(Number);
  return new Date(y, m - 1, d);
}

function formatDateMy(iso) {
  if (!iso) return "";
  const dt = parseISODate(iso);
  const en = typeof getLang === "function" && getLang() === "en";
  const days = en
    ? ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    : ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"];
  return days[dt.getDay()] + ", " + pad2(dt.getDate()) + "/" + pad2(dt.getMonth() + 1) + "/" + dt.getFullYear();
}

function todayISO(now) {
  return toISODate(now || new Date());
}

/* Tutup Sabtu & Ahad. Order sehari awal. Selepas 8.00 malam, esok juga ditutup. */
function lunchCutoff(iso) {
  const d = parseISODate(iso);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 20, 0, 0, 0);
}

function isSunday(iso) {
  return parseISODate(iso).getDay() === 0;
}

function isClosedDay(iso) {
  const day = parseISODate(iso).getDay();
  return day === 0 || day === 6;
}

function parseBlockedDates(raw) {
  if (Array.isArray(raw)) return raw.map(String).map((s) => s.trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
  return String(raw || "").split(/[,\s]+/).map((s) => s.trim()).filter((s) => /^\d{4}-\d{2}-\d{2}$/.test(s));
}

function blockedDatesList() {
  const s = typeof S === "function" ? S() : CONFIG;
  return parseBlockedDates(s.blockedDates || CONFIG.blockedDates || []);
}

function maxAdvanceDays() {
  const s = typeof S === "function" ? S() : CONFIG;
  const n = Number(s.maxAdvanceDays != null ? s.maxAdvanceDays : CONFIG.maxAdvanceDays);
  return n > 0 ? n : 28;
}

function isBlockedDate(iso) {
  return blockedDatesList().indexOf(iso) >= 0;
}

function isDateOrderable(iso, now) {
  now = now || new Date();
  if (!iso) return false;
  if (isClosedDay(iso)) return false;
  if (isBlockedDate(iso)) return false;
  if (iso <= todayISO(now)) return false;
  if (now >= lunchCutoff(iso)) return false;
  const last = toISODate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + maxAdvanceDays()));
  if (iso > last) return false;
  return true;
}

function firstOrderableDate(now) {
  now = now || new Date();
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 21; i++) {
    const iso = toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
    if (isDateOrderable(iso, now)) return iso;
  }
  return "";
}

function upcomingOrderableDates(count, now) {
  now = now || new Date();
  const out = [];
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (let i = 0; i < 42 && out.length < (count || 14); i++) {
    const iso = toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + i));
    if (isDateOrderable(iso, now)) out.push(iso);
  }
  return out;
}

function buildOrderMessage(order) {
  const slot = slotById(order.slot);
  const lines = [];
  lines.push("*Pesanan baru*");
  lines.push(CONFIG.title);
  lines.push("");
  lines.push("Nama: " + (order.name || ""));
  lines.push("Telefon: " + (order.phone || ""));
  lines.push("Jenis: " + orderTypeLabel(order.type));
  if (order.type === "delivery") lines.push("Alamat: " + (order.address || ""));
  if (order.date) lines.push("Tarikh: " + formatDateMy(order.date) + " (" + order.date + ")");
  if (slot) lines.push("Waktu: " + slot.label);
  lines.push("");
  lines.push("----------------");
  (order.items || []).forEach((l) => {
    const item = menuById(l.id);
    const name = l.name || (item ? item.name : "Item");
    lines.push("• " + name + " × " + l.qty + " — " + money(lineTotal(l)));
    const ot = optsText(l.opts, item || { hasSayur: false });
    if (ot) lines.push("  " + ot);
    const note = (l.note || "").trim();
    if (note) lines.push("  Nota: " + note);
  });
  lines.push("----------------");
  lines.push("");
  lines.push("*Jumlah: " + money(cartTotal(order.items)) + "*");
  lines.push("");
  lines.push("Bayaran: pindahan Maybank / DuitNow");
  lines.push(CONFIG.payment.bank + " " + CONFIG.payment.accountNo);
  lines.push(CONFIG.payment.accountName + " (" + CONFIG.payment.regNo + ")");
  lines.push("");
  const proofs = order.proofs || [];
  const nPending = proofs.filter((p) => !p.status || p.status === "pending").length;
  if (nPending || proofs.length) {
    lines.push("Bukti bayaran: " + (nPending || proofs.length) + " fail telah dimuat naik dalam app (Bukti dihantar / Menunggu pengesahan).");
    lines.push("Fail tidak boleh dilampirkan melalui pautan WhatsApp ini. Sila hantar gambar slip dalam chat ini juga, sebagai sandaran.");
  } else {
    lines.push("Sila hantar slip / resit bayaran dalam chat ini, atau muat naik bukti dalam app (skrin bayaran / link jejak).");
  }
  return lines.join("\n");
}

function buildWhatsAppUrl(phoneOrText, textMaybe) {
  let number, text;
  if (textMaybe === undefined) {
    number = CONFIG.whatsappNumber;
    text = phoneOrText;
  } else {
    number = String(phoneOrText).replace(/\D/g, "");
    if (number.startsWith("0")) number = "6" + number;
    if (!number.startsWith("60") && number.length >= 8) number = "60" + number;
    text = textMaybe;
  }
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
}

function parseOrderMessage(raw) {
  const text = (raw || "").replace(/\r/g, "").trim();
  if (!text) return null;
  const grab = (label) => {
    const re = new RegExp("^" + label + ":\\s*(.+)$", "im");
    const m = text.match(re);
    return m ? m[1].trim() : "";
  };
  const name = grab("Nama");
  const phone = grab("Telefon");
  if (!name && !phone && !/Pesanan baru/i.test(text)) return null;

  let type = defaultOrderType();
  const jenis = grab("Jenis");
  if (/ambil|pickup/i.test(jenis)) type = "pickup";
  else if (/hantar|delivery|lalamove/i.test(jenis)) type = "delivery";

  const address = grab("Alamat");
  const dateLine = grab("Tarikh");
  const dateMatch = dateLine.match(/\d{4}-\d{2}-\d{2}/);
  const date = dateMatch ? dateMatch[0] : "";
  const waktu = grab("Waktu");
  let slot = "";
  if (waktu) {
    const s = CONFIG.slots.find((x) => waktu.indexOf(x.label) >= 0 || x.label.indexOf(waktu) >= 0);
    if (s) slot = s.id;
  }
  const jumlahLine = text.match(/Jumlah:\s*RM\s*([\d.,]+)/i);
  const total = jumlahLine ? Number(jumlahLine[1].replace(/,/g, "")) : 0;

  const items = [];
  const itemRe = /^\s*[\u2022\-\*]\s*(.+?)\s*\u00d7\s*(\d+)\s*[\u2014\-]\s*RM\s*([\d.,]+)/im;
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/^\s*[\u2022\-\*]\s*(.+?)\s*\u00d7\s*(\d+)\s*[\u2014\-]\s*RM\s*([\d.,]+)/i);
    if (!m) continue;
    const name = m[1].trim();
    const qty = Number(m[2]);
    const lineTotal = Number(m[3].replace(/,/g, ""));
    const price = qty ? lineTotal / qty : lineTotal;
    let opts = "";
    let note = "";
    if (i + 1 < lines.length && /^\s{2,}/.test(lines[i + 1]) && !/^\s*Nota:/i.test(lines[i + 1])) {
      opts = lines[i + 1].trim();
      i++;
    }
    if (i + 1 < lines.length && /^\s*Nota:/i.test(lines[i + 1])) {
      note = lines[i + 1].replace(/^\s*Nota:\s*/i, "").trim();
    }
    items.push({ name: name, qty: qty, price: price, opts: opts, note: note });
  }

  return { name: name, phone: phone, type: type, address: address, date: date, slot: slot, items: items, total: total };
}

function orderTotal(order) {
  if (!order) return 0;
  if (order.mode === "package" || (order.days && order.days.length)) {
    const days = order.days || [];
    const price = Number(order.packagePrice != null ? order.packagePrice : (CONFIG.packagePrice || 0));
    return days.length * price;
  }
  return cartTotal(order.items || []);
}

function orderDeliveryFee(order) {
  if (!order) return 0;
  if (order.deliveryFee != null && order.deliveryFee !== "") return Number(order.deliveryFee) || 0;
  return 0;
}

function orderGrandTotal(order) {
  return orderTotal(order) + orderDeliveryFee(order);
}

function orderPaidAmount(order) {
  return Number(order && order.paidAmount) || 0;
}

function orderBalance(order) {
  return Math.max(0, orderGrandTotal(order) - orderPaidAmount(order));
}

function feeFromDistanceKm(km, settings) {
  const st = settings || deliveryFeeSettings();
  const d = Number(km);
  if (!isFinite(d) || d < 0) return st.base;
  if (d <= st.baseKm) return st.base;
  const extra = Math.ceil(d - st.baseKm);
  return st.base + extra * st.perKm;
}

function deliveryFeeSettings() {
  const s = typeof S === "function" ? S() : CONFIG;
  const d = (s && s.deliveryFee) || {};
  const num = (v, fb) => {
    const n = Number(v);
    return isFinite(n) ? n : fb;
  };
  return {
    base: num(d.base != null ? d.base : s.deliveryFeeBase, 7),
    baseKm: num(d.baseKm != null ? d.baseKm : s.deliveryFeeBaseKm, 5),
    perKm: num(d.perKm != null ? d.perKm : s.deliveryFeePerKm, 0.5),
    maxKm: num(d.maxKm != null ? d.maxKm : s.deliveryFeeMaxKm, 0),
    cafeLat: num(s.cafeLat, CONFIG.cafeLat),
    cafeLng: num(s.cafeLng, CONFIG.cafeLng),
    cafeAddress: s.cafeAddress || CONFIG.cafeAddress
  };
}

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (x) => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistanceKm(km) {
  const n = Number(km);
  if (!isFinite(n)) return "";
  return n.toFixed(1) + " km";
}

function deliveryDistanceSourceLabel(source) {
  if (source === "osrm") return (typeof t === "function") ? t("roadDistance") : "Jarak jalan";
  if (source === "haversine") return (typeof t === "function") ? t("estimateDistance") : "Anggaran (lurus × 1.3)";
  return "";
}
