/* Fotoğraf ve PDF'den Yazı Okuma (OCR) — tesseract.js (Apache-2.0) tarayıcıda çalışır. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var T = EN ? { load: "Loading the OCR engine (first time ~10–15 MB, then cached)…", rec: "Reading text", page: "page", err: "Text could not be read. Check your connection for the first download, or try a sharper image.", none: "No text was found.", net: "The OCR engine could not be downloaded. It needs an internet connection the first time." }
    : { load: "Yazı tanıma motoru yükleniyor (ilk seferde ~10–15 MB, sonra önbellekten)…", rec: "Yazı okunuyor", page: "sayfa", err: "Yazı okunamadı. İlk indirme için bağlantını kontrol et ya da daha net bir görsel dene.", none: "Yazı bulunamadı.", net: "Yazı tanıma motoru indirilemedi. İlk kullanımda internet bağlantısı gerekir." };
  var CDN = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
  function loadLib() {
    if (window.Tesseract) return Promise.resolve();
    return new Promise(function (res, rej) { var s = document.createElement("script"); s.src = CDN; s.crossOrigin = "anonymous"; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  }
  async function images(file) {
    if (file.type !== "application/pdf") return [file];
    var P = window.pdfjsLib || window["pdfjs-dist/build/pdf"]; P.GlobalWorkerOptions.workerSrc = "/lib/pdf.worker.js";
    var src = await P.getDocument({ isEvalSupported: false, data: new Uint8Array(await file.arrayBuffer()) }).promise, out = [], n = Math.min(src.numPages, 20);
    for (var i = 1; i <= n; i++) {
      var pg = await src.getPage(i), vp = pg.getViewport({ scale: 2 }), c = document.createElement("canvas"); c.width = vp.width; c.height = vp.height;
      await pg.render({ canvasContext: c.getContext("2d"), viewport: vp }).promise; out.push(c);
    }
    return out;
  }
  $("#ocr-go").addEventListener("click", async function () {
    var f = $("#ocr-file").files[0]; if (!f) return;
    var btn = this, msg = $("#ocr-msg"), bar = $("#ocr-bar"); btn.disabled = true; $("#ocr-out").value = "";
    try {
      msg.textContent = T.load; await loadLib();
      var worker = await Tesseract.createWorker($("#ocr-lang").value, 1, { logger: function (m) { if (m.status === "recognizing text") { bar.hidden = false; bar.value = m.progress; } } });
      var imgs = await images(f), text = [];
      for (var i = 0; i < imgs.length; i++) {
        msg.textContent = T.rec + (imgs.length > 1 ? " (" + (i + 1) + "/" + imgs.length + " " + T.page + ")" : "") + "…";
        var r = await worker.recognize(imgs[i]); text.push(r.data.text.trim());
      }
      await worker.terminate();
      var all = text.join("\n\n").trim(); $("#ocr-out").value = all; msg.textContent = all ? (EN ? "Done. Check the result: OCR can misread characters." : "Tamamlandı. Sonucu kontrol et: OCR bazı karakterleri yanlış okuyabilir.") : T.none;
    } catch (e) { msg.textContent = window.Tesseract ? T.err : T.net; }
    btn.disabled = false; bar.hidden = true;
  });
  $("#ocr-file").addEventListener("change", function () { $("#ocr-go").disabled = !this.files[0]; });
  $("#ocr-copy").addEventListener("click", function () { K.copy($("#ocr-out").value, $("#ocr-msg")); });
  $("#ocr-txt").addEventListener("click", function () { K.saveBlob(new Blob([$("#ocr-out").value], { type: "text/plain;charset=utf-8" }), "metin-kolayivar.txt"); });
})();
