/* Kura/çekiliş, tarif ölçekleme, renk kontrastı ve etiket tasarımcısı — sayfaya göre çalışır. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); }, N = K.num;
  function rnd(n) { var a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n, x; do { crypto.getRandomValues(a); x = a[0]; } while (x >= lim); return x % n; } // önyargısız
  function shuffle(arr) { arr = arr.slice(); for (var i = arr.length - 1; i > 0; i--) { var j = rnd(i + 1), t = arr[i]; arr[i] = arr[j]; arr[j] = t; } return arr; }
  /* ---------- Kura ve çekiliş ---------- */
  if ($("#dr-names")) {
    function names() { var seen = {}, out = []; $("#dr-names").value.split(/\n|,/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (n) { var k = n.toLocaleLowerCase(); if ($("#dr-dedupe").checked && seen[k]) return; seen[k] = 1; out.push(n); }); return out; }
    function stamp() { return new Date().toLocaleString(EN ? "en-GB" : "tr-TR"); }
    $("#dr-names").addEventListener("input", function () { $("#dr-count").textContent = names().length + (EN ? " entries" : " katılımcı"); });
    $("#dr-go").addEventListener("click", function () {
      var list = names(), mode = $("#dr-mode").value, n = Math.max(1, Math.round(N($("#dr-n").value)) || 1), out;
      if (!list.length) { $("#dr-out").innerHTML = '<p class="warn">' + (EN ? "Add at least one name." : "En az bir isim ekle.") + "</p>"; return; }
      if (mode === "win") {
        var w = shuffle(list), win = w.slice(0, Math.min(n, list.length)), res = w.slice(win.length, win.length + Math.min(Math.round(N($("#dr-res").value)) || 0, list.length - win.length));
        out = "<h3>" + (EN ? "Winners" : "Kazananlar") + "</h3><ol class=\"dr-list\">" + win.map(function (x) { return "<li>" + K.esc(x) + "</li>"; }).join("") + "</ol>" + (res.length ? "<h3>" + (EN ? "Reserves" : "Yedekler") + "</h3><ol class=\"dr-list\">" + res.map(function (x) { return "<li>" + K.esc(x) + "</li>"; }).join("") + "</ol>" : "");
      } else if (mode === "teams") {
        var t = Math.min(n, list.length), s = shuffle(list), teams = []; for (var i = 0; i < t; i++) teams.push([]); s.forEach(function (x, i) { teams[i % t].push(x); });
        out = '<div class="dr-teams">' + teams.map(function (tm, i) { return "<section><h3>" + (EN ? "Team " : "Takım ") + (i + 1) + "</h3><ul>" + tm.map(function (x) { return "<li>" + K.esc(x) + "</li>"; }).join("") + "</ul></section>"; }).join("") + "</div>";
      } else { out = "<h3>" + (EN ? "Random order" : "Rastgele sıra") + "</h3><ol class=\"dr-list\">" + shuffle(list).map(function (x) { return "<li>" + K.esc(x) + "</li>"; }).join("") + "</ol>"; }
      $("#dr-out").innerHTML = out + '<p class="note">' + (EN ? "Drawn " : "Çekiliş zamanı: ") + stamp() + " · " + list.length + (EN ? " entries · crypto.getRandomValues" : " katılımcı · crypto.getRandomValues") + "</p>";
    });
    $("#dr-copy").addEventListener("click", function () { K.copy($("#dr-out").innerText, $("#dr-msg")); });
    $("#dr-dice").addEventListener("click", function () { var c = Math.min(6, Math.max(1, Math.round(N($("#dr-dn").value)) || 1)), r = []; for (var i = 0; i < c; i++) r.push(rnd(6) + 1); $("#dr-quick").textContent = "🎲 " + r.join(" + ") + (c > 1 ? " = " + r.reduce(function (a, b) { return a + b; }) : ""); });
    $("#dr-coin").addEventListener("click", function () { $("#dr-quick").textContent = rnd(2) ? (EN ? "🪙 Heads" : "🪙 Yazı") : (EN ? "🪙 Tails" : "🪙 Tura"); });
    $("#dr-num").addEventListener("click", function () { var a = Math.round(N($("#dr-min").value)), b = Math.round(N($("#dr-max").value)); if (isNaN(a) || isNaN(b) || b < a) return; $("#dr-quick").textContent = "# " + (a + rnd(b - a + 1)); });
  }
  /* ---------- Tarif ölçekleme ---------- */
  if ($("#rs-in")) {
    var FR = { "½": .5, "¼": .25, "¾": .75, "⅓": 1 / 3, "⅔": 2 / 3 };
    function parseQty(s) {
      var m = s.match(/^\s*(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔]?|[½¼¾⅓⅔])\s*(.*)$/); if (!m) return null;
      var t = m[1].trim(), v = 0;
      if (/^\d+\s+\d+\/\d+$/.test(t)) { var p = t.split(/\s+/), f = p[1].split("/"); v = +p[0] + f[0] / f[1]; }
      else if (/^\d+\/\d+$/.test(t)) { f = t.split("/"); v = f[0] / f[1]; }
      else { var last = t.slice(-1); if (FR[last]) { v = FR[last] + (N(t.slice(0, -1)) || 0); } else v = N(t); }
      return { v: v, rest: m[2] };
    }
    function nice(v) {
      if (v >= 10) return String(Math.round(v)); var fr = [[.25, "¼"], [.333, "⅓"], [.5, "½"], [.667, "⅔"], [.75, "¾"]], w = Math.floor(v), r = v - w;
      for (var i = 0; i < fr.length; i++) if (Math.abs(r - fr[i][0]) < .04) return (w ? w + " " : "") + fr[i][1];
      return (Math.round(v * 10) / 10).toLocaleString(EN ? "en-GB" : "tr-TR");
    }
    function scale() {
      var from = N($("#rs-from").value) || 1, to = N($("#rs-to").value) || 1, k = to / from;
      $("#rs-out").innerHTML = $("#rs-in").value.split("\n").filter(function (l) { return l.trim(); }).map(function (l) { var q = parseQty(l); return "<li>" + (q ? "<b>" + nice(q.v * k) + "</b> " + K.esc(q.rest) : K.esc(l) + ' <small class="note">(' + (EN ? "no amount" : "miktar yok") + ")</small>") + "</li>"; }).join("");
      $("#rs-k").textContent = "× " + (Math.round(k * 100) / 100).toLocaleString(EN ? "en-GB" : "tr-TR");
    }
    ["#rs-in", "#rs-from", "#rs-to"].forEach(function (q) { $(q).addEventListener("input", scale); });
    /* Mutfak dönüştürücü: hacim ↔ ağırlık (malzeme yoğunluğu, gram / 1 su bardağı 200 ml) */
    var DENS = { su: 1, un: .55, seker: .85, pudra: .6, pirinc: .85, yag: .92, sut: 1.03, bal: 1.4, tuz: 1.2, kakao: .45, irmik: .7 };
    var VOL = { ml: 1, sb: 200, cb: 100, yk: 15, tk: 5, cup: 240, tbsp: 15, tsp: 5 };
    function conv() {
      var a = N($("#kc-a").value), from = $("#kc-from").value, to = $("#kc-to").value, d = DENS[$("#kc-ing").value];
      if (!(a > 0)) { $("#kc-out").textContent = ""; return; }
      var g = from === "g" ? a : a * VOL[from] * d, r = to === "g" ? g : g / d / VOL[to];
      $("#kc-out").textContent = "≈ " + (Math.round(r * 10) / 10).toLocaleString(EN ? "en-GB" : "tr-TR") + " " + $("#kc-to").selectedOptions[0].text;
    }
    $("#kc-form").addEventListener("input", conv); $("#kc-form").addEventListener("change", conv); $("#kc-form").addEventListener("submit", function (e) { e.preventDefault(); });
    scale(); conv();
  }
  /* ---------- Renk kontrastı ---------- */
  if ($("#cc-fg")) {
    function hex(s) { s = s.trim().replace(/^#/, ""); if (/^[0-9a-f]{3}$/i.test(s)) s = s.replace(/./g, "$&$&"); return /^[0-9a-f]{6}$/i.test(s) ? "#" + s.toLowerCase() : null; }
    function lum(h) { return [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [.2126, .7152, .0722][i]; }, 0); }
    function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
    function sync(src) { ["fg", "bg"].forEach(function (k) { var t = $("#cc-" + k + "t"), p = $("#cc-" + k); if (src === p) t.value = p.value; else { var h = hex(t.value); if (h) p.value = h; } }); check(); }
    function check() {
      var f = $("#cc-fg").value, b = $("#cc-bg").value, r = ratio(f, b), ok = function (v, t) { return '<li class="' + (v ? "pass" : "fail") + '">' + (v ? "✓ " : "✗ ") + t + "</li>"; };
      $("#cc-prev").style.color = f; $("#cc-prev").style.background = b;
      $("#cc-out").innerHTML = '<p class="cc-ratio"><b>' + r.toFixed(2) + ":1</b></p><ul class=\"cc-checks\">" + ok(r >= 4.5, (EN ? "AA normal text (4.5:1)" : "AA normal metin (4.5:1)")) + ok(r >= 3, (EN ? "AA large text & UI parts (3:1)" : "AA büyük metin ve arayüz öğeleri (3:1)")) + ok(r >= 7, (EN ? "AAA normal text (7:1)" : "AAA normal metin (7:1)")) + ok(r >= 4.5, (EN ? "AAA large text (4.5:1)" : "AAA büyük metin (4.5:1)")) + "</ul>";
      var sug = ""; if (r < 4.5) { var hsl = toHsl(f), dir = lum(b) > .4 ? -1 : 1, l = hsl[2]; for (var i = 0; i < 100 && ratio(fromHsl(hsl[0], hsl[1], l), b) < 4.5; i++) l = Math.max(0, Math.min(1, l + dir * .01)); var s = fromHsl(hsl[0], hsl[1], l); if (ratio(s, b) >= 4.5) sug = '<p>' + (EN ? "Closest passing text colour: " : "Geçen en yakın yazı rengi: ") + '<button type="button" class="btn ghost sm" data-use="' + s + '"><span class="cc-sw" style="background:' + s + '"></span>' + s.toUpperCase() + "</button></p>"; }
      $("#cc-sug").innerHTML = sug;
    }
    function toHsl(h) { var r = parseInt(h.substr(1, 2), 16) / 255, g = parseInt(h.substr(3, 2), 16) / 255, b = parseInt(h.substr(5, 2), 16) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn, s = 0, hh = 0; if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); hh = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; hh *= 60; } return [hh, s, l]; }
    function fromHsl(h, s, l) { var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return "#" + r.map(function (v) { return Math.round((v + m) * 255).toString(16).padStart(2, "0"); }).join(""); }
    ["fg", "bg"].forEach(function (k) { $("#cc-" + k).addEventListener("input", function () { sync(this); }); $("#cc-" + k + "t").addEventListener("input", function () { sync(this); }); });
    $("#cc-swap").addEventListener("click", function () { var a = $("#cc-fg").value; $("#cc-fg").value = $("#cc-bg").value; $("#cc-bg").value = a; sync($("#cc-fg")); sync($("#cc-bg")); });
    $("#cc-sug").addEventListener("click", function (e) { var u = e.target.closest("[data-use]"); if (u) { $("#cc-fg").value = u.dataset.use; sync($("#cc-fg")); } });
    sync($("#cc-fg")); sync($("#cc-bg"));
  }
  /* ---------- Etiket ve sticker tasarımcısı (A4'e baskı) ---------- */
  if ($("#lb-form")) {
    var LK = "kv_labels_v1", L = K.load(LK, null) || { t1: EN ? "Homemade jam" : "Ev yapımı reçel", t2: EN ? "Strawberry · June 2027" : "Çilek · Haziran 2027", shape: "round", w: 50, h: 50, cols: 0, bg: "#FFE14D", fg: "#1B2430", border: true, icon: "🍓", count: 0 };
    var IDS = ["t1", "t2", "shape", "w", "h", "bg", "fg", "icon"];
    function layout() { var w = N(L.w) || 50, h = L.shape === "round" ? w : N(L.h) || 30, gap = 4, cols = Math.max(1, Math.floor((210 - 16 + gap) / (w + gap))), rows = Math.max(1, Math.floor((297 - 16 + gap) / (h + gap))); return { w: w, h: h, cols: cols, rows: rows, n: cols * rows }; }
    function one(lay) {
      return '<div class="lb-label" style="width:' + lay.w + "mm;height:" + lay.h + "mm;background:" + L.bg + ";color:" + L.fg + ";border-radius:" + (L.shape === "round" ? "50%" : L.shape === "pill" ? lay.h / 2 + "mm" : "3mm") + ";" + (L.border ? "outline:0.4mm solid " + L.fg + ";outline-offset:-1.6mm;" : "") + '">' +
        (L.icon ? '<span class="lb-icon">' + K.esc(L.icon) + "</span>" : "") + "<b>" + K.esc(L.t1) + "</b>" + (L.t2 ? "<small>" + K.esc(L.t2) + "</small>" : "") + "</div>";
    }
    function render() {
      var lay = layout(); $("#lb-one").innerHTML = one(lay);
      $("#lb-sheet").innerHTML = Array(lay.n + 1).join(one(lay)); $("#lb-sheet").style.gridTemplateColumns = "repeat(" + lay.cols + "," + lay.w + "mm)";
      $("#lb-fit").textContent = (EN ? "Fits " : "A4'e ") + lay.n + (EN ? " labels on A4 (" : " etiket sığar (") + lay.cols + "×" + lay.rows + ")";
      $("#lb-hrow").hidden = L.shape === "round"; K.save(LK, L);
    }
    IDS.forEach(function (k) { $("#lb-" + k).value = L[k]; }); $("#lb-border").checked = L.border;
    $("#lb-form").addEventListener("input", function () { IDS.forEach(function (k) { L[k] = $("#lb-" + k).value; }); L.border = $("#lb-border").checked; render(); });
    $("#lb-form").addEventListener("submit", function (e) { e.preventDefault(); });
    $("#lb-print").addEventListener("click", function () { document.body.classList.add("kv-print-lb"); window.print(); });
    window.addEventListener("afterprint", function () { document.body.classList.remove("kv-print-lb"); });
    render();
  }
})();
