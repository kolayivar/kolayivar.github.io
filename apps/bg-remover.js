/* Arka Plan Temizleyici / Background Remover — düz renkli arka planı kaldırır (renk + tolerans + kenardan taşma). */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var im = null, picked = null, cv = $("#bg-canvas"), cx = cv.getContext("2d", { willReadFrequently: true });
  function fit() { var m = 1600, r = Math.min(1, m / Math.max(im.naturalWidth, im.naturalHeight)); cv.width = Math.round(im.naturalWidth * r); cv.height = Math.round(im.naturalHeight * r); }
  function cornerColor(d, w, h) { // dört köşenin ortalaması
    var pts = [[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]], s = [0, 0, 0];
    pts.forEach(function (p) { var i = (p[1] * w + p[0]) * 4; s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; });
    return s.map(function (v) { return v / 4; });
  }
  function run() {
    if (!im) return;
    fit(); cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(im, 0, 0, cv.width, cv.height);
    var w = cv.width, h = cv.height, id = cx.getImageData(0, 0, w, h), d = id.data, tol = +$("#bg-tol").value, soft = +$("#bg-soft").value;
    var key = picked || cornerColor(d, w, h), flood = $("#bg-mode").value === "edge";
    function dist(i) { var a = d[i] - key[0], b = d[i + 1] - key[1], c = d[i + 2] - key[2]; return Math.sqrt(a * a + b * b + c * c); }
    var mark = new Uint8Array(w * h);
    if (flood) { // yalnızca kenarlara bağlı arka planı sil (nesnenin içindeki aynı rengi korur)
      var st = []; for (var x = 0; x < w; x++) st.push(x, (h - 1) * w + x); for (var y = 0; y < h; y++) st.push(y * w, y * w + w - 1);
      while (st.length) { var p = st.pop(); if (mark[p] || dist(p * 4) > tol + soft) continue; mark[p] = 1; var px = p % w;
        if (px > 0) st.push(p - 1); if (px < w - 1) st.push(p + 1); if (p >= w) st.push(p - w); if (p < w * (h - 1)) st.push(p + w); }
    }
    for (var p2 = 0; p2 < w * h; p2++) {
      if (flood && !mark[p2]) continue;
      var dd = dist(p2 * 4); if (dd <= tol) d[p2 * 4 + 3] = 0; else if (dd <= tol + soft) d[p2 * 4 + 3] = Math.round(255 * (dd - tol) / Math.max(1, soft));
    }
    cx.putImageData(id, 0, 0);
    $("#bg-key").style.background = "rgb(" + key.map(Math.round).join(",") + ")"; $("#bg-dl").disabled = false;
  }
  $("#bg-file").addEventListener("change", async function () { var f = this.files[0]; if (!f) return; picked = null; try { im = await K.loadImage(f); run(); } catch (e) {} });
  $("#bg-opts").addEventListener("input", run);
  cv.addEventListener("click", function (e) { // tıklanan noktadaki rengi arka plan say
    if (!im) return; var r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) * cv.width / r.width), y = Math.floor((e.clientY - r.top) * cv.height / r.height);
    var c = document.createElement("canvas"); c.width = cv.width; c.height = cv.height; var g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height);
    picked = [].slice.call(g.getImageData(x, y, 1, 1).data, 0, 3); run();
  });
  $("#bg-reset").addEventListener("click", function () { picked = null; run(); });
  $("#bg-dl").addEventListener("click", function () { cv.toBlob(function (b) { K.saveBlob(b, "arka-plansiz-kolayivar.png"); }, "image/png"); });
})();
