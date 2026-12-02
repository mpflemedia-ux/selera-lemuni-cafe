/* Payment-proof helpers: compress, IndexedDB storage, upload UI.
   Blobs stay in IndexedDB (not localStorage). Metadata is on the order. */
const PROOF_DB_NAME = "selera-lemuni-proofs";
const PROOF_STORE = "files";
const PROOF_MAX_PDF = 5 * 1024 * 1024;
const PROOF_MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const PROOF_MAX_DIM = 1600;
const PROOF_JPEG_Q = 0.8;
const PROOF_THUMB_DIM = 320;
const PROOF_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,image/heic-sequence,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif";

function newProofId() {
  const a = new Uint8Array(6);
  if (crypto && crypto.getRandomValues) crypto.getRandomValues(a);
  else for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 256);
  return "pf_" + Date.now().toString(36) + "_" + Array.from(a, (x) => x.toString(16).padStart(2, "0")).join("");
}

function isPdfFile(file) {
  const name = (file && file.name) || "";
  const type = (file && file.type) || "";
  return type === "application/pdf" || /\.pdf$/i.test(name);
}

function isImageFile(file) {
  const name = (file && file.name) || "";
  const type = (file && file.type) || "";
  return /^image\//i.test(type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(name);
}

function hasPendingProof(order) {
  return !!(order && (order.proofs || []).some((p) => p.status === "pending"));
}

function pendingProofCount(order) {
  return (order && order.proofs || []).filter((p) => p.status === "pending").length;
}

function proofMetaOnly(p) {
  if (!p) return p;
  return {
    id: p.id,
    filename: p.filename || "bukti",
    mime: p.mime || "",
    size: p.size || 0,
    width: p.width || 0,
    height: p.height || 0,
    uploadedAt: p.uploadedAt,
    status: p.status || "pending",
    rejectReason: p.rejectReason || "",
    reviewedAt: p.reviewedAt || ""
  };
}

function sanitizeOrderProofs(order) {
  if (!order || !order.proofs) return order;
  order.proofs = order.proofs.map(proofMetaOnly);
  return order;
}

function openProofDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(PROOF_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROOF_STORE)) {
        const st = db.createObjectStore(PROOF_STORE, { keyPath: "id" });
        st.createIndex("orderId", "orderId", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(typeof t === "function" ? t("idbFail") : "IndexedDB tidak dapat dibuka"));
  });
}

function idbReq(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbPutProofRecord(rec) {
  const db = await openProofDb();
  try {
    await idbReq(db.transaction(PROOF_STORE, "readwrite").objectStore(PROOF_STORE).put(rec));
  } finally {
    db.close();
  }
}

async function idbGetProofRecord(id) {
  const db = await openProofDb();
  try {
    return await idbReq(db.transaction(PROOF_STORE, "readonly").objectStore(PROOF_STORE).get(id));
  } finally {
    db.close();
  }
}

async function idbDeleteProofRecord(id) {
  const db = await openProofDb();
  try {
    await idbReq(db.transaction(PROOF_STORE, "readwrite").objectStore(PROOF_STORE).delete(id));
  } finally {
    db.close();
  }
}

async function idbListProofRecords(orderId) {
  const db = await openProofDb();
  try {
    const tx = db.transaction(PROOF_STORE, "readonly");
    const idx = tx.objectStore(PROOF_STORE).index("orderId");
    return (await idbReq(idx.getAll(orderId))) || [];
  } finally {
    db.close();
  }
}

async function loadImageElement(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const opts = { imageOrientation: "from-image" };
      return await createImageBitmap(file, opts);
    } catch (e1) {
      try { return await createImageBitmap(file); } catch (e2) { /* fall through */ }
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("format"));
      el.src = url;
    });
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function drawToCanvas(img, maxDim) {
  const w = img.width || img.naturalWidth;
  const h = img.height || img.naturalHeight;
  let tw = w, th = h;
  if (Math.max(w, h) > maxDim) {
    const s = maxDim / Math.max(w, h);
    tw = Math.max(1, Math.round(w * s));
    th = Math.max(1, Math.round(h * s));
  }
  const canvas = document.createElement("canvas");
  canvas.width = tw;
  canvas.height = th;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tw, th);
  ctx.drawImage(img, 0, 0, tw, th);
  return canvas;
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => { if (b) resolve(b); else reject(new Error(typeof t === "function" ? t("compressFail") : "Gagal mampatkan imej")); }, type, quality);
  });
}

async function compressProofFile(file) {
  if (!file) throw new Error(typeof t === "function" ? t("noFile") : "Tiada fail");
  if (isPdfFile(file)) {
    if (file.size > PROOF_MAX_PDF) throw new Error((typeof t === "function" ? t("proofPdfTooBig") : "PDF melebihi 5MB."));
    return {
      blob: file,
      thumb: null,
      mime: "application/pdf",
      filename: file.name || "bukti.pdf",
      size: file.size,
      width: 0,
      height: 0
    };
  }
  if (!isImageFile(file)) throw new Error((typeof t === "function" ? t("proofType") : "Sila pilih imej (JPG, PNG, HEIC) atau PDF."));
  let img;
  try {
    img = await loadImageElement(file);
  } catch (err) {
    if (file.size > PROOF_MAX_PDF) throw new Error((typeof t === "function" ? t("proofHeicFail") : "Format imej tidak disokong. Sila tukar ke JPG atau PDF."));
    return {
      blob: file,
      thumb: null,
      mime: file.type || "application/octet-stream",
      filename: file.name || "bukti",
      size: file.size,
      width: 0,
      height: 0,
      unreadable: true
    };
  }
  const srcW = img.width || img.naturalWidth;
  const srcH = img.height || img.naturalHeight;
  let quality = PROOF_JPEG_Q;
  let maxDim = PROOF_MAX_DIM;
  let blob = await canvasToBlob(drawToCanvas(img, maxDim), "image/jpeg", quality);
  if (blob.size > PROOF_MAX_IMAGE_BYTES) {
    quality = 0.7;
    maxDim = 1280;
    blob = await canvasToBlob(drawToCanvas(img, maxDim), "image/jpeg", quality);
  }
  if (blob.size > PROOF_MAX_IMAGE_BYTES) {
    quality = 0.6;
    maxDim = 1024;
    blob = await canvasToBlob(drawToCanvas(img, maxDim), "image/jpeg", quality);
  }
  if (blob.size > PROOF_MAX_IMAGE_BYTES) {
    if (img.close) try { img.close(); } catch (e) {}
    throw new Error((typeof t === "function" ? t("proofTooBig") : "Imej masih terlalu besar selepas dimampatkan."));
  }
  const mainCanvas = drawToCanvas(img, maxDim);
  const outW = mainCanvas.width, outH = mainCanvas.height;
  const thumbBlob = await canvasToBlob(drawToCanvas(img, PROOF_THUMB_DIM), "image/jpeg", 0.7);
  if (img.close) try { img.close(); } catch (e) {}
  const base = (file.name || "slip").replace(/\.[^.]+$/, "");
  return {
    blob: blob,
    thumb: thumbBlob,
    mime: "image/jpeg",
    filename: base + ".jpg",
    size: blob.size,
    width: outW,
    height: outH
  };
}

function markProofSubmitted(order) {
  if (!order) return order;
  if (paidStatus && paidStatus(order)) return order;
  const already = (order.statusHistory || []).some((h) => h.status === "proof_submitted" && !order._newProofFlag);
  order.status = "proof_submitted";
  order.paymentReview = "proof_submitted";
  order.statusHistory = order.statusHistory || [];
  const last = order.statusHistory[order.statusHistory.length - 1];
  if (!last || last.status !== "proof_submitted") {
    order.statusHistory.push({ status: "proof_submitted", at: new Date().toISOString() });
  }
  return order;
}

if (typeof DataAPI !== "undefined") {
  const _upsert = DataAPI.upsertOrder.bind(DataAPI);
  DataAPI.upsertOrder = function (order) {
    return _upsert(sanitizeOrderProofs(order));
  };
  const _del = DataAPI.deleteOrder.bind(DataAPI);
  DataAPI.deleteOrder = function (id) {
    const order = DataAPI.getOrder(id);
    (order && order.proofs || []).forEach((p) => { idbDeleteProofRecord(p.id).catch(() => {}); });
    return _del(id);
  };

  DataAPI.addProof = async function (orderId, preparedOrFile) {
    const order = DataAPI.getOrder(orderId);
    if (!order) throw new Error("Pesanan tidak dijumpai");
    const prepared = preparedOrFile && preparedOrFile.blob ? preparedOrFile : await compressProofFile(preparedOrFile);
    if (DataAPI.live && DataAPI.live() && (order.trackingToken || (order.id && String(order.id).length >= 16))) {
      const metaLive = await DataAPI.uploadProofLive(order, prepared);
      try { await idbPutProofRecord(Object.assign({ id: metaLive.id, orderId: orderId, blob: prepared.blob, thumb: prepared.thumb || null, mime: prepared.mime, filename: prepared.filename, size: prepared.size }, prepared, { id: metaLive.id })); } catch (e) {}
      const fresh = DataAPI.getOrder(orderId) || order;
      return Object.assign({ status: "pending" }, metaLive, { filename: prepared.filename, mime: prepared.mime, size: prepared.size });
    }
    const id = prepared.id || newProofId();
    const rec = {
      id: id,
      orderId: orderId,
      blob: prepared.blob,
      thumb: prepared.thumb || null,
      mime: prepared.mime,
      filename: prepared.filename,
      size: prepared.size,
      width: prepared.width || 0,
      height: prepared.height || 0
    };
    try {
      await idbPutProofRecord(rec);
    } catch (err) {
      throw new Error((typeof t === "function" ? t("proofStorageFail") : "Storan penuh atau gagal simpan bukti. Cuba imej lebih kecil."));
    }
    const meta = proofMetaOnly({
      id: id,
      filename: rec.filename,
      mime: rec.mime,
      size: rec.size,
      width: rec.width,
      height: rec.height,
      uploadedAt: new Date().toISOString(),
      status: "pending"
    });
    order.proofs = (order.proofs || []).concat([meta]);
    markProofSubmitted(order);
    DataAPI.upsertOrder(order);
    return meta;
  };

  DataAPI.getProof = async function (id) {
    const local = await idbGetProofRecord(id);
    if (local && local.blob) return local;
    if (DataAPI.live && DataAPI.live()) {
      const order = DataAPI.listOrders().find((o) => (o.proofs || []).some((x) => x.id === id));
      const p = order && (order.proofs || []).find((x) => x.id === id);
      if (p && p.storagePath && DataAPI.signedProofUrl) {
        const url = await DataAPI.signedProofUrl(p.storagePath);
        if (!url) return local || null;
        const res = await fetch(url);
        const blob = await res.blob();
        return { id: id, blob: blob, mime: p.mime || blob.type, filename: p.filename, size: p.size || blob.size };
      }
    }
    return local || null;
  };

  DataAPI.deleteProof = async function (orderId, proofId) {
    if (DataAPI.live && DataAPI.live() && DataAPI.deleteProofLive) {
      await DataAPI.deleteProofLive(proofId);
      try { await idbDeleteProofRecord(proofId); } catch (e) {}
      return DataAPI.getOrder(orderId);
    }
    await idbDeleteProofRecord(proofId);
    const order = DataAPI.getOrder(orderId);
    if (!order) return;
    order.proofs = (order.proofs || []).filter((p) => p.id !== proofId);
    if (order.status === "proof_submitted" && !hasPendingProof(order)) {
      order.status = "awaiting_payment";
      order.paymentReview = hasPendingProof(order) ? "proof_submitted" : "none";
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({ status: "awaiting_payment", at: new Date().toISOString() });
    }
    DataAPI.upsertOrder(order);
    return order;
  };

  DataAPI.reviewProofs = async function (orderId, action, reason, method) {
    const order = DataAPI.getOrder(orderId);
    if (!order) return null;
    if (DataAPI.live && DataAPI.live() && order.mcoreOrderId) {
      if (action === "accept") return await DataAPI.confirmPayment(order, null, method || "duitnow");
      return await DataAPI.rejectProof(order, reason || "Ditolak");
    }
    const now = new Date().toISOString();
    (order.proofs || []).forEach((p) => {
      if (p.status === "pending") {
        p.status = action === "accept" ? "accepted" : "rejected";
        p.reviewedAt = now;
        if (action === "reject") p.rejectReason = reason || "";
      }
    });
    if (action === "accept") {
      order.paymentReview = "accepted";
    } else {
      order.paymentReview = "rejected";
      order.status = "awaiting_payment";
      order.statusHistory = order.statusHistory || [];
      order.statusHistory.push({ status: "awaiting_payment", at: now, note: "proof_rejected" });
    }
    DataAPI.upsertOrder(order);
    return order;
  };

  if (DataAPI.mcore && DataAPI.mcore.mapping) {
    DataAPI.mcore.mapping.paymentProofs = "Private bucket slc-payment-proofs; path {tenant_id}/{order_id}/{proof_id}";
  }
}

function formatBytes(n) {
  n = Number(n) || 0;
  if (n < 1024) return n + " B";
  if (n < 1024 * 1024) return (n / 1024).toFixed(0) + " KB";
  return (n / (1024 * 1024)).toFixed(1) + " MB";
}

function proofStatusLabel(status) {
  if (status === "accepted") return typeof t === "function" ? t("proofAccepted") : "Diterima";
  if (status === "rejected") return typeof t === "function" ? t("proofRejected") : "Ditolak";
  return typeof t === "function" ? t("proofPending") : "Menunggu pengesahan";
}

function proofUploaderHtml(opts) {
  opts = opts || {};
  const title = opts.title != null ? opts.title : (typeof t === "function" ? t("proofTitle") : "Bukti bayaran");
  const hint = opts.hint != null ? opts.hint : (typeof t === "function" ? t("proofHint") : "");
  return '<div class="proof-box" id="' + (opts.id || "proofBox") + '">' +
    (title ? '<strong class="pay-title">' + title + "</strong>" : "") +
    (hint ? '<p class="hint" style="margin-top:0">' + hint + "</p>" : "") +
    '<div class="proof-list" data-proof-list></div>' +
    '<label class="btn-ghost proof-add">' +
      (typeof icon === "function" ? icon("camera", 16) + " " : "") +
      (typeof t === "function" ? t("proofAdd") : "Muat naik slip / resit") +
      '<input type="file" accept="' + PROOF_ACCEPT + '" multiple hidden class="proof-input" />' +
    "</label>" +
    '<p class="err" data-proof-err></p>' +
    (opts.waHint ? '<p class="hint">' + opts.waHint + "</p>" : "") +
  "</div>";
}

function proofItemHtml(p, opts) {
  opts = opts || {};
  const pending = p._local;
  const isPdf = (p.mime || "").indexOf("pdf") !== -1 || /\.pdf$/i.test(p.filename || "");
  const src = p.previewUrl || "";
  let thumb;
  if (isPdf) {
    thumb = '<div class="proof-thumb is-pdf">' + (typeof icon === "function" ? icon("receipt", 22) : "PDF") + "</div>";
  } else if (src) {
    thumb = '<img class="proof-thumb" alt="" src="' + src + '" />';
  } else if (p.id) {
    thumb = '<img class="proof-thumb" alt="" data-proof-thumb="' + p.id + '" src="" />';
  } else {
    thumb = '<div class="proof-thumb is-pdf">' + (typeof icon === "function" ? icon("receipt", 22) : "PDF") + "</div>";
  }
  const st = p.status ? '<span class="spill ' + (p.status === "accepted" ? "ok" : p.status === "rejected" ? "warn" : "amber") + '">' + escapeHtml(proofStatusLabel(p.status)) + "</span>" : "";
  const reason = p.status === "rejected" && p.rejectReason ? '<div class="hint">' + escapeHtml((typeof t === "function" ? t("proofRejectReason") : "Sebab") + ": " + p.rejectReason) + "</div>" : "";
  const actions = [];
  if (!pending && p.id) {
    actions.push('<button type="button" class="btn-ghost proof-mini" data-view-proof="' + p.id + '">' + (typeof t === "function" ? t("proofView") : "Lihat") + "</button>");
    actions.push('<button type="button" class="btn-ghost proof-mini" data-dl-proof="' + p.id + '">' + (typeof t === "function" ? t("proofDownload") : "Muat turun") + "</button>");
  }
  if (opts.canRemove !== false) {
    const key = pending ? p._local : p.id;
    const attr = pending || opts.local ? "data-remove-proof" : "data-del-proof";
    actions.push('<button type="button" class="btn-ghost proof-mini" ' + attr + '="' + escapeHtml(String(key)) + '">' + (typeof t === "function" ? t("proofRemove") : "Buang") + "</button>");
  }
  return '<div class="proof-item" data-proof-id="' + escapeHtml(String(p.id || p._local || "")) + '">' +
    thumb +
    '<div class="proof-meta"><div class="nm">' + escapeHtml(p.filename || "bukti") + "</div>" +
    '<div class="hint">' + formatBytes(p.size) + (p.width ? " · " + p.width + "×" + p.height : "") + "</div>" +
    st + reason +
    (actions.length ? '<div class="proof-actions">' + actions.join("") + "</div>" : "") +
    "</div></div>";
}

function renderProofList(box, items, opts) {
  const list = box.querySelector("[data-proof-list]");
  if (!list) return;
  list.innerHTML = items.length
    ? items.map((p) => proofItemHtml(p, opts)).join("")
    : '<p class="hint">' + (typeof t === "function" ? t("proofEmpty") : "") + "</p>";
}

async function hydrateProofThumbs(root) {
  if (!root) return;
  const els = root.querySelectorAll("[data-proof-thumb]");
  for (let i = 0; i < els.length; i++) {
    const el = els[i];
    const id = el.getAttribute("data-proof-thumb");
    try {
      const rec = await DataAPI.getProof(id);
      const blob = (rec && (rec.thumb || rec.blob)) || null;
      if (blob && /^image\//.test(rec.mime || "") || (blob && rec.thumb)) {
        const use = rec.thumb || rec.blob;
        if (use && /^image\//.test(use.type || rec.mime || "image/jpeg")) {
          el.src = URL.createObjectURL(use);
        }
      }
    } catch (e) { /* leave placeholder */ }
  }
}

function ensureProofViewer() {
  if (document.getElementById("proofViewer")) return document.getElementById("proofViewer");
  const el = document.createElement("div");
  el.id = "proofViewer";
  el.className = "modal";
  el.innerHTML = '<div class="modal-box proof-viewer-box"><button type="button" class="icon-btn proof-viewer-close" aria-label="Tutup">✕</button><div class="proof-viewer-body"></div><a class="btn-ghost" id="proofViewerDl" download style="margin-top:10px;width:100%;justify-content:center">Muat turun</a></div>';
  document.body.appendChild(el);
  el.addEventListener("click", (e) => {
    if (e.target === el || e.target.closest(".proof-viewer-close")) closeProofViewer();
  });
  return el;
}

function closeProofViewer() {
  const el = document.getElementById("proofViewer");
  if (!el) return;
  el.classList.remove("open");
  const body = el.querySelector(".proof-viewer-body");
  const prev = body && body.querySelector("img,iframe,embed");
  if (prev && prev.src && prev.src.indexOf("blob:") === 0) URL.revokeObjectURL(prev.src);
  if (body) body.innerHTML = "";
}

async function openProofViewer(proofId) {
  const rec = await DataAPI.getProof(proofId);
  if (!rec || !rec.blob) return;
  const el = ensureProofViewer();
  const body = el.querySelector(".proof-viewer-body");
  const url = URL.createObjectURL(rec.blob);
  const isPdf = (rec.mime || "").indexOf("pdf") !== -1;
  if (isPdf) {
    body.innerHTML = '<iframe class="proof-frame" src="' + url + '" title="' + escapeHtml(rec.filename || "PDF") + '"></iframe>';
  } else {
    body.innerHTML = '<img class="proof-full" src="' + url + '" alt="' + escapeHtml(rec.filename || "Bukti") + '" />';
  }
  const dl = el.querySelector("#proofViewerDl");
  dl.href = url;
  dl.setAttribute("download", rec.filename || "bukti");
  dl.textContent = (typeof t === "function" ? t("proofDownload") : "Muat turun");
  el.classList.add("open");
}

async function downloadProof(proofId) {
  const rec = await DataAPI.getProof(proofId);
  if (!rec || !rec.blob) return;
  const url = URL.createObjectURL(rec.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = rec.filename || "bukti";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function bindProofUploader(box, state) {
  if (!box || box.dataset.proofBound === "1") return;
  box.dataset.proofBound = "1";
  const input = box.querySelector(".proof-input");
  const errEl = box.querySelector("[data-proof-err]");
  const showErr = (msg) => {
    if (!errEl) return;
    if (msg) { errEl.textContent = msg; errEl.classList.add("show"); }
    else { errEl.textContent = ""; errEl.classList.remove("show"); }
  };
  const refresh = () => {
    renderProofList(box, state.items || [], { canRemove: true });
    if (state.onChange) state.onChange(state.items || []);
  };
  if (input) {
    input.addEventListener("change", async () => {
      showErr("");
      const files = Array.from(input.files || []);
      input.value = "";
      for (let i = 0; i < files.length; i++) {
        try {
          const prepared = await compressProofFile(files[i]);
          prepared.id = newProofId();
          prepared._local = prepared.id;
          prepared.previewUrl = prepared.thumb || (prepared.mime || "").indexOf("pdf") !== -1 ? (prepared.thumb ? URL.createObjectURL(prepared.thumb) : "") : URL.createObjectURL(prepared.blob);
          if (!prepared.previewUrl && prepared.blob && (prepared.mime || "").indexOf("image") === 0) {
            prepared.previewUrl = URL.createObjectURL(prepared.blob);
          }
          state.items = (state.items || []).concat([prepared]);
        } catch (err) {
          showErr(err.message || String(err));
        }
      }
      refresh();
    });
  }
  box.addEventListener("click", (e) => {
    const rm = e.target.closest("[data-remove-proof]");
    if (rm) {
      const id = rm.getAttribute("data-remove-proof");
      const item = (state.items || []).find((p) => p.id === id || p._local === id);
      if (item && item.previewUrl && String(item.previewUrl).indexOf("blob:") === 0) URL.revokeObjectURL(item.previewUrl);
      state.items = (state.items || []).filter((p) => p.id !== id && p._local !== id);
      refresh();
    }
  });
  refresh();
}

async function attachPendingProofs(orderId, items) {
  const saved = [];
  for (let i = 0; i < (items || []).length; i++) {
    const p = items[i];
    const meta = await DataAPI.addProof(orderId, p);
    saved.push(meta);
    if (p.previewUrl && String(p.previewUrl).indexOf("blob:") === 0) URL.revokeObjectURL(p.previewUrl);
  }
  return saved;
}
