/* Fotoğraf Düzenleme ve Filigran / Photo Editor & Watermark */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var im = null, rot = 0, flip = false, cv = $("#pe-canvas"), cx = cv.getContext("2d");
  var F = ["br", "ct", "sat", "blur", "sep"];
  function v(id) { return +$("#pe-" + id).value; }
  function draw() {
    if (!im) return;
    var r = Math.min(1, (v("max") || 4000) / Math.max(im.naturalWidth, im.naturalHeight)), w = Math.round(im.naturalWidth * r), h = Math.round(im.naturalHeight * r);
    cv.width = rot % 180 ? h : w; cv.height = rot % 180 ? w : h;
    cx.save(); cx.filter = "brightness(" + v("br") + "%) contrast(" + v("ct") + "%) saturate(" + v("sat") + "%) blur(" + v("blur") + "px) sepia(" + v("sep") + "%)";
    cx.translate(cv.width / 2, cv.height / 2); cx.rotate(rot * Math.PI / 180); if (flip) cx.scale(-1, 1);
    cx.drawImage(im, -w / 2, -h / 2, w, h); cx.restore();
    var txt = $("#pe-wm").value.trim();
    if (txt) {
      var size = Math.max(12, Math.round(cv.width * v("wsize") / 100)), pos = $("#pe-wpos").value;
      cx.save(); cx.globalAlpha = v("wop") / 100; cx.fillStyle = $("#pe-wcol").value; cx.font = "700 " + size + "px Archivo, system-ui, sans-serif";
      cx.textBaseline = "middle"; cx.shadowColor = "rgba(0,0,0,.35)"; cx.shadowBlur = size / 8;
      if (pos === "tile") {
        cx.translate(cv.width / 2, cv.height / 2); cx.rotate(-Math.PI / 6); cx.textAlign = "center";
        var step = cx.measureText(txt).width + size * 2, diag = Math.hypot(cv.width, cv.height);
        for (var y = -diag; y < diag; y += size * 3) for (var x = -diag; x < diag; x += step) cx.fillText(txt, x, y);
      } else {
        var m = size, X = { tl: m, tr: cv.width - m, c: cv.width / 2, bl: m, br: cv.width - m }[pos], Y = { tl: m, tr: m, c: cv.height / 2, bl: cv.height - m, br: cv.height - m }[pos];
        cx.textAlign = pos === "c" ? "center" : /r$/.test(pos) ? "right" : "left"; cx.fillText(txt, X, Y);
      }
      cx.restore();
    }
    $("#pe-size").textContent = cv.width + " × " + cv.height + " px";
  }
  $("#pe-file").addEventListener("change", async function () { var f = this.files[0]; if (!f) return; try { im = await K.loadImage(f); rot = 0; flip = false; $("#pe-tools").hidden = false; draw(); } catch (e) {} });
  $("#pe-tools").addEventListener("input", draw);
  $("#pe-rot").addEventListener("click", function () { rot = (rot + 90) % 360; draw(); });
  $("#pe-flip").addEventListener("click", function () { flip = !flip; draw(); });
  $("#pe-reset").addEventListener("click", function () { [["br", 100], ["ct", 100], ["sat", 100], ["blur", 0], ["sep", 0]].forEach(function (a) { $("#pe-" + a[0]).value = a[1]; }); rot = 0; flip = false; draw(); });
  $("#pe-dl").addEventListener("click", function () {
    var t = $("#pe-fmt").value; cv.toBlob(function (b) { K.saveBlob(b, "duzenlenmis-kolayivar." + (t === "image/png" ? "png" : t === "image/webp" ? "webp" : "jpg")); }, t, .9);
  });
})();
