/* Geri Sayım / Countdown — sınav, doğum günü, tatil gibi tarihler için birden çok sayaç. */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var KEY = "kv_countdowns_v1";
  var T = EN ? { d: "days", h: "hours", m: "min", s: "sec", left: "to go", past: "ago", now: "Today!", del: "Delete", share: "Copy link",
    copied: "Link copied", empty: "No countdowns yet. Add your first date above.", shared: "A countdown was shared with you:", keep: "Add to my list",
    weeks: "weeks", workdays: "weekdays left", locale: "en-GB" }
  : { d: "gün", h: "saat", m: "dk", s: "sn", left: "kaldı", past: "geçti", now: "Bugün!", del: "Sil", share: "Bağlantıyı kopyala",
    copied: "Bağlantı kopyalandı", empty: "Henüz geri sayım yok. İlk tarihini yukarıdan ekle.", shared: "Seninle bir geri sayım paylaşıldı:", keep: "Listeme ekle",
    weeks: "hafta", workdays: "iş günü kaldı", locale: "tr-TR" };
  var list = K.load(KEY, []);
  function save() { K.save(KEY, list); }
  function parse(c) { return new Date(c.date + "T" + (c.time || "00:00")); }
  function weekdays(from, to) {
    var n = 0, d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1);
    var end = new Date(to.getFullYear(), to.getMonth(), to.getDate());
    for (var i = 0; d <= end && i < 4000; i++) { var w = d.getDay(); if (w && w !== 6) n++; d.setDate(d.getDate() + 1); }
    return n;
  }
  function parts(ms) {
    var a = Math.abs(ms), s = Math.floor(a / 1000);
    return { d: Math.floor(s / 86400), h: Math.floor(s % 86400 / 3600), m: Math.floor(s % 3600 / 60), s: s % 60 };
  }
  function card(c, i, shared) {
    var dt = parse(c), ms = dt - new Date(), p = parts(ms), sameDay = K.today(dt) === K.today();
    var big = sameDay ? T.now : p.d + " " + T.d;
    var detail = sameDay && ms < 0 ? "" : '<span class="cd-hms" data-i="' + i + '">' + p.h + " " + T.h + " " + p.m + " " + T.m + " " + p.s + " " + T.s + "</span>";
    var meta = dt.toLocaleDateString(T.locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" }) + (c.time ? " · " + c.time : "");
    var extra = ms > 0 && p.d >= 14 ? " · " + (p.d / 7).toFixed(1).replace(".", EN ? "." : ",") + " " + T.weeks + " · " + weekdays(new Date(), dt) + " " + T.workdays : "";
    return '<li class="cd-item' + (ms < 0 && !sameDay ? " is-past" : "") + '"><div class="cd-big"><b>' + big + "</b> " + (sameDay ? "" : ms < 0 ? T.past : T.left) + "</div>" +
      '<div class="cd-txt"><h3>' + (c.emoji ? K.esc(c.emoji) + " " : "") + K.esc(c.name) + "</h3><p>" + meta + extra + "</p>" + detail + "</div>" +
      (shared ? "" : '<div class="cd-act"><button type="button" class="btn ghost sm" data-share="' + i + '">' + T.share + '</button><button type="button" class="btn ghost sm" data-del="' + i + '" aria-label="' + T.del + ": " + K.esc(c.name) + '">' + T.del + "</button></div>") + "</li>";
  }
  function render() {
    list.sort(function (a, b) {
      var now = Date.now(), A = parse(a) - now, B = parse(b) - now;
      if ((A < -864e5) !== (B < -864e5)) return A < -864e5 ? 1 : -1;
      return Math.abs(A) - Math.abs(B);
    });
    $("#cd-list").innerHTML = list.length ? list.map(function (c, i) { return card(c, i); }).join("") : '<li class="kv-empty">' + T.empty + "</li>";
    save();
  }
  function tick() {
    if (document.hidden) return;
    var hms = document.querySelectorAll(".cd-hms[data-i]");
    if (!hms.length) return;
    [].forEach.call(hms, function (el) {
      var c = el.closest("#cd-shared") ? shared : list[+el.dataset.i]; if (!c) return;
      var p = parts(parse(c) - new Date());
      el.textContent = p.h + " " + T.h + " " + p.m + " " + T.m + " " + p.s + " " + T.s;
    });
    /* gün sayısı değişince ya da süre dolunca kartlar yeniden çizilir; her saniye çizmek düğmelerin odağını bozuyordu */
    if (izi() !== lastDay) { lastDay = izi(); render(); var u = $("#cd-shared ul"); if (shared && u) u.innerHTML = card(shared, 0, true); }
  }
  function izi() { return K.today() + list.concat(shared || []).map(function (c) { var m = parse(c) - new Date(); return (m < 0 ? "g" : "k") + parts(m).d; }).join(); }
  var shared = null, lastDay = "";
  $("#cd-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var name = $("#cd-name").value.trim(), date = $("#cd-date").value;
    if (!name || !date) { $("#cd-msg").textContent = EN ? "Enter a name and a date." : "Bir ad ve tarih gir."; return; }
    list.push({ name: name.slice(0, 80), date: date, time: $("#cd-time").value || "", emoji: $("#cd-emoji").value });
    $("#cd-name").value = ""; $("#cd-msg").textContent = ""; render();
  });
  $("#cd-list").addEventListener("click", function (e) {
    var d = e.target.getAttribute("data-del"), s = e.target.getAttribute("data-share");
    if (d != null) { list.splice(+d, 1); render(); }
    if (s != null) {
      var c = list[+s], u = location.origin + location.pathname + "#" + encodeURIComponent(JSON.stringify([c.name, c.date, c.time, c.emoji]));
      (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { K.toast($("#cd-msg"), T.copied); }, function () { prompt("", u); });
    }
  });
  /* Paylaşılan bağlantı: #["ad","2027-06-20","10:15","🎓"] */
  try {
    var h = decodeURIComponent(location.hash.slice(1));
    if (h.charAt(0) === "[") { var a = JSON.parse(h); if (typeof a[0] === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a[1])) shared = { name: a[0].slice(0, 80), date: a[1], time: /^\d{2}:\d{2}$/.test(a[2] || "") ? a[2] : "", emoji: String(a[3] || "").slice(0, 4) }; }
  } catch (e) {}
  if (shared) {
    var box = $("#cd-shared"); box.hidden = false;
    box.innerHTML = "<p>" + T.shared + '</p><ul class="cd-list">' + card(shared, 0, true) + '</ul><button type="button" class="btn" id="cd-keep">' + T.keep + "</button>";
    $("#cd-keep").addEventListener("click", function () { list.push(shared); box.hidden = true; history.replaceState(null, "", location.pathname); render(); });
  }
  $("#cd-export").addEventListener("click", function () { K.backup("countdown", list, EN ? "countdowns" : "geri-sayim"); });
  $("#cd-import").addEventListener("change", function (e) { var f = e.target.files[0]; if (f) K.restore("countdown", f, function (d) { if (Array.isArray(d)) { list = d; render(); } }); e.target.value = ""; });
  if (!$("#cd-date").value) $("#cd-date").value = K.addDays(K.today(), 30);
  render(); setInterval(tick, 1000);
})();
