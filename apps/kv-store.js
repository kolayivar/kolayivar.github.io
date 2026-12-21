/* Kolayı Var — ortak yerel depolama ve yedekleme yardımcıları.
   Veriler yalnızca bu tarayıcıda tutulur; hiçbir sunucuya gönderilmez. */
(function () {
  "use strict";
  var EN = document.documentElement.lang === "en";
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function download(name, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "application/json" }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1500);
  }
  /* Yedek dosyası: {kolayivar: "<uygulama>", v: 1, data: ...} */
  function backup(app, data, fileBase) {
    download(fileBase + "-" + new Date().toISOString().slice(0, 10) + ".json", JSON.stringify({ kolayivar: app, v: 1, data: data }, null, 2));
  }
  function restore(app, file, cb) {
    file.text().then(function (t) {
      var j = JSON.parse(t);
      if (!j || j.kolayivar !== app || j.data == null) throw new Error("x");
      cb(j.data);
    }).catch(function () {
      alert(EN ? "This file is not a backup of this tool." : "Bu dosya bu aracın yedeği değil.");
    });
  }
  /* Yerel tarih (UTC değil) YYYY-AA-GG */
  function today(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function addDays(iso, n) { var p = iso.split("-"); var d = new Date(+p[0], p[1] - 1, +p[2] + n); return today(d); }
  function toast(el, msg) {
    if (!el) return;
    el.textContent = msg; el.classList.add("kv-flash");
    setTimeout(function () { el.classList.remove("kv-flash"); }, 1600);
  }
  function fmtBytes(n) { var u = ["B", "KB", "MB", "GB"], i = 0; while (n >= 1024 && i < 3) { n /= 1024; i++; } return (i ? n.toFixed(1) : n) + " " + u[i]; }
  function loadImage(file) {
    return new Promise(function (res, rej) {
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("img")); }; im.src = u;
    });
  }
  function toBlob(canvas, type, q) { return new Promise(function (r) { canvas.toBlob(r, type, q); }); }
  function saveBlob(blob, name) {
    var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function copy(text, el, ok) {
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast(el, ok || (EN ? "Copied" : "Kopyalandı")); }, function () {});
  }
  function num(v) { v = String(v == null ? "" : v).trim().replace(/\s/g, ""); if (/,\d{1,}$/.test(v) && v.indexOf(".") > -1 && v.indexOf(".") < v.lastIndexOf(",")) v = v.replace(/\./g, ""); return parseFloat(v.replace(",", ".")); }
  function money(n, cur) { return isFinite(n) ? n.toLocaleString(EN ? "en-GB" : "tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (cur ? " " + cur : "") : "–"; }
  function pct(n, d) { var v = (d == null ? n : n.toFixed(d)); v = EN ? v + "%" : "%" + String(v).replace(".", ","); return v; }
  window.KV = { EN: EN, load: load, save: save, esc: esc, download: download, backup: backup, restore: restore, today: today, addDays: addDays, toast: toast, fmtBytes: fmtBytes, loadImage: loadImage, toBlob: toBlob, saveBlob: saveBlob, copy: copy, num: num, money: money, pct: pct };
})();
