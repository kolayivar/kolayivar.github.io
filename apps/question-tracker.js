/* Günlük Soru Takipçisi / Practice Question Tracker */
(function () {
  "use strict";
  var K = window.KV, EN = K.EN, $ = function (q) { return document.querySelector(q); };
  var KEY = "kv_questions_v1";
  var T = EN ? { today: "Today", goal: "daily goal", streak: "day streak (goal met)", acc: "accuracy", total: "total questions", last30: "Last 30 days",
    subj: "Subject", q: "Questions", c: "Correct", w: "Wrong", b: "Blank", net: "Net", del: "Delete", empty: "No entries yet. Log today's questions above.",
    bad: "Correct + wrong cannot be more than the number of questions.", saved: "Saved", recent: "Recent entries", locale: "en-GB", netNote: "Net = correct − wrong ÷ 4" }
  : { today: "Bugün", goal: "günlük hedef", streak: "günlük seri (hedef tuttu)", acc: "doğruluk", total: "toplam soru", last30: "Son 30 gün",
    subj: "Ders", q: "Soru", c: "Doğru", w: "Yanlış", b: "Boş", net: "Net", del: "Sil", empty: "Henüz kayıt yok. Bugün çözdüğün soruları yukarıdan ekle.",
    bad: "Doğru + yanlış, soru sayısından fazla olamaz.", saved: "Kaydedildi", recent: "Son kayıtlar", locale: "tr-TR", netNote: "Net = doğru − yanlış ÷ 4" };
  var st = K.load(KEY, null) || { goal: 100, log: [] };
  function save() { K.save(KEY, st); }
  function sum(arr, k) { return arr.reduce(function (a, x) { return a + (+x[k] || 0); }, 0); }
  function byDay() { var m = {}; st.log.forEach(function (x) { (m[x.d] = m[x.d] || []).push(x); }); return m; }
  function pc(n) { return EN ? n + "%" : "%" + n; }
  function fmt(n) { return (Math.round(n * 100) / 100).toLocaleString(T.locale); }
  function render() {
    var t = K.today(), days = byDay(), td = days[t] || [], q = sum(td, "q"), pct = Math.min(100, Math.round(q / Math.max(1, st.goal) * 100));
    var streak = 0, d = t;
    if (sum(days[d] || [], "q") < st.goal) d = K.addDays(d, -1);
    while (sum(days[d] || [], "q") >= st.goal && streak < 3650) { streak++; d = K.addDays(d, -1); }
    var allQ = sum(st.log, "q"), allC = sum(st.log, "c");
    $("#qt-today").innerHTML = '<div class="qt-ring" role="img" aria-label="' + T.today + ": " + q + " / " + st.goal + '" style="--p:' + pct + '"><b>' + q + "</b><small>/ " + st.goal + "</small></div>" +
      '<p class="kv-kpis"><span><b>' + streak + "</b> " + T.streak + "</span><span><b>" + pc(allQ ? Math.round(allC / allQ * 100) : 0) + "</b> " + T.acc + "</span><span><b>" + allQ.toLocaleString(T.locale) + "</b> " + T.total + "</span></p>";
    // son 30 gün çubukları
    var rows = [], max = 1;
    for (var i = 29; i >= 0; i--) { var k = K.addDays(t, -i), v = sum(days[k] || [], "q"); rows.push([k, v]); if (v > max) max = v; }
    $("#qt-chart").innerHTML = '<h2 class="sp-sub">' + T.last30 + '</h2><div class="qt-cols" role="img" aria-label="' + T.last30 + ": " + rows.map(function (r) { return r[1]; }).join(", ") + '">' +
      rows.map(function (r) {
        var p = r[0].split("-");
        return '<div class="qt-col' + (r[1] >= st.goal ? " hit" : "") + '" title="' + p[2] + "." + p[1] + ": " + r[1] + '"><i style="height:' + Math.round(r[1] / max * 100) + '%"></i></div>';
      }).join("") + '</div><p class="qt-axis"><span>' + rows[0][0].slice(8) + "." + rows[0][0].slice(5, 7) + "</span><span>" + T.today + "</span></p>";
    // ders bazında
    var subj = {};
    st.log.forEach(function (x) { var s = subj[x.s] = subj[x.s] || { q: 0, c: 0, w: 0 }; s.q += +x.q; s.c += +x.c; s.w += +x.w; });
    var names = Object.keys(subj).sort(function (a, b) { return subj[b].q - subj[a].q; });
    $("#qt-subjects").innerHTML = names.length ? '<table class="kv-table"><thead><tr><th scope="col">' + T.subj + '</th><th scope="col">' + T.q + '</th><th scope="col">' + T.c + '</th><th scope="col">' + T.w + '</th><th scope="col">' + T.net + '</th><th scope="col">%</th></tr></thead><tbody>' +
      names.map(function (n) { var s = subj[n]; return "<tr><th scope=\"row\">" + K.esc(n) + "</th><td>" + s.q + "</td><td>" + s.c + "</td><td>" + s.w + "</td><td>" + fmt(s.c - s.w / 4) + "</td><td>" + (s.q ? Math.round(s.c / s.q * 100) : 0) + "</td></tr>"; }).join("") +
      '</tbody></table><p class="note">' + T.netNote + "</p>" : "";
    $("#qt-subj-list").innerHTML = names.map(function (n) { return '<option value="' + K.esc(n) + '">'; }).join("");
    var rec = st.log.slice().sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : b.t - a.t; }).slice(0, 15);
    $("#qt-log").innerHTML = rec.length ? rec.map(function (x) {
      var p = x.d.split("-");
      return "<li><span><b>" + p[2] + "." + p[1] + "</b> · " + K.esc(x.s) + " · " + x.q + " " + T.q.toLowerCase() + " (" + x.c + " " + T.c.toLowerCase() + ", " + x.w + " " + T.w.toLowerCase() + ')</span><button type="button" class="btn ghost sm" data-del="' + x.t + '">' + T.del + "</button></li>";
    }).join("") : '<li class="kv-empty">' + T.empty + "</li>";
    $("#qt-goal").value = st.goal; save();
  }
  $("#qt-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var s = $("#qt-subj").value.trim(), q = Math.round(+$("#qt-q").value), c = Math.round(+$("#qt-c").value || 0), w = Math.round(+$("#qt-w").value || 0);
    if (!s || !(q > 0)) { $("#qt-msg").textContent = EN ? "Enter a subject and the number of questions." : "Ders adını ve soru sayısını gir."; return; }
    if (c < 0 || w < 0 || c + w > q) { $("#qt-msg").textContent = T.bad; return; }
    st.log.push({ t: Date.now(), d: $("#qt-date").value || K.today(), s: s.slice(0, 40), q: Math.min(q, 2000), c: c, w: w });
    $("#qt-q").value = ""; $("#qt-c").value = ""; $("#qt-w").value = ""; K.toast($("#qt-msg"), T.saved); render(); $("#qt-q").focus();
  });
  $("#qt-goal").addEventListener("change", function () { var g = Math.round(+this.value); if (g > 0 && g <= 2000) { st.goal = g; render(); } });
  $("#qt-log").addEventListener("click", function (e) { var t = e.target.getAttribute("data-del"); if (t) { st.log = st.log.filter(function (x) { return String(x.t) !== t; }); render(); } });
  $("#qt-export").addEventListener("click", function () { K.backup("questions", st, EN ? "question-tracker" : "soru-takip"); });
  $("#qt-csv").addEventListener("click", function () {
    var rows = [[EN ? "date" : "tarih", T.subj, T.q, T.c, T.w, T.b]].concat(st.log.map(function (x) { return [x.d, x.s, x.q, x.c, x.w, x.q - x.c - x.w]; }));
    K.download((EN ? "question-tracker" : "soru-takip") + ".csv", "\ufeff" + rows.map(function (r) { return r.map(function (v) { v = String(v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(";"); }).join("\n"), "text/csv");
  });
  $("#qt-import").addEventListener("change", function (e) { var f = e.target.files[0]; if (f) K.restore("questions", f, function (d) { if (Array.isArray(d.log)) { st = d; render(); } }); e.target.value = ""; });
  $("#qt-date").value = K.today(); $("#qt-date").max = K.today();
  render();
})();
