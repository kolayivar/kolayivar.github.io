/* Görsel Sıkıştırma ve Boyutlandırma / Image Compressor & Resizer — tamamen tarayıcıda. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var T = EN ? { drop: "Choose images", n: "images", orig: "Original", now: "Result", save: "saved", bigger: "The result is larger than the original; try a lower quality or JPEG/WebP.", dl: "Download", all: "Download all (ZIP)", err: "This file could not be read as an image.", busy: "Working…" }
    : { drop: "Görsel seç", n: "görsel", orig: "Orijinal", now: "Sonuç", save: "küçüldü", bigger: "Sonuç orijinalden büyük; kaliteyi düşürmeyi ya da JPEG/WebP seçmeyi dene.", dl: "İndir", all: "Tümünü indir (ZIP)", err: "Bu dosya görsel olarak okunamadı.", busy: "İşleniyor…" };
  var files = [], results = [];
  function ext(type) { return type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg"; }
  async function run() {
    if (!files.length) return;
    var type = $("#ic-format").value, q = +$("#ic-q").value / 100, maxW = Math.round(K.num($("#ic-w").value)) || 0, maxH = Math.round(K.num($("#ic-h").value)) || 0;
    $("#ic-msg").textContent = T.busy; results = [];
    var out = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      try {
        var im = await K.loadImage(f), w = im.naturalWidth, h = im.naturalHeight, r = 1;
        if (maxW && w > maxW) r = Math.min(r, maxW / w);
        if (maxH && h > maxH) r = Math.min(r, maxH / h);
        var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
        var x = c.getContext("2d");
        if (type === "image/jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); }
        x.imageSmoothingQuality = "high"; x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(im.src);
        var b = await K.toBlob(c, type, q), name = f.name.replace(/\.[^.]+$/, "") + "-kolayivar." + ext(type);
        results.push({ b: b, name: name });
        var pct = Math.round((1 - b.size / f.size) * 100);
        out.push('<li><img src="' + URL.createObjectURL(b) + '" alt="" width="64" height="64"><span><b>' + K.esc(f.name) + "</b><small>" + w + "×" + h + " → " + c.width + "×" + c.height + " · " + T.orig + " " + K.fmtBytes(f.size) + " → " + T.now + " " + K.fmtBytes(b.size) +
          (pct > 0 ? ' · <em class="ok">' + K.pct(pct) + " " + T.save + "</em>" : ' · <em class="warn">' + T.bigger + "</em>") + '</small></span><button type="button" class="btn ghost sm" data-i="' + (results.length - 1) + '">' + T.dl + "</button></li>");
      } catch (e) { out.push("<li><span><b>" + K.esc(f.name) + "</b><small>" + T.err + "</small></span></li>"); }
    }
    $("#ic-list").innerHTML = out.join(""); $("#ic-msg").textContent = "";
    $("#ic-all").hidden = results.length < 2;
  }
  $("#ic-file").addEventListener("change", function () { files = [].slice.call(this.files).filter(function (f) { return /^image\//.test(f.type); }); $("#ic-count").textContent = files.length ? files.length + " " + T.n : ""; run(); });
  $("#ic-opts").addEventListener("change", run);
  $("#ic-q").addEventListener("input", function () { $("#ic-qv").textContent = this.value; });
  $("#ic-list").addEventListener("click", function (e) { var i = e.target.getAttribute("data-i"); if (i != null) K.saveBlob(results[+i].b, results[+i].name); });
  $("#ic-all").addEventListener("click", async function () {
    var z = new JSZip(); results.forEach(function (r) { z.file(r.name, r.b); });
    K.saveBlob(await z.generateAsync({ type: "blob" }), EN ? "images-kolayivar.zip" : "gorseller-kolayivar.zip");
  });
})();
