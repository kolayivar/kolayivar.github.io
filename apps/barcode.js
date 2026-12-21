/* Barkod Oluşturucu ve Okuyucu / Barcode Generator & Reader — Code 128 ve EAN-13 (kendi kodlayıcımız), okuma: BarcodeDetector. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var C128 = ["212222","222122","222221","121223","121322","131222","122213","122312","132212","221213","221312","231212","112232","122132","122231","113222","123122","123221","223211","221132","221231","213212","223112","312131","311222","321122","321221","312212","322112","322211","212123","212321","232121","111323","131123","131321","112313","132113","132311","211313","231113","231311","112133","112331","132131","113123","113321","133121","313121","211331","231131","213113","213311","213131","311123","311321","331121","312113","312311","332111","314111","221411","431111","111224","111422","121124","121421","141122","141221","112214","112412","122114","122411","142112","142211","241211","221114","413111","241112","134111","111242","121142","121241","114212","124112","124211","411212","421112","421211","212141","214121","412121","111143","111341","131141","114113","114311","411113","411311","113141","114131","311141","411131","211412","211214","211232","2331112"];
  function code128(s) {
    if (!/^[\x20-\x7e]*$/.test(s) || !s) return null;
    var codes = [104].concat(s.split("").map(function (c) { return c.charCodeAt(0) - 32; })), sum = 104;
    for (var i = 1; i < codes.length; i++) sum += codes[i] * i;
    codes.push(sum % 103, 106);
    return codes.map(function (c) { return C128[c]; }).join("");
  }
  var L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"], PAR = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];
  function ean13(s) {
    s = s.replace(/\D/g, ""); if (s.length !== 12 && s.length !== 13) return null;
    var d = s.slice(0, 12).split("").map(Number), ch = (10 - d.reduce(function (a, n, i) { return a + n * (i % 2 ? 3 : 1); }, 0) % 10) % 10;
    if (s.length === 13 && +s[12] !== ch) return { err: true, ch: ch };
    d.push(ch);
    var bits = "101", p = PAR[d[0]];
    for (var i = 1; i < 7; i++) { var l = L[d[i]]; bits += p[i - 1] === "L" ? l : l.split("").reverse().map(function (b) { return b === "1" ? "0" : "1"; }).join(""); }
    bits += "01010";
    for (i = 7; i < 13; i++) bits += L[d[i]].split("").map(function (b) { return b === "1" ? "0" : "1"; }).join("");
    return { bits: bits + "101", text: d.join("") };
  }
  var last = null;
  function draw() {
    var t = $("#bc-type").value, val = $("#bc-val").value.trim(), h = 80, m = 10, mod = 2, rects = "", x = m, w;
    $("#bc-msg").textContent = "";
    if (t === "c128") {
      var pat = code128(val);
      if (!pat) { $("#bc-out").innerHTML = ""; last = null; $("#bc-msg").textContent = val ? (EN ? "Code 128 supports standard keyboard characters (no Turkish letters)." : "Code 128 yalnızca standart klavye karakterlerini destekler (Türkçe harf olmadan).") : ""; return; }
      for (var i = 0; i < pat.length; i++) { var wd = +pat[i] * mod; if (i % 2 === 0) rects += '<rect x="' + x + '" y="' + m + '" width="' + wd + '" height="' + h + '"/>'; x += wd; }
      w = x + m;
    } else {
      var e = ean13(val);
      if (!e || e.err) { $("#bc-out").innerHTML = ""; last = null; $("#bc-msg").textContent = e && e.err ? (EN ? "Check digit should be " : "Kontrol basamağı ") + e.ch + (EN ? "." : " olmalı.") : (val ? (EN ? "EAN-13 needs 12 or 13 digits." : "EAN-13 için 12 ya da 13 rakam gir.") : ""); return; }
      for (i = 0; i < e.bits.length; i++) { if (e.bits[i] === "1") rects += '<rect x="' + x + '" y="' + m + '" width="' + mod + '" height="' + h + '"/>'; x += mod; }
      w = x + m; val = e.text;
    }
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + " " + (h + m * 2 + 18) + '" width="' + w * 2 + '"><rect width="100%" height="100%" fill="#fff"/><g fill="#000">' + rects + '</g><text x="' + w / 2 + '" y="' + (h + m + 15) + '" font-family="monospace" font-size="14" text-anchor="middle">' + K.esc(val) + "</text></svg>";
    last = svg; $("#bc-out").innerHTML = svg;
  }
  $("#bc-form").addEventListener("input", draw); $("#bc-form").addEventListener("submit", function (e) { e.preventDefault(); });
  $("#bc-svg").addEventListener("click", function () { if (last) K.saveBlob(new Blob([last], { type: "image/svg+xml" }), "barkod-kolayivar.svg"); });
  $("#bc-png").addEventListener("click", function () {
    if (!last) return; var im = new Image();
    im.onload = function () { var c = document.createElement("canvas"); c.width = im.width * 2; c.height = im.height * 2; c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); c.toBlob(function (b) { K.saveBlob(b, "barkod-kolayivar.png"); }); };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(last);
  });
  /* Okuyucu: tarayıcının yerleşik BarcodeDetector'ı (Chrome/Edge Android ve bazı masaüstü). Yoksa dürüstçe söyler. */
  var has = "BarcodeDetector" in window;
  $("#bc-support").textContent = has ? (EN ? "Your browser can read barcodes and QR codes." : "Tarayıcın barkod ve QR kod okuyabiliyor.") : (EN ? "Your browser has no built-in barcode reader (common on Firefox and iPhone). Generating still works; to read codes, try Chrome on Android." : "Tarayıcında yerleşik barkod okuyucu yok (Firefox ve iPhone'da yaygın). Oluşturma yine çalışır; okumak için Android'de Chrome'u dene.");
  $("#bc-read").disabled = !has;
  $("#bc-read").addEventListener("change", async function () {
    var f = this.files[0]; if (!f || !has) return;
    try {
      var det = new BarcodeDetector(), bmp = await createImageBitmap(f), r = await det.detect(bmp);
      $("#bc-result").innerHTML = r.length ? r.map(function (x) { return "<li><b>" + K.esc(x.rawValue) + "</b> <small>(" + x.format + ")</small></li>"; }).join("") : "<li>" + (EN ? "No code found. Try a sharper, closer photo." : "Kod bulunamadı. Daha net ve yakın bir fotoğraf dene.") + "</li>";
    } catch (e) { $("#bc-result").innerHTML = "<li>" + (EN ? "The image could not be read." : "Görsel okunamadı.") + "</li>"; }
  });
  draw();
})();
