/* Belge Tarayıcı ve Sayfa Düzeltici / Document Scanner — fotoğrafları düzeltip tek PDF yapar (pdf-lib). */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var T = EN ? { rot: "Rotate", del: "Remove", up: "Move up", page: "Page", none: "Add photos of your pages with the camera or from your gallery.", done: "PDF ready" }
    : { rot: "Döndür", del: "Kaldır", up: "Yukarı taşı", page: "Sayfa", none: "Sayfalarının fotoğrafını kamerayla çek ya da galeriden ekle.", done: "PDF hazır" };
  var pages = []; // {im, rot, crop}
  function process(p, maxSide) {
    var im = p.im, w = im.naturalWidth, h = im.naturalHeight, cr = p.crop / 100;
    var sx = w * cr, sy = h * cr, sw = w - 2 * sx, sh = h - 2 * sy, r = Math.min(1, maxSide / Math.max(sw, sh));
    var rw = Math.round(sw * r), rh = Math.round(sh * r), rot = p.rot % 360, c = document.createElement("canvas");
    c.width = rot % 180 ? rh : rw; c.height = rot % 180 ? rw : rh;
    var x = c.getContext("2d"), mode = $("#ds-mode").value;
    x.filter = mode === "bw" ? "grayscale(1) contrast(1.9) brightness(1.15)" : mode === "gray" ? "grayscale(1) contrast(1.25) brightness(1.05)" : mode === "color" ? "contrast(1.15) brightness(1.05) saturate(1.1)" : "none";
    x.translate(c.width / 2, c.height / 2); x.rotate(rot * Math.PI / 180);
    x.drawImage(im, sx, sy, sw, sh, -rw / 2, -rh / 2, rw, rh);
    return c;
  }
  function render() {
    $("#ds-list").innerHTML = pages.length ? pages.map(function (p, i) {
      var c = process(p, 320);
      return '<li class="ds-item"><img src="' + c.toDataURL("image/jpeg", .7) + '" alt="' + T.page + " " + (i + 1) + '"><div class="ds-ctl"><b>' + T.page + " " + (i + 1) + '</b>' +
        '<label>' + (EN ? "Trim edges" : "Kenar kırp") + ' <input type="range" min="0" max="20" value="' + p.crop + '" data-crop="' + i + '"></label>' +
        '<button type="button" class="btn ghost sm" data-rot="' + i + '">↻ ' + T.rot + "</button>" + (i ? '<button type="button" class="btn ghost sm" data-up="' + i + '">↑ ' + T.up + "</button>" : "") +
        '<button type="button" class="btn ghost sm" data-del="' + i + '">' + T.del + "</button></div></li>";
    }).join("") : '<li class="kv-empty">' + T.none + "</li>";
    $("#ds-make").disabled = !pages.length;
  }
  $("#ds-file").addEventListener("change", async function () {
    for (var f of this.files) { if (!/^image\//.test(f.type)) continue; try { pages.push({ im: await K.loadImage(f), rot: 0, crop: 0 }); } catch (e) {} }
    this.value = ""; render();
  });
  $("#ds-list").addEventListener("click", function (e) {
    var t = e.target, i;
    if ((i = t.getAttribute("data-rot")) != null) pages[+i].rot += 90;
    else if ((i = t.getAttribute("data-del")) != null) pages.splice(+i, 1);
    else if ((i = t.getAttribute("data-up")) != null) { var p = pages.splice(+i, 1)[0]; pages.splice(+i - 1, 0, p); }
    else return;
    render();
  });
  $("#ds-list").addEventListener("change", function (e) { var i = e.target.getAttribute("data-crop"); if (i != null) { pages[+i].crop = +e.target.value; render(); } });
  $("#ds-mode").addEventListener("change", render);
  $("#ds-make").addEventListener("click", async function () {
    var doc = await PDFLib.PDFDocument.create(), A4 = [595.28, 841.89];
    for (var p of pages) {
      var c = process(p, 2000), b = await K.toBlob(c, "image/jpeg", .82), img = await doc.embedJpg(await b.arrayBuffer());
      var land = c.width > c.height, W = land ? A4[1] : A4[0], H = land ? A4[0] : A4[1], s = Math.min((W - 36) / c.width, (H - 36) / c.height);
      doc.addPage([W, H]).drawImage(img, { x: (W - c.width * s) / 2, y: (H - c.height * s) / 2, width: c.width * s, height: c.height * s });
    }
    var out = new Blob([await doc.save()], { type: "application/pdf" });
    K.saveBlob(out, (EN ? "scan-" : "tarama-") + K.today() + ".pdf"); $("#ds-msg").textContent = T.done + " · " + K.fmtBytes(out.size);
  });
  render();
})();
