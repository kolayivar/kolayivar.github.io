/* PDF Sıkıştırma / Compress PDF — sayfaları JPEG olarak yeniden oluşturur (pdf.js + pdf-lib, tarayıcıda). */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var T = EN ? { page: "Page", of: "of", done: "Done", bigger: "The compressed file is not smaller than the original, so there is nothing to gain. Keep the original or try a lower quality.", err: "This PDF could not be opened. It may be password-protected or damaged.", big: "Files over 150 MB may freeze the browser on phones." }
    : { page: "Sayfa", of: "/", done: "Tamamlandı", bigger: "Sıkıştırılmış dosya orijinalden küçük değil; kazanç yok. Orijinali kullan ya da daha düşük kalite dene.", err: "Bu PDF açılamadı. Parola korumalı ya da bozuk olabilir.", big: "150 MB üzerindeki dosyalar telefonlarda tarayıcıyı kilitleyebilir." };
  var file = null, out = null;
  function lib() { var P = window.pdfjsLib || window["pdfjs-dist/build/pdf"]; P.GlobalWorkerOptions.workerSrc = "/lib/pdf.worker.js"; return P; }
  $("#pc-file").addEventListener("change", function () { file = this.files[0] || null; $("#pc-msg").textContent = file && file.size > 150 * 1048576 ? T.big : ""; $("#pc-go").disabled = !file; $("#pc-res").innerHTML = ""; });
  $("#pc-go").addEventListener("click", async function () {
    if (!file) return;
    var btn = this; btn.disabled = true;
    var dpi = +$("#pc-dpi").value, q = +$("#pc-q").value / 100, gray = $("#pc-gray").checked, bar = $("#pc-bar");
    try {
      var src = await lib().getDocument({ isEvalSupported: false, data: new Uint8Array(await file.arrayBuffer()) }).promise;
      var doc = await PDFLib.PDFDocument.create(), n = src.numPages; bar.hidden = false; bar.max = n;
      for (var i = 1; i <= n; i++) {
        $("#pc-msg").textContent = T.page + " " + i + " " + T.of + " " + n; bar.value = i - 1;
        var pg = await src.getPage(i), vp1 = pg.getViewport({ scale: 1 }), vp = pg.getViewport({ scale: dpi / 72 });
        var c = document.createElement("canvas"); c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        var x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
        await pg.render({ canvasContext: x, viewport: vp }).promise;
        if (gray) { x.filter = "grayscale(1)"; x.drawImage(c, 0, 0); }
        var b = await K.toBlob(c, "image/jpeg", q), img = await doc.embedJpg(await b.arrayBuffer());
        doc.addPage([vp1.width, vp1.height]).drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        c.width = c.height = 0; pg.cleanup();
      }
      bar.value = n;
      out = new Blob([await doc.save()], { type: "application/pdf" });
      var pct = Math.round((1 - out.size / file.size) * 100);
      $("#pc-res").innerHTML = '<p class="kv-kpis"><span><b>' + K.fmtBytes(file.size) + "</b> " + (EN ? "original" : "orijinal") + "</span><span><b>" + K.fmtBytes(out.size) + "</b> " + (EN ? "compressed" : "sıkıştırılmış") + "</span>" + (pct > 0 ? "<span><b>" + K.pct(pct) + "</b> " + (EN ? "smaller" : "küçük") + "</span>" : "") + "</p>" +
        (pct > 0 ? '<button type="button" class="btn" id="pc-dl">' + (EN ? "Download PDF" : "PDF'i indir") + "</button>" : '<p class="warn">' + T.bigger + "</p>");
      var dl = $("#pc-dl"); if (dl) dl.onclick = function () { K.saveBlob(out, file.name.replace(/\.pdf$/i, "") + "-sikistirilmis.pdf"); };
      $("#pc-msg").textContent = T.done;
    } catch (e) { $("#pc-msg").textContent = T.err; }
    btn.disabled = false; bar.hidden = true;
  });
  $("#pc-q").addEventListener("input", function () { $("#pc-qv").textContent = this.value; });
})();
