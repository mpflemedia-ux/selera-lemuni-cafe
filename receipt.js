/* Shared receipt view (owner Resit page + customer track link).
   Paper markup comes from receiptPaperHtml() in ui.js; this file only adds the
   toolbar (back / PNG / PDF / share) and its handlers. opts.onSmall (owner only)
   adds "Cetak resit kecil"; the customer track page does not pass it. */
(function () {
  if (window.ReceiptView) return;

  function mount(el, order, opts) {
    opts = opts || {};
    if (!el) return;
    if (!order) { el.innerHTML = '<p class="hint">' + t("orderNotFound") + "</p>"; return; }
    if (typeof applyPrintPage === "function") applyPrintPage("a4");
    setPrintName(docFileName(order, "a4"));
    const shareText = t("shareReceiptLead") + " " + (order.receiptNo || "") + " — " + S().cafeName + "\n" + (order.name || "") + "\n" + t("total") + ": " + money(orderTotal(order));
    el.innerHTML = '<div class="no-print r-toolbar">' +
      (opts.onBack ? '<button type="button" class="btn-ghost" data-rv="back">← ' + t("back") + "</button>" : "") +
      '<button type="button" class="btn-dark" data-rv="png">' + t("downloadPng") + "</button>" +
      '<button type="button" class="btn-ghost" data-rv="pdf">' + t("printPdf") + "</button>" +
      (opts.share === false ? "" : '<button type="button" class="btn-wa" data-rv="share" style="width:auto;margin:0">' + t("shareWa") + "</button>") +
      (opts.onSmall ? '<button type="button" class="btn-ghost" data-rv="small">' + t("printSmall") + "</button>" : "") +
      "</div>" +
      receiptPaperHtml(order);
    const paper = () => el.querySelector("#receiptPaper");
    const on = (k, fn) => { const b = el.querySelector('[data-rv="' + k + '"]'); if (b) b.onclick = fn; };
    on("back", () => opts.onBack());
    on("small", () => opts.onSmall(order));
    on("pdf", () => {
      if (typeof applyPrintPage === "function") applyPrintPage("a4");
      printAs(docFileName(order, "a4"));
    });
    on("png", async () => {
      try {
        const canvas = await receiptPaperCanvas(paper(), "a4");
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = docFileName(order, "a4") + ".png";
        a.click();
      } catch (err) { printAs(docFileName(order, "a4")); }
    });
    on("share", async () => {
      try {
        const shared = await sharePaperFile(order, paper(), "a4");
        if (shared) return;
      } catch (err) {}
      window.open(buildWhatsAppUrl(order.phone, shareText), "_blank", "noopener");
    });
  }

  window.ReceiptView = { mount: mount };
})();
