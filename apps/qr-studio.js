/* QR Kod Stüdyosu / QR Code Studio — qrcode-generator (MIT) ile tarayıcıda üretir. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var T = EN ? { long: "Too much text for a QR code. Shorten it or lower the error correction level.", empty: "Enter something to encode." } : { long: "Bu metin QR kod için fazla uzun. Kısalt ya da hata düzeltme seviyesini düşür.", empty: "Kodlanacak bir içerik gir." };
  function payload() {
    var t = $("#qr-type").value, v = function (id) { return ($("#" + id).value || "").trim(); };
    var esc = function (s) { return s.replace(/([\\;,:"])/g, "\\$1"); };
    if (t === "url" || t === "text") return v("qr-text");
    if (t === "wifi") return v("qr-ssid") ? "WIFI:T:" + $("#qr-sec").value + ";S:" + esc(v("qr-ssid")) + ";P:" + esc(v("qr-pass")) + ";" + ($("#qr-hidden").checked ? "H:true;" : "") + ";" : "";
    if (t === "tel") return v("qr-phone") ? "tel:" + v("qr-phone").replace(/[^\d+]/g, "") : "";
    if (t === "sms") return v("qr-phone") ? "SMSTO:" + v("qr-phone").replace(/[^\d+]/g, "") + ":" + v("qr-msg") : "";
    if (t === "mail") return v("qr-email") ? "mailto:" + v("qr-email") + (v("qr-subj") ? "?subject=" + encodeURIComponent(v("qr-subj")) : "") : "";
    if (t === "vcard") return v("qr-name") ? "BEGIN:VCARD\nVERSION:3.0\nFN:" + v("qr-name") + "\n" + (v("qr-phone") ? "TEL:" + v("qr-phone") + "\n" : "") + (v("qr-email") ? "EMAIL:" + v("qr-email") + "\n" : "") + (v("qr-org") ? "ORG:" + v("qr-org") + "\n" : "") + "END:VCARD" : "";
    return "";
  }
  function show() {
    var t = $("#qr-type").value;
    [].forEach.call(document.querySelectorAll("[data-for]"), function (el) { el.hidden = el.getAttribute("data-for").split(" ").indexOf(t) < 0; });
    draw();
  }
  var last = null;
  function draw() {
    var data = payload(), box = $("#qr-out");
    if (!data) { box.innerHTML = '<p class="kv-empty">' + T.empty + "</p>"; last = null; return; }
    try {
      var q = qrcode(0, $("#qr-ec").value); q.addData(unescape(encodeURIComponent(data)), "Byte"); q.make();
    } catch (e) { box.innerHTML = '<p class="warn">' + T.long + "</p>"; last = null; return; }
    var n = q.getModuleCount(), m = 4, size = n + m * 2, fg = $("#qr-fg").value, bg = $("#qr-bg").value, d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + " " + size + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="' + bg + '"/><path fill="' + fg + '" d="' + d + '"/></svg>';
    last = { svg: svg, size: size };
    box.innerHTML = svg.replace("<svg ", '<svg role="img" aria-label="QR" ');
    var cr = contrast(fg, bg); $("#qr-warn").textContent = cr < 4 ? (EN ? "Low contrast between colours: some phones may fail to scan it." : "Renkler arasındaki kontrast düşük: bazı telefonlar okuyamayabilir.") : "";
  }
  function lum(h) { var r = [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }); return .2126 * r[0] + .7152 * r[1] + .0722 * r[2]; }
  function contrast(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  $("#qr-form").addEventListener("input", draw);
  $("#qr-type").addEventListener("change", show);
  $("#qr-svg").addEventListener("click", function () { if (last) K.saveBlob(new Blob([last.svg], { type: "image/svg+xml" }), "qr-kolayivar.svg"); });
  $("#qr-png").addEventListener("click", function () {
    if (!last) return;
    var px = +$("#qr-px").value || 1024, im = new Image();
    im.onload = function () { var c = document.createElement("canvas"); c.width = c.height = px; var x = c.getContext("2d"); x.imageSmoothingEnabled = false; x.drawImage(im, 0, 0, px, px); c.toBlob(function (b) { K.saveBlob(b, "qr-kolayivar.png"); }); };
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(last.svg);
  });
  $("#qr-form").addEventListener("submit", function (e) { e.preventDefault(); });
  show();
})();
