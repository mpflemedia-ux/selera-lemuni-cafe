/* Data layer: live mcore/Supabase when configured, localStorage fallback otherwise. */
const MCORE_TENANT_ID = (typeof CONFIG !== "undefined" && CONFIG.mcoreTenantId) || "";

function slcMenuCode(itemOrId) {
  if (itemOrId && typeof itemOrId === "object") {
    if (itemOrId.code) return itemOrId.code;
    const found = typeof menuById === "function" ? menuById(itemOrId.id) : null;
    if (found && found.code) return found.code;
    const n = Number(itemOrId.id);
    if (n >= 1 && n <= 7) return n <= 5 ? "SLC-SET-0" + n : "SLC-GRILL-0" + (n - 5);
    if (n >= 8 && n <= 12) return "SLC-LAUK-0" + (n - 7);
    if (n >= 13 && n <= 17) return "SLC-ADD-0" + (n - 12);
    return "";
  }
  const found = typeof menuById === "function" ? menuById(itemOrId) : null;
  if (found && found.code) return found.code;
  const n = Number(itemOrId);
  if (n >= 1 && n <= 7) return n <= 5 ? "SLC-SET-0" + n : "SLC-GRILL-0" + (n - 5);
  if (n >= 8 && n <= 12) return "SLC-LAUK-0" + (n - 7);
  if (n >= 13 && n <= 17) return "SLC-ADD-0" + (n - 12);
  return "";
}

function slcMenuIdFromCode(code) {
  const menu = (typeof S === "function" ? S().menu : null) || (typeof CONFIG !== "undefined" ? CONFIG.menu : []) || [];
  const hit = menu.find((m) => m.code === code);
  if (hit) return hit.id;
  const map = { "SLC-SET-01": 1, "SLC-SET-02": 2, "SLC-SET-03": 3, "SLC-SET-04": 4, "SLC-SET-05": 5, "SLC-GRILL-01": 6, "SLC-GRILL-02": 7, "SLC-LAUK-01": 8, "SLC-LAUK-02": 9, "SLC-LAUK-03": 10, "SLC-LAUK-04": 11, "SLC-LAUK-05": 12, "SLC-ADD-01": 13, "SLC-ADD-02": 14, "SLC-ADD-03": 15, "SLC-ADD-04": 16, "SLC-ADD-05": 17 };
  return map[code] || code;
}

function slcApplyPublicMenu(payload) {
  if (!payload || !payload.settings) return;
  const st = payload.settings;
  const merge = {};
  ["cafeName", "title", "tagline", "location", "contactName", "tiktok", "hoursNote", "lastOrderNote", "deliveryNote",
    "whatsappNumber", "whatsappDisplay", "packagePrice", "packageEnabled", "defaultDeliveryFee", "options", "packageProteins", "blockedDates", "maxAdvanceDays", "cutoffHour", "cutoffTime", "fulfilment", "categories", "cafeAddress", "cafeLat", "cafeLng", "deliveryFee", "quickLocations", "quickFees"].forEach((k) => {
    if (st[k] != null) merge[k] = st[k];
  });
  /* Do not merge stale remote hourly slots; the cafe uses a fixed 10:00 am – 1:00 pm window. */
  if (typeof CONFIG !== "undefined" && CONFIG.slots && CONFIG.slots.length) merge.slots = CONFIG.slots;
  else if (st.slots != null) merge.slots = st.slots;
  if (Array.isArray(st.menu) && st.menu.length) {
    merge.menu = st.menu;
    /* v102: set only when THIS payload carried a menu (rider.html sorts lines only then; a cached menu does not count). */
    if (typeof DataAPI !== "undefined") DataAPI._menuLive = true;
  }
  if (typeof saveSettings === "function") {
    /* write through local cache so S() sees remote prices, but avoid re-entrant remote sync loops */
    try {
      const raw = localStorage.getItem(CONFIG.storage.settings);
      const cur = raw ? JSON.parse(raw) : {};
      const next = Object.assign({}, cur, merge);
      localStorage.setItem(CONFIG.storage.settings, JSON.stringify(next));
    } catch (e) { /* ignore */ }
  } else {
    Object.assign(CONFIG, merge);
  }
}

function slcCreateClient() {
  const cfg = (typeof CONFIG !== "undefined" && CONFIG.supabase) || {};
  if (!cfg.url || !cfg.anonKey || !cfg.publicToken) return null;
  if (typeof supabase === "undefined" || !supabase.createClient) return null;
  return supabase.createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "slc-owner-auth" }
  });
}

const DataAPI = {
  _backend: "local",
  _sb: null,
  _cache: [],
  _ready: null,
  _offlineReason: "",

  backend: function () { return DataAPI._backend; },
  live: function () { return DataAPI._backend === "mcore" && !!DataAPI._sb; },
  client: function () { return DataAPI._sb; },

  /* Sync: cached orders + Supabase client (no network). Safe to call many times. */
  initClient: function () {
    if (DataAPI._clientDone) return DataAPI._sb;
    DataAPI._clientDone = true;
    DataAPI._cache = DataAPI._readLocal();
    DataAPI._sb = slcCreateClient();
    return DataAPI._sb;
  },
  /* Owner session persisted by supabase-js (storageKey "slc-owner-auth"); read without network. */
  storedSession: function () {
    try {
      const raw = localStorage.getItem("slc-owner-auth");
      const s = raw ? JSON.parse(raw) : null;
      const sess = s && s.currentSession ? s.currentSession : s;
      return sess && sess.refresh_token ? sess : null;
    } catch (e) { return null; }
  },
  /* Owner unlocked on a stored session before the menu RPC answered: stay live (mcore) even if the menu fails. */
  goLive: function (session) {
    DataAPI._ownerLive = true;
    if (session) DataAPI._session = session;
    if (DataAPI._sb) DataAPI._backend = "mcore";
  },

  init: function () {
    if (DataAPI._ready) return DataAPI._ready;
    DataAPI._ready = (async function () {
      const sb = DataAPI.initClient();
      if (!sb) {
        DataAPI._backend = "local";
        DataAPI._offlineReason = "not-configured";
        return "local";
      }
      DataAPI._menuLive = false;
      try {
        const { data, error } = await sb.rpc("slc_get_public_menu", { p_token: CONFIG.supabase.publicToken });
        if (error) throw error;
        slcApplyPublicMenu(data);
        DataAPI._backend = "mcore";
        DataAPI._offlineReason = "";
        return "mcore";
      } catch (err) {
        DataAPI._backend = DataAPI._ownerLive ? "mcore" : "local";
        DataAPI._offlineReason = (err && err.message) || "menu-unavailable";
        return "local";
      }
    })();
    return DataAPI._ready;
  },

  _readLocal: function () {
    try {
      const raw = localStorage.getItem(CONFIG.storage.orders);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) { return []; }
  },
  _writeLocal: function (all) {
    try { localStorage.setItem(CONFIG.storage.orders, JSON.stringify(all || [])); } catch (e) {}
  },
  _putCache: function (order) {
    const all = DataAPI._cache.slice();
    const key = order.id;
    const i = all.findIndex((o) => o.id === key || o.mcoreOrderId === order.mcoreOrderId);
    if (i >= 0) all[i] = order; else all.unshift(order);
    DataAPI._cache = all;
    DataAPI._writeLocal(all);
    return order;
  },

  mapRow: function (row) {
    if (!row) return null;
    const events = row.slc_order_events || row.events || [];
    const proofs = (row.slc_payment_proofs || row.proofs || []).filter((p) => p.status && p.status !== "uploading");
    const items = (row.items || []).map((it) => ({
      id: slcMenuIdFromCode(it.code),
      code: it.code,
      name: it.name,
      qty: Number(it.qty) || 1,
      price: Number(it.unit_price != null ? it.unit_price : it.price) || 0,
      opts: it.opts || {},
      note: it.note || ""
    }));
    return {
      id: row.tracking_token || row.id,
      mcoreOrderId: row.id,
      trackingToken: row.tracking_token,
      invoiceId: row.invoice_id,
      receiptNo: row.receipt_no,
      status: row.status,
      type: row.order_type || row.type,
      mode: row.mode,
      slot: row.slot,
      date: row.primary_date || row.date,
      deliveryFee: Number(row.delivery_fee != null ? row.delivery_fee : row.deliveryFee) || 0,
      address: row.delivery_address || row.address || "",
      addressParts: (function () {
        const ap = (row.address_parts && typeof row.address_parts === "object") ? row.address_parts
          : ((row.payload && typeof row.payload.address_parts === "object") ? row.payload.address_parts : null);
        return ap || null;
      })(),
      cancelReason: row.cancel_reason || (row.payload && row.payload.cancel_reason) || "",
      quickLocId: row.quick_loc_id || (row.payload && row.payload.quick_loc_id) || row.quickLocId || "",
      quotedFeeHint: (function () {
        const v = row.quoted_fee_hint != null ? row.quoted_fee_hint : ((row.payload && row.payload.quoted_fee_hint != null) ? row.payload.quoted_fee_hint : row.quotedFeeHint);
        return (v != null && v !== "" && isFinite(Number(v))) ? Number(v) : null;
      })(),
      invoiceRef: row.invoice_ref || "",
      paidDate: row.paid_date || "",
      room: (function () {
        const pay = row.payload || {};
        const fromPay = (pay.room || pay.room_no || pay.roomNo || "");
        const fromRow = row.room || "";
        const parsed = (typeof parseRoomFromAddress === "function")
          ? parseRoomFromAddress(row.delivery_address || row.address || "")
          : { room: "" };
        return String(fromPay || fromRow || parsed.room || "").trim();
      })(),
      lat: row.delivery_lat != null ? Number(row.delivery_lat) : (row.lat != null ? Number(row.lat) : null),
      lng: row.delivery_lng != null ? Number(row.delivery_lng) : (row.lng != null ? Number(row.lng) : null),
      distanceKm: row.distance_km != null ? Number(row.distance_km) : (row.distanceKm != null ? Number(row.distanceKm) : null),
      distanceSource: row.distance_source || row.distanceSource || "",
      name: row.customer_name || row.name || "",
      phone: row.customer_phone || row.phone || "",
      items: items,
      days: row.days || [],
      notes: row.notes || "",
      paid: !!row.paid,
      paymentReview: row.payment_review || row.paymentReview || "none",
      proofRejectReason: row.proof_reject_reason || row.proofRejectReason || "",
      proofs: proofs.map((p) => ({
        id: p.id,
        filename: p.filename,
        mime: p.mime,
        size: p.size_bytes || p.size,
        status: p.status,
        rejectReason: p.reject_reason || p.rejectReason,
        uploadedAt: p.created_at,
        storagePath: p.storage_path
      })),
      /* rider_issue rows are rider reports, not status stages. */
      statusHistory: (events || []).filter((e) => e.status !== "rider_issue").map((e) => ({ status: e.status, at: e.at || e.created_at, note: e.note })),
      riderIssues: (events || []).filter((e) => e.status === "rider_issue").map((e) => ({ at: e.at || e.created_at, note: e.note || "" }))
        .sort((a, b) => String(a.at || "").localeCompare(String(b.at || ""))),
      rider: DataAPI.mapRiderLink(row.slc_rider_links, row.rider),
      createdAt: row.created_at || row.createdAt,
      payments: Array.isArray(row.payments) ? row.payments : (row.paid ? [{ method: "duitnow" }] : [])
    };
  },

  RIDER_COLS: "id,created_at,expires_at,revoked_at,started_at,done_at,pod_status,pod_path,pod_at,pod_lat,pod_lng,pod_acc_m,pod_dist_m,pod_deleted_at",
  /* Newest non-revoked rider link (one link = one order); cached objects pass through. */
  mapRiderLink: function (links, cached) {
    if (!Array.isArray(links)) return cached || null;
    const l = links.filter((x) => x && !x.revoked_at).sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")))[0];
    if (!l) return null;
    const num = (v) => (v != null && v !== "" && isFinite(Number(v))) ? Number(v) : null;
    return {
      linkId: l.id,
      createdAt: l.created_at,
      expiresAt: l.expires_at,
      startedAt: l.started_at || null,
      doneAt: l.done_at || null,
      podSaved: l.pod_status === "saved",
      podPath: l.pod_status === "saved" ? (l.pod_path || null) : null,
      podAt: l.pod_at || null,
      podLat: num(l.pod_lat),
      podLng: num(l.pod_lng),
      podAccM: num(l.pod_acc_m),
      podDistM: num(l.pod_dist_m),
      podDeletedAt: l.pod_deleted_at || null
    };
  },

  /* Owner: new rider link (revokes the old one). Returns { token, linkId, expiresAt }. */
  createRiderLink: async function (order) {
    if (!DataAPI.live() || !order || !order.mcoreOrderId) throw new Error("offline");
    const { data, error } = await DataAPI._sb.rpc("slc_owner_rider_link", { p_order_id: order.mcoreOrderId });
    if (error) throw error;
    if (!data || !data.token) throw new Error("no token");
    return { token: data.token, linkId: data.link_id, expiresAt: data.expires_at };
  },
  signedPodUrl: async function (path) {
    if (!DataAPI.live() || !path || !DataAPI.getSession()) return null;
    const { data, error } = await DataAPI._sb.storage.from("slc-delivery-pod").createSignedUrl(path, 600);
    if (error) return null;
    return data && data.signedUrl;
  },

  /* Rider page (no login): token from the URL fragment. */
  riderRpc: async function (fn, args) {
    const sb = DataAPI.initClient();
    if (!sb) throw new Error("offline");
    const { data, error } = await sb.rpc(fn, args);
    if (error) throw error;
    return data;
  },
  riderUploadPod: async function (path, blob, mime) {
    const sb = DataAPI.initClient();
    const up = await sb.storage.from("slc-delivery-pod").upload(path, blob, { contentType: mime, upsert: false });
    if (up.error) throw up.error;
    return true;
  },

  listOrders: function () {
    return DataAPI._cache.slice();
  },

  getOrder: function (id) {
    return DataAPI._cache.find((o) => o.id === id || o.mcoreOrderId === id || o.trackingToken === id) || null;
  },

  upsertOrder: function (order) {
    if (!order) return order;
    return DataAPI._putCache(order);
  },

  _deletedKey: function () { return (CONFIG.storage.orders || "slc-orders") + "-deleted"; },
  _deletedIds: function () {
    try { return JSON.parse(localStorage.getItem(DataAPI._deletedKey()) || "[]"); } catch (e) { return []; }
  },
  _markDeleted: function (id, mcoreId) {
    const ids = DataAPI._deletedIds();
    if (id && ids.indexOf(id) < 0) ids.push(id);
    if (mcoreId && ids.indexOf(mcoreId) < 0) ids.push(mcoreId);
    try { localStorage.setItem(DataAPI._deletedKey(), JSON.stringify(ids.slice(-500))); } catch (e) {}
  },
  _isDeleted: function (o) {
    const ids = DataAPI._deletedIds();
    return ids.indexOf(o.id) >= 0 || (o.mcoreOrderId && ids.indexOf(o.mcoreOrderId) >= 0);
  },

  deleteOrder: async function (id) {
    const order = DataAPI.getOrder(id);
    const prevCache = DataAPI._cache.slice();
    const prevDeleted = DataAPI._deletedIds();
    DataAPI._markDeleted(id, order && order.mcoreOrderId);
    DataAPI._cache = DataAPI._cache.filter((o) => o.id !== id && o.mcoreOrderId !== id && o !== order);
    DataAPI._writeLocal(DataAPI._cache);
    if (DataAPI.live() && order && order.mcoreOrderId) {
      try {
        if (!DataAPI.getSession()) throw new Error("Not signed in");
        const { data, error } = await DataAPI._sb.rpc("slc_owner_delete_order", { p_order_id: order.mcoreOrderId });
        if (error) throw new Error(error.message || "Gagal padam order");
        const paths = (data && data.storage_paths) || [];
        if (paths.length) {
          try { await DataAPI._sb.storage.from("slc-payment-proofs").remove(paths); }
          catch (e) { console.warn("Gagal padam fail bukti", e); }
        }
      } catch (e) {
        /* Server refused: un-hide the order locally and tell the caller. */
        DataAPI._cache = prevCache;
        DataAPI._writeLocal(prevCache);
        try { localStorage.setItem(DataAPI._deletedKey(), JSON.stringify(prevDeleted)); } catch (e2) {}
        console.warn("Gagal padam order", e);
        throw e;
      }
    }
  },

  refreshOrders: async function () {
    if (!DataAPI.live()) {
      DataAPI._cache = DataAPI._readLocal();
      return DataAPI._cache;
    }
    const { data, error } = await DataAPI._sb
      .from("slc_orders")
      .select("*, slc_order_events(*), slc_payment_proofs(*), slc_rider_links(" + DataAPI.RIDER_COLS + ")")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw error;
    DataAPI._cache = (data || []).map(DataAPI.mapRow).filter((o) => !DataAPI._isDeleted(o));
    try {
      const payRes = await DataAPI._sb.rpc("slc_owner_list_payments");
      if (!payRes.error) DataAPI._attachPayments(DataAPI._cache, payRes.data);
    } catch (e) {}
    DataAPI._writeLocal(DataAPI._cache);
    /* Owner-only settings the public menu may not return (quickFees) + fresh menu/options. Silent on failure. */
    await DataAPI.refreshSettingsCache();
    return DataAPI._cache;
  },

  /* Read the live slc_settings payload (owner session). Returns the payload or null. */
  _remoteSettings: async function () {
    if (!DataAPI._sb) return null;
    try {
      const st = await DataAPI._sb.from("slc_settings").select("payload").eq("tenant_id", CONFIG.mcoreTenantId).maybeSingle();
      return (st && !st.error && st.data && st.data.payload && typeof st.data.payload === "object") ? st.data.payload : null;
    } catch (e) { return null; }
  },

  /* Copy quickFees, menu, options and categories from the live payload into the local cache, so a phone left open
     never keeps (and later writes back) an old menu order / protein / cookGroup / options. Returns true if changed. */
  refreshSettingsCache: async function (remote) {
    const p = remote || await DataAPI._remoteSettings();
    if (!p) return false;
    try {
      const raw = localStorage.getItem(CONFIG.storage.settings);
      const cur = raw ? JSON.parse(raw) : {};
      const before = JSON.stringify([cur.quickFees, cur.menu, cur.options, cur.categories]);
      if (Array.isArray(p.quickFees)) cur.quickFees = p.quickFees;
      if (Array.isArray(p.menu) && p.menu.length) cur.menu = p.menu;
      if (p.options && typeof p.options === "object") cur.options = p.options;
      if (Array.isArray(p.categories) && p.categories.length) cur.categories = p.categories;
      const changed = JSON.stringify([cur.quickFees, cur.menu, cur.options, cur.categories]) !== before;
      if (changed) localStorage.setItem(CONFIG.storage.settings, JSON.stringify(cur));
      return changed;
    } catch (e) { return false; }
  },

  _attachPayments: function (orders, raw) {
    const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.payments) ? raw.payments : []);
    const byOrder = {};
    list.forEach(function (p) {
      const oid = p.order_id || p.orderId;
      if (!oid) return;
      if (!byOrder[oid]) byOrder[oid] = [];
      byOrder[oid].push({
        id: p.id,
        amount: Number(p.amount) || 0,
        method: (typeof normalizePayMethod === "function") ? normalizePayMethod(p) : (p.payment_method === "cash" ? "cash" : "duitnow"),
        payment_method: p.payment_method,
        pay_channel: p.pay_channel,
        at: p.created_at || p.at || "",
        payment_date: p.payment_date || "",
        ref_no: p.ref_no || ""
      });
    });
    (orders || []).forEach(function (o) {
      const rows = byOrder[o.mcoreOrderId] || byOrder[o.id] || [];
      if (rows.length) o.payments = rows;
      else if (o.paid && !(o.payments && o.payments.length && o.payments[0].amount != null)) {
        o.payments = [{
          method: "duitnow",
          amount: (typeof orderTotal === "function") ? orderTotal(o) : 0,
          at: o.createdAt || "",
          payment_date: String(o.createdAt || o.date || "").slice(0, 10)
        }];
      } else if (!o.paid) {
        o.payments = o.payments || [];
      }
    });
    return orders;
  },

  submitCustomerOrder: async function (order) {
    if (typeof cleanNewOrderNotes === "function") cleanNewOrderNotes(order);
    if (!DataAPI.live()) {
      if (!order.id) order.id = (typeof newOrderId === "function" ? newOrderId() : "sl_" + Date.now());
      if (!order.status) order.status = (order.type === "delivery" && !order.owner_manual) ? "awaiting_quote" : "awaiting_payment";
      if (!order.statusHistory) order.statusHistory = [{ status: order.status, at: new Date().toISOString() }];
      if (!order.createdAt) order.createdAt = new Date().toISOString();
      if (!order.receiptNo && typeof receiptNoFor === "function") order.receiptNo = receiptNoFor(typeof todayISO === "function" ? todayISO() : "", DataAPI.listOrders());
      order.paid = false;
      order.payments = order.payments || [];
      return DataAPI._putCache(order);
    }
    const payload = {
      name: order.name,
      phone: order.phone,
      type: order.type || (typeof defaultOrderType === "function" ? defaultOrderType() : "delivery"),
      address: order.address || "",
      address_parts: order.addressParts || null,
      room: order.room || "",
      quick_loc_id: order.quickLocId || "",
      quoted_fee_hint: (order.quotedFeeHint != null && order.quotedFeeHint !== "") ? Number(order.quotedFeeHint) : null,
      mode: order.mode || "set",
      slot: (typeof canonicalOrderSlot === "function" ? canonicalOrderSlot(order.slot) : (order.slot || "1013")),
      date: order.date || "",
      notes: order.notes || "",
      owner_manual: !!order.owner_manual,
      lat: order.lat,
      lng: order.lng,
      distance_km: order.distanceKm,
      distance_source: order.distanceSource || "",
      items: (order.items || []).map((it) => ({
        code: slcMenuCode(it),
        qty: it.qty,
        opts: it.opts || {},
        note: it.note || ""
      })),
      days: order.days || []
    };
    const { data, error } = await DataAPI._sb.rpc("slc_submit_order", {
      p_token: CONFIG.supabase.publicToken,
      p_payload: payload
    });
    if (error) throw new Error(error.message || "Gagal hantar pesanan");
    const saved = Object.assign({}, order, {
      id: data.tracking_token,
      mcoreOrderId: data.order_id,
      trackingToken: data.tracking_token,
      receiptNo: data.receipt_no,
      invoiceId: data.invoice_id,
      status: data.status || order.status || "awaiting_payment",
      paid: false,
      createdAt: new Date().toISOString(),
      statusHistory: [{ status: data.status || order.status || "awaiting_payment", at: new Date().toISOString() }],
      deliveryFee: data.delivery_fee != null ? Number(data.delivery_fee) : order.deliveryFee,
      distanceKm: data.distance_km != null ? Number(data.distance_km) : order.distanceKm
    });
    return DataAPI._putCache(saved);
  },

  loadTrack: async function (token) {
    if (!token) return null;
    const local = DataAPI.getOrder(token);
    if (!DataAPI.live()) return local;
    const { data, error } = await DataAPI._sb.rpc("slc_track_order", { p_track_token: token });
    if (error) {
      if (local) return local;
      throw new Error(error.message || "Pesanan tidak dijumpai");
    }
    const mapped = DataAPI.mapRow(data);
    if (!mapped.trackingToken) mapped.trackingToken = token;
    if (mapped.trackingToken) mapped.id = mapped.trackingToken;
    DataAPI._putCache(mapped);
    return mapped;
  },

  confirmPayment: async function (order, amount, method) {
    if (!DataAPI.live() || !order.mcoreOrderId) return order;
    const { error } = await DataAPI._sb.rpc("slc_owner_confirm_payment", {
      p_order_id: order.mcoreOrderId,
      p_amount: amount == null ? null : Number(amount),
      p_method: method || "duitnow"
    });
    if (error) throw new Error(error.message || "Gagal sahkan bayaran");
    await DataAPI.refreshOrders();
    return DataAPI.getOrder(order.id);
  },

  rejectProof: async function (order, reason) {
    if (!DataAPI.live() || !order.mcoreOrderId) return order;
    const { error } = await DataAPI._sb.rpc("slc_owner_reject_proof", {
      p_order_id: order.mcoreOrderId,
      p_reason: reason
    });
    if (error) throw new Error(error.message || "Gagal tolak bukti");
    await DataAPI.refreshOrders();
    return DataAPI.getOrder(order.id);
  },

  cancelOrder: async function (order, reason) {
    if (DataAPI.live() && order.mcoreOrderId) {
      const { error } = await DataAPI._sb.rpc("slc_owner_cancel_order", {
        p_order_id: order.mcoreOrderId,
        p_reason: reason
      });
      if (error) throw new Error(error.message || "Gagal batal pesanan");
      await DataAPI.refreshOrders();
      return DataAPI.getOrder(order.id);
    }
    order.status = "cancelled";
    order.cancelReason = reason;
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({ status: "cancelled", at: new Date().toISOString(), note: "cancelled: " + reason });
    return DataAPI._putCache(order);
  },

  /* B6: owner edits items while the order is awaiting_quote (server recalculates invoice). */
  updateItems: async function (order, items) {
    const lines = (items || []).map((it) => ({ code: slcMenuCode(it), qty: Number(it.qty) || 0, opts: it.opts || {}, note: it.note || "" }));
    if (DataAPI.live() && order.mcoreOrderId) {
      const { error } = await DataAPI._sb.rpc("slc_owner_update_items", {
        p_order_id: order.mcoreOrderId,
        p_items: lines
      });
      if (error) throw new Error(error.message || "Gagal kemaskini item");
      await DataAPI.refreshOrders();
      return DataAPI.getOrder(order.id);
    }
    if (order.status !== "awaiting_quote") throw new Error("Items can only be edited while awaiting quote");
    order.items = (items || []).map((it) => ({ id: it.id, code: it.code || slcMenuCode(it), name: it.name, qty: Number(it.qty) || 1, price: Number(it.price) || 0, opts: it.opts || {}, note: it.note || "" }));
    order.statusHistory = order.statusHistory || [];
    order.statusHistory.push({ status: order.status, at: new Date().toISOString(), note: "items_edited" });
    return DataAPI._putCache(order);
  },

  setStatus: async function (order, status, deliveryFee) {
    if (DataAPI.live() && order.mcoreOrderId) {
      const { error } = await DataAPI._sb.rpc("slc_owner_set_status", {
        p_order_id: order.mcoreOrderId,
        p_status: status || order.status,
        p_delivery_fee: deliveryFee == null ? null : Number(deliveryFee)
      });
      if (error) throw new Error(error.message || "Gagal kemaskini status");
      await DataAPI.refreshOrders();
      return DataAPI.getOrder(order.id);
    }
    order.status = status || order.status;
    if (deliveryFee != null) order.deliveryFee = deliveryFee;
    return DataAPI._putCache(order);
  },

  uploadProofLive: async function (order, prepared) {
    const token = order.trackingToken || order.id;
    const { data, error } = await DataAPI._sb.rpc("slc_begin_proof_upload", {
      p_track_token: token,
      p_filename: prepared.filename || "bukti.jpg",
      p_mime: prepared.mime,
      p_size: prepared.size || (prepared.blob && prepared.blob.size) || 0
    });
    if (error) throw new Error(error.message || "Gagal mula muat naik");
    const path = data.path;
    const up = await DataAPI._sb.storage.from("slc-payment-proofs").upload(path, prepared.blob, {
      contentType: prepared.mime,
      upsert: false
    });
    if (up.error) throw new Error(up.error.message || "Gagal muat naik fail");
    const fin = await DataAPI._sb.rpc("slc_finalize_proof_upload", {
      p_track_token: token,
      p_proof_id: data.proof_id
    });
    if (fin.error) throw new Error(fin.error.message || "Gagal sahkan muat naik");
    if (DataAPI.getSession()) await DataAPI.refreshOrders();
    else await DataAPI.loadTrack(token);
    return { id: data.proof_id, path: path, status: "pending", filename: prepared.filename, mime: prepared.mime, size: prepared.size };
  },

  signedProofUrl: async function (storagePath) {
    if (!DataAPI.live() || !storagePath || !DataAPI.getSession()) return null;
    const { data, error } = await DataAPI._sb.storage.from("slc-payment-proofs").createSignedUrl(storagePath, 3600);
    if (error) return null;
    return data && data.signedUrl;
  },

  deleteProofLive: async function (proofId) {
    if (!DataAPI.live()) return;
    const { data, error } = await DataAPI._sb.rpc("slc_owner_delete_proof", { p_proof_id: proofId });
    if (error) throw new Error(error.message || "Gagal padam bukti");
    const path = data && data.storage_path;
    if (path) {
      try { await DataAPI._sb.storage.from("slc-payment-proofs").remove([path]); }
      catch (e) { console.warn("Gagal padam fail bukti", e); }
    }
    await DataAPI.refreshOrders();
  },

  syncSettings: async function (partial) {
    if (!DataAPI.live() || !DataAPI.getSession()) return;
    /* Last-write-wins guard: menu / options / categories come from the cache only when this save edits them;
       otherwise keep what the database has now (another phone or a DB fix may have changed it). */
    const part = partial || {};
    const has = (k) => Object.prototype.hasOwnProperty.call(part, k);
    const remote = await DataAPI._remoteSettings();
    if (remote) {
      const keep = {};
      if (!has("menu") && Array.isArray(remote.menu) && remote.menu.length) keep.menu = remote.menu;
      if (!has("categories") && Array.isArray(remote.categories) && remote.categories.length) keep.categories = remote.categories;
      if (remote.options && typeof remote.options === "object") {
        keep.options = has("options") ? Object.assign({}, remote.options, part.options || {}) : remote.options;
      }
      try {
        const raw = localStorage.getItem(CONFIG.storage.settings);
        const cur = raw ? JSON.parse(raw) : {};
        localStorage.setItem(CONFIG.storage.settings, JSON.stringify(Object.assign(cur, keep)));
      } catch (e) { /* ignore */ }
    }
    const s = typeof S === "function" ? S() : CONFIG;
    const payload = {
      cafeName: s.cafeName, title: s.title, tagline: s.tagline, location: s.location,
      contactName: s.contactName, tiktok: s.tiktok, hoursNote: s.hoursNote,
      lastOrderNote: s.lastOrderNote, deliveryNote: s.deliveryNote,
      whatsappNumber: s.whatsappNumber, whatsappDisplay: s.whatsappDisplay,
      packagePrice: s.packagePrice, packageEnabled: s.packageEnabled === true,
      defaultDeliveryFee: s.defaultDeliveryFee,
      cafeAddress: s.cafeAddress, cafeLat: s.cafeLat, cafeLng: s.cafeLng,
      deliveryFee: s.deliveryFee,
      quickLocations: s.quickLocations || [],
      quickFees: (typeof quickFees === "function") ? quickFees() : (s.quickFees || []),
      blockedDates: s.blockedDates || [], maxAdvanceDays: s.maxAdvanceDays,
      cutoffHour: (typeof cutoffHour === "function") ? cutoffHour() : (s.cutoffHour != null ? s.cutoffHour : 18),
      cutoffTime: (typeof cutoffTimeValue === "function") ? cutoffTimeValue() : (s.cutoffTime || "18:00"),
      fulfilment: s.fulfilment || "delivery",
      categories: s.categories,
      slots: (typeof bookableSlots === "function" && bookableSlots().length) ? bookableSlots() : (s.slots || ((typeof CONFIG !== "undefined") ? CONFIG.slots : [])),
      options: s.options, packageProteins: s.packageProteins,
      menu: (s.menu || []).map((m) => Object.assign({}, m))
    };
    const { error } = await DataAPI._sb.from("slc_settings").update({ payload: payload, updated_at: new Date().toISOString() }).eq("tenant_id", CONFIG.mcoreTenantId);
    if (error) throw error;
    /* Sync sellable product prices/names for coded items */
    const products = payload.menu || [];
    for (const m of products) {
      if (!m.code) continue;
      await DataAPI._sb.from("products").update({
        name_en: m.nameEn || m.name, name_bm: m.name, description: m.desc || m.description || "",
        unit_price: Number(m.price) || 0, min_price: Number(m.price) || 0,
        is_active: m.active !== false, is_sellable: m.active !== false
      }).eq("tenant_id", CONFIG.mcoreTenantId).eq("code", m.code);
    }
    if (payload.packagePrice != null) {
      await DataAPI._sb.from("products").update({
        unit_price: Number(payload.packagePrice) || 0, min_price: Number(payload.packagePrice) || 0
      }).eq("tenant_id", CONFIG.mcoreTenantId).eq("code", "SLC-PKG-DAY");
    }
  },

  /* Create / update / soft-delete a sellable SLC-* product (owner session required). Returns {code}. */
  upsertProduct: async function (item) {
    if (!DataAPI.live()) return { code: (item && item.code) || "", local: true };
    if (!DataAPI.getSession()) throw new Error("Not signed in");
    const { data, error } = await DataAPI._sb.rpc("slc_owner_upsert_product", { p_item: item });
    if (error) throw new Error(error.message || "Gagal simpan produk");
    return data || {};
  },

  listCustomers: function () {
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(CONFIG.storage.customers) || "[]") || []; } catch (e) { saved = []; }
    const byPhone = {};
    saved.forEach((c) => { if (c.phone) byPhone[c.phone] = c; });
    DataAPI.listOrders().forEach((o) => {
      if (!o.phone) return;
      if (!byPhone[o.phone]) byPhone[o.phone] = { name: o.name || "", phone: o.phone, address: o.address || "" };
    });
    return Object.keys(byPhone).map((k) => byPhone[k]);
  },

  saveCustomers: function (list) {
    localStorage.setItem(CONFIG.storage.customers, JSON.stringify(list || []));
  },

  exportAll: function () {
    return {
      exportedAt: new Date().toISOString(),
      settings: (function () {
        let st = {};
        try { st = JSON.parse(localStorage.getItem(CONFIG.storage.settings) || "{}") || {}; } catch (e) { st = {}; }
        return st;
      })(),
      orders: DataAPI.listOrders(),
      customers: DataAPI.listCustomers()
    };
  },

  importAll: function (data) {
    if (!data || typeof data !== "object") throw new Error("Fail tidak sah");
    if (data.settings) {
      localStorage.setItem(CONFIG.storage.settings, JSON.stringify(data.settings));
      slcDropLegacyPinKeys();
    }
    if (data.orders) {
      DataAPI._cache = data.orders;
      DataAPI._writeLocal(data.orders);
    }
    if (data.customers) localStorage.setItem(CONFIG.storage.customers, JSON.stringify(data.customers));
  },

  getSession: function () {
    return DataAPI._session || null;
  },
  restoreSession: async function () {
    if (!DataAPI._sb) return null;
    const { data } = await DataAPI._sb.auth.getSession();
    DataAPI._session = data && data.session ? data.session : null;
    return DataAPI._session;
  },
  loginOwner: async function (email, password) {
    if (!DataAPI._sb) throw new Error("Supabase belum dikonfigurasi");
    const { data, error } = await DataAPI._sb.auth.signInWithPassword({ email: email, password: password });
    if (error) throw new Error(error.message || "Log masuk gagal");
    DataAPI._session = data.session;
    await DataAPI.refreshOrders();
    return data.session;
  },
  /* Sign out this device only: other devices / the TWA APK keep their own sessions. */
  logoutOwner: async function () {
    if (DataAPI._sb) await DataAPI._sb.auth.signOut({ scope: "local" });
    DataAPI._session = null;
  },
  /* Is the owner session still usable after an auth-looking error? Single-flight: concurrent callers share one refresh.
     "refreshed" (new token) | "dead" (refresh token definitively rejected) | "offline" (network / 5xx / other: keep the session). */
  verifySession: function () {
    if (DataAPI._verifyP) return DataAPI._verifyP;
    DataAPI._verifyP = (async function () {
      const sb = DataAPI._sb;
      if (!sb) return "offline";
      const fatal = (e) => !!e && (e.name === "AuthSessionMissingError" ||
        /^(refresh_token_not_found|refresh_token_already_used|session_not_found|session_expired|invalid_grant)$/.test(String(e.code || "")) ||
        (Number(e.status) >= 400 && Number(e.status) < 500 && /invalid refresh token|refresh token not found|already used|session.{0,20}not.{0,5}(found|exist)|invalid_grant/i.test(String(e.message || ""))));
      const alreadyUsed = (e) => /already_used|already used/i.test(String((e && e.code) || "") + " " + String((e && e.message) || ""));
      let r;
      /* supabase-js retries a 5xx / network refresh internally for up to ~30s: give up waiting after 8s ("offline"). */
      try {
        r = await Promise.race([sb.auth.refreshSession(), new Promise((res) => setTimeout(() => res({ error: { name: "SlcRefreshTimeout" } }), 8000))]);
      } catch (e) { r = { error: e }; }
      const sess = r && r.data && r.data.session;
      if (sess && !(r && r.error)) { DataAPI._session = sess; return "refreshed"; }
      const err = r && r.error;
      if (!fatal(err)) return "offline";
      if (alreadyUsed(err)) {
        /* Another tab / the auto-refresh timer may have rotated the token first: re-read before deciding. */
        let g = null;
        try { g = await sb.auth.getSession(); } catch (e) { g = null; }
        const s2 = g && g.data && g.data.session;
        if (s2 && (!s2.expires_at || s2.expires_at * 1000 > Date.now())) { DataAPI._session = s2; return "refreshed"; }
        if (g && g.error && !fatal(g.error)) return "offline";
      }
      return "dead";
    })().finally(() => { DataAPI._verifyP = null; });
    return DataAPI._verifyP;
  },
  /* Re-probe Supabase after a failed / slow boot (owner sign-in screen "Try again"). */
  recheckBackend: function () {
    if (DataAPI._backend === "mcore") return Promise.resolve("mcore");
    DataAPI._ready = null;
    return DataAPI.init();
  },

  mcore: {
    status: "wired",
    wired: true,
    tenantId: MCORE_TENANT_ID,
    mapping: {
      tenant: "public.tenants (SELERA83)",
      menu: "public.products / public.product_categories + slc_settings",
      customers: "public.customers",
      orders: "public.slc_orders + invoices + invoice_items + bookings",
      payments: "public.payments + payment_allocations",
      tracking: "slc_track_order (tracking token)"
    }
  }
};

/* PIN sign-in was removed (v88): silently drop the old keys from this device. */
function slcDropLegacyPinKeys() {
  try {
    const raw = localStorage.getItem(CONFIG.storage.settings);
    if (raw) {
      const st = JSON.parse(raw);
      if (st && typeof st === "object" && ("ownerPin" in st || "ownerPinIsPlaceholder" in st)) {
        delete st.ownerPin; delete st.ownerPinIsPlaceholder;
        localStorage.setItem(CONFIG.storage.settings, JSON.stringify(st));
      }
    }
  } catch (e) {}
  try { sessionStorage.removeItem("sl-owner-ok"); sessionStorage.removeItem("sl-pin-nag"); } catch (e) {}
}
slcDropLegacyPinKeys();

function loadOrders() { return DataAPI.listOrders(); }
function saveOrders(orders) {
  DataAPI._cache = orders || [];
  DataAPI._writeLocal(DataAPI._cache);
}

if (typeof saveSettings === "function") {
  const _saveSettings = saveSettings;
  saveSettings = function (partial) {
    const result = _saveSettings(partial);
    if (DataAPI.live() && DataAPI.getSession()) {
      DataAPI.syncSettings(partial).catch(function (err) {
        console.warn("syncSettings", err && err.message);
        if (typeof window !== "undefined" && typeof window.slcSettingsSyncFailed === "function") window.slcSettingsSyncFailed(err);
      });
    }
    return result;
  };
}
